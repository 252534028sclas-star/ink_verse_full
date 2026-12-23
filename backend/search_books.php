<?php
header("Content-Type: application/json");
require_once "config.php";

// Read JSON input
$data = json_decode(file_get_contents("php://input"), true);

$search = $data["search"] ?? "";
$genre = $data["genre"] ?? "All";

// Base query
$sql = "SELECT id, title, author, genre, description, cover_image FROM stories WHERE 1=1";

// If user typed something
if (!empty($search)) {
    $search = "%$search%";
    $sql .= " AND (title LIKE ? OR author LIKE ?)";
}

// If user selected a specific genre
if ($genre !== "All") {
    $sql .= " AND genre = ?";
}

$stmt = $conn->prepare($sql);

// Bind parameters dynamically
if (!empty($search) && $genre !== "All") {
    $stmt->bind_param("sss", $search, $search, $genre);
}
else if (!empty($search)) {
    $stmt->bind_param("ss", $search, $search);
}
else if ($genre !== "All") {
    $stmt->bind_param("s", $genre);
}

$stmt->execute();
$result = $stmt->get_result();

$books = [];
while ($row = $result->fetch_assoc()) {
    $books[] = $row;
}

echo json_encode([
    "success" => true,
    "count" => count($books),
    "books" => $books
]);
