<?php
header("Content-Type: application/json");
require_once "config.php";

$data = json_decode(file_get_contents("php://input"), true);

$library_id = $data["library_id"] ?? "";

if (empty($library_id)) {
    echo json_encode(["success" => false, "message" => "Missing library_id"]);
    exit;
}

$stmt = $conn->prepare("DELETE FROM library WHERE id=?");
$stmt->bind_param("i", $library_id);
$stmt->execute();

echo json_encode(["success" => true, "message" => "Removed from library"]);
