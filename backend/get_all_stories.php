<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }
require_once "config.php";

// Optional paging
$page = isset($_GET['page']) ? max(1, (int)$_GET['page']) : 1;
$perPage = isset($_GET['per_page']) ? min(100, (int)$_GET['per_page']) : 10;
$offset = ($page - 1) * $perPage;

// Return published stories with author username
$sql = "
 SELECT s.id, s.title, s.subtitle, s.status, s.reads, s.likes, s.created_at,
        u.username AS author
 FROM stories s
 JOIN users u ON u.id = s.user_id
 WHERE s.status = 'published'
 ORDER BY s.created_at DESC
 LIMIT $perPage OFFSET $offset
";

$result = $conn->query($sql);
$stories = [];
if ($result) {
    while ($row = $result->fetch_assoc()) {
        // Initialize genres array for this story; we'll populate below
        $row['genres'] = [];
        $stories[] = $row;
    }
}

// If genres table exists, fetch genres per story
if (!empty($stories)) {
    $genreStmt = $conn->prepare("SELECT g.id, g.name FROM genres g JOIN story_genres sg ON g.id = sg.genre_id WHERE sg.story_id = ?");
    foreach ($stories as &$s) {
        if (isset($s['id'])) {
            $genreStmt->bind_param('i', $s['id']);
            $genreStmt->execute();
            $gres = $genreStmt->get_result();
            $garr = [];
            while ($g = $gres->fetch_assoc()) {
                $garr[] = $g;
            }
            $s['genres'] = $garr;
        }
    }
    $genreStmt->close();
}

echo json_encode([
    "success" => true,
    "page" => $page,
    "per_page" => $perPage,
    "data" => $stories,
    "stories" => $stories
]);

$conn->close();
