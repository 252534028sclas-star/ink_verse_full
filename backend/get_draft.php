<?php
header("Content-Type: application/json");
require_once "config.php";

$input = json_decode(file_get_contents("php://input"), true);
$draft_id = $input['draft_id'] ?? '';

if (empty($draft_id)) {
    echo json_encode(["success" => false, "message" => "draft_id is required"]);
    exit;
}

$sql = "SELECT id, title, content, created_at
        FROM stories
        WHERE id = ? AND status = 'draft'";

$stmt = $conn->prepare($sql);
$stmt->bind_param("i", $draft_id);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows > 0) {
    $draft = $result->fetch_assoc();
    echo json_encode([
        "success" => true,
        "draft" => $draft
    ]);
} else {
    echo json_encode([
        "success" => false,
        "message" => "Draft not found"
    ]);
}

$stmt->close();
$conn->close();