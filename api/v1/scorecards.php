<?php
/**
 * REST API Endpoint: /api/v1/scorecards.php
 * Persists Digital Udyog Seva Score Cards & Eligibility Assessments in MySQL.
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
        CREATE TABLE IF NOT EXISTS eligibility_scorecards (
            id INT AUTO_INCREMENT PRIMARY KEY,
            scorecard_code VARCHAR(50) NOT NULL UNIQUE,
            applicant_name VARCHAR(255) NOT NULL,
            mobile VARCHAR(40) NULL,
            email VARCHAR(255) NULL,
            firm_name VARCHAR(255) NULL,
            project_cost DECIMAL(14,2) NOT NULL DEFAULT 0.00,
            target_scheme VARCHAR(180) NULL,
            cibil_score VARCHAR(30) NULL,
            total_score INT NOT NULL DEFAULT 0,
            risk_band VARCHAR(150) NULL,
            payload_json LONGTEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");

    if ($action === 'list') {
        $stmt = $pdo->query("SELECT * FROM eligibility_scorecards ORDER BY id DESC LIMIT 100");
        $rows = $stmt ? $stmt->fetchAll(PDO::FETCH_ASSOC) : [];
        foreach ($rows as &$r) {
            $decoded = json_decode($r['payload_json'], true);
            $r['payload'] = is_array($decoded) ? $decoded : [];
        }
        echo json_encode(['status' => true, 'data' => $rows]);
        exit;
    }

    if ($action === 'save') {
        $name = trim($inputData['applicant_name'] ?? '');
        if (empty($name)) {
            throw new Exception('Applicant Name is required to save Score Card.');
        }
        $code = trim($inputData['scorecard_code'] ?? '') ?: ('SC-' . date('Y') . '-' . rand(1000, 9999));
        $mobile = trim($inputData['mobile'] ?? '');
        $email = trim($inputData['email'] ?? '');
        $firm = trim($inputData['firm_name'] ?? '');
        $cost = (float)($inputData['project_cost'] ?? 0);
        $scheme = trim($inputData['target_scheme'] ?? '');
        $cibil = trim((string)($inputData['cibil_score'] ?? ''));
        $score = (int)($inputData['total_score'] ?? 0);
        $risk = trim($inputData['risk_band'] ?? '');
        $payload = json_encode($inputData['payload'] ?? $inputData);

        $stmt = $pdo->prepare("
            INSERT INTO eligibility_scorecards (scorecard_code, applicant_name, mobile, email, firm_name, project_cost, target_scheme, cibil_score, total_score, risk_band, payload_json)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
              applicant_name = VALUES(applicant_name),
              mobile = VALUES(mobile),
              email = VALUES(email),
              firm_name = VALUES(firm_name),
              project_cost = VALUES(project_cost),
              target_scheme = VALUES(target_scheme),
              cibil_score = VALUES(cibil_score),
              total_score = VALUES(total_score),
              risk_band = VALUES(risk_band),
              payload_json = VALUES(payload_json)
        ");
        $stmt->execute([$code, $name, $mobile, $email, $firm, $cost, $scheme, $cibil, $score, $risk, $payload]);

        echo json_encode([
            'status' => true,
            'message' => "Score Card {$code} saved to database.",
            'scorecard_code' => $code
        ]);
        exit;
    }

    echo json_encode(['status' => false, 'message' => 'Invalid action.']);
} catch (Throwable $e) {
    http_response_code(400);
    echo json_encode(['status' => false, 'message' => $e->getMessage()]);
}
