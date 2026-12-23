<?php
// setup_database.php - Run this once to set up the database

require_once "config.php";

echo "<h1>Inkverse Database Setup</h1>";

// Read and execute the main database SQL file
$sql = file_get_contents("create_database.sql");

if ($sql === false) {
    die("Error: Could not read create_database.sql");
}

// Split into individual statements
$statements = array_filter(array_map('trim', explode(';', $sql)));

$success = 0;
$errors = 0;

echo "<h2>Creating Database and Tables...</h2>";
foreach ($statements as $statement) {
    if (!empty($statement) && !preg_match('/^--/', $statement)) {
        if ($conn->query($statement) === TRUE) {
            $success++;
            echo "<p style='color: green;'>✓ Executed: " . substr($statement, 0, 50) . "...</p>";
        } else {
            $errors++;
            echo "<p style='color: red;'>✗ Error: " . $conn->error . "</p>";
            echo "<p>Statement: " . substr($statement, 0, 100) . "...</p>";
        }
    }
}

// Now execute the genres SQL
echo "<h2>Setting up Genres...</h2>";
$genres_sql = file_get_contents("create_genres.sql");

if ($genres_sql !== false) {
    $genre_statements = array_filter(array_map('trim', explode(';', $genres_sql)));

    foreach ($genre_statements as $statement) {
        if (!empty($statement) && !preg_match('/^--/', $statement)) {
            if ($conn->query($statement) === TRUE) {
                $success++;
                echo "<p style='color: green;'>✓ Executed: " . substr($statement, 0, 50) . "...</p>";
            } else {
                $errors++;
                echo "<p style='color: red;'>✗ Error: " . $conn->error . "</p>";
                echo "<p>Statement: " . substr($statement, 0, 100) . "...</p>";
            }
        }
    }
}

echo "<h2>Summary</h2>";
echo "<p>Successful statements: $success</p>";
echo "<p>Errors: $errors</p>";

if ($errors == 0) {
    echo "<p style='color: green; font-weight: bold;'>Database setup completed successfully!</p>";
    echo "<p>You can now test signup and login functionality.</p>";
} else {
    echo "<p style='color: red; font-weight: bold;'>Some errors occurred. Please check the output above.</p>";
}

$conn->close();