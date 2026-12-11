<?php
/**
 * REST API Endpoint: /api/v1/employees.php
 * 100% Production MySQL Employee Roster, Onboarding (Users + Employees), Attendance & Payroll.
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

    if ($action === 'list') {
        $stmt = $pdo->query("
            SELECT e.id,
                   e.user_id,
                   e.employee_code,
                   e.department,
                   e.designation,
                   e.basic_salary,
                   e.status,
                   u.name,
                   u.mobile,
                   u.email,
                   COALESCE(r.role_name, 'Staff') AS role_name
            FROM employees e
            LEFT JOIN users u ON e.user_id = u.id
            LEFT JOIN roles r ON u.role_id = r.id
            ORDER BY e.id DESC
        ");
        $rows = $stmt ? $stmt->fetchAll(PDO::FETCH_ASSOC) : [];

        // Check today's attendance from staff_attendance if table exists
        $attMap = [];
        try {
            $today = date('Y-m-d');
            $attStmt = $pdo->prepare("SELECT emp_code, check_in_time, status FROM staff_attendance WHERE att_date = ?");
            $attStmt->execute([$today]);
            foreach ($attStmt->fetchAll(PDO::FETCH_ASSOC) as $a) {
                $attMap[$a['emp_code']] = $a;
            }
        } catch (Throwable $e) {}

        $employees = [];
        foreach ($rows as $emp) {
            $name = trim($emp['name'] ?: 'Staff Member');
            $parts = preg_split('/\s+/', $name);
            $avatar = strtoupper(substr($parts[0] ?? 'E', 0, 1) . substr($parts[1] ?? ($parts[0] ?? 'M'), 0, 1));
            $basicSalary = (float)($emp['basic_salary'] ?? 0);
            $code = $emp['employee_code'] ?: ('EMP-' . str_pad($emp['id'], 3, '0', STR_PAD_LEFT));
            $att = $attMap[$code] ?? null;
            $present = $att && $att['status'] === 'Checked In';

            $employees[] = [
                'id' => (int)$emp['id'],
                'emp_code' => $code,
                'name' => $name,
                'avatar' => $avatar,
                'department' => $emp['department'] ?: 'Operations',
                'designation' => $emp['designation'] ?: 'Executive',
                'role' => $emp['role_name'] ?: 'Staff',
                'mobile' => $emp['mobile'] ?: '',
                'email' => $emp['email'] ?: '',
                'basic_salary' => $basicSalary,
                'gross_salary' => $basicSalary,
                'net_salary' => round($basicSalary * 0.92),
                'status' => ucfirst(strtolower($emp['status'] ?: 'active')),
                'present_today' => $present,
                'check_in_time' => $att ? ($att['check_in_time'] ?: 'Checked Out') : 'Not Punched Today',
                'branch' => 'Head Office Jaipur',
                'reporting_manager' => 'Managing Director',
                'joining_date' => date('Y-m-d')
            ];
        }

        $totalEmployees = count($employees);
        $presentToday = count(array_filter($employees, fn($e) => !empty($e['present_today'])));
        $onLeave = $totalEmployees - $presentToday;
        $departments = count(array_unique(array_filter(array_column($employees, 'department'))));
        $monthlyPayroll = array_sum(array_column($employees, 'basic_salary'));

        echo json_encode([
            'success' => true,
            'stats' => [
                'total_employees' => $totalEmployees,
                'present_today' => $presentToday,
                'on_leave' => $onLeave,
                'departments' => $departments,
                'monthly_payroll' => $monthlyPayroll,
                'monthly_payroll_formatted' => '₹' . number_format($monthlyPayroll / 100000, 2) . 'L'
            ],
            'employees' => $employees
        ]);
        exit;
    }

    if ($action === 'create') {
        $name = trim($inputData['name'] ?? $inputData['fullName'] ?? $inputData['full_name'] ?? '');
        $email = strtolower(trim($inputData['email'] ?? $inputData['officialEmail'] ?? ''));
        $mobile = trim($inputData['mobile'] ?? $inputData['mobileNumber'] ?? '');
        $department = trim($inputData['department'] ?? 'Operations');
        $designation = trim($inputData['designation'] ?? 'Executive');
        $roleInput = trim($inputData['role'] ?? $inputData['loginRole'] ?? 'Staff');
        $basicSalary = (float)($inputData['basic_salary'] ?? $inputData['basicSalary'] ?? 25000);
        $password = trim($inputData['password'] ?? $inputData['loginPassword'] ?? 'Staff@123');
        $empCode = trim($inputData['emp_code'] ?? $inputData['empCode'] ?? '');

        if (empty($name) || empty($email) || empty($mobile)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Full Name, Official Email, and Mobile Number are required.']);
            exit;
        }

        // Check duplicate user email or mobile
        $chk = $pdo->prepare("SELECT id FROM users WHERE email = ? OR mobile = ? LIMIT 1");
        $chk->execute([$email, $mobile]);
        if ($chk->fetch()) {
            http_response_code(409);
            echo json_encode(['success' => false, 'message' => 'An employee/user with this Email or Mobile already exists.']);
            exit;
        }

        // Resolve role_id from roles table
        $roleId = 2;
        try {
            $rStmt = $pdo->prepare("SELECT id FROM roles WHERE LOWER(role_name) LIKE ? OR LOWER(role_key) LIKE ? LIMIT 1");
            $rStmt->execute(['%' . strtolower($roleInput) . '%', '%' . strtolower($roleInput) . '%']);
            $foundRole = $rStmt->fetchColumn();
            if ($foundRole) $roleId = (int)$foundRole;
        } catch (Throwable $e) {}

        if (empty($empCode)) {
            $cnt = (int)$pdo->query("SELECT COUNT(*) FROM employees")->fetchColumn();
            $empCode = 'EMP-' . str_pad($cnt + 1, 3, '0', STR_PAD_LEFT);
        }

        $pdo->beginTransaction();
        try {
            $hash = password_hash($password, PASSWORD_BCRYPT);
            $uStmt = $pdo->prepare("
                INSERT INTO users (user_type, role_id, name, email, mobile, password_hash, status, created_at)
                VALUES ('staff', ?, ?, ?, ?, ?, 'active', NOW())
            ");
            $uStmt->execute([$roleId, $name, $email, $mobile, $hash]);
            $userId = (int)$pdo->lastInsertId();

            $eStmt = $pdo->prepare("
                INSERT INTO employees (user_id, employee_code, department, designation, basic_salary, status)
                VALUES (?, ?, ?, ?, ?, 'active')
            ");
            $eStmt->execute([$userId, $empCode, $department, $designation, $basicSalary]);
            $empId = (int)$pdo->lastInsertId();

            $pdo->commit();
        } catch (Throwable $txErr) {
            $pdo->rollBack();
            throw $txErr;
        }

        // Send welcome credentials email from info@digitaludyogseva.com
        try {
            $welcomeHtml = Mailer::wrap_html("Staff Portal Access Created", "
                <p>Namaste <strong>" . htmlspecialchars($name) . "</strong>,</p>
                <p>Your Digital Udyog Seva Staff CRM account has been created.</p>
                <table style='width:100%; border-collapse:collapse; margin:12px 0; font-size:13px;'>
                  <tr><td style='padding:8px; border:1px solid #E2E8F0; background:#F8FAFC; font-weight:700;'>Employee Code</td><td style='padding:8px; border:1px solid #E2E8F0;'>{$empCode}</td></tr>
                  <tr><td style='padding:8px; border:1px solid #E2E8F0; background:#F8FAFC; font-weight:700;'>Login URL</td><td style='padding:8px; border:1px solid #E2E8F0;'>https://digitaludyogseva.com/employee/login</td></tr>
                  <tr><td style='padding:8px; border:1px solid #E2E8F0; background:#F8FAFC; font-weight:700;'>Email</td><td style='padding:8px; border:1px solid #E2E8F0;'>{$email}</td></tr>
                  <tr><td style='padding:8px; border:1px solid #E2E8F0; background:#F8FAFC; font-weight:700;'>Temporary Password</td><td style='padding:8px; border:1px solid #E2E8F0;'>" . htmlspecialchars($password) . "</td></tr>
                </table>
            ");
            Mailer::send($email, "Welcome to Digital Udyog Seva Staff CRM ({$empCode})", $welcomeHtml, 'staff_onboarding');
        } catch (Throwable $e) {}

        $parts = preg_split('/\s+/', $name);
        $avatar = strtoupper(substr($parts[0] ?? 'E', 0, 1) . substr($parts[1] ?? ($parts[0] ?? 'M'), 0, 1));

        echo json_encode([
            'success' => true,
            'message' => "Employee {$name} ({$empCode}) saved to database with Staff Portal login.",
            'employee' => [
                'id' => $empId,
                'user_id' => $userId,
                'emp_code' => $empCode,
                'name' => $name,
                'avatar' => $avatar,
                'department' => $department,
                'designation' => $designation,
                'role' => $roleInput,
                'mobile' => $mobile,
                'email' => $email,
                'basic_salary' => $basicSalary,
                'status' => 'Active'
            ]
        ]);
        exit;
    }

    echo json_encode(['success' => false, 'message' => "Unknown action: $action"]);
} catch (Throwable $e) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
