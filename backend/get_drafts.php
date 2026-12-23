<?php
header("Content-Type: application/json");
require_once "config.php";

$input = json_decode(file_get_contents("php://input"), true);
$user_id = $input['user_id'] ?? '';

if (empty($user_id)) {
    echo json_encode(["success" => false, "message" => "user_id is required"]);
    exit;
}

$sql = "SELECT id, title, description, content, cover_image, author, created_at 
        FROM stories 
        WHERE user_id = ? AND status = 'draft'
        ORDER BY updated_at DESC";

$stmt = $conn->prepare($sql);
$stmt->bind_param("i", $user_id);
$stmt->execute();
$result = $stmt->get_result();

$drafts = [];

while ($row = $result->fetch_assoc()) {
    $drafts[] = $row;
}

echo json_encode([
    "success" => true,
    "drafts" => $drafts
]);
