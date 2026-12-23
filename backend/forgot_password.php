<?php

header("Content-Type: application/json");
require_once "config.php";

// Read JSON body
$raw = file_get_contents("php://input");
$data = json_decode($raw, true);

// Extract values
$email = isset($data['email']) ? $data['email'] : '';
$newPassword = isset($data['newPassword']) ? $data['newPassword'] : '';

// Validate
if (empty($email) || empty($newPassword)) {
    echo json_encode(["status" => "error", "message" => "Missing fields"]);
    exit;
}

// Check if email exists
$check = $conn->prepare("SELECT id FROM users WHERE email = ?");
$check->bind_param("s", $email);
$check->execute();
$check->store_result();

if ($check->num_rows === 0) {
    echo json_encode(["status" => "error", "message" => "Email not found"]);
    exit;
}

// Update password (plain text as per your system)
$stmt = $conn->prepare("UPDATE users SET password = ? WHERE email = ?");
$stmt->bind_param("ss", $newPassword, $email);

if ($stmt->execute()) {
    echo json_encode(["status" => "success", "message" => "Password updated successfully"]);
} else {
    echo json_encode(["status" => "error", "message" => "Update failed"]);
}

$stmt->close();
$conn->close();