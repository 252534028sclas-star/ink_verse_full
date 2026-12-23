<?php
/**
 * InkVerse Recommendation API
 *
 * This PHP API integrates with a Python recommendation algorithm.
 * It accepts a user_id via GET request, executes the Python script,
 * and returns the JSON recommendations directly to the Android app.
 */

// Set headers for JSON response and CORS
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");

// Validate user_id parameter
if (!isset($_GET['user_id']) || !is_numeric($_GET['user_id'])) {
    echo json_encode([
        "error" => "Invalid or missing user_id parameter. Must be a numeric value."
    ]);
    exit;
}

$user_id = (int)$_GET['user_id'];

// Path to Python script (Windows XAMPP environment)
$python_script = 'C:\xampp\htdocs\inkverse\python\recommend.py';

// Build command to execute Python script with user_id argument
$command = "python \"$python_script\" $user_id";

// Execute Python script and capture output
$output = shell_exec($command);

// Check if Python execution was successful
if ($output === null) {
    echo json_encode([
        "error" => "Failed to execute recommendation algorithm. Please try again later."
    ]);
    exit;
}

// Return Python's JSON output directly (no re-processing needed)
echo $output;