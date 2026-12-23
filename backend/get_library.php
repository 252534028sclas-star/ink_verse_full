<?php
header("Content-Type: application/json");
require_once "config.php";

$data = json_decode(file_get_contents("php://input"), true);

$user_id = $data["user_id"] ?? "";
$status = $data["status"] ?? "saved";

if (empty($user_id)) {
    echo json_encode(["success" => false, "message" => "Missing user_id"]);
    exit;
}

$sql = "
SELECT library.id AS library_id, stories.id AS story_id,
       stories.title, stories.subtitle, stories.cover_image,
       stories.status AS story_status, stories.created_at
FROM library
JOIN stories ON library.story_id = stories.id
WHERE library.user_id = ? AND library.status = ?
ORDER BY library.created_at DESC
";

$stmt = $conn->prepare($sql);
$stmt->bind_param("is", $user_id, $status);
$stmt->execute();
$result = $stmt->get_result();

$items = [];

while ($row = $result->fetch_assoc()) {
    $items[] = $row;
}

echo json_encode([
    "success" => true,
    "status" => $status,
    "items" => $items
]);
