<?php
/**
 * REST API Endpoint: /api/v1/customer_portal.php
 * Loads real MySQL Cases, Documents, Invoices, and Support Tickets for the logged-in Customer.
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

$action = $_GET['action'] ?? ($_POST['action'] ?? 'dashboard');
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
        CREATE TABLE IF NOT EXISTS support_tickets (
            id INT AUTO_INCREMENT PRIMARY KEY,
            ticket_code VARCHAR(50) NOT NULL,
            customer_id INT NULL,
            customer_name VARCHAR(255) NULL,
            subject VARCHAR(255) NOT NULL,
            category VARCHAR(100) NOT NULL,
            message TEXT NOT NULL,
            status VARCHAR(40) NOT NULL DEFAULT 'Open',
            last_reply TEXT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");

    try {
        $cols = $pdo->query("SHOW COLUMNS FROM support_tickets")->fetchAll(PDO::FETCH_COLUMN);
        if (!in_array('ticket_code', $cols)) $pdo->exec("ALTER TABLE support_tickets ADD COLUMN ticket_code VARCHAR(50) NULL");
        if (!in_array('customer_name', $cols)) $pdo->exec("ALTER TABLE support_tickets ADD COLUMN customer_name VARCHAR(255) NULL");
        if (!in_array('message', $cols)) $pdo->exec("ALTER TABLE support_tickets ADD COLUMN message TEXT NULL");
        if (!in_array('last_reply', $cols)) $pdo->exec("ALTER TABLE support_tickets ADD COLUMN last_reply TEXT NULL");
    } catch (Throwable $e) {}

    if ($action === 'dashboard') {
        $customerId = (int)($_GET['customer_id'] ?? 0);
        $customerCode = trim($_GET['customer_code'] ?? '');
        $customerName = trim($_GET['customer_name'] ?? '');

        $cases = [];
        try {
            if ($customerId > 0) {
                $st = $pdo->prepare("SELECT * FROM cases WHERE customer_id = ? ORDER BY id DESC");
                $st->execute([$customerId]);
                $cases = $st->fetchAll(PDO::FETCH_ASSOC);
            }
        } catch (Throwable $e) {}

        $docs = [];
        try {
            if (!empty($customerCode) || !empty($customerName)) {
                $st = $pdo->prepare("SELECT * FROM documents WHERE customer_code = ? OR customer_name = ? ORDER BY id DESC");
                $st->execute([$customerCode, $customerName]);
                $docs = $st->fetchAll(PDO::FETCH_ASSOC);
            }
        } catch (Throwable $e) {}

        $invoices = [];
        try {
            if ($customerId > 0 || !empty($customerName)) {
                $st = $pdo->prepare("SELECT * FROM invoices WHERE customer_id = ? OR customer_name = ? ORDER BY id DESC");
                $st->execute([$customerId, $customerName]);
                $invoices = $st->fetchAll(PDO::FETCH_ASSOC);
            }
        } catch (Throwable $e) {}

        $tickets = [];
        try {
            if ($customerId > 0 || !empty($customerName)) {
                $st = $pdo->prepare("SELECT * FROM support_tickets WHERE customer_id = ? OR customer_name = ? ORDER BY id DESC");
                $st->execute([$customerId, $customerName]);
                $tickets = $st->fetchAll(PDO::FETCH_ASSOC);
            }
        } catch (Throwable $e) {}

        echo json_encode([
            'status' => true,
            'cases' => $cases,
            'documents' => $docs,
            'invoices' => $invoices,
            'tickets' => $tickets
        ]);
        exit;
    }

    if ($action === 'create_ticket') {
        $customerId = !empty($inputData['customer_id']) ? (int)$inputData['customer_id'] : null;
        $customerName = trim($inputData['customer_name'] ?? 'Customer');
        $subject = trim($inputData['subject'] ?? '');
        $category = trim($inputData['category'] ?? 'General');
        $message = trim($inputData['message'] ?? '');

        if (empty($subject) || empty($message)) {
            throw new Exception('Subject and message are required.');
        }

        $code = 'TCK-' . rand(1000, 9999);
        $reply = 'Ticket assigned to your Relationship Manager.';
        $stmt = $pdo->prepare("
            INSERT INTO support_tickets (ticket_code, customer_id, customer_name, subject, category, message, status, last_reply)
            VALUES (?, ?, ?, ?, ?, ?, 'Open', ?)
        ");
        $stmt->execute([$code, $customerId, $customerName, $subject, $category, $message, $reply]);

        echo json_encode([
            'status' => true,
            'message' => "Support ticket {$code} created.",
            'data' => [
                'id' => $code,
                'subject' => $subject,
                'category' => $category,
                'date' => date('d M Y'),
                'status' => 'Open',
                'statusColor' => '#00BAF2',
                'lastReply' => $reply
            ]
        ]);
        exit;
    }

    echo json_encode(['status' => false, 'message' => 'Invalid action.']);
} catch (Throwable $e) {
    http_response_code(400);
    echo json_encode(['status' => false, 'message' => $e->getMessage()]);
}
