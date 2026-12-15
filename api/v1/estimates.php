<?php
/**
 * REST API Endpoint: /api/v1/estimates.php
 * Manages Lead & Client Proposals, Quotations, and Estimates in MySQL.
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

$action = $_GET['action'] ?? ($_POST['action'] ?? 'list');
$raw = file_get_contents('php://input');
$input = json_decode($raw, true) ?? $_POST;

try {
    if (!$pdo) {
        throw new Exception("Database connection not established.");
    }

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS estimates (
            id INT AUTO_INCREMENT PRIMARY KEY,
            estimate_no VARCHAR(50) NOT NULL UNIQUE,
            lead_id INT NULL,
            customer_id INT NULL,
            customer_name VARCHAR(255) NOT NULL,
            doc_type VARCHAR(40) NOT NULL DEFAULT 'Quotation',
            service_name VARCHAR(255) NOT NULL,
            subtotal DECIMAL(12,2) NOT NULL DEFAULT 0.00,
            tax_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
            total_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
            notes TEXT NULL,
            status VARCHAR(40) NOT NULL DEFAULT 'Sent',
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");

    try {
        $cols = $pdo->query("SHOW COLUMNS FROM estimates")->fetchAll(PDO::FETCH_COLUMN);
        if (!in_array('estimate_no', $cols)) $pdo->exec("ALTER TABLE estimates ADD COLUMN estimate_no VARCHAR(50) NULL");
        if (!in_array('lead_id', $cols)) $pdo->exec("ALTER TABLE estimates ADD COLUMN lead_id INT NULL");
        if (!in_array('customer_id', $cols)) $pdo->exec("ALTER TABLE estimates ADD COLUMN customer_id INT NULL");
        if (!in_array('customer_name', $cols)) $pdo->exec("ALTER TABLE estimates ADD COLUMN customer_name VARCHAR(255) NULL");
        if (!in_array('doc_type', $cols)) $pdo->exec("ALTER TABLE estimates ADD COLUMN doc_type VARCHAR(40) NOT NULL DEFAULT 'Quotation'");
        if (!in_array('service_name', $cols)) $pdo->exec("ALTER TABLE estimates ADD COLUMN service_name VARCHAR(255) NULL");
        if (!in_array('subtotal', $cols)) $pdo->exec("ALTER TABLE estimates ADD COLUMN subtotal DECIMAL(12,2) NOT NULL DEFAULT 0.00");
        if (!in_array('tax_amount', $cols)) $pdo->exec("ALTER TABLE estimates ADD COLUMN tax_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00");
        if (!in_array('total_amount', $cols)) $pdo->exec("ALTER TABLE estimates ADD COLUMN total_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00");
        if (!in_array('notes', $cols)) $pdo->exec("ALTER TABLE estimates ADD COLUMN notes TEXT NULL");
        if (!in_array('status', $cols)) $pdo->exec("ALTER TABLE estimates ADD COLUMN status VARCHAR(40) NOT NULL DEFAULT 'Sent'");
        $fkStmt = $pdo->query("SELECT CONSTRAINT_NAME FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'estimates' AND COLUMN_NAME = 'customer_id' AND REFERENCED_TABLE_NAME IS NOT NULL");
        $fks = $fkStmt ? $fkStmt->fetchAll(PDO::FETCH_COLUMN) : [];
        foreach ($fks as $fk) { $pdo->exec("ALTER TABLE estimates DROP FOREIGN KEY `{$fk}`"); }
        $pdo->exec("ALTER TABLE estimates MODIFY COLUMN customer_id INT NULL DEFAULT NULL");
    } catch (Throwable $e) {}

    if ($action === 'list') {
        $leadId = !empty($_GET['lead_id']) ? (int)$_GET['lead_id'] : 0;
        if ($leadId > 0) {
            $stmt = $pdo->prepare("SELECT * FROM estimates WHERE lead_id = ? ORDER BY id DESC");
            $stmt->execute([$leadId]);
        } else {
            $stmt = $pdo->query("SELECT * FROM estimates ORDER BY id DESC LIMIT 100");
        }
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode(['status' => true, 'data' => $rows]);
        exit;
    }

    if ($action === 'create') {
        $customerName = trim($input['customer_name'] ?? '');
        $serviceName = trim($input['service_name'] ?? 'MSME Loan & Subsidy Consultancy');
        $subtotal = (float)($input['subtotal'] ?? 0);
        $docType = trim($input['doc_type'] ?? 'Quotation');
        $leadId = !empty($input['lead_id']) ? (int)$input['lead_id'] : null;
        $customerId = !empty($input['customer_id']) ? (int)$input['customer_id'] : null;
        $notes = trim($input['notes'] ?? '');

        if ($customerName === '' || $subtotal <= 0) {
            http_response_code(400);
            echo json_encode(['status' => false, 'message' => 'Customer name and valid amount are required.']);
            exit;
        }

        $tax = round($subtotal * 0.18, 2);
        $total = round($subtotal + $tax, 2);
        $prefix = strtoupper($docType) === 'PROPOSAL' ? 'PROP' : (strtoupper($docType) === 'ESTIMATE' ? 'EST' : 'QUO');
        $estNo = $prefix . '-' . date('Y') . '-' . rand(1000, 9999);

        $stmt = $pdo->prepare("
            INSERT INTO estimates (estimate_no, lead_id, customer_id, customer_name, doc_type, service_name, subtotal, tax_amount, total_amount, notes, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Sent')
        ");
        $stmt->execute([$estNo, $leadId, $customerId, $customerName, $docType, $serviceName, $subtotal, $tax, $total, $notes]);

        echo json_encode([
            'status' => true,
            'message' => "{$docType} {$estNo} saved to database.",
            'data' => [
                'id' => (int)$pdo->lastInsertId(),
                'estimate_no' => $estNo,
                'lead_id' => $leadId,
                'customer_name' => $customerName,
                'doc_type' => $docType,
                'service_name' => $serviceName,
                'subtotal' => $subtotal,
                'tax_amount' => $tax,
                'total_amount' => $total,
                'notes' => $notes,
                'status' => 'Sent',
                'created_at' => date('Y-m-d H:i:s')
            ]
        ]);
        exit;
    }

    echo json_encode(['status' => false, 'message' => 'Invalid action.']);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['status' => false, 'message' => $e->getMessage()]);
}
