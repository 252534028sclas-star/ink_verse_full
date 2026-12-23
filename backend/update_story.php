<?php

header("Content-Type: application/json");
require_once "config.php";

// Read JSON input
$data = json_decode(file_get_contents("php://input"), true);

$story_id = $data['story_id'] ?? '';
$title = $data['title'] ?? '';
$description = $data['description'] ?? '';
$content = $data['content'] ?? '';
$status = $data['status'] ?? 'published';

if (empty($story_id)) {
    echo json_encode([
        "success" => false,
        "message" => "Missing story_id"
    ]);
    exit;
}

// Build dynamic UPDATE query based on what fields are provided
$updates = [];
$params = [];
$types = '';

if (!empty($title)) {
    $updates[] = "title = ?";
    $params[] = $title;
    $types .= 's';
}

if (!empty($description)) {
    $updates[] = "description = ?";
    $params[] = $description;
    $types .= 's';
}

if (!empty($content)) {
    $updates[] = "content = ?";
    $params[] = $content;
    $types .= 's';
}

// Always update status and timestamp
$updates[] = "status = ?";
$updates[] = "updated_at = NOW()";
$params[] = $status;
$types .= 's';

// Add story_id for WHERE clause
$params[] = $story_id;
$types .= 'i';

$updateQuery = "UPDATE stories SET " . implode(", ", $updates) . " WHERE id = ?";

$stmt = $conn->prepare($updateQuery);
if (!$stmt) {
    echo json_encode([
        "success" => false,
        "message" => "Prepare failed: " . $conn->error
    ]);
    exit;
}

$stmt->bind_param($types, ...$params);

if ($stmt->execute()) {
    echo json_encode([
        "success" => true,
        "message" => "Story updated successfully"
    ]);
} else {
    echo json_encode([
        "success" => false,
        "message" => "Failed to update story: " . $stmt->error
    ]);
}

$stmt->close();
$conn->close();
