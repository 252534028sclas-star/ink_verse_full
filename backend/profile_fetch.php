<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
require_once "../config.php";

$input = json_decode(file_get_contents("php://input"), true);

$email = $input['email'] ?? '';

if (empty($email)) {
    echo json_encode([
        "success" => false,
        "message" => "Email is required"
    ]);
    exit;
}

$sql = "SELECT id, username, profile_image FROM users WHERE email='$email' LIMIT 1";
$result = $conn->query($sql);

if ($result && $result->num_rows === 1) {
    $data = $result->fetch_assoc();

    // Make full URL for image - use ngrok for remote access
   $ngrokUrl = "https://routing-plenty-washroom.ngrok-free.dev";
   $profileImage = basename((string) ($data['profile_image'] ?? ""));
   $imagePath = __DIR__ . "/uploads/profile/" . $profileImage;
   $imageURL = $ngrokUrl . "/inkverse/inkverse/uploads/profile/";
   $imageURL .= $profileImage !== "" && is_file($imagePath)
       ? rawurlencode($profileImage)
       : "default.png";


    echo json_encode([
        "success" => true,
        "data" => [
            "id" => $data['id'],
            "username" => $data['username'],
            "email" => $email,
            "profile_image_url" => $imageURL
        ]
    ]);
} else {
    echo json_encode([
        "success" => false,
        "message" => "User not found"
    ]);
}
