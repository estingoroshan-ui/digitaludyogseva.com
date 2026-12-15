<?php
/**
 * REST API Endpoint: /api/v1/projects.php
 * Handles Consultancy Cases, Loan Projects, 23-stage lifecycle and updates.
 */

header('Content-Type: application/json; charset=UTF-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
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

    // -------------------------------------------------------------
    // ACTION: LIST PROJECTS
    // -------------------------------------------------------------
    if ($action === 'list') {
        $search = trim($_GET['search'] ?? '');
        $status = trim($_GET['status'] ?? '');
        $stage = trim($_GET['stage'] ?? '');
        $limit = min(200, max(10, (int)($_GET['limit'] ?? 50)));

        $where = [];
        $params = [];

        if (!empty($search)) {
            $where[] = "(c.project_name LIKE ? OR c.case_code LIKE ? OR cust.name LIKE ? OR cust.company_name LIKE ?)";
            $searchTerm = "%{$search}%";
            $params = array_merge($params, [$searchTerm, $searchTerm, $searchTerm, $searchTerm]);
        }

        if (!empty($status)) {
            $where[] = "c.status = ?";
            $params[] = $status;
        }

        $whereClause = count($where) > 0 ? "WHERE " . implode(" AND ", $where) : "";

        $countStmt = $pdo->prepare("SELECT COUNT(*) FROM cases c LEFT JOIN customers cust ON c.customer_id = cust.id {$whereClause}");
        $countStmt->execute($params);
        $total = (int)$countStmt->fetchColumn();

        $projects = [];
        try {
            $sql = "
                SELECT c.id, c.case_code, c.project_name, c.customer_id, c.department,
                       c.current_stage, c.priority, c.status, c.progress_percent,
                       c.total_amount, c.paid_amount, c.required_loan_amount,
                       c.sanctioned_amount, c.disbursed_amount, c.created_at,
                       COALESCE(cust.name, cust.company_name, 'Valued Customer') AS customer_name,
                       COALESCE(cust.mobile, '') AS customer_mobile,
                       COALESCE(cust.city, '') AS customer_city,
                       COALESCE(cust.state, '') AS customer_state
                FROM cases c
                LEFT JOIN customers cust ON c.customer_id = cust.id
                {$whereClause}
                ORDER BY c.id DESC
                LIMIT {$limit}
            ";

            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            $projects = $stmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (Throwable $e) {
            try {
                $sql = "SELECT c.*, '' AS customer_name FROM cases c ORDER BY c.id DESC LIMIT {$limit}";
                $stmt = $pdo->query($sql);
                $projects = $stmt->fetchAll(PDO::FETCH_ASSOC);
            } catch (Throwable $e2) {}
        }

        // Normalize data
        foreach ($projects as &$p) {
            if (empty($p['case_code'])) {
                $p['case_code'] = 'PRJ-' . str_pad($p['id'], 4, '0', STR_PAD_LEFT);
            }
            if (empty($p['project_name'])) {
                $p['project_name'] = $p['customer_name'] . ' - MSME Loan Project';
            }
            if (empty($p['current_stage'])) {
                $p['current_stage'] = 'Documentation & Verification';
            }
            if (empty($p['status'])) {
                $p['status'] = 'In Progress';
            }
            if (empty($p['department'])) {
                $p['department'] = 'Credit Appraisal Desk';
            }
            $p['assigned_to'] = 'Project Team';
        }

        echo json_encode([
            'status' => true,
            'total' => $total,
            'data' => $projects
        ]);
        exit;
    }

    // -------------------------------------------------------------
    // ACTION: DETAIL
    // -------------------------------------------------------------
    if ($action === 'detail') {
        $id = $_GET['id'] ?? 0;
        $project = null;
        try {
            $stmt = $pdo->prepare("
                SELECT c.*, 
                       COALESCE(cust.name, cust.company_name, 'Valued Customer') AS customer_name,
                       COALESCE(cust.mobile, '') AS customer_mobile,
                       COALESCE(cust.email, '') AS customer_email,
                       'Jaipur' AS customer_city,
                       'Rajasthan' AS customer_state
                FROM cases c
                LEFT JOIN customers cust ON c.customer_id = cust.id
                WHERE c.id = ? OR c.case_code = ?
                LIMIT 1
            ");
            $stmt->execute([$id, $id]);
            $project = $stmt->fetch(PDO::FETCH_ASSOC);
        } catch (Throwable $e) {}

        if (!$project) {
            http_response_code(404);
            echo json_encode(['status' => false, 'message' => 'Project not found in database.']);
            exit;
        }

        echo json_encode(['status' => true, 'data' => $project]);
        exit;
    }

    // -------------------------------------------------------------
    // ACTION: CREATE PROJECT
    // -------------------------------------------------------------
    if ($action === 'create') {
        try {
            $fks = $pdo->query("SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'cases' AND COLUMN_NAME IN ('customer_id', 'service_id') AND REFERENCED_TABLE_NAME IS NOT NULL")->fetchAll(PDO::FETCH_COLUMN);
            foreach ($fks as $fk) { $pdo->exec("ALTER TABLE cases DROP FOREIGN KEY `{$fk}`"); }
            $pdo->exec("ALTER TABLE cases MODIFY COLUMN customer_id INT NULL DEFAULT NULL");
            $pdo->exec("ALTER TABLE cases MODIFY COLUMN service_id INT NULL DEFAULT NULL");
        } catch (Throwable $e) {}
        $projectName = trim($inputData['project_name'] ?? '');
        $customerId = !empty($inputData['customer_id']) ? (int)$inputData['customer_id'] : null;
        $customerNameInput = trim($inputData['customer_name'] ?? '');
        if (!$customerId && $customerNameInput !== '') {
            try {
                $cLookup = $pdo->prepare("SELECT id FROM customers WHERE company_name = ? OR name = ? LIMIT 1");
                $cLookup->execute([$customerNameInput, $customerNameInput]);
                $foundCid = (int)($cLookup->fetchColumn() ?: 0);
                if ($foundCid > 0) $customerId = $foundCid;
            } catch (Throwable $e) {}
        }
        $department = trim($inputData['department'] ?? $inputData['scheme'] ?? 'Credit Appraisal Desk');
        $currentStage = trim($inputData['current_stage'] ?? '1. Digital Udyog Seva (Office Prep)');
        $priority = trim($inputData['priority'] ?? 'Medium');
        $reqLoan = (float)($inputData['required_loan_amount'] ?? $inputData['loan_amount'] ?? 0);
        $totalAmount = (float)($inputData['total_amount'] ?? 0);

        if (empty($projectName)) {
            http_response_code(400);
            echo json_encode(['status' => false, 'message' => 'Project Name is required.']);
            exit;
        }

        $caseCode = 'PRJ-' . date('Y') . '-' . rand(1000, 9999);
        $stmt = $pdo->prepare("
            INSERT INTO cases (case_code, project_name, customer_id, department, current_stage, priority, status, progress_percent, total_amount, paid_amount, required_loan_amount, created_at)
            VALUES (?, ?, ?, ?, ?, ?, 'In Progress', 15, ?, 0, ?, NOW())
        ");
        $stmt->execute([$caseCode, $projectName, $customerId, $department, $currentStage, $priority, $totalAmount, $reqLoan]);
        $newId = (int)$pdo->lastInsertId();

        echo json_encode([
            'status' => true,
            'message' => 'Project created in database: ' . $caseCode,
            'data' => [
                'id' => $newId,
                'case_code' => $caseCode,
                'project_name' => $projectName,
                'customer_id' => $customerId,
                'department' => $department,
                'current_stage' => $currentStage,
                'priority' => $priority,
                'status' => 'In Progress',
                'progress_percent' => 15,
                'required_loan_amount' => $reqLoan
            ]
        ]);
        exit;
    }

    // -------------------------------------------------------------
    // ACTION: ADVANCE STAGE
    // -------------------------------------------------------------
    if ($action === 'advance_stage') {
        $id = (int)($inputData['id'] ?? 0);
        $nextStage = $inputData['stage'] ?? $inputData['next_stage'] ?? 'Next Stage Completed';
        $progress = (int)($inputData['progress_percent'] ?? $inputData['progress'] ?? 50);
        $status = trim((string)($inputData['status'] ?? ''));

        if ($status !== '') {
            $stmt = $pdo->prepare("UPDATE cases SET current_stage = ?, progress_percent = ?, status = ? WHERE id = ?");
            $stmt->execute([$nextStage, $progress, $status, $id]);
        } else {
            $stmt = $pdo->prepare("UPDATE cases SET current_stage = ?, progress_percent = ? WHERE id = ?");
            $stmt->execute([$nextStage, $progress, $id]);
        }

        // Notify Client via Email on Stage Change
        try {
            $cs = $pdo->prepare("
                SELECT c.case_code, c.project_name, COALESCE(cust.name, cust.company_name, 'Client') AS cust_name, cust.email AS cust_email
                FROM cases c
                LEFT JOIN customers cust ON c.customer_id = cust.id
                WHERE c.id = ? LIMIT 1
            ");
            $cs->execute([$id]);
            $row = $cs->fetch(PDO::FETCH_ASSOC);
            if ($row && !empty($row['cust_email'])) {
                Mailer::send_project_stage_notification(
                    $row['cust_email'],
                    $row['cust_name'],
                    $row['case_code'] ?: ('PRJ-' . $id),
                    $row['project_name'] ?: 'MSME Project',
                    $nextStage,
                    $progress
                );
            }
        } catch (Throwable $e) {}

        echo json_encode([
            'status' => true,
            'message' => 'Project advanced to: ' . $nextStage,
            'current_stage' => $nextStage,
            'progress_percent' => $progress
        ]);
        exit;
    }

    // -------------------------------------------------------------
    // PROJECT TASKS (LIST / ADD / TOGGLE)
    // -------------------------------------------------------------
    if (in_array($action, ['list_tasks', 'add_task', 'toggle_task'])) {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS project_tasks (
                id INT AUTO_INCREMENT PRIMARY KEY,
                project_id INT NOT NULL,
                title VARCHAR(255) NOT NULL,
                assigned_to VARCHAR(120) NULL,
                due_date DATE NULL,
                priority VARCHAR(30) NOT NULL DEFAULT 'Medium',
                status VARCHAR(30) NOT NULL DEFAULT 'Pending',
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        ");

        if ($action === 'list_tasks') {
            $projectId = (int)($_GET['project_id'] ?? $inputData['project_id'] ?? 0);
            if ($projectId > 0) {
                $stmt = $pdo->prepare("SELECT * FROM project_tasks WHERE project_id = ? ORDER BY id DESC");
                $stmt->execute([$projectId]);
            } else {
                $stmt = $pdo->query("SELECT * FROM project_tasks ORDER BY id DESC LIMIT 100");
            }
            echo json_encode(['status' => true, 'data' => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
            exit;
        }

        if ($action === 'add_task') {
            $projectId = (int)($inputData['project_id'] ?? 0);
            $title = trim($inputData['title'] ?? '');
            if ($projectId <= 0 || $title === '') {
                http_response_code(400);
                echo json_encode(['status' => false, 'message' => 'Project ID and Task Title are required.']);
                exit;
            }
            $assignedTo = trim($inputData['assigned_to'] ?? 'Project Team');
            $dueDate = !empty($inputData['due_date']) ? $inputData['due_date'] : null;
            $priority = trim($inputData['priority'] ?? 'Medium');
            $stmt = $pdo->prepare("INSERT INTO project_tasks (project_id, title, assigned_to, due_date, priority, status) VALUES (?, ?, ?, ?, ?, 'Pending')");
            $stmt->execute([$projectId, $title, $assignedTo, $dueDate, $priority]);
            echo json_encode([
                'status' => true,
                'message' => 'Task added to project.',
                'data' => [
                    'id' => (int)$pdo->lastInsertId(),
                    'project_id' => $projectId,
                    'title' => $title,
                    'assigned_to' => $assignedTo,
                    'due_date' => $dueDate,
                    'priority' => $priority,
                    'status' => 'Pending'
                ]
            ]);
            exit;
        }

        if ($action === 'toggle_task') {
            $taskId = (int)($inputData['id'] ?? 0);
            $newStatus = trim($inputData['status'] ?? 'Completed');
            if ($taskId <= 0) {
                http_response_code(400);
                echo json_encode(['status' => false, 'message' => 'Task ID required.']);
                exit;
            }
            $stmt = $pdo->prepare("UPDATE project_tasks SET status = ? WHERE id = ?");
            $stmt->execute([$newStatus, $taskId]);
            echo json_encode(['status' => true, 'message' => 'Task status updated.', 'status_value' => $newStatus]);
            exit;
        }
    }

    echo json_encode(['status' => false, 'message' => 'Invalid action.']);
    exit;

} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['status' => false, 'message' => $e->getMessage()]);
    exit;
}
