<?php
// ci-router.php - Lightweight PHP router for CI virtual execution
// Maps /inkverse/inkverse/*.php -> backend/*.php and static uploads
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$backendRoot = realpath(__DIR__ . '/../../backend');

if (strpos($uri, '/inkverse/inkverse/') === 0) {
    $rel = substr($uri, strlen('/inkverse/inkverse/'));
} elseif (strpos($uri, '/inkverse/') === 0) {
    $rel = substr($uri, strlen('/inkverse/'));
} else {
    $rel = ltrim($uri, '/');
}

$target = realpath($backendRoot . DIRECTORY_SEPARATOR . $rel);
if (!$target || strpos($target, $backendRoot) !== 0 || !is_file($target)) {
    http_response_code(404);
    header('Content-Type: application/json');
    echo json_encode(['success' => false, 'message' => 'Not found']);
    exit;
}

if (pathinfo($target, PATHINFO_EXTENSION) === 'php') {
    chdir($backendRoot);
    require $target;
    exit;
}

$mime = function_exists('mime_content_type') ? mime_content_type($target) : 'application/octet-stream';
header('Content-Type: ' . $mime);
readfile($target);
