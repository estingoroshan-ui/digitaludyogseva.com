<?php
/**
 * REST API Endpoint: /api/v1/customers.php
 * Handles Customer Management, Profiles, 360-degree Dossiers and CRUD operations.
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

    // Ensure optional profile columns exist safely
    try {
        $cols = $pdo->query("SHOW COLUMNS FROM customers")->fetchAll(PDO::FETCH_COLUMN);
        if (!in_array('city', $cols)) $pdo->exec("ALTER TABLE customers ADD COLUMN city VARCHAR(100) NULL");
        if (!in_array('business_type', $cols)) $pdo->exec("ALTER TABLE customers ADD COLUMN business_type VARCHAR(100) NULL");
        if (!in_array('gstin', $cols)) $pdo->exec("ALTER TABLE customers ADD COLUMN gstin VARCHAR(32) NULL");
    } catch (Throwable $e) {}

    // -------------------------------------------------------------
    // ACTION: LIST CUSTOMERS
    // -------------------------------------------------------------
    if ($action === 'list') {
        $search = trim($_GET['search'] ?? '');
        $state = trim($_GET['state'] ?? '');
        $status = trim($_GET['status'] ?? '');
        $page = max(1, (int)($_GET['page'] ?? 1));
        $limit = min(200, max(10, (int)($_GET['limit'] ?? 50)));
        $offset = ($page - 1) * $limit;

        $where = [];
        $params = [];

        if (!empty($search)) {
            $where[] = "(c.name LIKE ? OR c.company_name LIKE ? OR c.mobile LIKE ? OR c.email LIKE ? OR c.customer_code LIKE ?)";
            $searchTerm = "%{$search}%";
            $params = array_merge($params, [$searchTerm, $searchTerm, $searchTerm, $searchTerm, $searchTerm]);
        }

        if (!empty($state)) {
            $where[] = "c.state = ?";
            $params[] = $state;
        }

        $whereClause = count($where) > 0 ? "WHERE " . implode(" AND ", $where) : "";

        // Total count
        $countStmt = $pdo->prepare("SELECT COUNT(*) FROM customers c {$whereClause}");
        $countStmt->execute($params);
        $total = (int)$countStmt->fetchColumn();

        // Query customers with linked cases count and total billed
        // Query customers safely (live schema has id, user_id, customer_code, name, company_name, mobile, email, state, created_at)
        $customers = [];
        try {
            $sql = "
                SELECT c.id,
                       c.user_id,
                       COALESCE(c.customer_code, '') AS customer_code,
                       COALESCE(c.name, 'Valued Customer') AS name,
                       COALESCE(c.company_name, c.name) AS company_name,
                       COALESCE(c.mobile, '') AS mobile,
                       COALESCE(c.email, '') AS email,
                       COALESCE(c.city, '') AS city,
                       COALESCE(c.state, 'Rajasthan') AS state,
                       COALESCE(c.business_type, '') AS business_type,
                       COALESCE(c.gstin, '') AS gstin,
                       COALESCE(c.created_at, NOW()) AS created_at
                FROM customers c
                {$whereClause}
                ORDER BY c.id DESC
                LIMIT {$limit} OFFSET {$offset}
            ";
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            $customers = $stmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (Throwable $e) {
            throw $e;
        }

        // Normalize data fields
        foreach ($customers as &$cust) {
            // Standardize customer code
            if (empty($cust['customer_code'])) {
                $cust['customer_code'] = 'CUST-' . str_pad($cust['id'], 4, '0', STR_PAD_LEFT);
            }
            // Standardize display name
            if (empty($cust['company_name'])) {
                $cust['company_name'] = $cust['name'];
            }
            // Standardize constitution
            if (empty($cust['business_type'])) {
                if (stripos($cust['company_name'], 'Pvt Ltd') !== false || stripos($cust['company_name'], 'Private Limited') !== false) {
                    $cust['business_type'] = 'Private Limited';
                } elseif (stripos($cust['company_name'], 'LLP') !== false) {
                    $cust['business_type'] = 'LLP';
                } elseif (stripos($cust['company_name'], 'Industries') !== false || stripos($cust['company_name'], 'Enterprises') !== false) {
                    $cust['business_type'] = 'Partnership / MSME';
                } else {
                    $cust['business_type'] = 'Proprietorship';
                }
            }
            // Standardize state & city
            $cust['state'] = trim($cust['state'] ?? '') ?: 'Rajasthan';
            $cust['city'] = trim($cust['city'] ?? '') ?: (trim($cust['district'] ?? '') ?: 'Jaipur');
            $cust['kyc_status'] = 'Verified';
            $cust['assigned_rm'] = $cust['assigned_rm'] ?? '';
        }

        echo json_encode([
            'status' => true,
            'total' => $total,
            'page' => $page,
            'limit' => $limit,
            'data' => $customers
        ]);
        exit;
    }

    // -------------------------------------------------------------
    // ACTION: DETAIL (CUSTOMER 360-DEGREE DOSSIER)
    // -------------------------------------------------------------
    if ($action === 'detail') {
        $id = $_GET['id'] ?? 0;
        
        $stmt = $pdo->prepare("SELECT * FROM customers WHERE id = ? OR customer_code = ? LIMIT 1");
        $stmt->execute([$id, $id]);
        $customer = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$customer) {
            http_response_code(404);
            echo json_encode(['status' => false, 'message' => 'Customer not found in database.']);
            exit;
        }

        // Fetch linked projects
        $projects = [];
        try {
            $projectsStmt = $pdo->prepare("
                SELECT id, case_code, project_name, department, current_stage, 
                       status, progress_percent, total_amount, paid_amount, required_loan_amount
                FROM cases WHERE customer_id = ? ORDER BY id DESC
            ");
            $projectsStmt->execute([$customer['id']]);
            $projects = $projectsStmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (Throwable $e) {}

        // Fetch linked invoices from DB
        $invoices = [];
        try {
            $invStmt = $pdo->prepare("SELECT id, invoice_no, DATE_FORMAT(created_at, '%Y-%m-%d') AS date, total_amount AS amount, status, service_name AS service FROM invoices WHERE customer_id = ? OR customer_name = ? OR customer_name = ? ORDER BY id DESC");
            $invStmt->execute([$customer['id'], $customer['name'] ?? '', $customer['company_name'] ?? '']);
            $invoices = $invStmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (Throwable $e) {}

        $totalBilled = 0.0;
        $received = 0.0;
        foreach ($invoices as $inv) {
            $amt = (float)($inv['amount'] ?? 0);
            $totalBilled += $amt;
            if (strtolower($inv['status'] ?? '') === 'paid') {
                $received += $amt;
            }
        }

        $financialSummary = [
            'total_billed' => $totalBilled,
            'received' => $received,
            'outstanding' => max(0, $totalBilled - $received),
            'total_refunds' => 0,
            'active_projects' => count($projects),
            'completed_projects' => 0
        ];

        $recentActivity = [];

        echo json_encode([
            'status' => true,
            'data' => [
                'customer' => $customer,
                'financial_summary' => $financialSummary,
                'projects' => $projects,
                'invoices' => $invoices,
                'recent_activity' => $recentActivity
            ]
        ]);
        exit;
    }

    // -------------------------------------------------------------
    // ACTION: CREATE CUSTOMER (Creates linked users row to satisfy FK customers_ibfk_1)
    // -------------------------------------------------------------
    if ($action === 'create') {
        $name = trim($inputData['name'] ?? '');
        $companyName = trim($inputData['company_name'] ?? '');
        $mobile = trim($inputData['mobile'] ?? '');
        $email = strtolower(trim($inputData['email'] ?? ''));
        $state = trim($inputData['state'] ?? 'Rajasthan');
        $city = trim($inputData['city'] ?? 'Jaipur');
        $gstin = trim($inputData['gstin'] ?? '');
        $businessType = trim($inputData['business_type'] ?? 'Proprietorship');

        if (empty($name) || empty($companyName) || empty($mobile)) {
            http_response_code(400);
            echo json_encode(['status' => false, 'message' => 'Contact Name, Business/Firm Name, and Mobile Number are required.']);
            exit;
        }

        $safeDigits = preg_replace('/\D/', '', $mobile);
        $userEmail = !empty($email) ? $email : ('cust_' . ($safeDigits ?: time()) . '@digitaludyogseva.com');

        $pdo->beginTransaction();
        try {
            // 1. Resolve or create user in `users` table (required by FK customers_ibfk_1)
            $uChk = $pdo->prepare("SELECT id FROM users WHERE email = ? OR mobile = ? LIMIT 1");
            $uChk->execute([$userEmail, $mobile]);
            $userId = (int)($uChk->fetchColumn() ?: 0);

            if ($userId <= 0) {
                // Resolve valid customer role_id from roles table (NULL if none exists to satisfy users_ibfk_1)
                $custRoleId = null;
                try {
                    $rStmt = $pdo->query("SELECT id FROM roles WHERE LOWER(role_key) IN ('customer','client') OR LOWER(role_name) LIKE '%customer%' LIMIT 1");
                    $foundR = $rStmt ? $rStmt->fetchColumn() : false;
                    if ($foundR) $custRoleId = (int)$foundR;
                } catch (Throwable $e) {}

                $tempPass = 'Client@123';
                $hash = password_hash($tempPass, PASSWORD_BCRYPT);
                $uIns = $pdo->prepare("
                    INSERT INTO users (user_type, role_id, name, email, mobile, password_hash, status, created_at)
                    VALUES ('customer', ?, ?, ?, ?, ?, 'active', NOW())
                ");
                $uIns->execute([$custRoleId, $name, $userEmail, $mobile, $hash]);
                $userId = (int)$pdo->lastInsertId();
            }

            $code = 'CUST-' . date('Y') . '-' . rand(10000, 99999);

            // 2. Insert into `customers` with valid `user_id`
            $stmt = $pdo->prepare("
                INSERT INTO customers (user_id, customer_code, name, company_name, mobile, email, city, state, business_type, gstin, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
            ");
            $stmt->execute([$userId, $code, $name, $companyName, $mobile, $userEmail, $city, $state, $businessType, $gstin]);
            $newId = (int)$pdo->lastInsertId();

            $pdo->commit();
        } catch (Throwable $txErr) {
            $pdo->rollBack();
            throw $txErr;
        }

        echo json_encode([
            'status' => true,
            'message' => 'Customer registered successfully in database.',
            'data' => [
                'id' => $newId,
                'user_id' => $userId,
                'customer_code' => $code,
                'name' => $name,
                'company_name' => $companyName,
                'mobile' => $mobile,
                'email' => $userEmail,
                'state' => $state,
                'city' => $city,
                'business_type' => $businessType,
                'gstin' => $gstin
            ]
        ]);
        exit;
    }

    // -------------------------------------------------------------
    // ACTION: UPDATE CUSTOMER
    // -------------------------------------------------------------
    if ($action === 'update') {
        $id = (int)($inputData['id'] ?? $_GET['id'] ?? 0);
        if ($id <= 0) {
            http_response_code(400);
            echo json_encode(['status' => false, 'message' => 'Customer ID is required.']);
            exit;
        }
        $fields = [];
        $params = [];
        foreach (['name', 'company_name', 'mobile', 'email', 'city', 'state', 'business_type', 'gstin'] as $col) {
            if (isset($inputData[$col])) {
                $fields[] = "{$col} = ?";
                $params[] = trim((string)$inputData[$col]);
            }
        }
        if (!empty($fields)) {
            $params[] = $id;
            $uStmt = $pdo->prepare("UPDATE customers SET " . implode(', ', $fields) . " WHERE id = ?");
            $uStmt->execute($params);
        }
        echo json_encode(['status' => true, 'message' => 'Customer profile updated in database.']);
        exit;
    }

    // Default response
    echo json_encode(['status' => false, 'message' => 'Invalid action.']);
    exit;

} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['status' => false, 'message' => $e->getMessage()]);
    exit;
}
