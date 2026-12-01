<?php
/**
 * REST API Endpoint: /api/v1/roles.php
 * Handles Roles & Permissions Matrix (List, Create Role, Save Role Permissions)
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
        throw new Exception('Database connection not established.');
    }

    // -------------------------------------------------------------
    // ACTION: LIST ROLES, PERMISSIONS & ROLE_PERMISSIONS
    // -------------------------------------------------------------
    if ($action === 'list') {
        $roles = $pdo->query("SELECT id, role_key, role_name, description FROM roles ORDER BY id ASC")->fetchAll(PDO::FETCH_ASSOC);
        $permissions = $pdo->query("SELECT id, permission_key, module_name, description FROM permissions ORDER BY id ASC")->fetchAll(PDO::FETCH_ASSOC);
        $rpRows = $pdo->query("
            SELECT rp.role_id, p.permission_key
            FROM role_permissions rp
            JOIN permissions p ON rp.permission_id = p.id
        ")->fetchAll(PDO::FETCH_ASSOC);

        $rolePermMap = [];
        foreach ($rpRows as $row) {
            $rid = (int)$row['role_id'];
            if (!isset($rolePermMap[$rid])) $rolePermMap[$rid] = [];
            $rolePermMap[$rid][] = $row['permission_key'];
        }

        foreach ($roles as &$r) {
            $rid = (int)$r['id'];
            $r['id'] = $rid;
            $r['permissions'] = $rolePermMap[$rid] ?? [];
        }

        echo json_encode([
            'success' => true,
            'roles' => $roles,
            'permissions' => $permissions
        ]);
        exit;
    }

    // -------------------------------------------------------------
    // ACTION: SAVE PERMISSIONS FOR A ROLE
    // -------------------------------------------------------------
    if ($action === 'save_permissions') {
        $roleId = (int)($inputData['role_id'] ?? 0);
        $permKeys = $inputData['permissions'] ?? [];

        if ($roleId <= 0 || !is_array($permKeys)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Invalid role_id or permissions list.']);
            exit;
        }

        $pdo->beginTransaction();
        try {
            // Clear existing permissions for this role
            $pdo->prepare("DELETE FROM role_permissions WHERE role_id = ?")->execute([$roleId]);

            if (!empty($permKeys)) {
                $placeholders = implode(',', array_fill(0, count($permKeys), '?'));
                $stmtFind = $pdo->prepare("SELECT id, permission_key FROM permissions WHERE permission_key IN ($placeholders)");
                $stmtFind->execute(array_values($permKeys));
                $foundPerms = $stmtFind->fetchAll(PDO::FETCH_ASSOC);

                $foundMap = [];
                foreach ($foundPerms as $fp) {
                    $foundMap[$fp['permission_key']] = (int)$fp['id'];
                }

                // Auto-insert any new permission keys that aren't in permissions table yet
                $stmtInsertPerm = $pdo->prepare("INSERT IGNORE INTO permissions (permission_key, module_name, description) VALUES (?, ?, ?)");
                foreach ($permKeys as $pk) {
                    if (!isset($foundMap[$pk])) {
                        $parts = explode('.', str_replace('_', '.', $pk));
                        $mod = ucfirst($parts[0] ?? 'General');
                        $stmtInsertPerm->execute([$pk, $mod, "Access: $pk"]);
                        $newPid = (int)$pdo->lastInsertId();
                        if ($newPid > 0) $foundMap[$pk] = $newPid;
                    }
                }

                $stmtInsertRP = $pdo->prepare("INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)");
                foreach ($foundMap as $pid) {
                    $stmtInsertRP->execute([$roleId, $pid]);
                }
            }

            $pdo->commit();
            echo json_encode([
                'success' => true,
                'message' => 'Role permissions updated successfully.',
                'role_id' => $roleId,
                'count' => count($permKeys)
            ]);
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
        exit;
    }

    // -------------------------------------------------------------
    // ACTION: CREATE NEW ROLE
    // -------------------------------------------------------------
    if ($action === 'create_role') {
        $roleName = trim($inputData['role_name'] ?? '');
        $description = trim($inputData['description'] ?? '');

        if (empty($roleName)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Role name is required.']);
            exit;
        }

        $roleKey = strtolower(preg_replace('/[^a-zA-Z0-9]+/', '_', $roleName));
        $roleKey = trim($roleKey, '_');

        $stmt = $pdo->prepare("INSERT INTO roles (role_key, role_name, description) VALUES (?, ?, ?)");
        $stmt->execute([$roleKey, $roleName, $description]);
        $newId = (int)$pdo->lastInsertId();

        echo json_encode([
            'success' => true,
            'message' => "Role '$roleName' created successfully.",
            'role' => [
                'id' => $newId,
                'role_key' => $roleKey,
                'role_name' => $roleName,
                'description' => $description,
                'permissions' => []
            ]
        ]);
        exit;
    }

    echo json_encode(['success' => false, 'message' => 'Unknown action.']);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Server Error: ' . $e->getMessage()]);
}
