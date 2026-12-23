<?php
// forgot_password.php - Secure tokenized password reset (15-min TTL, single-use, no email enumeration)

header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['status' => 'error', 'message' => 'Method not allowed']);
    exit;
}

$raw = file_get_contents('php://input');
$data = json_decode($raw, true);
if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Invalid JSON input']);
    exit;
}

$email = strtolower(trim((string)($data['email'] ?? '')));
$resetToken = trim((string)($data['reset_token'] ?? $data['token'] ?? ''));
$newPassword = (string)($data['newPassword'] ?? $data['new_password'] ?? '');

if ($resetToken === '' && $newPassword === '') {
    if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'Valid email address is required']);
        exit;
    }

    $genericMsg = 'If an account matches that email, a single-use reset token has been generated (valid for 15 minutes).';

    $sel = $conn->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
    if ($sel) {
        $sel->bind_param('s', $email);
        $sel->execute();
        $res = $sel->get_result();
        $user = $res ? $res->fetch_assoc() : null;
        $sel->close();

        if ($user) {
            $uid = (int)$user['id'];
            $del = $conn->prepare('DELETE FROM password_reset_tokens WHERE user_id = ?');
            if ($del) {
                $del->bind_param('i', $uid);
                $del->execute();
                $del->close();
            }

            $rawToken = bin2hex(random_bytes(32));
            $tokenHash = hash('sha256', $rawToken);
            $ins = $conn->prepare("INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 15 MINUTE))");
            if ($ins) {
                $ins->bind_param('is', $uid, $tokenHash);
                $ins->execute();
                $ins->close();
            }
        }
    }

    echo json_encode(['status' => 'success', 'message' => $genericMsg]);
    $conn->close();
    exit;
}

if ($resetToken === '') {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'A valid reset_token is required to reset the password']);
    $conn->close();
    exit;
}

if (strlen($newPassword) < 6) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'New password must be at least 6 characters']);
    $conn->close();
    exit;
}

$tokenHash = hash('sha256', $resetToken);
$stmt = $conn->prepare('SELECT id, user_id, used_at, (expires_at <= NOW()) AS is_expired FROM password_reset_tokens WHERE token_hash = ? LIMIT 1');
if (!$stmt) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Password reset service error']);
    $conn->close();
    exit;
}
$stmt->bind_param('s', $tokenHash);
$stmt->execute();
$res = $stmt->get_result();
$row = $res ? $res->fetch_assoc() : null;
$stmt->close();

if (!$row || !empty($row['used_at']) || !empty($row['is_expired'])) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Invalid, expired, or already used reset token']);
    $conn->close();
    exit;
}

$newHash = password_hash($newPassword, PASSWORD_DEFAULT);
$conn->begin_transaction();
try {
    $u1 = $conn->prepare('UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ?');
    $tokId = (int)$row['id'];
    $u1->bind_param('i', $tokId);
    $u1->execute();
    $u1->close();

    $u2 = $conn->prepare('UPDATE users SET password = ? WHERE id = ?');
    $uid = (int)$row['user_id'];
    $u2->bind_param('si', $newHash, $uid);
    $u2->execute();
    $u2->close();

    $conn->commit();
    echo json_encode(['status' => 'success', 'message' => 'Password updated successfully']);
} catch (Throwable $e) {
    $conn->rollback();
    error_log('forgot_password.php error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Unable to reset password']);
}

$conn->close();
