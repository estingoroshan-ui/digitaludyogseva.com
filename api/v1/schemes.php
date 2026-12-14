<?php
/**
 * REST API Endpoint: /api/v1/schemes.php
 * Manages Government Loan & Subsidy Schemes Catalog in MySQL.
 */

header('Content-Type: application/json; charset=UTF-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, OPTIONS');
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
        CREATE TABLE IF NOT EXISTS loan_schemes (
            id INT AUTO_INCREMENT PRIMARY KEY,
            scheme_code VARCHAR(50) NOT NULL UNIQUE,
            name VARCHAR(255) NOT NULL,
            ministry VARCHAR(255) NULL,
            type VARCHAR(100) NULL,
            subsidy_percent VARCHAR(80) NULL,
            max_project_cost VARCHAR(80) NULL,
            own_contribution VARCHAR(80) NULL,
            target_sector VARCHAR(120) NULL,
            eligibility_criteria TEXT NULL,
            status VARCHAR(30) NOT NULL DEFAULT 'Active',
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");

    try {
        $cols = $pdo->query("SHOW COLUMNS FROM loan_schemes")->fetchAll(PDO::FETCH_COLUMN);
        if (!in_array('scheme_code', $cols)) $pdo->exec("ALTER TABLE loan_schemes ADD COLUMN scheme_code VARCHAR(50) NULL");
        if (!in_array('name', $cols)) $pdo->exec("ALTER TABLE loan_schemes ADD COLUMN name VARCHAR(255) NULL");
        if (!in_array('ministry', $cols)) $pdo->exec("ALTER TABLE loan_schemes ADD COLUMN ministry VARCHAR(255) NULL");
        if (!in_array('type', $cols)) $pdo->exec("ALTER TABLE loan_schemes ADD COLUMN type VARCHAR(100) NULL");
        if (!in_array('subsidy_percent', $cols)) $pdo->exec("ALTER TABLE loan_schemes ADD COLUMN subsidy_percent VARCHAR(80) NULL");
        if (!in_array('max_project_cost', $cols)) $pdo->exec("ALTER TABLE loan_schemes ADD COLUMN max_project_cost VARCHAR(80) NULL");
        if (!in_array('own_contribution', $cols)) $pdo->exec("ALTER TABLE loan_schemes ADD COLUMN own_contribution VARCHAR(80) NULL");
        if (!in_array('target_sector', $cols)) $pdo->exec("ALTER TABLE loan_schemes ADD COLUMN target_sector VARCHAR(120) NULL");
        if (!in_array('eligibility_criteria', $cols)) $pdo->exec("ALTER TABLE loan_schemes ADD COLUMN eligibility_criteria TEXT NULL");
    } catch (Throwable $e) {}

    if ($action === 'list') {
        $stmt = $pdo->query("SELECT * FROM loan_schemes ORDER BY id ASC");
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode(['status' => true, 'data' => $rows]);
        exit;
    }

    if ($action === 'create') {
        $name = trim($input['name'] ?? '');
        if ($name === '') {
            http_response_code(400);
            echo json_encode(['status' => false, 'message' => 'Scheme name is required.']);
            exit;
        }
        $code = trim($input['scheme_code'] ?? '') ?: ('SCH-' . strtoupper(substr(preg_replace('/[^A-Za-z0-9]/', '', $name), 0, 4)) . '-' . rand(100, 999));
        $stmt = $pdo->prepare("
            INSERT INTO loan_schemes (scheme_code, name, ministry, type, subsidy_percent, max_project_cost, own_contribution, target_sector, eligibility_criteria, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $code,
            $name,
            trim($input['ministry'] ?? 'Ministry of MSME'),
            trim($input['type'] ?? 'Capital Subsidy'),
            trim($input['subsidy_percent'] ?? $input['subsidy'] ?? '25%'),
            trim($input['max_project_cost'] ?? $input['maxLoan'] ?? '₹50 Lakhs'),
            trim($input['own_contribution'] ?? $input['ownContribution'] ?? '10%'),
            trim($input['target_sector'] ?? $input['targetSector'] ?? 'Manufacturing & Services'),
            trim($input['eligibility_criteria'] ?? $input['eligibility'] ?? ''),
            trim($input['status'] ?? 'Active')
        ]);
        echo json_encode(['status' => true, 'message' => 'Scheme created in database.', 'id' => (int)$pdo->lastInsertId()]);
        exit;
    }

    if ($action === 'update') {
        $id = (int)($input['id'] ?? 0);
        if ($id <= 0) {
            http_response_code(400);
            echo json_encode(['status' => false, 'message' => 'Scheme ID required.']);
            exit;
        }
        $stmt = $pdo->prepare("
            UPDATE loan_schemes
            SET name = ?, ministry = ?, type = ?, subsidy_percent = ?, max_project_cost = ?, own_contribution = ?, target_sector = ?, eligibility_criteria = ?, status = ?
            WHERE id = ?
        ");
        $stmt->execute([
            trim($input['name'] ?? ''),
            trim($input['ministry'] ?? ''),
            trim($input['type'] ?? ''),
            trim($input['subsidy_percent'] ?? $input['subsidy'] ?? ''),
            trim($input['max_project_cost'] ?? $input['maxLoan'] ?? ''),
            trim($input['own_contribution'] ?? $input['ownContribution'] ?? ''),
            trim($input['target_sector'] ?? $input['targetSector'] ?? ''),
            trim($input['eligibility_criteria'] ?? $input['eligibility'] ?? ''),
            trim($input['status'] ?? 'Active'),
            $id
        ]);
        echo json_encode(['status' => true, 'message' => 'Scheme updated in database.']);
        exit;
    }

    echo json_encode(['status' => false, 'message' => 'Invalid action.']);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['status' => false, 'message' => $e->getMessage()]);
}
