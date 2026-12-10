<?php
/**
 * REST API Endpoint: /api/v1/notify.php
 * Dispatches Email Notifications from info@digitaludyogseva.com & lists email_logs.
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
require_once __DIR__ . '/../../classes/Mailer.php';

$action = $_GET['action'] ?? ($_POST['action'] ?? 'send');
$rawInput = file_get_contents('php://input');
$inputData = json_decode($rawInput, true) ?? $_POST;
if (empty($action) && isset($inputData['action'])) {
    $action = $inputData['action'];
}

try {
    if ($action === 'logs') {
        $logs = [];
        try {
            $stmt = $pdo->query("SELECT * FROM email_logs ORDER BY id DESC LIMIT 50");
            $logs = $stmt ? $stmt->fetchAll(PDO::FETCH_ASSOC) : [];
        } catch (Throwable $e) {}
        echo json_encode(['status' => true, 'data' => $logs]);
        exit;
    }

    if ($action === 'test') {
        $to = trim($inputData['to_email'] ?? 'info@digitaludyogseva.com');
        $ok = Mailer::send_test_email($to);
        echo json_encode([
            'status' => true,
            'dispatched' => $ok,
            'message' => "Test notification dispatched from info@digitaludyogseva.com to {$to}."
        ]);
        exit;
    }

    if ($action === 'proposal') {
        $to = trim($inputData['to_email'] ?? '');
        $name = trim($inputData['client_name'] ?? 'Valued Client');
        $service = trim($inputData['service_name'] ?? 'MSME Loan & Subsidy Advisory');
        $amount = (float)($inputData['amount'] ?? 0);
        $notes = trim($inputData['notes'] ?? '');
        if (empty($to)) throw new Exception('Client email address is required.');

        $ok = Mailer::send_proposal_notification($to, $name, $service, $amount, $notes);
        echo json_encode(['status' => true, 'dispatched' => $ok, 'message' => "Proposal emailed to {$to} from info@digitaludyogseva.com."]);
        exit;
    }

    if ($action === 'invoice') {
        $to = trim($inputData['to_email'] ?? '');
        $name = trim($inputData['customer_name'] ?? 'Valued Client');
        $invNo = trim($inputData['invoice_no'] ?? 'INV-2026');
        $service = trim($inputData['service_name'] ?? 'Consultancy Service');
        $amount = (float)($inputData['total_amount'] ?? 0);
        $payUrl = trim($inputData['payment_url'] ?? '');
        if (empty($to)) throw new Exception('Client email address is required.');

        $ok = Mailer::send_invoice_notification($to, $name, $invNo, $service, $amount, $payUrl);
        echo json_encode(['status' => true, 'dispatched' => $ok, 'message' => "Invoice {$invNo} emailed to {$to}."]);
        exit;
    }

    if ($action === 'project_stage') {
        $to = trim($inputData['to_email'] ?? '');
        $name = trim($inputData['customer_name'] ?? 'Valued Client');
        $code = trim($inputData['case_code'] ?? 'PRJ-01');
        $proj = trim($inputData['project_name'] ?? 'MSME Project');
        $stage = trim($inputData['new_stage'] ?? 'Updated');
        $progress = (int)($inputData['progress'] ?? 0);
        if (empty($to)) throw new Exception('Client email address is required.');

        $ok = Mailer::send_project_stage_notification($to, $name, $code, $proj, $stage, $progress);
        echo json_encode(['status' => true, 'dispatched' => $ok, 'message' => "Stage update emailed to {$to}."]);
        exit;
    }

    echo json_encode(['status' => false, 'message' => 'Invalid notify action.']);
} catch (Throwable $e) {
    http_response_code(400);
    echo json_encode(['status' => false, 'message' => $e->getMessage()]);
}
