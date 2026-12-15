<?php
/**
 * REST API Endpoint: /api/v1/payments.php
 * 100% Production MySQL Payment Recording & Reconciliation.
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

$action = $_GET['action'] ?? ($_POST['action'] ?? 'list');
$rawInput = file_get_contents('php://input');
$inputData = json_decode($rawInput, true) ?? $_POST;

if (empty($action) && isset($inputData['action'])) {
    $action = $inputData['action'];
}

try {
    if (!$pdo) {
        throw new Exception("Database connection not established.");
    }

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS payments (
            id INT AUTO_INCREMENT PRIMARY KEY,
            payment_code VARCHAR(50) NOT NULL,
            customer_id INT NULL,
            customer_name VARCHAR(255) NULL,
            invoice_no VARCHAR(50) NULL,
            amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
            payment_mode VARCHAR(50) NOT NULL DEFAULT 'UPI',
            transaction_reference VARCHAR(120) NULL,
            receiving_bank VARCHAR(120) NULL,
            status VARCHAR(30) NOT NULL DEFAULT 'verified',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");

    try { $pdo->exec("ALTER TABLE payments ADD COLUMN payment_code VARCHAR(50) NULL"); } catch (Throwable $e) {}
    try { $pdo->exec("ALTER TABLE payments ADD COLUMN customer_name VARCHAR(255) NULL"); } catch (Throwable $e) {}
    try { $pdo->exec("ALTER TABLE payments ADD COLUMN invoice_no VARCHAR(50) NULL"); } catch (Throwable $e) {}
    try { $pdo->exec("ALTER TABLE payments ADD COLUMN receiving_bank VARCHAR(120) NULL"); } catch (Throwable $e) {}
    try { $pdo->exec("ALTER TABLE payments MODIFY COLUMN payment_mode VARCHAR(80) DEFAULT 'UPI'"); } catch (Throwable $e) {}
    try { $pdo->exec("ALTER TABLE payments MODIFY COLUMN status VARCHAR(40) DEFAULT 'verified'"); } catch (Throwable $e) {}
    try {
        $fks = $pdo->query("SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'payments' AND COLUMN_NAME = 'customer_id' AND REFERENCED_TABLE_NAME IS NOT NULL")->fetchAll(PDO::FETCH_COLUMN);
        foreach ($fks as $fk) { $pdo->exec("ALTER TABLE payments DROP FOREIGN KEY `{$fk}`"); }
        $pdo->exec("ALTER TABLE payments MODIFY COLUMN customer_id INT NULL");
    } catch (Throwable $e) {}

    if ($action === 'list') {
        $stmt = $pdo->query("
            SELECT p.id,
                   COALESCE(p.payment_code, CONCAT('RCT-', p.id)) AS receipt_no,
                   p.customer_id,
                   COALESCE(NULLIF(p.customer_name, ''), c.company_name, c.name, 'Customer') AS customer_name,
                   c.mobile AS customer_mobile,
                   p.amount,
                   COALESCE(p.payment_mode, 'UPI') AS payment_mode,
                   COALESCE(p.transaction_reference, '') AS reference_no,
                   DATE_FORMAT(p.created_at, '%d %b %Y') AS date,
                   COALESCE(p.status, 'verified') AS status,
                   COALESCE(p.receiving_bank, 'HDFC Bank - Corporate A/C') AS receiving_bank,
                   COALESCE(p.invoice_no, '') AS invoice_no
            FROM payments p
            LEFT JOIN customers c ON p.customer_id = c.id
            ORDER BY p.id DESC
        ");
        $payments = $stmt ? $stmt->fetchAll(PDO::FETCH_ASSOC) : [];

        $totalCollections = 0.0;
        foreach ($payments as $pay) {
            $totalCollections += (float)($pay['amount'] ?? 0);
        }

        $outstanding = 0.0;
        try {
            $outstanding = (float)$pdo->query("SELECT COALESCE(SUM(total_amount), 0) FROM invoices WHERE LOWER(COALESCE(status, 'issued')) NOT IN ('paid', 'cancelled')")->fetchColumn();
        } catch (Throwable $e) {}

        $financialMetrics = [
            'total_collections' => $totalCollections,
            'outstanding' => $outstanding,
            'total_expenses' => 0,
            'net_cash_flow' => $totalCollections
        ];

        echo json_encode([
            'status' => true,
            'metrics' => $financialMetrics,
            'total' => count($payments),
            'data' => $payments
        ]);
        exit;
    }

    if ($action === 'record_payment' || $action === 'create') {
        $customerId = !empty($inputData['customer_id']) ? (int)$inputData['customer_id'] : null;
        $customerName = trim($inputData['customer_name'] ?? 'Customer');
        if (!$customerId && $customerName !== '') {
            try {
                $cl = $pdo->prepare("SELECT id FROM customers WHERE company_name = ? OR name = ? LIMIT 1");
                $cl->execute([$customerName, $customerName]);
                $foundC = (int)($cl->fetchColumn() ?: 0);
                if ($foundC > 0) $customerId = $foundC;
            } catch (Throwable $e) {}
        }
        $invoiceNo = trim($inputData['invoice_no'] ?? '');
        $amount = (float)($inputData['amount'] ?? 0);
        if ($amount <= 0) {
            http_response_code(400);
            echo json_encode(['status' => false, 'message' => 'Payment amount must be greater than 0.']);
            exit;
        }
        $mode = trim($inputData['payment_mode'] ?? 'UPI');
        $ref = trim($inputData['reference_no'] ?? ('REF-' . time()));
        $bank = trim($inputData['receiving_bank'] ?? 'HDFC Bank - Corporate A/C');
        $rctNo = 'RCT-' . date('Y') . '-' . rand(1000, 9999);

        $stmt = $pdo->prepare("
            INSERT INTO payments (payment_code, customer_id, customer_name, invoice_no, amount, payment_mode, transaction_reference, receiving_bank, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'verified', NOW())
        ");
        $stmt->execute([$rctNo, $customerId, $customerName, $invoiceNo, $amount, $mode, $ref, $bank]);
        $newId = $pdo->lastInsertId();

        if (!empty($invoiceNo)) {
            try {
                $up = $pdo->prepare("UPDATE invoices SET status = 'paid' WHERE invoice_no = ?");
                $up->execute([$invoiceNo]);
            } catch (Throwable $e) {}
        }

        // Dispatch Payment Receipt Email from info@digitaludyogseva.com
        $custEmail = trim($inputData['customer_email'] ?? '');
        if (empty($custEmail) && $customerId) {
            try {
                $es = $pdo->prepare("SELECT email FROM customers WHERE id = ? LIMIT 1");
                $es->execute([$customerId]);
                $custEmail = (string)($es->fetchColumn() ?: '');
            } catch (Throwable $e) {}
        }
        if (empty($custEmail) && !empty($customerName)) {
            try {
                $es = $pdo->prepare("SELECT email FROM customers WHERE name = ? OR company_name = ? LIMIT 1");
                $es->execute([$customerName, $customerName]);
                $custEmail = (string)($es->fetchColumn() ?: '');
            } catch (Throwable $e) {}
        }
        if (!empty($custEmail)) {
            Mailer::send_payment_receipt($custEmail, $customerName, $rctNo, $amount, $mode, $invoiceNo);
        }

        echo json_encode([
            'status' => true,
            'message' => 'Payment recorded in database. Receipt: ' . $rctNo,
            'data' => [
                'id' => (int)$newId,
                'receipt_no' => $rctNo,
                'customer_name' => $customerName,
                'invoice_no' => $invoiceNo,
                'amount' => $amount,
                'payment_mode' => $mode,
                'reference_no' => $ref,
                'receiving_bank' => $bank,
                'date' => date('d M Y'),
                'status' => 'verified'
            ]
        ]);
        exit;
    }

    echo json_encode(['status' => false, 'message' => 'Invalid action.']);
    exit;

} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['status' => false, 'message' => $e->getMessage()]);
    exit;
}
