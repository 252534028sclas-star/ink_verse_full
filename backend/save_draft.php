<?php
header("Content-Type: application/json");
require_once "config.php";

$data = json_decode(file_get_contents("php://input"), true);

$user_id = $data['user_id'] ?? '';
$title   = $data['title'] ?? 'Untitled Story';
$description = $data['description'] ?? '';
$content = $data['content'] ?? '';
$image_path = $data['image_path'] ?? null;
$genre_ids = $data['genre_ids'] ?? [];

if (empty($user_id) || empty($content)) {
    echo json_encode(["success" => false, "message" => "user_id and content are required"]);
    exit;
}

// Get author name from users table
$authorQuery = "SELECT username FROM users WHERE id = ?";
$authorStmt = $conn->prepare($authorQuery);
$authorStmt->bind_param("i", $user_id);
$authorStmt->execute();
$authorResult = $authorStmt->get_result();
$author = '';
if ($authorRow = $authorResult->fetch_assoc()) {
    $author = $authorRow['username'];
}
$authorStmt->close();

// Get genre name if genre_ids provided
$genre = '';
if (!empty($genre_ids) && is_array($genre_ids)) {
    $genreId = $genre_ids[0]; // Use first genre
    $genreQuery = "SELECT name FROM genres WHERE id = ?";
    $genreStmt = $conn->prepare($genreQuery);
    $genreStmt->bind_param("i", $genreId);
    $genreStmt->execute();
    $genreResult = $genreStmt->get_result();
    if ($genreRow = $genreResult->fetch_assoc()) {
        $genre = $genreRow['name'];
    }
    $genreStmt->close();
}

// Insert new draft using transaction
$conn->begin_transaction();

if ($image_path) {
    $sql = "INSERT INTO stories (user_id, title, description, content, status, cover_image, author, genre, created_at, updated_at) VALUES (?, ?, ?, ?, 'draft', ?, ?, ?, NOW(), NOW())";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("issssss", $user_id, $title, $description, $content, $image_path, $author, $genre);
} else {
    $sql = "INSERT INTO stories (user_id, title, description, content, status, author, genre, created_at, updated_at) VALUES (?, ?, ?, ?, 'draft', ?, ?, NOW(), NOW())";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param("isssss", $user_id, $title, $description, $content, $author, $genre);
}

if ($stmt->execute()) {
    $story_id = $stmt->insert_id;

    // Persist genre associations if provided
    $genre_ids = $data['genre_ids'] ?? [];
    if (!empty($genre_ids) && is_array($genre_ids)) {
        $ins = $conn->prepare("INSERT IGNORE INTO story_genres (story_id, genre_id) VALUES (?, ?)");
        foreach ($genre_ids as $gid) {
            $gid = (int)$gid;
            if ($gid <= 0) continue;
            $ins->bind_param('ii', $story_id, $gid);
            $ins->execute();
        }
        $ins->close();
    }

    $conn->commit();

    echo json_encode([
        "success" => true,
        "message" => "Draft saved",
        "draft_id" => $story_id
    ]);
} else {
    $conn->rollback();
    echo json_encode(["success" => false, "message" => "Failed to save draft"]);
}
