<?php
// config.php - Central database connection, environment loader & secure session helper

ini_set('display_errors', '0');
ini_set('display_startup_errors', '0');
ini_set('log_errors', '1');
error_reporting(E_ALL);

$logDir = __DIR__ . '/logs';
if (!is_dir($logDir)) {
    @mkdir($logDir, 0750, true);
}
ini_set('error_log', $logDir . '/php_error.log');

// Load local .env if present (without overriding existing OS/CI environment variables)
$envFile = __DIR__ . '/.env';
if (is_readable($envFile)) {
    $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    if (is_array($lines)) {
        foreach ($lines as $line) {
            $trimmed = trim($line);
            if ($trimmed === '' || strpos($trimmed, '#') === 0) {
                continue;
            }
            $eq = strpos($trimmed, '=');
            if ($eq === false) {
                continue;
            }
            $key = trim(substr($trimmed, 0, $eq));
            $val = trim(substr($trimmed, $eq + 1));
            $val = trim($val, "\"'");
            if ($key !== '' && getenv($key) === false) {
                putenv($key . '=' . $val);
                $_ENV[$key] = $val;
            }
        }
    }
}

$app_env = getenv('APP_ENV') ?: 'production';
$db_host = getenv('DB_HOST') ?: '127.0.0.1';
$db_port = (int)(getenv('DB_PORT') ?: 3306);
$db_user = getenv('DB_USER') ?: 'inkverse_app';
$db_pass = getenv('DB_PASS') !== false ? getenv('DB_PASS') : '';
$db_name = getenv('DB_NAME') ?: 'inkverse_db';

$base_url = rtrim(getenv('APP_BASE_URL') ?: 'http://127.0.0.1:8000/inkverse', '/') . '/';
$media_base_url = rtrim(getenv('MEDIA_BASE_URL') ?: 'http://127.0.0.1:8000', '/');

function inkverse_is_https(): bool {
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && strtolower($_SERVER['HTTP_X_FORWARDED_PROTO']) === 'https');
}

function inkverse_send_security_headers(): void {
    if (headers_sent()) {
        return;
    }
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('Cache-Control: no-store');
    if (inkverse_is_https()) {
        header('Strict-Transport-Security: max-age=31536000; includeSubDomains');
    }
}

function inkverse_start_secure_session(): void {
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    $idleTimeout = 1800;
    $absoluteTimeout = 86400;

    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.cookie_httponly', '1');
    ini_set('session.cookie_samesite', 'Lax');
    if (inkverse_is_https()) {
        ini_set('session.cookie_secure', '1');
    }
    ini_set('session.gc_maxlifetime', (string)$absoluteTimeout);

    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => inkverse_is_https(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();

    $now = time();
    if (isset($_SESSION['last_activity']) && ($now - (int)$_SESSION['last_activity']) > $idleTimeout) {
        inkverse_destroy_session();
        return;
    }
    if (isset($_SESSION['created_at']) && ($now - (int)$_SESSION['created_at']) > $absoluteTimeout) {
        inkverse_destroy_session();
        return;
    }
    $_SESSION['last_activity'] = $now;
    if (!isset($_SESSION['created_at'])) {
        $_SESSION['created_at'] = $now;
    }
}

function inkverse_destroy_session(): void {
    if (session_status() === PHP_SESSION_ACTIVE) {
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(
                session_name(),
                '',
                time() - 42000,
                $params['path'] ?? '/',
                $params['domain'] ?? '',
                !empty($params['secure']),
                !empty($params['httponly'])
            );
        }
        session_destroy();
    }
}

inkverse_send_security_headers();

mysqli_report(MYSQLI_REPORT_OFF);
$conn = @new mysqli($db_host, $db_user, $db_pass, $db_name, $db_port);

if ($conn->connect_error) {
    error_log('Database connection error: ' . $conn->connect_error);
    if (!headers_sent()) {
        header('Content-Type: application/json; charset=utf-8');
    }
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Service temporarily unavailable']);
    exit;
}

$conn->set_charset('utf8mb4');
