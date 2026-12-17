<?php
declare(strict_types=1);

const SESSION_COOKIE = 'ancms_sid';
const MAX_FAILS_PER_ACCOUNT = 5;      // then lock the account
const LOCK_MINUTES = 15;
const MAX_ATTEMPTS_PER_IP = 20;        // per 15 minutes
const MIN_PASSWORD_LEN = 12;          // default; config.php 'MIN_PASSWORD_LEN' can lower it (beta only)

function hash_password(string $pw): string {
    $algo = defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_BCRYPT;
    return password_hash($pw, $algo);
}

function validate_password(string $pw, string $email = ''): void {
    $min = max(8, (int)(cms_config()['MIN_PASSWORD_LEN'] ?? MIN_PASSWORD_LEN));
    if (mb_strlen($pw) < $min) fail(422, "Password must be at least $min characters");
    if (mb_strlen($pw) > 200) fail(422, 'Password is too long');
    if ($email !== '' && stripos($pw, explode('@', $email)[0]) !== false) fail(422, 'Password must not contain your email name');
    $classes = 0;
    foreach (['/[a-z]/', '/[A-Z]/', '/[0-9]/', '/[^a-zA-Z0-9]/'] as $re) $classes += preg_match($re, $pw);
    if ($classes < 3) fail(422, 'Use at least three of: lowercase, uppercase, numbers, symbols');
}

/* ---------- TOTP (RFC 6238) ---------- */

function base32_encode(string $bin): string {
    $alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    $bits = '';
    foreach (str_split($bin) as $c) $bits .= str_pad(decbin(ord($c)), 8, '0', STR_PAD_LEFT);
    $out = '';
    foreach (str_split($bits, 5) as $chunk) $out .= $alpha[bindec(str_pad($chunk, 5, '0'))];
    return $out;
}

function base32_decode(string $s): string {
    $alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    $bits = '';
    foreach (str_split(strtoupper(rtrim($s, '='))) as $c) {
        $p = strpos($alpha, $c);
        if ($p === false) return '';
        $bits .= str_pad(decbin($p), 5, '0', STR_PAD_LEFT);
    }
    $out = '';
    foreach (str_split($bits, 8) as $byte) if (strlen($byte) === 8) $out .= chr(bindec($byte));
    return $out;
}

function totp_code(string $secret, int $step): string {
    $key = base32_decode($secret);
    $h = hash_hmac('sha1', pack('N*', 0, $step), $key, true);
    $o = ord($h[19]) & 0xf;
    $n = ((ord($h[$o]) & 0x7f) << 24) | (ord($h[$o + 1]) << 16) | (ord($h[$o + 2]) << 8) | ord($h[$o + 3]);
    return str_pad((string)($n % 1000000), 6, '0', STR_PAD_LEFT);
}

function totp_verify(string $secret, string $code): bool {
    $code = preg_replace('/\s+/', '', $code);
    if (!preg_match('/^\d{6}$/', $code)) return false;
    $step = intdiv(time(), 30);
    foreach ([-1, 0, 1] as $d) if (hash_equals(totp_code($secret, $step + $d), $code)) return true;
    return false;
}

/* ---------- Sessions ---------- */

function session_hash(string $sid): string { return hash('sha256', $sid); }

function set_session_cookie(string $value, int $expires): void {
    setcookie(SESSION_COOKIE, $value, [
        'expires' => $expires, 'path' => '/', 'secure' => (bool)(cms_config()['SECURE_COOKIES'] ?? true),
        'httponly' => true, 'samesite' => 'Strict',
    ]);
}

function create_session(int $userId, bool $pending2fa): array {
    $sid = random_token();
    $csrf = random_token();
    db()->prepare('INSERT INTO sessions (id, user_id, csrf, ip, ua, created_at, last_seen, pending_2fa) VALUES (?,?,?,?,?,?,?,?)')
        ->execute([session_hash($sid), $userId, $csrf, client_ip(), substr($_SERVER['HTTP_USER_AGENT'] ?? '', 0, 255), now(), now(), $pending2fa ? 1 : 0]);
    set_session_cookie($sid, 0);
    return ['csrf' => $csrf];
}

function destroy_session(): void {
    $sid = $_COOKIE[SESSION_COOKIE] ?? '';
    if ($sid !== '') db()->prepare('DELETE FROM sessions WHERE id = ?')->execute([session_hash($sid)]);
    set_session_cookie('', time() - 3600);
}

