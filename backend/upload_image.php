<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once "config.php";

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(["success" => false, "message" => "Method not allowed"]);
    exit;
}

// Check if file was uploaded
if (!isset($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK) {
    echo json_encode(["success" => false, "message" => "No image uploaded or upload error"]);
    exit;
}

$file = $_FILES['image'];
$allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
$maxSize = 5 * 1024 * 1024; // 5MB

// Validate file type
if (!in_array($file['type'], $allowedTypes)) {
    echo json_encode(["success" => false, "message" => "Invalid file type. Only JPEG, PNG, and GIF are allowed"]);
    exit;
}

// Validate file size
if ($file['size'] > $maxSize) {
    echo json_encode(["success" => false, "message" => "File too large. Maximum size is 5MB"]);
    exit;
}

// Create uploads directory if it doesn't exist
$uploadDir = 'uploads/stories/';
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

// Generate unique filename
$extension = pathinfo($file['name'], PATHINFO_EXTENSION);
$filename = uniqid('story_cover_', true) . '.' . $extension;
$filepath = $uploadDir . $filename;

// Move uploaded file
if (move_uploaded_file($file['tmp_name'], $filepath)) {
    // Store image path in database if story_id is provided
    $storyId = $_POST['story_id'] ?? null;

    if ($storyId) {
        // Verify story exists before updating
        $checkStmt = $conn->prepare("SELECT id FROM stories WHERE id = ?");
        $checkStmt->bind_param("i", $storyId);
        $checkStmt->execute();
        $checkResult = $checkStmt->get_result();

        if ($checkResult->num_rows > 0) {
            $stmt = $conn->prepare("UPDATE stories SET cover_image = ? WHERE id = ?");
            $stmt->bind_param("si", $filename, $storyId);
            if ($stmt->execute()) {
                echo json_encode([
                    "success" => true,
                    "message" => "Image uploaded and saved to database successfully",
                    "image_path" => $filename,
                    "story_id" => $storyId,
                    "full_url" => "http://" . $_SERVER['HTTP_HOST'] . "/inkverse/" . $filepath
                ]);
            } else {
                echo json_encode([
                    "success" => false,
                    "message" => "Image uploaded but failed to save to database: " . $stmt->error
                ]);
            }
            $stmt->close();
        } else {
            echo json_encode([
                "success" => false,
                "message" => "Story with ID $storyId not found"
            ]);
        }
        $checkStmt->close();
    } else {
        echo json_encode([
            "success" => true,
            "message" => "Image uploaded successfully (no story_id provided)",
            "image_path" => $filename,
            "full_url" => "http://" . $_SERVER['HTTP_HOST'] . "/inkverse/" . $filepath
        ]);
    }
} else {
    echo json_encode([
        "success" => false,
        "message" => "Failed to save image file",
        "error_details" => error_get_last()
    ]);
}

$conn->close();
