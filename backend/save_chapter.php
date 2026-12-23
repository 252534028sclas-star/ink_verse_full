<?php

header("Content-Type: application/json");
require_once "config.php";

// Read JSON input
$data = json_decode(file_get_contents("php://input"), true);

$story_id = $data['story_id'] ?? '';
$chapter_number = $data['chapter_number'] ?? 1;
$title = $data['title'] ?? 'Chapter ' . $chapter_number;
$content = $data['content'] ?? '';

if (empty($story_id) || empty($content)) {
    echo json_encode([
        "success" => false,
        "message" => "Missing story_id or content"
    ]);
    exit;
}

// Check if chapter already exists for this story_id and chapter_number
$checkQuery = "SELECT id FROM chapters WHERE story_id = ? AND chapter_number = ?";
$checkStmt = $conn->prepare($checkQuery);
$checkStmt->bind_param("ii", $story_id, $chapter_number);
$checkStmt->execute();
$result = $checkStmt->get_result();
$chapterExists = $result->num_rows > 0;
$checkStmt->close();

if ($chapterExists) {
    // Update existing chapter
    $stmt = $conn->prepare(
        "UPDATE chapters SET title = ?, content = ?, updated_at = NOW() WHERE story_id = ? AND chapter_number = ?"
    );
    $stmt->bind_param("ssii", $title, $content, $story_id, $chapter_number);
} else {
    // Insert new chapter
    $stmt = $conn->prepare(
        "INSERT INTO chapters (story_id, chapter_number, title, content, created_at, updated_at)
         VALUES (?, ?, ?, ?, NOW(), NOW())"
    );
    $stmt->bind_param("iiss", $story_id, $chapter_number, $title, $content);
}

if ($stmt->execute()) {
    echo json_encode([
        "success" => true,
        "message" => $chapterExists ? "Chapter updated successfully" : "Chapter saved successfully"
    ]);
} else {
    echo json_encode([
        "success" => false,
        "message" => "Failed to save chapter: " . $stmt->error
    ]);
}

$stmt->close();
$conn->close();
