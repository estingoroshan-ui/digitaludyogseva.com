<?php
/**
 * REST API Endpoint: /api/v1/invoices.php
 * 100% Production MySQL Invoicing & Tax Breakdown.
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

    // Ensure production invoices table exists
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS invoices (
            id INT AUTO_INCREMENT PRIMARY KEY,
            invoice_no VARCHAR(50) NOT NULL UNIQUE,
            customer_id INT NULL,
            customer_name VARCHAR(255) NULL,
            service_name VARCHAR(255) NULL,
            subtotal DECIMAL(12,2) NOT NULL DEFAULT 0.00,
            tax_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
            total_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
            status VARCHAR(30) NOT NULL DEFAULT 'issued',
            payment_url TEXT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");

    // Ensure optional columns exist if table was created by older schema
    try { $pdo->exec("ALTER TABLE invoices ADD COLUMN customer_name VARCHAR(255) NULL"); } catch (Throwable $e) {}
    try { $pdo->exec("ALTER TABLE invoices ADD COLUMN service_name VARCHAR(255) NULL"); } catch (Throwable $e) {}
    try { $pdo->exec("ALTER TABLE invoices ADD COLUMN payment_url TEXT NULL"); } catch (Throwable $e) {}
    try {
        $fks = $pdo->query("SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'invoices' AND COLUMN_NAME IN ('customer_id', 'payment_id') AND REFERENCED_TABLE_NAME IS NOT NULL")->fetchAll(PDO::FETCH_COLUMN);
        foreach ($fks as $fk) { $pdo->exec("ALTER TABLE invoices DROP FOREIGN KEY `{$fk}`"); }
        $pdo->exec("ALTER TABLE invoices MODIFY COLUMN customer_id INT NULL");
        $pdo->exec("ALTER TABLE invoices MODIFY COLUMN payment_id INT NULL DEFAULT NULL");
    } catch (Throwable $e) {}

    if ($action === 'list') {
        $stmt = $pdo->query("
            SELECT i.*, 
                   COALESCE(NULLIF(i.customer_name, ''), c.company_name, c.name, 'Customer') AS customer_name,
                   c.mobile AS customer_mobile,
                   c.state AS customer_state
            FROM invoices i
            LEFT JOIN customers c ON i.customer_id = c.id
            ORDER BY i.id DESC
        ");
        $invoices = $stmt ? $stmt->fetchAll(PDO::FETCH_ASSOC) : [];

        echo json_encode([
            'status' => true,
            'total' => count($invoices),
            'data' => $invoices
        ]);
        exit;
    }

    if ($action === 'create') {
        $customerId = !empty($inputData['customer_id']) ? (int)$inputData['customer_id'] : null;
        $customerName = trim($inputData['customer_name'] ?? $inputData['customer'] ?? '');
        if (empty($customerId) && !empty($customerName)) {
            try {
                $cs = $pdo->prepare("SELECT id FROM customers WHERE company_name = ? OR name = ? LIMIT 1");
                $cs->execute([$customerName, $customerName]);
                $foundId = (int)($cs->fetchColumn() ?: 0);
                if ($foundId > 0) $customerId = $foundId;
            } catch (Throwable $e) {}
        }
        $serviceName = trim($inputData['service_name'] ?? $inputData['service'] ?? 'Consultancy Service');
        $amount = (float)($inputData['subtotal'] ?? $inputData['amount'] ?? 0);
        if ($amount <= 0) {
            http_response_code(400);
            echo json_encode(['status' => false, 'message' => 'Invoice amount must be greater than 0.']);
            exit;
        }
        $gstRate = isset($inputData['gst_rate']) ? (float)$inputData['gst_rate'] : 18.0;
        $tax = round(($amount * $gstRate) / 100, 2);
        $total = round($amount + $tax, 2);
        $invNo = 'INV-' . date('Y') . '-' . rand(1000, 9999);
        $paymentUrl = trim($inputData['payment_url'] ?? '');

        $stmt = $pdo->prepare("
            INSERT INTO invoices (invoice_no, customer_id, customer_name, service_name, subtotal, tax_amount, total_amount, status, payment_url, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'issued', ?, NOW())
        ");
        $stmt->execute([$invNo, $customerId, $customerName, $serviceName, $amount, $tax, $total, $paymentUrl]);
        $newId = $pdo->lastInsertId();

        // Dispatch Email Notification from info@digitaludyogseva.com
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
            Mailer::send_invoice_notification($custEmail, $customerName ?: 'Valued Client', $invNo, $serviceName, $total, $paymentUrl);
        }

        echo json_encode([
            'status' => true,
            'message' => 'Invoice ' . $invNo . ' saved to database.',
            'data' => [
                'id' => (int)$newId,
                'invoice_no' => $invNo,
                'customer_id' => $customerId,
                'customer_name' => $customerName ?: 'Customer',
                'service_name' => $serviceName,
                'subtotal' => $amount,
                'tax_amount' => $tax,
                'total_amount' => $total,
                'status' => 'issued',
                'created_at' => date('Y-m-d H:i:s')
            ]
        ]);
        exit;
    }

    if ($action === 'mark_paid') {
        $id = (int)($inputData['id'] ?? 0);
        if ($id > 0) {
            $stmt = $pdo->prepare("UPDATE invoices SET status = 'paid' WHERE id = ?");
            $stmt->execute([$id]);
        }
        echo json_encode(['status' => true, 'message' => 'Invoice marked as paid.']);
        exit;
    }

    echo json_encode(['status' => false, 'message' => 'Invalid action.']);
    exit;

} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['status' => false, 'message' => $e->getMessage()]);
    exit;
}
