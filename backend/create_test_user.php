<?php
header("Content-Type: application/json");
require_once "config.php";

// Create test user
$username = "Kailash";
$email = "kailash@test.com";
$password = "123456"; // Plain text as per current DB design

// Check if user already exists
$check = $conn->prepare("SELECT id FROM users WHERE username = ? OR email = ?");
$check->bind_param("ss", $username, $email);
$check->execute();
$check->store_result();

if ($check->num_rows > 0) {
    echo json_encode([
        "success" => true,
        "message" => "User already exists",
        "user_id" => "Check database manually"
    ]);
} else {
    // Insert test user
    $stmt = $conn->prepare("INSERT INTO users (username, email, password) VALUES (?, ?, ?)");
    $stmt->bind_param("sss", $username, $email, $password);
    
    if ($stmt->execute()) {
        echo json_encode([
            "success" => true,
            "message" => "Test user created successfully",
            "user_id" => $conn->insert_id,
            "username" => $username,
            "email" => $email,
            "password" => $password
        ]);
    } else {
        echo json_encode([
            "success" => false,
            "message" => "Failed to create user: " . $stmt->error
        ]);
    }
    $stmt->close();
}

$check->close();
$conn->close();
