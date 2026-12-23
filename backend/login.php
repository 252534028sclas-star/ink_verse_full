<?php
// login.php - Hardened authentication using password_verify() with transparent legacy migration

header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['status' => 'error', 'message' => 'Method not allowed']);
    exit;
}

$raw = file_get_contents('php://input');
$data = json_decode($raw, true);

$username = trim((string)($data['username'] ?? ''));
$password = (string)($data['password'] ?? '');

if ($username === '' || $password === '') {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Missing fields']);
    exit;
}

$stmt = $conn->prepare('SELECT id, username, password FROM users WHERE username = ? OR email = ? LIMIT 1');
if (!$stmt) {
    error_log('login.php prepare failed: ' . $conn->error);
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Authentication service error']);
    exit;
}
$stmt->bind_param('ss', $username, $username);
$stmt->execute();
$result = $stmt->get_result();
$user = $result ? $result->fetch_assoc() : null;
$stmt->close();

$authenticated = false;
$needsRehash = false;

if ($user) {
    $stored = (string)$user['password'];
    $info = password_get_info($stored);

    if (!empty($info['algo'])) {
        $authenticated = password_verify($password, $stored);
        if ($authenticated && password_needs_rehash($stored, PASSWORD_DEFAULT)) {
            $needsRehash = true;
        }
    } else {
        if (hash_equals($stored, $password)) {
            $authenticated = true;
            $needsRehash = true;
        }
    }

    if ($authenticated && $needsRehash) {
        $newHash = password_hash($password, PASSWORD_DEFAULT);
        $upd = $conn->prepare('UPDATE users SET password = ? WHERE id = ?');
        if ($upd) {
            $uid = (int)$user['id'];
            $upd->bind_param('si', $newHash, $uid);
            $upd->execute();
            $upd->close();
        }
    }
}

if ($authenticated && $user) {
    inkverse_start_secure_session();
    if (session_status() === PHP_SESSION_ACTIVE) {
        session_regenerate_id(true);
        $_SESSION['user_id'] = (int)$user['id'];
        $_SESSION['username'] = $user['username'];
        $_SESSION['created_at'] = time();
        $_SESSION['last_activity'] = time();
    }

    echo json_encode([
        'status' => 'success',
        'message' => 'Login successful',
        'user_id' => (int)$user['id'],
        'username' => $user['username'],
    ]);
} else {
    http_response_code(401);
    echo json_encode([
        'status' => 'error',
        'message' => 'Invalid username or password',
    ]);
}

$conn->close();
