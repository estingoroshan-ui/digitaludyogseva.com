<?php
// REST API: Leads Resource for React Frontend
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/../../db.php';

$method = $_SERVER['REQUEST_METHOD'];

try {
    // Ensure optional CRM columns exist safely
    try {
        $cols = $pdo->query("SHOW COLUMNS FROM leads")->fetchAll(PDO::FETCH_COLUMN);
        if (!in_array('business_name', $cols)) $pdo->exec("ALTER TABLE leads ADD COLUMN business_name VARCHAR(255) NULL");
        if (!in_array('scheme', $cols)) $pdo->exec("ALTER TABLE leads ADD COLUMN scheme VARCHAR(120) NULL");
        if (!in_array('next_followup_date', $cols)) $pdo->exec("ALTER TABLE leads ADD COLUMN next_followup_date DATE NULL");
        if (!in_array('followup_note', $cols)) $pdo->exec("ALTER TABLE leads ADD COLUMN followup_note VARCHAR(255) NULL");
        if (!in_array('assigned_to', $cols)) $pdo->exec("ALTER TABLE leads ADD COLUMN assigned_to VARCHAR(120) NULL");
    } catch (Throwable $e) {}

    if ($method === 'GET') {
        $stmt = $pdo->query("
            SELECT l.id, l.lead_code, l.name, l.mobile AS phone, l.mobile, l.email,
                   l.business_name, l.scheme, l.next_followup_date, l.followup_note, l.assigned_to,
                   COALESCE(l.lead_value, l.estimated_value, 0) AS value, 
                   COALESCE(ls.status_name, 'New') AS stage,
                   COALESCE(l.source_detail, 'Website') AS source,
                   l.created_at AS date
            FROM leads l
            LEFT JOIN lead_statuses ls ON l.status_id = ls.id
            ORDER BY l.id DESC LIMIT 200
        ");
        $leads = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode(["status" => "success", "data" => $leads]);
        exit;
    }

    if ($method === 'POST') {
        $input = json_decode(file_get_contents('php://input'), true);
        $phone = $input['phone'] ?? ($input['mobile'] ?? '');
        if (!$input || empty($input['name']) || empty($phone)) {
            http_response_code(400);
            echo json_encode(["status" => "error", "message" => "Name and phone are required"]);
            exit;
        }

        $leadCode = 'LEAD-' . date('Ymd') . '-' . rand(1000, 9999);
        $stmt = $pdo->prepare("
            INSERT INTO leads (lead_code, name, business_name, mobile, email, lead_value, scheme, assigned_to, source_detail, status_id, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, NOW(), NOW())
        ");
        $stmt->execute([
            $leadCode,
            trim($input['name']),
            $input['business_name'] ?? null,
            trim($phone),
            $input['email'] ?? null,
            (float)($input['lead_value'] ?? $input['value'] ?? $input['loan_amount'] ?? 0),
            $input['scheme'] ?? null,
            $input['assigned_to'] ?? null,
            $input['source_detail'] ?? $input['source'] ?? 'Admin CRM Form'
        ]);

        $newId = $pdo->lastInsertId();
        echo json_encode(["status" => "success", "message" => "Lead created successfully", "lead_id" => $newId]);
        exit;
    }

    if ($method === 'PUT') {
        $input = json_decode(file_get_contents('php://input'), true);
        if (!$input || empty($input['id'])) {
            http_response_code(400);
            echo json_encode(["status" => "error", "message" => "Lead ID required"]);
            exit;
        }

        $updates = [];
        $params = [];

        if (isset($input['name'])) { $updates[] = "name = ?"; $params[] = trim($input['name']); }
        if (isset($input['business_name'])) { $updates[] = "business_name = ?"; $params[] = trim($input['business_name']); }
        if (isset($input['mobile']) || isset($input['phone'])) { $updates[] = "mobile = ?"; $params[] = trim($input['mobile'] ?? $input['phone']); }
        if (isset($input['email'])) { $updates[] = "email = ?"; $params[] = trim($input['email']); }
        if (isset($input['value']) || isset($input['loan_amount'])) { $updates[] = "lead_value = ?"; $params[] = (float)($input['value'] ?? $input['loan_amount']); }
        if (isset($input['scheme'])) { $updates[] = "scheme = ?"; $params[] = trim($input['scheme']); }
        if (isset($input['assigned_to'])) { $updates[] = "assigned_to = ?"; $params[] = trim($input['assigned_to']); }
        if (isset($input['next_followup_date'])) { $updates[] = "next_followup_date = ?"; $params[] = $input['next_followup_date'] ?: null; }
        if (isset($input['followup_note'])) { $updates[] = "followup_note = ?"; $params[] = trim($input['followup_note']); }

        if (isset($input['stage'])) {
            $st = $pdo->prepare("SELECT id FROM lead_statuses WHERE status_name = ? LIMIT 1");
            $st->execute([$input['stage']]);
            $statusId = $st->fetchColumn();
            if ($statusId) {
                $updates[] = "status_id = ?";
                $params[] = $statusId;
            }
        }

        if (!empty($updates)) {
            $updates[] = "updated_at = NOW()";
            $params[] = $input['id'];
            $sql = "UPDATE leads SET " . implode(', ', $updates) . " WHERE id = ?";
            $up = $pdo->prepare($sql);
            $up->execute($params);
        }

        echo json_encode(["status" => "success", "message" => "Lead updated successfully"]);
        exit;
    }

    http_response_code(405);
    echo json_encode(["status" => "error", "message" => "Method not allowed"]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}
?>
