<?php
// logout.php - Securely destroys the active PHP session and expires the session cookie

header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/config.php';

inkverse_start_secure_session();
inkverse_destroy_session();

echo json_encode([
    'status' => 'success',
    'message' => 'Logged out successfully',
]);
