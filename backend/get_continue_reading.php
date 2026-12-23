<?php
header("Content-Type: application/json");
require_once "config.php";

$user_id = $_GET['user_id'] ?? '';

if (empty($user_id)) {
    echo json_encode(["success" => false, "message" => "user_id required"]);
    exit;
}

$sql = "
SELECT
    s.id AS story_id,
    s.title,
    s.author,
    s.cover_image
FROM library l
JOIN stories s ON l.story_id = s.id
WHERE l.user_id = ?
AND l.status = 'current'
ORDER BY s.created_at DESC
";

$stmt = $conn->prepare($sql);
$stmt->bind_param("i", $user_id);
$stmt->execute();
$result = $stmt->get_result();

$data = [];
while ($row = $result->fetch_assoc()) {
    $data[] = $row;
}

echo json_encode([
    "success" => true,
    "continue_reading" => $data
]);
