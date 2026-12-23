<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

/*
InkVerse Top Picks API

This API returns the top 10 most popular published stories
based on popularity score (reads + likes).

No authentication required - this is globally popular content.
*/

// Call Python top picks algorithm
$python_script = 'C:\xampp\htdocs\inkverse\python\top_picks.py';
$command = "python \"$python_script\"";
$python_output = shell_exec($command);

if ($python_output) {
    // Try to decode the JSON output
    $python_data = json_decode($python_output, true);

    if ($python_data !== null) {
        // Check if Python script returned success
        if (isset($python_data['success']) && $python_data['success']) {
            // Return the Python response directly
            echo json_encode([
                "success" => true,
                "data" => $python_data
            ]);
        } else {
            // Python script returned error
            echo json_encode([
                "success" => false,
                "message" => "Python algorithm error",
                "error" => $python_data['error'] ?? 'Unknown error'
            ]);
        }
    } else {
        // JSON decode failed
        echo json_encode([
            "success" => false,
            "message" => "Failed to parse Python output",
            "raw_output" => $python_output
        ]);
    }
} else {
    // shell_exec failed or returned nothing
    echo json_encode([
        "success" => false,
        "message" => "Failed to execute Python script",
        "command" => $command
    ]);
}