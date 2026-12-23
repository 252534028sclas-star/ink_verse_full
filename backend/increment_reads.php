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

// Increment reads atomically
$stmt = $conn->prepare("UPDATE stories SET reads = reads + 1 WHERE id = ?");
$stmt->bind_param('i', $story_id);
if (!$stmt->execute()) {
    echo json_encode(["success" => false, "message" => "Failed to increment reads"]);
    exit;
}

// Return new reads count
$stmt2 = $conn->prepare("SELECT reads FROM stories WHERE id = ? LIMIT 1");
$stmt2->bind_param('i', $story_id);
$stmt2->execute();
$res = $stmt2->get_result();
$row = $res->fetch_assoc();

echo json_encode(["success" => true, "story_id" => $story_id, "reads" => (int)$row['reads']]);

$stmt->close();
$stmt2->close();
$conn->close();
