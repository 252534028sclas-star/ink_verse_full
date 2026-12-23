<?php
// signup.php - Hardened registration storing only password_hash(PASSWORD_DEFAULT)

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
$email = strtolower(trim((string)($data['email'] ?? '')));
$password = (string)($data['password'] ?? '');

if ($username === '' || $email === '' || $password === '') {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Missing fields']);
    exit;
}

if (strlen($username) < 2 || strlen($username) > 100) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Username must be between 2 and 100 characters']);
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Invalid email format']);
    exit;
}

if (strlen($password) < 6) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Password must be at least 6 characters']);
    exit;
}

$check = $conn->prepare('SELECT id FROM users WHERE email = ? OR username = ? LIMIT 1');
if (!$check) {
    error_log('signup.php check prepare failed: ' . $conn->error);
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Registration service error']);
    exit;
}
$check->bind_param('ss', $email, $username);
$check->execute();
$check->store_result();

if ($check->num_rows > 0) {
    $check->close();
    http_response_code(409);
    echo json_encode(['status' => 'error', 'message' => 'Email or username already exists']);
    exit;
}
$check->close();

$passwordHash = password_hash($password, PASSWORD_DEFAULT);

$stmt = $conn->prepare('INSERT INTO users (username, email, password) VALUES (?, ?, ?)');
if (!$stmt) {
    error_log('signup.php insert prepare failed: ' . $conn->error);
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Registration service error']);
    exit;
}
$stmt->bind_param('sss', $username, $email, $passwordHash);

if ($stmt->execute()) {
    $user_id = (int)$conn->insert_id;
    inkverse_start_secure_session();
    if (session_status() === PHP_SESSION_ACTIVE) {
        session_regenerate_id(true);
        $_SESSION['user_id'] = $user_id;
        $_SESSION['username'] = $username;
        $_SESSION['created_at'] = time();
        $_SESSION['last_activity'] = time();
    }

    http_response_code(201);
    echo json_encode([
        'status' => 'success',
        'message' => 'Signup successful',
        'user_id' => $user_id,
        'username' => $username,
    ]);
} else {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Registration failed']);
}

$stmt->close();
$conn->close();
