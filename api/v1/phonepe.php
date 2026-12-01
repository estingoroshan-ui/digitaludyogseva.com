<?php
/**
 * REST API Endpoint: /api/v1/phonepe.php
 * PhonePe Standard Checkout v2 Integration (OAuth2 + Create Pay + Check Order Status)
 * Works natively with PHP cURL without requiring Composer dependencies on shared hosting.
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

$action = $_GET['action'] ?? ($_POST['action'] ?? 'status');
$rawInput = file_get_contents('php://input');
$inputData = json_decode($rawInput, true) ?? $_POST;

if (empty($action) && isset($inputData['action'])) {
    $action = $inputData['action'];
}

$configFile = __DIR__ . '/../../config/phonepe_config.json';

function load_phonepe_config($configFile) {
    $defaults = [
        'mode' => 'sandbox', // 'sandbox' | 'production'
        'client_id' => getenv('PHONEPE_CLIENT_ID') ?: '',
        'client_secret' => getenv('PHONEPE_CLIENT_SECRET') ?: '',
        'client_version' => getenv('PHONEPE_CLIENT_VERSION') ?: '1',
        'merchant_id' => getenv('PHONEPE_MERCHANT_ID') ?: ''
    ];
    if (file_exists($configFile)) {
        $saved = json_decode(file_get_contents($configFile), true);
        if (is_array($saved)) {
            $defaults = array_merge($defaults, $saved);
        }
    }
    return $defaults;
}

function get_phonepe_token($cfg) {
    $isProd = ($cfg['mode'] ?? 'sandbox') === 'production';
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
    // ACTION: GET CONFIG STATUS (MASKED SECRET)
    // -------------------------------------------------------------
    if ($action === 'get_config') {
        $cfg = load_phonepe_config($configFile);
        $secret = $cfg['client_secret'] ?? '';
        echo json_encode([
            'success' => true,
            'configured' => !empty($cfg['client_id']) && !empty($secret),
            'mode' => $cfg['mode'],
            'client_id' => $cfg['client_id'],
            'client_version' => $cfg['client_version'],
            'merchant_id' => $cfg['merchant_id'],
            'client_secret_masked' => strlen($secret) > 6 ? substr($secret, 0, 4) . '****' . substr($secret, -2) : ($secret ? '****' : '')
        ]);
        exit;
    }

    // -------------------------------------------------------------
    // ACTION: SAVE PHONEPE CONFIG
    // -------------------------------------------------------------
    if ($action === 'save_config') {
        $existing = load_phonepe_config($configFile);
        $newCfg = [
            'mode' => in_array(($inputData['mode'] ?? ''), ['sandbox', 'production']) ? $inputData['mode'] : $existing['mode'],
            'client_id' => trim($inputData['client_id'] ?? $existing['client_id']),
            'client_secret' => !empty($inputData['client_secret']) ? trim($inputData['client_secret']) : $existing['client_secret'],
            'client_version' => trim($inputData['client_version'] ?? ($existing['client_version'] ?: '1')),
            'merchant_id' => trim($inputData['merchant_id'] ?? $existing['merchant_id']),
            'updated_at' => date('Y-m-d H:i:s')
        ];

        $configDir = dirname($configFile);
        if (!is_dir($configDir)) {
            @mkdir($configDir, 0755, true);
        }
        file_put_contents($configFile, json_encode($newCfg, JSON_PRETTY_PRINT));

        echo json_encode([
            'success' => true,
            'configured' => !empty($newCfg['client_id']) && !empty($newCfg['client_secret']),
            'mode' => $newCfg['mode'],
            'message' => 'PhonePe v2 Gateway credentials saved successfully.'
        ]);
        exit;
    }

    // -------------------------------------------------------------
    // ACTION: CREATE CHECKOUT PAYMENT ORDER (v2/pay)
    // -------------------------------------------------------------
    if ($action === 'create_payment') {
        $cfg = load_phonepe_config($configFile);
        if (empty($cfg['client_id']) || empty($cfg['client_secret'])) {
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'needs_config' => true,
                'message' => 'PhonePe Client ID & Client Secret not configured yet. Please add them in Admin Settings -> Payment Gateway.'
            ]);
            exit;
        }

        $amountInr = (float)($inputData['amount'] ?? 0);
        if ($amountInr <= 0) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Valid payment amount (INR) is required.']);
            exit;
        }

        $amountPaise = (int)round($amountInr * 100);
        $orderId = 'DUS' . date('YmdHis') . rand(100, 999);
        $redirectUrl = $inputData['redirect_url'] ?? 'https://digitaludyogseva.com/user/dashboard?payment_order=' . $orderId;

        $accessToken = get_phonepe_token($cfg);
        $isProd = ($cfg['mode'] ?? 'sandbox') === 'production';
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
            throw new Exception("PhonePe Pay cURL error: $err");
        }

        $data = json_decode($resp, true);
        if ($httpCode >= 400 || empty($data['redirectUrl'])) {
            $msg = $data['message'] ?? $resp;
            throw new Exception("PhonePe Checkout failed ($httpCode): $msg");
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
    // ACTION: CHECK ORDER STATUS (v2/order/{id}/status)
    // -------------------------------------------------------------
    if ($action === 'verify_status') {
        $cfg = load_phonepe_config($configFile);
        $orderId = trim($_GET['order_id'] ?? ($inputData['order_id'] ?? ''));
        if (empty($orderId)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'order_id is required.']);
            exit;
        }

        $accessToken = get_phonepe_token($cfg);
        $isProd = ($cfg['mode'] ?? 'sandbox') === 'production';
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
