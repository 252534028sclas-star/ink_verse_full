<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }

require_once "config.php";

$raw = file_get_contents('php://input');
$data = json_decode($raw, true);
$story_id = (int)($data['story_id'] ?? $data['id'] ?? 0);

if ($story_id <= 0) {
    echo json_encode(["success" => false, "message" => "story_id is required"]);
    exit;
}

$sql = "SELECT s.id, s.title, s.subtitle, s.content, s.reads, s.likes, s.created_at, u.username AS author
        FROM stories s
        LEFT JOIN users u ON u.id = s.user_id
        WHERE s.id = ? LIMIT 1";

$stmt = $conn->prepare($sql);
$stmt->bind_param('i', $story_id);
$stmt->execute();
$res = $stmt->get_result();

if ($row = $res->fetch_assoc()) {
    echo json_encode(["success" => true, "story" => $row]);
} else {
    echo json_encode(["success" => false, "message" => "Story not found"]);
}

$stmt->close();
$conn->close();
