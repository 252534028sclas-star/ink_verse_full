<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
require_once "config.php";

$input = json_decode(file_get_contents("php://input"), true);

$user_id = intval($input['user_id'] ?? 0);

if (empty($user_id)) {
    echo json_encode([
        "success" => false,
        "message" => "User ID is required"
    ]);
    exit;
}


// Fetch user's published stories with author username
$stmt = $conn->prepare("
    SELECT 
        s.id, 
        s.title, 
        s.description, 
        s.cover_image, 
        s.status,
        s.created_at,
        u.username AS author
    FROM stories s
    JOIN users u ON u.id = s.user_id
    WHERE s.user_id = ? AND s.status = 'published'
    ORDER BY s.created_at DESC
");

if (!$stmt) {
    echo json_encode([
        "success" => false,
        "message" => "Database error: " . $conn->error
    ]);
    exit;
}

$stmt->bind_param("i", $user_id);
$stmt->execute();
$result = $stmt->get_result();

$stories = [];
while ($row = $result->fetch_assoc()) {
    $story = [
        "id" => $row['id'],
        "title" => $row['title'],
        "description" => $row['description'],
        "cover_image_url" => !empty($row['cover_image']) 
            ? "https://routing-plenty-washroom.ngrok-free.dev/inkverse/uploads/" . $row['cover_image']
            : "",
        "created_at" => $row['created_at'],
        "status" => $row['status'],
        "author" => $row['author'],
        "reads" => 0,
        "likes" => 0
    ];
    $stories[] = $story;
}

$stmt->close();

echo json_encode([
    "success" => true,
    "stories" => $stories,
    "count" => count($stories)
]);