/**
 * Local development only: sign in as the first admin without a password.
 * Needs DEV_AUTO_LOGIN => true in the config AND PHP's built-in dev server AND a request from this computer,
 * so it can never switch on under Apache/cPanel.
 */
function dev_auto_login(): ?array {
    if ((cms_config()['DEV_AUTO_LOGIN'] ?? false) !== true || PHP_SAPI !== 'cli-server') return null;
    if (!in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true)) return null;
    $uid = db()->query("SELECT id FROM users WHERE role = 'admin' AND active = 1 ORDER BY id LIMIT 1")->fetchColumn();
    if (!$uid) return null;
    $r = create_session((int)$uid, false);
    $st = db()->prepare('SELECT id AS uid, email, name, role, active, totp_enabled FROM users WHERE id = ?');
    $st->execute([$uid]);
    return $st->fetch() + ['csrf' => $r['csrf']];
}

/** Returns [session, user] or null. Enforces idle timeout. */
function current_session(bool $allowPending = false): ?array {
    $sid = $_COOKIE[SESSION_COOKIE] ?? '';
    if (!is_string($sid) || !preg_match('/^[a-f0-9]{64}$/', $sid)) return null;
    $st = db()->prepare('SELECT s.*, u.id AS uid, u.email, u.name, u.role, u.active, u.totp_enabled
                         FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?');
    $st->execute([session_hash($sid)]);
    $row = $st->fetch();
    if (!$row || !$row['active']) return null;
    $idle = (int)(cms_config()['SESSION_IDLE'] ?? 7200);
    if (strtotime($row['last_seen'] . ' UTC') < time() - $idle) {
        db()->prepare('DELETE FROM sessions WHERE id = ?')->execute([$row['id']]);
        return null;
    }
    // Absolute limit: sign in again at least every 12 hours, however active the session is
    if (strtotime($row['created_at'] . ' UTC') < time() - 12 * 3600) {
        db()->prepare('DELETE FROM sessions WHERE id = ?')->execute([$row['id']]);
        return null;
    }
    if ($row['pending_2fa'] && !$allowPending) return null;
    db()->prepare('UPDATE sessions SET last_seen = ? WHERE id = ?')->execute([now(), $row['id']]);
    return $row;
}

/** Require a logged-in user; for writes also require the CSRF header. */
function require_user(string $role = 'editor'): array {
    $s = current_session();
    if (!$s) fail(401, 'Not signed in');
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if (!in_array($method, ['GET', 'HEAD'], true)) {
        $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
        if (!is_string($token) || !hash_equals($s['csrf'], $token)) fail(403, 'Invalid CSRF token');
    }
    if ($role === 'admin' && $s['role'] !== 'admin') fail(403, 'Admins only');
    return $s;
}

function public_user(array $u): array {
    return [
        'id' => (int)($u['uid'] ?? $u['id']), 'email' => $u['email'], 'name' => $u['name'], 'role' => $u['role'],
        'totpEnabled' => (bool)$u['totp_enabled'],
    ];
}

/* ---------- Login ---------- */

function login(string $email, string $password): array {
    $pdo = db();
    $ip = client_ip();
    $since = gmdate('Y-m-d H:i:s', time() - 15 * 60);
    // Housekeeping: forget old failed attempts and expired sessions
    $pdo->prepare('DELETE FROM login_attempts WHERE at < ?')->execute([gmdate('Y-m-d H:i:s', time() - 7 * 86400)]);
    $pdo->prepare('DELETE FROM sessions WHERE last_seen < ?')->execute([gmdate('Y-m-d H:i:s', time() - 2 * 86400)]);
    $st = $pdo->prepare('SELECT COUNT(*) FROM login_attempts WHERE ip = ? AND at > ?');
    $st->execute([$ip, $since]);
    if ((int)$st->fetchColumn() >= MAX_ATTEMPTS_PER_IP) fail(429, 'Too many attempts. Try again in 15 minutes.');

    $st = $pdo->prepare('SELECT * FROM users WHERE email = ?');
    $st->execute([strtolower($email)]);
    $u = $st->fetch();

    // Always spend time hashing so response time doesn't reveal whether the email exists
    $hash = $u['password_hash'] ?? hash_password(random_token(8));
    $ok = password_verify($password, $hash);

    if ($u && $u['locked_until'] && strtotime($u['locked_until'] . ' UTC') > time()) {
        fail(423, 'Account temporarily locked after failed attempts. Try again later.');
    }
    if (!$u || !$u['active'] || !$u['password_hash'] || !$ok) {
        $pdo->prepare('INSERT INTO login_attempts (ip, email, at) VALUES (?,?,?)')->execute([$ip, strtolower($email), now()]);
        if ($u) {
            $fails = (int)$u['failed_logins'] + 1;
            $lock = $fails >= MAX_FAILS_PER_ACCOUNT ? gmdate('Y-m-d H:i:s', time() + LOCK_MINUTES * 60) : null;
            $pdo->prepare('UPDATE users SET failed_logins = ?, locked_until = ? WHERE id = ?')
                ->execute([$lock ? 0 : $fails, $lock, $u['id']]);
            if ($lock) audit((int)$u['id'], 'account_locked');
        }
        fail(401, 'Email or password is incorrect');
    }
    if (password_needs_rehash($u['password_hash'], defined('PASSWORD_ARGON2ID') ? PASSWORD_ARGON2ID : PASSWORD_BCRYPT)) {
        $pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([hash_password($password), $u['id']]);
    }
    $pdo->prepare('UPDATE users SET failed_logins = 0, locked_until = NULL WHERE id = ?')->execute([$u['id']]);
    destroy_session();
    $pending = (bool)$u['totp_enabled'];
    $sess = create_session((int)$u['id'], $pending);
    if (!$pending) {
        $pdo->prepare('UPDATE users SET last_login = ? WHERE id = ?')->execute([now(), $u['id']]);
        audit((int)$u['id'], 'login');
    }
    return ['needs2fa' => $pending, 'csrf' => $sess['csrf'], 'user' => $pending ? null : public_user($u)];
}

function complete_2fa(string $code): array {
    $s = current_session(true);
    if (!$s || !$s['pending_2fa']) fail(401, 'Not signed in');
    $cnt = db()->prepare('SELECT COUNT(*) FROM login_attempts WHERE ip = ? AND at > ?');
    $cnt->execute([client_ip(), gmdate('Y-m-d H:i:s', time() - 15 * 60)]);
    if ((int)$cnt->fetchColumn() >= MAX_ATTEMPTS_PER_IP) { destroy_session(); fail(429, 'Too many attempts. Try again in 15 minutes.'); }
    if (strtotime($s['created_at'] . ' UTC') < time() - 300) { destroy_session(); fail(401, 'Sign-in expired. Start again.'); }
    $st = db()->prepare('SELECT * FROM users WHERE id = ?');
    $st->execute([$s['user_id']]);
    $u = $st->fetch();
    if (!$u['totp_secret'] || !totp_verify($u['totp_secret'], $code)) {
        db()->prepare('INSERT INTO login_attempts (ip, email, at) VALUES (?,?,?)')->execute([client_ip(), $u['email'], now()]);
        fail(401, 'Invalid code');
    }
    // New session id after 2FA (prevents fixation of the half-authenticated session)
    destroy_session();
    $sess = create_session((int)$u['id'], false);
    db()->prepare('UPDATE users SET last_login = ? WHERE id = ?')->execute([now(), $u['id']]);
    audit((int)$u['id'], 'login');
    return ['csrf' => $sess['csrf'], 'user' => public_user($u)];
}

/* ---------- Invites / password setup ---------- */

function issue_setup_link(int $userId): string {
    $token = random_token();
    db()->prepare('UPDATE users SET setup_token_hash = ?, setup_expires = ? WHERE id = ?')
        ->execute([hash('sha256', $token), gmdate('Y-m-d H:i:s', time() + 72 * 3600), $userId]);
    return rtrim(cms_config()['SITE_URL'], '/') . '/admin/#/setup?token=' . $token;
}

function consume_setup_token(string $token, string $password): void {
    if (!preg_match('/^[a-f0-9]{64}$/', $token)) fail(400, 'Invalid link');
    $st = db()->prepare('SELECT * FROM users WHERE setup_token_hash = ?');
    $st->execute([hash('sha256', $token)]);
    $u = $st->fetch();
    if (!$u || strtotime($u['setup_expires'] . ' UTC') < time()) fail(400, 'This link is invalid or has expired');
    validate_password($password, $u['email']);
    db()->prepare('UPDATE users SET password_hash = ?, setup_token_hash = NULL, setup_expires = NULL, failed_logins = 0, locked_until = NULL WHERE id = ?')
        ->execute([hash_password($password), $u['id']]);
    db()->prepare('DELETE FROM sessions WHERE user_id = ?')->execute([$u['id']]);
    audit((int)$u['id'], 'password_set');
}
