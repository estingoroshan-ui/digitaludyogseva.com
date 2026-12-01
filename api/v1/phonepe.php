<?php
/**
 * REST API Endpoint: /api/v1/phonepe.php
 * Supports BOTH:
 *   - PhonePe PG v1 (Merchant ID + API/Salt Key + Key Index -> /apis/hermes/pg/v1/pay)
 *   - PhonePe PG v2 (Client ID + Client Secret + Client Version -> OAuth2 + /checkout/v2/pay)
 */

header('Content-Type: application/json; charset=UTF-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/../../db.php';

$action = $_GET['action'] ?? ($_POST['action'] ?? 'get_config');
$rawInput = file_get_contents('php://input');
$inputData = json_decode($rawInput, true) ?? $_POST;

if (empty($action) && isset($inputData['action'])) {
    $action = $inputData['action'];
}

$configFile = __DIR__ . '/../../config/phonepe_config.json';

function load_phonepe_config($configFile) {
    $defaults = [
        'api_version' => 'v1', // 'v1' | 'v2'
        'mode' => 'production', // 'sandbox' | 'production'
        'merchant_id' => getenv('PHONEPE_MERCHANT_ID') ?: '',
        'salt_key' => getenv('PHONEPE_SALT_KEY') ?: '',
        'salt_index' => getenv('PHONEPE_SALT_INDEX') ?: '2',
        'client_id' => getenv('PHONEPE_CLIENT_ID') ?: '',
        'client_secret' => getenv('PHONEPE_CLIENT_SECRET') ?: '',
        'client_version' => getenv('PHONEPE_CLIENT_VERSION') ?: '1'
    ];
    if (file_exists($configFile)) {
        $saved = json_decode(file_get_contents($configFile), true);
        if (is_array($saved)) {
            $defaults = array_merge($defaults, $saved);
        }
    }
    return $defaults;
}

function get_phonepe_v2_token($cfg) {
    $isProd = ($cfg['mode'] ?? 'production') === 'production';
    $tokenUrl = $isProd
        ? 'https://api.phonepe.com/apis/identity-manager/v1/oauth/token'
        : 'https://api-preprod.phonepe.com/apis/pg-sandbox/v1/oauth/token';

    $postFields = http_build_query([
        'client_id' => $cfg['client_id'],
        'client_version' => $cfg['client_version'] ?: '1',
        'client_secret' => $cfg['client_secret'],
        'grant_type' => 'client_credentials'
    ]);

    $ch = curl_init($tokenUrl);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $postFields,
        CURLOPT_HTTPHEADER => ['Content-Type: application/x-www-form-urlencoded'],
        CURLOPT_TIMEOUT => 20
    ]);
    $resp = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);

    if ($err) {
        throw new Exception("PhonePe Auth cURL error: $err");
    }
    $data = json_decode($resp, true);
    if ($httpCode >= 400 || empty($data['access_token'])) {
        $msg = $data['message'] ?? ($data['error_description'] ?? $resp);
        throw new Exception("PhonePe Auth failed ($httpCode): $msg");
    }
    return $data['access_token'];
}

