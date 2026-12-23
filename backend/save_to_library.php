<?php
header("Content-Type: application/json");
require_once "config.php";

$data = json_decode(file_get_contents("php://input"), true);

$user_id = $data["user_id"] ?? "";
$story_id = $data["story_id"] ?? "";
$status = $data["status"] ?? "saved";

if (empty($user_id) || empty($story_id)) {
    echo json_encode(["success" => false, "message" => "Missing user_id or story_id"]);
    exit;
}

// Avoid duplicates (user saving same story twice)
$conn->query("DELETE FROM library WHERE user_id=$user_id AND story_id=$story_id");

$stmt = $conn->prepare("INSERT INTO library (user_id, story_id, status) VALUES (?, ?, ?)");
$stmt->bind_param("iis", $user_id, $story_id, $status);
$stmt->execute();

echo json_encode([
    "success" => true,
    "message" => "Story added to library",
    "status" => $status
]);
