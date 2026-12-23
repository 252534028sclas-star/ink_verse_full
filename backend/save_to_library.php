<?php
// save_to_library.php - Parameterized prepared statements + strict input validation + ownership check

header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);
if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid JSON input']);
    exit;
}

$user_id = filter_var($data['user_id'] ?? null, FILTER_VALIDATE_INT);
$story_id = filter_var($data['story_id'] ?? null, FILTER_VALIDATE_INT);
$rawStatus = strtolower(trim((string)($data['status'] ?? 'saved')));
$allowedStatuses = ['saved', 'current', 'completed'];
$status = in_array($rawStatus, $allowedStatuses, true) ? $rawStatus : null;

if (!$user_id || $user_id <= 0 || !$story_id || $story_id <= 0) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Valid integer user_id and story_id are required']);
    exit;
}

if ($status === null) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid library status']);
    exit;
}

inkverse_start_secure_session();
if (isset($_SESSION['user_id']) && (int)$_SESSION['user_id'] !== $user_id) {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Forbidden: cannot modify another user library']);
    exit;
}

$conn->begin_transaction();
try {
    $delStmt = $conn->prepare('DELETE FROM library WHERE user_id = ? AND story_id = ?');
    $delStmt->bind_param('ii', $user_id, $story_id);
    $delStmt->execute();
    $delStmt->close();

    $insStmt = $conn->prepare('INSERT INTO library (user_id, story_id, status) VALUES (?, ?, ?)');
    $insStmt->bind_param('iis', $user_id, $story_id, $status);
    $insStmt->execute();
    $insStmt->close();

    $conn->commit();
    echo json_encode([
        'success' => true,
        'message' => 'Story added to library',
        'status' => $status,
    ]);
} catch (Throwable $e) {
    $conn->rollback();
    error_log('save_to_library.php error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Failed to update library']);
}

$conn->close();
