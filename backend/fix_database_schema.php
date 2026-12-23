<?php
// Fix database schema by adding missing columns
require_once "config.php";

echo "<h2>Fixing Database Schema</h2>";

$alterStatements = [
    "ALTER TABLE stories ADD COLUMN IF NOT EXISTS author VARCHAR(100) AFTER content",
    "ALTER TABLE stories ADD COLUMN IF NOT EXISTS genre VARCHAR(100) AFTER author",
    "ALTER TABLE stories ADD COLUMN IF NOT EXISTS cover_image VARCHAR(255) AFTER genre",
    "ALTER TABLE stories ADD COLUMN IF NOT EXISTS likes INT DEFAULT 0 AFTER reads",
    "ALTER TABLE stories ADD COLUMN IF NOT EXISTS subtitle VARCHAR(255) AFTER title"
];

foreach ($alterStatements as $sql) {
    if ($conn->query($sql)) {
        echo "<p style='color: green;'>✓ Executed: " . substr($sql, 0, 80) . "...</p>";
    } else {
        echo "<p style='color: orange;'>⚠ " . substr($sql, 0, 80) . "... - " . $conn->error . "</p>";
    }
}

echo "<p style='color: green; font-weight: bold;'>Database schema fixed!</p>";

// Now update all stories to have authors from the users table
echo "<h2>Updating Story Authors</h2>";

$updateQuery = "UPDATE stories s 
               LEFT JOIN users u ON s.user_id = u.id 
               SET s.author = u.username 
               WHERE s.author IS NULL OR s.author = ''";

if ($conn->query($updateQuery)) {
    $affectedRows = $conn->affected_rows;
    echo "<p style='color: green;'>✓ Updated $affectedRows stories with author information from users table</p>";
} else {
    echo "<p style='color: red;'>✗ Error: " . $conn->error . "</p>";
}

$conn->close();
?>
