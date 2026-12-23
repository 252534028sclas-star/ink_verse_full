<?php
require_once "config.php";

$covers_dir = __DIR__ . '/uploads/covers/';
$cover_files = scandir($covers_dir);

// Filter only image files
$cover_images = array_filter($cover_files, function($file) {
    return !in_array($file, ['.', '..']) && is_file(__DIR__ . '/uploads/covers/' . $file);
});

// Get all stories without cover images or with null cover_image
$sql = "SELECT id FROM stories WHERE cover_image IS NULL OR cover_image = ''";
$result = $conn->query($sql);

if ($result) {
    $stories = $result->fetch_all(MYSQLI_ASSOC);
    $update_count = 0;
    
    foreach ($stories as $index => $story) {
        // Assign cover images in a round-robin fashion
        $cover_index = $index % count($cover_images);
        $cover_file = array_values($cover_images)[$cover_index];
        $cover_path = 'uploads/covers/' . $cover_file;
        
        $update_sql = "UPDATE stories SET cover_image = ? WHERE id = ?";
        $stmt = $conn->prepare($update_sql);
        $stmt->bind_param("si", $cover_path, $story['id']);
        
        if ($stmt->execute()) {
            $update_count++;
        }
        $stmt->close();
    }
    
    echo "Updated $update_count stories with cover images from " . count($cover_images) . " available covers.";
} else {
    echo "Error: " . $conn->error;
}

$conn->close();
?>