try {
    // -------------------------------------------------------------
    // ACTION: GET CONFIG STATUS (MASKED SECRETS)
    // -------------------------------------------------------------
    if ($action === 'get_config') {
        $cfg = load_phonepe_config($configFile);
        $ver = $cfg['api_version'] ?? 'v1';
        $isV1Ready = !empty($cfg['merchant_id']) && !empty($cfg['salt_key']);
        $isV2Ready = !empty($cfg['client_id']) && !empty($cfg['client_secret']);
        $secret = $ver === 'v1' ? ($cfg['salt_key'] ?? '') : ($cfg['client_secret'] ?? '');

        echo json_encode([
            'success' => true,
            'configured' => ($ver === 'v1' ? $isV1Ready : $isV2Ready),
            'api_version' => $ver,
            'mode' => $cfg['mode'],
            'merchant_id' => $cfg['merchant_id'],
            'salt_index' => $cfg['salt_index'],
            'client_id' => $cfg['client_id'],
            'client_version' => $cfg['client_version'],
            'secret_masked' => strlen($secret) > 6 ? substr($secret, 0, 4) . '****' . substr($secret, -4) : ($secret ? '****' : '')
        ]);
        exit;
    }

    // -------------------------------------------------------------
    // ACTION: SAVE PHONEPE CONFIG
    // -------------------------------------------------------------
    if ($action === 'save_config') {
        $existing = load_phonepe_config($configFile);
        $ver = in_array(($inputData['api_version'] ?? ''), ['v1', 'v2']) ? $inputData['api_version'] : ($existing['api_version'] ?? 'v1');
        $newCfg = [
            'api_version' => $ver,
            'mode' => in_array(($inputData['mode'] ?? ''), ['sandbox', 'production']) ? $inputData['mode'] : $existing['mode'],
            'merchant_id' => trim($inputData['merchant_id'] ?? $existing['merchant_id']),
            'salt_key' => !empty($inputData['salt_key']) ? trim($inputData['salt_key']) : $existing['salt_key'],
            'salt_index' => trim((string)($inputData['salt_index'] ?? ($existing['salt_index'] ?: '1'))),
            'client_id' => trim($inputData['client_id'] ?? $existing['client_id']),
            'client_secret' => !empty($inputData['client_secret']) ? trim($inputData['client_secret']) : $existing['client_secret'],
            'client_version' => trim((string)($inputData['client_version'] ?? ($existing['client_version'] ?: '1'))),
            'updated_at' => date('Y-m-d H:i:s')
        ];

        $configDir = dirname($configFile);
        if (!is_dir($configDir)) {
            @mkdir($configDir, 0755, true);
        }
        file_put_contents($configFile, json_encode($newCfg, JSON_PRETTY_PRINT));

        $configured = ($ver === 'v1')
            ? (!empty($newCfg['merchant_id']) && !empty($newCfg['salt_key']))
            : (!empty($newCfg['client_id']) && !empty($newCfg['client_secret']));

        echo json_encode([
            'success' => true,
            'configured' => $configured,
            'api_version' => $ver,
            'mode' => $newCfg['mode'],
            'message' => "PhonePe $ver Gateway credentials saved successfully."
        ]);
        exit;
    }

    // -------------------------------------------------------------
    // ACTION: CREATE CHECKOUT PAYMENT ORDER (v1 OR v2)
    // -------------------------------------------------------------
    if ($action === 'create_payment') {
        $cfg = load_phonepe_config($configFile);
        $ver = $cfg['api_version'] ?? 'v1';
        $isProd = ($cfg['mode'] ?? 'production') === 'production';

        $amountInr = (float)($inputData['amount'] ?? 0);
        if ($amountInr <= 0) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Valid payment amount (INR) is required.']);
            exit;
        }

        $amountPaise = (int)round($amountInr * 100);
        $orderId = 'DUS' . date('YmdHis') . rand(100, 999);
        $redirectUrl = $inputData['redirect_url'] ?? 'https://digitaludyogseva.com/user/dashboard?payment_order=' . $orderId;

        if ($ver === 'v1') {
            if (empty($cfg['merchant_id']) || empty($cfg['salt_key'])) {
                http_response_code(400);
                echo json_encode([
                    'success' => false,
                    'needs_config' => true,
                    'message' => 'PhonePe Merchant ID & API/Salt Key not configured yet. Add them in Admin Settings -> PhonePe Gateway.'
                ]);
                exit;
            }

            $payload = [
                'merchantId' => $cfg['merchant_id'],
                'merchantTransactionId' => $orderId,
                'merchantUserId' => 'MUID_' . rand(1000, 9999),
                'amount' => $amountPaise,
                'redirectUrl' => $redirectUrl,
                'redirectMode' => 'REDIRECT',
                'callbackUrl' => 'https://digitaludyogseva.com/api/v1/phonepe.php?action=verify_status&order_id=' . $orderId,
                'paymentInstrument' => [
                    'type' => 'PAY_PAGE'
                ]
            ];

            $base64Payload = base64_encode(json_encode($payload));
            $saltIndex = $cfg['salt_index'] ?: '1';
            $xVerify = hash('sha256', $base64Payload . '/pg/v1/pay' . $cfg['salt_key']) . '###' . $saltIndex;

            $payUrl = $isProd
                ? 'https://api.phonepe.com/apis/hermes/pg/v1/pay'
                : 'https://api-preprod.phonepe.com/apis/pg-sandbox/pg/v1/pay';

            $ch = curl_init($payUrl);
            curl_setopt_array($ch, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_POST => true,
                CURLOPT_POSTFIELDS => json_encode(['request' => $base64Payload]),
                CURLOPT_HTTPHEADER => [
                    'Content-Type: application/json',
                    'X-VERIFY: ' . $xVerify
                ],
                CURLOPT_TIMEOUT => 20
            ]);
            $resp = curl_exec($ch);
            $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
            $err = curl_error($ch);
            curl_close($ch);

            if ($err) {
                throw new Exception("PhonePe v1 Pay cURL error: $err");
            }

            $data = json_decode($resp, true);
            $redirectLink = $data['data']['instrumentResponse']['redirectInfo']['url'] ?? '';
            if ($httpCode >= 400 || empty($data['success']) || empty($redirectLink)) {
                $msg = $data['message'] ?? ($data['code'] ?? $resp);
                throw new Exception("PhonePe v1 Checkout failed ($httpCode): $msg");
            }

            echo json_encode([
                'success' => true,
                'order_id' => $orderId,
                'redirect_url' => $redirectLink,
                'state' => 'PENDING'
            ]);
            exit;
        }

        // v2 Flow
        if (empty($cfg['client_id']) || empty($cfg['client_secret'])) {
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'needs_config' => true,
                'message' => 'PhonePe v2 Client ID & Client Secret not configured yet.'
            ]);
            exit;
        }

        $accessToken = get_phonepe_v2_token($cfg);
        $payUrl = $isProd
            ? 'https://api.phonepe.com/apis/pg/checkout/v2/pay'
            : 'https://api-preprod.phonepe.com/apis/pg-sandbox/checkout/v2/pay';

        $payload = [
            'merchantOrderId' => $orderId,
            'amount' => $amountPaise,
            'paymentFlow' => [
                'type' => 'PG_CHECKOUT',
                'message' => $inputData['description'] ?? 'Digital Udyog Seva Consultancy Payment',
                'merchantUrls' => [
                    'redirectUrl' => $redirectUrl
                ]
            ]
        ];

        $ch = curl_init($payUrl);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => json_encode($payload),
            CURLOPT_HTTPHEADER => [
                'Content-Type: application/json',
                'Authorization: O-Bearer ' . $accessToken
            ],
            CURLOPT_TIMEOUT => 20
        ]);
        $resp = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $err = curl_error($ch);
        curl_close($ch);

        if ($err) {
            throw new Exception("PhonePe v2 Pay cURL error: $err");
        }

        $data = json_decode($resp, true);
        if ($httpCode >= 400 || empty($data['redirectUrl'])) {
            $msg = $data['message'] ?? $resp;
            throw new Exception("PhonePe v2 Checkout failed ($httpCode): $msg");
        }

        echo json_encode([
            'success' => true,
            'order_id' => $orderId,
            'phonepe_order_id' => $data['orderId'] ?? $orderId,
            'redirect_url' => $data['redirectUrl'],
            'state' => $data['state'] ?? 'PENDING'
        ]);
        exit;
    }

    // -------------------------------------------------------------
    // ACTION: CHECK ORDER STATUS (v1 OR v2)
    // -------------------------------------------------------------
    if ($action === 'verify_status') {
        $cfg = load_phonepe_config($configFile);
        $ver = $cfg['api_version'] ?? 'v1';
        $isProd = ($cfg['mode'] ?? 'production') === 'production';
        $orderId = trim($_GET['order_id'] ?? ($inputData['order_id'] ?? ''));

        if (empty($orderId)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'order_id is required.']);
            exit;
        }

        if ($ver === 'v1') {
            $merchantId = $cfg['merchant_id'];
            $path = "/pg/v1/status/$merchantId/$orderId";
            $saltIndex = $cfg['salt_index'] ?: '1';
            $xVerify = hash('sha256', $path . $cfg['salt_key']) . '###' . $saltIndex;
            $statusUrl = $isProd
                ? "https://api.phonepe.com/apis/hermes$path"
                : "https://api-preprod.phonepe.com/apis/pg-sandbox$path";

            $ch = curl_init($statusUrl);
            curl_setopt_array($ch, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_HTTPHEADER => [
                    'Content-Type: application/json',
                    'X-VERIFY: ' . $xVerify,
                    'X-MERCHANT-ID: ' . $merchantId
                ],
                CURLOPT_TIMEOUT => 20
            ]);
            $resp = curl_exec($ch);
            curl_close($ch);
            $data = json_decode($resp, true);

            echo json_encode([
                'success' => true,
                'order_id' => $orderId,
                'state' => ($data['code'] ?? '') === 'PAYMENT_SUCCESS' ? 'COMPLETED' : ($data['code'] ?? 'PENDING'),
                'amount' => isset($data['data']['amount']) ? ($data['data']['amount'] / 100) : 0,
                'raw' => $data
            ]);
            exit;
        }

        $accessToken = get_phonepe_v2_token($cfg);
        $statusUrl = $isProd
            ? "https://api.phonepe.com/apis/pg/checkout/v2/order/$orderId/status"
            : "https://api-preprod.phonepe.com/apis/pg-sandbox/checkout/v2/order/$orderId/status";

        $ch = curl_init($statusUrl);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPHEADER => [
                'Content-Type: application/json',
                'Authorization: O-Bearer ' . $accessToken
            ],
            CURLOPT_TIMEOUT => 20
        ]);
        $resp = curl_exec($ch);
        curl_close($ch);

        $data = json_decode($resp, true);
        echo json_encode([
            'success' => true,
            'order_id' => $orderId,
            'state' => $data['state'] ?? 'UNKNOWN',
            'amount' => isset($data['amount']) ? ($data['amount'] / 100) : 0,
            'raw' => $data
        ]);
        exit;
    }

    echo json_encode(['success' => false, 'message' => 'Unknown action.']);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
