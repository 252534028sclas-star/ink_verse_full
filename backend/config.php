<?php
// config.php - central database connection

$db_host = 'localhost';
$db_user = 'root';
$db_pass = '';
$db_name = 'inkverse_db';

// Base URL for the API (update this when ngrok URL changes)
$base_url = 'https://routing-plenty-washroom.ngrok-free.dev/inkverse/';

$conn = new mysqli($db_host, $db_user, $db_pass, $db_name);

if ($conn->connect_error) {
    if (!headers_sent()) {
        header('Content-Type: application/json');
    }
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "DB connection failed"]);
    exit;
}
