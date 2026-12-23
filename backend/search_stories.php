<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }

require_once "config.php";

$raw = file_get_contents('php://input');
$data = json_decode($raw, true);
$query = trim($data['query'] ?? '');

if ($query === '') {
    echo json_encode(["success" => false, "message" => "query is required", "results" => []]);
    exit;
}

// Use wildcard search on title and subtitle
$like = "%" . $conn->real_escape_string($query) . "%";

$sql = "SELECT id, title, subtitle FROM stories WHERE (title LIKE ? OR subtitle LIKE ?) AND status = 'published' LIMIT 50";
$stmt = $conn->prepare($sql);
$stmt->bind_param('ss', $like, $like);
$stmt->execute();
$res = $stmt->get_result();

$results = [];
while ($row = $res->fetch_assoc()) {
    $results[] = $row;
}

echo json_encode(["success" => true, "results" => $results]);

$stmt->close();
$conn->close();
