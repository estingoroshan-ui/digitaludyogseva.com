<?php
/**
 * REST API Endpoint: /api/v1/custom_views.php
 * Manages Custom Statuses and Saved Custom Filters per CRM module (leads, customers, projects).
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
        CREATE TABLE IF NOT EXISTS crm_custom_statuses (
            id INT AUTO_INCREMENT PRIMARY KEY,
            module VARCHAR(50) NOT NULL,
            status_name VARCHAR(100) NOT NULL,
            color_hex VARCHAR(20) NOT NULL DEFAULT '#00BAF2',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS crm_custom_filters (
            id INT AUTO_INCREMENT PRIMARY KEY,
            module VARCHAR(50) NOT NULL,
            filter_name VARCHAR(120) NOT NULL,
            filter_json TEXT NOT NULL,
            created_by VARCHAR(100) NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");

    if ($action === 'list') {
        $module = trim($_GET['module'] ?? 'leads');

        $stStmt = $pdo->prepare("SELECT id, module, status_name, color_hex FROM crm_custom_statuses WHERE module = ? ORDER BY id ASC");
        $stStmt->execute([$module]);
        $statuses = $stStmt->fetchAll(PDO::FETCH_ASSOC);

        $fltStmt = $pdo->prepare("SELECT id, module, filter_name, filter_json, created_at FROM crm_custom_filters WHERE module = ? ORDER BY id DESC");
        $fltStmt->execute([$module]);
        $filters = $fltStmt->fetchAll(PDO::FETCH_ASSOC);

        foreach ($filters as &$f) {
            $decoded = json_decode($f['filter_json'], true);
            $f['criteria'] = is_array($decoded) ? $decoded : [];
        }

        echo json_encode([
            'status' => true,
            'statuses' => $statuses,
            'filters' => $filters
        ]);
        exit;
    }

    if ($action === 'create_status') {
        $module = trim($inputData['module'] ?? 'leads');
        $name = trim($inputData['status_name'] ?? '');
        $color = trim($inputData['color_hex'] ?? '#00BAF2');

        if (empty($name)) {
            throw new Exception('Status name is required.');
        }

        $stmt = $pdo->prepare("INSERT INTO crm_custom_statuses (module, status_name, color_hex) VALUES (?, ?, ?)");
        $stmt->execute([$module, $name, $color]);
        $newId = (int)$pdo->lastInsertId();

        // Also sync into lead_statuses table if module is leads
        if ($module === 'leads') {
            try {
                $chk = $pdo->prepare("SELECT id FROM lead_statuses WHERE status_name = ? LIMIT 1");
                $chk->execute([$name]);
                if (!$chk->fetchColumn()) {
                    $ins = $pdo->prepare("INSERT INTO lead_statuses (status_name, color_code) VALUES (?, ?)");
                    $ins->execute([$name, $color]);
                }
            } catch (Throwable $e) {}
        }

        echo json_encode([
            'status' => true,
            'message' => "Custom status '{$name}' saved.",
            'data' => ['id' => $newId, 'module' => $module, 'status_name' => $name, 'color_hex' => $color]
        ]);
        exit;
    }

    if ($action === 'create_filter') {
        $module = trim($inputData['module'] ?? 'leads');
        $filterName = trim($inputData['filter_name'] ?? '');
        $criteria = $inputData['criteria'] ?? [];

        if (empty($filterName)) {
            throw new Exception('Filter name is required.');
        }

        $json = json_encode($criteria);
        $createdBy = trim($inputData['created_by'] ?? 'Admin');

        $stmt = $pdo->prepare("INSERT INTO crm_custom_filters (module, filter_name, filter_json, created_by) VALUES (?, ?, ?, ?)");
        $stmt->execute([$module, $filterName, $json, $createdBy]);
        $newId = (int)$pdo->lastInsertId();

        echo json_encode([
            'status' => true,
            'message' => "Custom filter '{$filterName}' saved.",
            'data' => ['id' => $newId, 'module' => $module, 'filter_name' => $filterName, 'criteria' => $criteria]
        ]);
        exit;
    }

    if ($action === 'delete_filter') {
        $id = (int)($inputData['id'] ?? 0);
        if ($id > 0) {
            $stmt = $pdo->prepare("DELETE FROM crm_custom_filters WHERE id = ?");
            $stmt->execute([$id]);
        }
        echo json_encode(['status' => true, 'message' => 'Filter deleted.']);
        exit;
    }

    if ($action === 'delete_status') {
        $id = (int)($inputData['id'] ?? 0);
        if ($id > 0) {
            $stmt = $pdo->prepare("DELETE FROM crm_custom_statuses WHERE id = ?");
            $stmt->execute([$id]);
        }
        echo json_encode(['status' => true, 'message' => 'Status deleted.']);
        exit;
    }

    echo json_encode(['status' => false, 'message' => 'Invalid action.']);
} catch (Throwable $e) {
    http_response_code(400);
    echo json_encode(['status' => false, 'message' => $e->getMessage()]);
}
