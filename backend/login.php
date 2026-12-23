<?php

header("Content-Type: application/json");
require_once "config.php";

// Read JSON body
$raw = file_get_contents("php://input");
$data = json_decode($raw, true);

// Extract values
$username = isset($data['username']) ? $data['username'] : '';
$password = isset($data['password']) ? $data['password'] : '';

// Validation
if (empty($username) || empty($password)) {
    echo json_encode(["status" => "error", "message" => "Missing fields"]);
    exit;
}

// Check user credentials
$stmt = $conn->prepare("SELECT id, username FROM users WHERE username = ? AND password = ?");
$stmt->bind_param("ss", $username, $password);
$stmt->execute();
$stmt->store_result();

if ($stmt->num_rows > 0) {
    $stmt->bind_result($id, $userName);
    $stmt->fetch();

    echo json_encode([
        "status" => "success",
        "message" => "Login successful",
        "user_id" => $id,
        "username" => $userName
    ]);
} else {
    echo json_encode([
        "status" => "error",
        "message" => "Invalid username or password"
    ]);
}

$stmt->close();
$conn->close();
