<?php
header('Content-Type: application/json');
require_once 'config.php';

$data = json_decode(file_get_contents('php://input'), true);
if (!isset($data['story_id']) || !isset($data['user_id'])) {
    echo json_encode(['success' => false, 'message' => 'Missing parameters.']);
    exit;
}

$story_id = intval($data['story_id']);
$user_id = intval($data['user_id']);

// Check if the story belongs to the user
$stmt = $conn->prepare('SELECT id FROM stories WHERE id = ? AND user_id = ?');
$stmt->bind_param('ii', $story_id, $user_id);
$stmt->execute();
$stmt->store_result();
if ($stmt->num_rows === 0) {
    echo json_encode(['success' => false, 'message' => 'Story not found or not owned by user.']);
    $stmt->close();
    exit;
}
$stmt->close();

// Delete the story
$stmt = $conn->prepare('DELETE FROM stories WHERE id = ? AND user_id = ?');
$stmt->bind_param('ii', $story_id, $user_id);
if ($stmt->execute()) {
    echo json_encode(['success' => true, 'message' => 'Story deleted successfully.']);
} else {
    echo json_encode(['success' => false, 'message' => 'Failed to delete story.']);
}
$stmt->close();
$conn->close();
