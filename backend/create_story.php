<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
require_once "config.php";

$data = json_decode(file_get_contents("php://input"), true);

$user_id = $data['user_id'] ?? '';
$title = trim($data['title'] ?? '');
$description = trim($data['description'] ?? '');
$content = $data['content'] ?? '';
$genre_ids = $data['genre_ids'] ?? [];
$status = in_array($data['status'] ?? '', ['draft','published']) ? $data['status'] : 'draft';

if (empty($user_id) || empty($title) || empty($content)) {
    echo json_encode(["success" => false, "message" => "user_id, title and content are required"]);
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

// Handle cover image upload
$cover_image_path = null;
if (isset($_FILES['cover_image']) && $_FILES['cover_image']['error'] === UPLOAD_ERR_OK) {
    $targetDir = "uploads/covers/";
    if (!is_dir($targetDir)) {
        mkdir($targetDir, 0755, true);
    }
    $imageName = time() . "_" . basename($_FILES["cover_image"]["name"]);
    $targetFile = $targetDir . $imageName;

    if (move_uploaded_file($_FILES["cover_image"]["tmp_name"], $targetFile)) {
        $cover_image_path = $targetFile;
    }
}

// Prepare and execute insert with author and genre
$stmt = $conn->prepare(
    "INSERT INTO stories (user_id, title, description, content, cover_image, author, genre, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())"
);
$stmt->bind_param("issssss", $user_id, $title, $description, $content, $cover_image_path, $author, $genre, $status);

if ($stmt->execute()) {
    $story_id = $conn->insert_id;
    
    // Save genre associations if provided
    if (!empty($genre_ids) && is_array($genre_ids)) {
        $genreStmt = $conn->prepare("INSERT IGNORE INTO story_genres (story_id, genre_id) VALUES (?, ?)");
        foreach ($genre_ids as $gid) {
            $gid = (int)$gid;
            if ($gid <= 0) continue;
            $genreStmt->bind_param('ii', $story_id, $gid);
            $genreStmt->execute();
        }
        $genreStmt->close();
    }
    
    echo json_encode([
        "success" => true,
        "message" => "Story created",
        "story_id" => $story_id
    ]);
} else {
    echo json_encode([
        "success" => false,
        "message" => "Database error: " . $stmt->error
    ]);
}

$stmt->close();
$conn->close();
