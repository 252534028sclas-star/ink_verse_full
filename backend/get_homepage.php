<?php
header("Content-Type: application/json");
require_once "config.php";

$response = [];

/* ---------------- TOP PICKS ---------------- */
$top = $conn->query("SELECT id, title, author, cover_image FROM stories 
                     WHERE status='published' 
                     ORDER BY likes DESC LIMIT 3");

$top_picks = [];
while ($row = $top->fetch_assoc()) {
    $top_picks[] = $row;
}
$response["top_picks"] = $top_picks;


/* ---------------- CONTINUE READING ---------------- */
$user_id = $_GET['user_id'] ?? 1; // you can pass real user_id later

$continue = $conn->query("SELECT s.id, s.title, s.author, s.cover_image 
                          FROM library l 
                          JOIN stories s ON l.story_id = s.id 
                          WHERE l.user_id = $user_id AND l.status='current'
                          LIMIT 2");

$continue_reading = [];
while ($row = $continue->fetch_assoc()) {
    $continue_reading[] = $row;
}
$response["continue_reading"] = $continue_reading;


/* ---------------- RECOMMENDED ---------------- */
$user_id = $_GET['user_id'] ?? 1; // Get user_id from request

// Call Python recommendation algorithm
$python_script = 'C:\xampp\htdocs\inkverse\python\recommend.py';
$command = "python \"$python_script\" $user_id";
$python_output = shell_exec($command);

if ($python_output) {
    $python_data = json_decode($python_output, true);
    if (isset($python_data['recommendations'])) {
        $recommended = $python_data['recommendations'];
    } else {
        // Fallback to random if Python fails
        $rec = $conn->query("SELECT id, title, author, cover_image FROM stories 
                             WHERE status='published' 
                             ORDER BY RAND() LIMIT 3");
        $recommended = [];
        while ($row = $rec->fetch_assoc()) {
            $recommended[] = $row;
        }
    }
} else {
    // Fallback to random if shell_exec fails
    $rec = $conn->query("SELECT id, title, author, cover_image FROM stories 
                         WHERE status='published' 
                         ORDER BY RAND() LIMIT 3");
    $recommended = [];
    while ($row = $rec->fetch_assoc()) {
        $recommended[] = $row;
    }
}

$response["recommended"] = $recommended;


/* ---------------- SEND JSON ---------------- */
echo json_encode([
    "success" => true,
    "homepage" => $response
]);
