<?php
header("Content-Type: application/json");
require_once "config.php";


$input = json_decode(file_get_contents("php://input"), true);
$story_id = $input['story_id'] ?? '';

if (empty($story_id)) {
    echo json_encode(["success" => false, "message" => "story_id required"]);
    exit;
}

$stmt = $conn->prepare(
    "SELECT id, chapter_number, title 
     FROM chapters 
     WHERE story_id=? 
     ORDER BY chapter_number ASC"
);
$stmt->bind_param("i", $story_id);
$stmt->execute();
$result = $stmt->get_result();

$chapters = [];
while ($row = $result->fetch_assoc()) {
    $chapters[] = $row;
}

echo json_encode([
    "success" => true,
    "chapters" => $chapters
]);
