<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
require_once "config.php";

$input = json_decode(file_get_contents("php://input"), true);

$user_id = $input['user_id'] ?? '';
$username = $input['username'] ?? '';
$email = $input['email'] ?? '';

if (empty($user_id) || empty($username) || empty($email)) {
    echo json_encode([
        "success" => false,
        "message" => "User ID, username, and email are required"
    ]);
    exit;
}

// Check if email is already taken by another user
$stmt = $conn->prepare("SELECT id FROM users WHERE email = ? AND id != ?");
$stmt->bind_param("si", $email, $user_id);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows > 0) {
    echo json_encode([
        "success" => false,
        "message" => "Email is already in use"
    ]);
    exit;
}

// Update user details
$stmt = $conn->prepare("UPDATE users SET username = ?, email = ? WHERE id = ?");
$stmt->bind_param("ssi", $username, $email, $user_id);

if ($stmt->execute()) {
    echo json_encode([
        "success" => true,
        "message" => "Profile updated successfully"
    ]);
} else {
    echo json_encode([
        "success" => false,
        "message" => "Failed to update profile"
    ]);
}