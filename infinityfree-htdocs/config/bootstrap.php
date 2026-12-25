<?php
declare(strict_types=1);

// Prevent accidental direct HTTP access
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'bootstrap.php') {
    http_response_code(403);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Access denied.']);
    exit;
}

define('APP_ROOT', dirname(__DIR__));
define('UPLOADS_DIR', APP_ROOT . '/uploads');
define('PRIVATE_PROOFS_DIR', APP_ROOT . '/private-proofs');
define('CONFIG_FILE', APP_ROOT . '/config/database.php');
define('INSTALL_LOCK', APP_ROOT . '/config/install.lock');
define('ADMIN_COOKIE', 'oriflame_admin_sid');
define('CUSTOMER_COOKIE', 'oriflame_customer_sid');

function sendJson(mixed $data, int $status = 200): never {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function getJsonBody(): array {
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    if (json_last_error() !== JSON_ERROR_NONE || !is_array($decoded)) {
        sendJson(['error' => 'Invalid JSON request body.'], 400);
    }
    return $decoded;
}

function getDb(): PDO {
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }
    if (!is_file(CONFIG_FILE)) {
        sendJson(['error' => 'Database is not configured yet. Please run install.php first.'], 503);
    }
    $cfg = require CONFIG_FILE;
    if (!is_array($cfg) || empty($cfg['host']) || empty($cfg['dbname']) || empty($cfg['username'])) {
        sendJson(['error' => 'Invalid database configuration.'], 503);
    }
    $port = (int)($cfg['port'] ?? 3306);
    $charset = (string)($cfg['charset'] ?? 'utf8mb4');
    $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=%s', $cfg['host'], $port, $cfg['dbname'], $charset);
    try {
        $pdo = new PDO($dsn, (string)$cfg['username'], (string)($cfg['password'] ?? ''), [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    } catch (Throwable $e) {
        sendJson(['error' => 'Database connection failed. Please verify your MySQL settings.'], 503);
    }
    return $pdo;
}

function nowIso(): string {
    return gmdate('Y-m-d\TH:i:s.000\Z');
}

function uuidV4(string $prefix = ''): string {
    $bytes = random_bytes(16);
    $bytes[6] = chr((ord($bytes[6]) & 0x0f) | 0x40);
    $bytes[8] = chr((ord($bytes[8]) & 0x3f) | 0x80);
    $hex = bin2hex($bytes);
    $id = substr($hex, 0, 8) . '-' . substr($hex, 8, 4) . '-' . substr($hex, 12, 4) . '-' . substr($hex, 16, 4) . '-' . substr($hex, 20, 12);
    return $prefix !== '' ? "{$prefix}-{$id}" : $id;
}

function generateTrackingId(): string {
    $hex = strtoupper(bin2hex(random_bytes(16)));
    return sprintf('ORF-%s-%s-%s-%s', substr($hex, 0, 8), substr($hex, 8, 8), substr($hex, 16, 8), substr($hex, 24, 8));
}

function validatePakistanMobile(string $raw): bool {
    $cleaned = preg_replace('/[\s\-()]+/', '', trim($raw)) ?? '';
    return preg_match('/^(\+92|0092|92|0)3\d{9}$/', $cleaned) === 1;
}

function sanitizeCsvCell(mixed $value): string {
    $str = (string)($value ?? '');
    if ($str !== '' && in_array($str[0], ['=', '+', '-', '@', "\t", "\r"], true)) {
        return "'" . $str;
    }
    return $str;
}

function isSafeUrl(string $url): bool {
    $trimmed = trim($url);
    if ($trimmed === '') return true;
    if (str_starts_with($trimmed, '/') && !str_starts_with($trimmed, '//')) return true;
    $scheme = strtolower((string)parse_url($trimmed, PHP_URL_SCHEME));
    return in_array($scheme, ['http', 'https'], true);
}

function getClientIp(): string {
    $fwd = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? '';
    if ($fwd !== '') {
        return trim(explode(',', $fwd)[0]);
    }
    return (string)($_SERVER['REMOTE_ADDR'] ?? 'unknown');
}

function isRateLimited(PDO $pdo, string $bucketKey, int $maxRequests, int $windowSeconds): bool {
    $now = time();
    $cutoff = $now - $windowSeconds;
    try {
        $pdo->prepare('DELETE FROM rate_limits WHERE hit_at < ?')->execute([$cutoff]);
        $stmt = $pdo->prepare('SELECT COUNT(*) FROM rate_limits WHERE bucket_key = ? AND hit_at >= ?');
        $stmt->execute([$bucketKey, $cutoff]);
        $count = (int)$stmt->fetchColumn();
        if ($count >= $maxRequests) {
            return true;
        }
        $pdo->prepare('INSERT INTO rate_limits (bucket_key, hit_at) VALUES (?, ?)')->execute([$bucketKey, $now]);
    } catch (Throwable) {
        return false;
    }
    return false;
}

function isHttps(): bool {
    if (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') return true;
    if (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https') return true;
    return false;
}

function setSessionCookie(string $name, string $token, bool $rememberMe = false): void {
    $maxAge = $rememberMe ? 60 * 60 * 24 * 14 : 60 * 60 * 12;
    setcookie($name, $token, [
        'expires' => time() + $maxAge,
        'path' => '/',
        'secure' => isHttps(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

function clearSessionCookie(string $name): void {
    setcookie($name, '', [
        'expires' => time() - 3600,
        'path' => '/',
        'secure' => isHttps(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

function extractToken(string $cookieName): array {
    $auth = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if (is_string($auth) && stripos($auth, 'Bearer ') === 0) {
        $tok = trim(substr($auth, 7));
        if ($tok !== '') return ['token' => $tok, 'viaCookie' => false];
    }
    $cookieTok = $_COOKIE[$cookieName] ?? '';
    if (is_string($cookieTok) && $cookieTok !== '') {
        return ['token' => $cookieTok, 'viaCookie' => true];
    }
    return ['token' => null, 'viaCookie' => false];
}

function verifyCsrfForCookieMutation(): bool {
    $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    if (in_array($method, ['GET', 'HEAD', 'OPTIONS'], true)) return true;
    if (($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') === 'ORIFLAME-Store') return true;
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $host = $_SERVER['HTTP_HOST'] ?? '';
    if ($origin === '' || $host === '') return false;
    $originHost = parse_url($origin, PHP_URL_HOST);
    $reqHost = explode(':', $host)[0];
    return is_string($originHost) && strcasecmp($originHost, $reqHost) === 0;
}

function createDbSession(PDO $pdo, string $role, string $subject, bool $rememberMe = false): string {
    $token = bin2hex(random_bytes(32));
    $ttl = $rememberMe ? 60 * 60 * 24 * 14 : 60 * 60 * 12;
    $now = time();
    $expires = $now + $ttl;
    $pdo->prepare('DELETE FROM sessions WHERE expires_at < ?')->execute([$now]);
    $pdo->prepare('INSERT INTO sessions (token, role, subject, created_at, expires_at) VALUES (?, ?, ?, ?, ?)')
        ->execute([$token, $role, $subject, $now, $expires]);
    return $token;
}

function getDbSession(PDO $pdo, ?string $token): ?array {
    if (!$token) return null;
    $stmt = $pdo->prepare('SELECT token, role, subject, expires_at FROM sessions WHERE token = ? LIMIT 1');
    $stmt->execute([$token]);
    $row = $stmt->fetch();
    if (!$row) return null;
    if ((int)$row['expires_at'] < time()) {
        $pdo->prepare('DELETE FROM sessions WHERE token = ?')->execute([$token]);
        return null;
    }
    return $row;
}

function deleteDbSession(PDO $pdo, ?string $token): void {
    if (!$token) return;
    $pdo->prepare('DELETE FROM sessions WHERE token = ?')->execute([$token]);
}

function getSetting(PDO $pdo, string $key, mixed $default = []): mixed {
    $stmt = $pdo->prepare('SELECT value_json FROM store_settings WHERE setting_key = ? LIMIT 1');
    $stmt->execute([$key]);
    $raw = $stmt->fetchColumn();
    if ($raw === false) return $default;
    $decoded = json_decode((string)$raw, true);
    return json_last_error() === JSON_ERROR_NONE ? $decoded : $default;
}

function setSetting(PDO $pdo, string $key, mixed $value): void {
    $json = json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $stmt = $pdo->prepare('INSERT INTO store_settings (setting_key, value_json, updated_at) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE value_json = VALUES(value_json), updated_at = VALUES(updated_at)');
    $stmt->execute([$key, $json, nowIso()]);
}

function logActivity(PDO $pdo, string $actor, string $action, string $summary): void {
    $pdo->prepare('INSERT INTO activity_logs (id, actor, action, summary, created_at) VALUES (?, ?, ?, ?, ?)')
        ->execute([uuidV4('log'), $actor, $action, $summary, nowIso()]);
}

function pushNotification(PDO $pdo, string $type, string $title, string $message): array {
    $id = uuidV4('notif');
    $created = nowIso();
    $pdo->prepare('INSERT INTO notifications (id, type, title, message, is_read, created_at) VALUES (?, ?, ?, ?, 0, ?)')
        ->execute([$id, $type, $title, $message, $created]);
    return ['id' => $id, 'type' => $type, 'title' => $title, 'message' => $message, 'read' => false, 'createdAt' => $created];
}

function sanitizeImageUpload(string $dataUrl, string $destDir, int $maxBytes = 5242880): array {
    if (!preg_match('/^data:(image\/(jpeg|jpg|png|webp));base64,(.+)$/s', $dataUrl, $m)) {
        sendJson(['error' => 'Only JPG, PNG, and WEBP images are allowed.'], 400);
    }
    $mime = strtolower($m[1]);
    $ext = match ($mime) {
        'image/png' => 'png',
        'image/webp' => 'webp',
        default => 'jpg',
    };
    $binary = base64_decode($m[3], true);
    if ($binary === false || strlen($binary) === 0 || strlen($binary) > $maxBytes) {
        sendJson(['error' => 'Image is invalid or exceeds 5MB limit.'], 400);
    }
    if (!is_dir($destDir)) {
        mkdir($destDir, 0755, true);
    }
    $filename = bin2hex(random_bytes(12)) . '.' . $ext;
    file_put_contents($destDir . '/' . $filename, $binary);
    return ['filename' => $filename, 'mime' => $mime];
}
