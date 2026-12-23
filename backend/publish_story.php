<?php
header("Content-Type: application/json");
require_once "config.php";

$data = json_decode(file_get_contents("php://input"), true);

$story_id = $data['story_id'] ?? '';

if (empty($story_id)) {
    echo json_encode(["success" => false, "message" => "story_id is required"]);
    exit;
}

$sql = "UPDATE stories SET status = 'published' WHERE id = ?";
$stmt = $conn->prepare($sql);
$stmt->bind_param("i", $story_id);

if ($stmt->execute()) {
    echo json_encode(["success" => true, "message" => "Story published"]);
} else {
    echo json_encode(["success" => false, "message" => "Failed to publish"]);
}
