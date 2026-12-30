<?php
declare(strict_types=1);

final class HttpError extends Exception {
    public function __construct(public int $status, string $message, public array $extra = []) {
        parent::__construct($message);
    }
}

function fail(int $status, string $message, array $extra = []): never {
    throw new HttpError($status, $message, $extra);
}

function json_out($data, int $status = 200): never {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function security_headers(): void {
    header_remove('X-Powered-By');
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: same-origin');
    header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");
    header('Cache-Control: no-store');
}

/** Parsed JSON body (max 5 MB). */
function body(): array {
    static $b = null;
    if ($b !== null) return $b;
    $raw = file_get_contents('php://input', false, null, 0, 5 * 1024 * 1024 + 1);
    if ($raw !== false && strlen($raw) > 5 * 1024 * 1024) fail(413, 'Request too large');
    if ($raw === '' || $raw === false) return $b = [];
    $b = json_decode($raw, true);
    if (!is_array($b)) fail(400, 'Invalid JSON');
    return $b;
}

function str_field(array $src, string $key, int $max = 255, bool $required = true): string {
    $v = $src[$key] ?? '';
    if (!is_string($v)) fail(422, "Invalid $key");
    $v = trim($v);
    if ($required && $v === '') fail(422, "$key is required");
    if (mb_strlen($v) > $max) fail(422, "$key is too long");
    return $v;
}

/**
 * Admin API is same-origin only: reject cross-site writes even if a cookie leaked into the request.
 */
function require_same_origin(): void {
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if (in_array($method, ['GET', 'HEAD', 'OPTIONS'], true)) return;
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin === '') return; // non-browser clients; CSRF token still required
    $host = $_SERVER['HTTP_HOST'] ?? '';
    $parsed = parse_url($origin);
    $originHost = ($parsed['host'] ?? '') . (isset($parsed['port']) ? ':' . $parsed['port'] : '');
    if ($originHost !== $host) fail(403, 'Cross-origin request blocked');
}
