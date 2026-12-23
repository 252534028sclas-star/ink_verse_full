<?php
ini_set('display_errors', '0');
ini_set('display_startup_errors', '0');
ini_set('log_errors', '1');
error_reporting(E_ALL);

header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");

require_once "config.php";

$data = json_decode(file_get_contents("php://input"), true);

if (!$data) {
    echo json_encode([
        "success" => false,
        "message" => "Invalid JSON input"
    ]);
    exit;
}

$user_id = $data['user_id'] ?? null;
$genres  = $data['genres'] ?? [];

if (!$user_id || empty($genres)) {
    echo json_encode([
        "success" => false,
        "message" => "User ID and genres required"
    ]);
    exit;
}

if (count($genres) > 4) {
    echo json_encode([
        "success" => false,
        "message" => "Max 4 genres allowed"
    ]);
    exit;
}

/* Remove old preferences */
$del = $conn->prepare("DELETE FROM user_genres WHERE user_id = ?");
$del->bind_param("i", $user_id);
$del->execute();

/* Insert new preferences */
$ins = $conn->prepare(
    "INSERT INTO user_genres (user_id, genre) VALUES (?, ?)"
);

foreach ($genres as $genre) {
    $ins->bind_param("is", $user_id, $genre);
    $ins->execute();
}

echo json_encode([
    "success" => true,
    "message" => "Genres saved successfully"
]);