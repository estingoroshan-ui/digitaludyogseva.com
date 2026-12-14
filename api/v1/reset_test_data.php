<?php
/**
 * REST API Endpoint: /api/v1/reset_test_data.php
 * Clears all test/dummy transactional CRM data for clean Production Go-Live.
 * Preserves users, roles, permissions, employees, schemes, services, and gateway settings.
 */

header('Content-Type: application/json; charset=UTF-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['status' => false, 'message' => 'POST method required.']);
    exit;
}

require_once __DIR__ . '/../../db.php';

try {
    if (!$pdo) {
        throw new Exception("Database connection not established.");
    }

    // Verify Admin Authorization via Bearer token (Header or JSON body)
    $rawBody = file_get_contents('php://input');
    $jsonBody = json_decode($rawBody, true) ?: [];
    $headers = function_exists('getallheaders') ? getallheaders() : [];
    $authHeader = $headers['Authorization'] ?? $headers['authorization'] ?? ($_SERVER['HTTP_AUTHORIZATION'] ?? ($_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? ''));
    $token = '';
    if (preg_match('/Bearer\s+(.*)$/i', $authHeader, $matches)) {
        $token = trim($matches[1]);
    }
    if (empty($token) && !empty($jsonBody['token'])) {
        $token = trim($jsonBody['token']);
    }

    $isAuthorized = false;
    if (!empty($token)) {
        try {
            $stmt = $pdo->prepare("
                SELECT u.id, u.user_type, u.role_id
                FROM sessions s
                JOIN users u ON s.user_id = u.id
                WHERE s.id = ?
                LIMIT 1
            ");
            $stmt->execute([$token]);
            $usr = $stmt->fetch(PDO::FETCH_ASSOC);
            if ($usr && (in_array($usr['user_type'], ['admin', 'super_admin']) || (int)$usr['role_id'] === 1)) {
                $isAuthorized = true;
            }
        } catch (Throwable $e) {}
    }

    if (!$isAuthorized) {
        http_response_code(401);
        echo json_encode(['status' => false, 'message' => 'Unauthorized: Super Admin login token required.']);
        exit;
    }

    $tablesToClear = [
        'lead_activities',
        'lead_followups',
        'leads',
        'documents',
        'payments',
        'invoices',
        'estimates',
        'cases',
        'customers',
        'eligibility_scorecards',
        'support_tickets'
    ];

    $pdo->exec("SET FOREIGN_KEY_CHECKS = 0");
    $cleared = [];
    foreach ($tablesToClear as $tbl) {
        try {
            $pdo->exec("DELETE FROM `{$tbl}`");
            $pdo->exec("ALTER TABLE `{$tbl}` AUTO_INCREMENT = 1");
            $cleared[] = $tbl;
        } catch (Throwable $e) {
            // Table may not exist in this schema version; skip cleanly
        }
    }
    $pdo->exec("SET FOREIGN_KEY_CHECKS = 1");

    echo json_encode([
        'status' => true,
        'message' => 'All test CRM data cleared. System is now at clean zero state for Production.',
        'cleared_tables' => $cleared
    ]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['status' => false, 'message' => $e->getMessage()]);
}
