<?php
header("Content-Type: application/json");
require_once "config.php";

$input = json_decode(file_get_contents("php://input"), true);
$chapter_id = $input['chapter_id'] ?? '';

if (empty($chapter_id)) {
    echo json_encode(["success" => false, "message" => "chapter_id required"]);
    exit;
}

$stmt = $conn->prepare(
    "SELECT title, content FROM chapters WHERE id=?"
);
$stmt->bind_param("i", $chapter_id);
$stmt->execute();
$result = $stmt->get_result();

if ($row = $result->fetch_assoc()) {
    echo json_encode(["success" => true, "chapter" => $row]);
} else {
    echo json_encode(["success" => false, "message" => "Chapter not found"]);
}
