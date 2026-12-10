<?php
/**
 * REST API Endpoint: /api/v1/hrms_portal.php
 * Persists Staff Attendance Punch-In/Out and Leave Requests in MySQL.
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

$action = $_GET['action'] ?? ($_POST['action'] ?? 'my_status');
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
        CREATE TABLE IF NOT EXISTS staff_attendance (
            id INT AUTO_INCREMENT PRIMARY KEY,
            emp_code VARCHAR(50) NOT NULL,
            staff_name VARCHAR(150) NULL,
            att_date DATE NOT NULL,
            check_in_time VARCHAR(30) NULL,
            check_out_time VARCHAR(30) NULL,
            status VARCHAR(30) NOT NULL DEFAULT 'Checked In',
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY uniq_emp_date (emp_code, att_date)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS staff_leaves (
            id INT AUTO_INCREMENT PRIMARY KEY,
            leave_code VARCHAR(50) NOT NULL,
            emp_code VARCHAR(50) NOT NULL,
            staff_name VARCHAR(150) NULL,
            leave_type VARCHAR(60) NOT NULL,
            from_date DATE NOT NULL,
            to_date DATE NULL,
            reason TEXT NOT NULL,
            status VARCHAR(40) NOT NULL DEFAULT 'Pending Approval',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");

    if ($action === 'my_status') {
        $empCode = trim($_GET['emp_code'] ?? 'EMP-001');
        $today = date('Y-m-d');

        $attStmt = $pdo->prepare("SELECT * FROM staff_attendance WHERE emp_code = ? AND att_date = ? LIMIT 1");
        $attStmt->execute([$empCode, $today]);
        $todayAtt = $attStmt->fetch(PDO::FETCH_ASSOC);

        $lvStmt = $pdo->prepare("SELECT * FROM staff_leaves WHERE emp_code = ? ORDER BY id DESC LIMIT 20");
        $lvStmt->execute([$empCode]);
        $leaves = $lvStmt->fetchAll(PDO::FETCH_ASSOC);

        echo json_encode([
            'status' => true,
            'attendance' => $todayAtt ?: null,
            'leaves' => $leaves
        ]);
        exit;
    }

    if ($action === 'punch') {
        $empCode = trim($inputData['emp_code'] ?? 'EMP-001');
        $staffName = trim($inputData['staff_name'] ?? 'Staff');
        $punchType = trim($inputData['punch_type'] ?? 'in'); // 'in' or 'out'
        $today = date('Y-m-d');
        $nowTime = date('h:i A');

        if ($punchType === 'in') {
            $stmt = $pdo->prepare("
                INSERT INTO staff_attendance (emp_code, staff_name, att_date, check_in_time, status)
                VALUES (?, ?, ?, ?, 'Checked In')
                ON DUPLICATE KEY UPDATE check_in_time = COALESCE(check_in_time, VALUES(check_in_time)), status = 'Checked In'
            ");
            $stmt->execute([$empCode, $staffName, $today, $nowTime]);
        } else {
            $stmt = $pdo->prepare("
                INSERT INTO staff_attendance (emp_code, staff_name, att_date, check_out_time, status)
                VALUES (?, ?, ?, ?, 'Checked Out')
                ON DUPLICATE KEY UPDATE check_out_time = VALUES(check_out_time), status = 'Checked Out'
            ");
            $stmt->execute([$empCode, $staffName, $today, $nowTime]);
        }

        echo json_encode([
            'status' => true,
            'message' => $punchType === 'in' ? "Checked in at {$nowTime}" : "Checked out at {$nowTime}",
            'time' => $nowTime,
            'checked_in' => ($punchType === 'in')
        ]);
        exit;
    }

    if ($action === 'apply_leave') {
        $empCode = trim($inputData['emp_code'] ?? 'EMP-001');
        $staffName = trim($inputData['staff_name'] ?? 'Staff');
        $leaveType = trim($inputData['leave_type'] ?? 'Casual Leave');
        $fromDate = trim($inputData['from_date'] ?? '');
        $toDate = trim($inputData['to_date'] ?? $fromDate);
        $reason = trim($inputData['reason'] ?? '');

        if (empty($fromDate) || empty($reason)) {
            throw new Exception('From date and reason are required.');
        }

        $leaveCode = 'LV-' . date('Y') . '-' . rand(100, 999);
        $stmt = $pdo->prepare("
            INSERT INTO staff_leaves (leave_code, emp_code, staff_name, leave_type, from_date, to_date, reason, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending Approval')
        ");
        $stmt->execute([$leaveCode, $empCode, $staffName, $leaveType, $fromDate, $toDate ?: $fromDate, $reason]);

        echo json_encode([
            'status' => true,
            'message' => 'Leave request saved to database.',
            'data' => [
                'id' => (int)$pdo->lastInsertId(),
                'leave_code' => $leaveCode,
                'leave_type' => $leaveType,
                'from_date' => $fromDate,
                'to_date' => $toDate ?: $fromDate,
                'status' => 'Pending Approval'
            ]
        ]);
        exit;
    }

    echo json_encode(['status' => false, 'message' => 'Invalid action.']);
} catch (Throwable $e) {
    http_response_code(400);
    echo json_encode(['status' => false, 'message' => $e->getMessage()]);
}
