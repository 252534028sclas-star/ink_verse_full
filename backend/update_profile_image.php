<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type");

require_once "config.php";

// Log file for debugging
$logFile = "logs/upload_debug.log";
if (!file_exists("logs")) {
    mkdir("logs", 0777, true);
}

$debugLog = "\n========== " . date("Y-m-d H:i:s") . " ==========\n";
$debugLog .= "POST: " . json_encode($_POST) . "\n";
$debugLog .= "FILES: " . json_encode(array_keys($_FILES ?? [])) . "\n";

file_put_contents($logFile, $debugLog, FILE_APPEND);

// Check if user_id is provided
if (empty($_POST['user_id'])) {
    $error = "User ID is required";
    file_put_contents($logFile, "ERROR: $error\n", FILE_APPEND);
    echo json_encode([
        "success" => false,
        "message" => $error
    ]);
    exit;
}

$user_id = intval($_POST['user_id']);

// Check if file was uploaded
if (!isset($_FILES['profile_image'])) {
    $error = "No profile_image field in FILES";
    file_put_contents($logFile, "ERROR: $error\n", FILE_APPEND);
    echo json_encode([
        "success" => false,
        "message" => "No image file received"
    ]);
    exit;
}

$image = $_FILES['profile_image'];

// Check upload error
if ($image['error'] !== UPLOAD_ERR_OK) {
    $errors = [
        UPLOAD_ERR_INI_SIZE => "File exceeds upload_max_filesize",
        UPLOAD_ERR_FORM_SIZE => "File exceeds MAX_FILE_SIZE",
        UPLOAD_ERR_PARTIAL => "File only partially uploaded",
        UPLOAD_ERR_NO_FILE => "No file uploaded",
        UPLOAD_ERR_NO_TMP_DIR => "No temp directory",
        UPLOAD_ERR_CANT_WRITE => "Cannot write to disk",
        UPLOAD_ERR_EXTENSION => "Extension not allowed"
    ];
    $error = $errors[$image['error']] ?? "Unknown error";
    file_put_contents($logFile, "UPLOAD ERROR: $error (Code: " . $image['error'] . ")\n", FILE_APPEND);
    echo json_encode([
        "success" => false,
        "message" => "Upload error: $error"
    ]);
    exit;
}

// Check if tmp file exists
if (!file_exists($image['tmp_name']) || !is_file($image['tmp_name'])) {
    $error = "Temporary file not found";
    file_put_contents($logFile, "ERROR: $error\n", FILE_APPEND);
    echo json_encode([
        "success" => false,
        "message" => $error
    ]);
    exit;
}

// Validate file is actually an image
$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mime = finfo_file($finfo, $image['tmp_name']);
finfo_close($finfo);

file_put_contents($logFile, "File MIME: $mime\n", FILE_APPEND);

if (strpos($mime, 'image/') === false) {
    $error = "File is not a valid image (MIME: $mime)";
    file_put_contents($logFile, "ERROR: $error\n", FILE_APPEND);
    echo json_encode([
        "success" => false,
        "message" => $error
    ]);
    exit;
}

// Create upload directory
$uploadDir = "uploads/profile/";
if (!file_exists($uploadDir)) {
    if (!mkdir($uploadDir, 0777, true)) {
        $error = "Failed to create upload directory";
        file_put_contents($logFile, "ERROR: $error\n", FILE_APPEND);
        echo json_encode([
            "success" => false,
            "message" => $error
        ]);
        exit;
    }
    file_put_contents($logFile, "Created directory: $uploadDir\n", FILE_APPEND);
}

// Generate unique filename
$extension = strtolower(pathinfo($image['name'], PATHINFO_EXTENSION));
$newName = "IMG_" . $user_id . "_" . time() . "_" . rand(10000, 99999) . "." . $extension;
$uploadPath = $uploadDir . $newName;

file_put_contents($logFile, "Upload path: $uploadPath\n", FILE_APPEND);

// Move uploaded file
if (!move_uploaded_file($image['tmp_name'], $uploadPath)) {
    $error = "Failed to move uploaded file";
    file_put_contents($logFile, "ERROR: $error\n", FILE_APPEND);
    echo json_encode([
        "success" => false,
        "message" => $error
    ]);
    exit;
}

// Verify file was created
if (!file_exists($uploadPath)) {
    $error = "File not found after move_uploaded_file";
    file_put_contents($logFile, "ERROR: $error\n", FILE_APPEND);
    echo json_encode([
        "success" => false,
        "message" => $error
    ]);
    exit;
}

// Set proper permissions
chmod($uploadPath, 0644);
file_put_contents($logFile, "File created successfully: $uploadPath\n", FILE_APPEND);

// Update database
$stmt = $conn->prepare("UPDATE users SET profile_image = ? WHERE id = ?");
if (!$stmt) {
    $error = "Prepare failed: " . $conn->error;
    file_put_contents($logFile, "DB ERROR: $error\n", FILE_APPEND);
    echo json_encode([
        "success" => false,
        "message" => $error
    ]);
    exit;
}

$stmt->bind_param("si", $newName, $user_id);

if (!$stmt->execute()) {
    $error = "Execute failed: " . $stmt->error;
    file_put_contents($logFile, "DB ERROR: $error\n", FILE_APPEND);
    echo json_encode([
        "success" => false,
        "message" => $error
    ]);
    $stmt->close();
    exit;
}

$stmt->close();

// Build response - use ngrok URL for images
$ngrokUrl = "https://routing-plenty-washroom.ngrok-free.dev";
$imageURL = $ngrokUrl . "/inkverse/inkverse/uploads/profile/" . $newName;
file_put_contents($logFile, "SUCCESS! Image URL: $imageURL\n", FILE_APPEND);

echo json_encode([
    "success" => true,
    "message" => "Profile image updated successfully",
    "image_url" => $imageURL
]);
