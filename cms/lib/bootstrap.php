<?php
declare(strict_types=1);

const CMS_VERSION = 4;

function cms_config(): array {
    static $cfg = null;
    if ($cfg === null) {
        $file = getenv('CMS_CONFIG') ?: __DIR__ . '/../config.php';
        if (!is_file($file)) {
            throw new RuntimeException('CMS config.php missing. Copy config.sample.php to config.php.');
        }
        $cfg = require $file;
    }
    return $cfg;
}

function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    $c = cms_config();
    $pdo = new PDO($c['DB_DSN'], $c['DB_USER'] ?? null, $c['DB_PASS'] ?? null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    if (db_is_sqlite($pdo)) {
        $pdo->exec('PRAGMA foreign_keys = ON');
        $pdo->exec('PRAGMA journal_mode = WAL');
    }
    migrate($pdo);
    return $pdo;
}

function db_is_sqlite(?PDO $pdo = null): bool {
    return ($pdo ?? db())->getAttribute(PDO::ATTR_DRIVER_NAME) === 'sqlite';
}

function now(): string { return gmdate('Y-m-d H:i:s'); }

function migrate(PDO $pdo): void {
    $sqlite = db_is_sqlite($pdo);
    $id   = $sqlite ? 'INTEGER PRIMARY KEY AUTOINCREMENT' : 'INT UNSIGNED AUTO_INCREMENT PRIMARY KEY';
    $text = $sqlite ? 'TEXT' : 'LONGTEXT';
    $str  = fn(int $n) => $sqlite ? 'TEXT' : "VARCHAR($n)";
    $opts = $sqlite ? '' : ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';

    // Normal requests only read here; tables are created or changed only when a new version is installed
    try { $ver = (int)($pdo->query("SELECT v FROM cms_meta WHERE k='version'")->fetchColumn() ?: 0); }
    catch (PDOException $e) {
        $pdo->exec("CREATE TABLE IF NOT EXISTS cms_meta (k {$str(64)} PRIMARY KEY, v $text)$opts");
        $ver = 0;
    }
    if ($ver >= CMS_VERSION) return;

    $tables = [
        "CREATE TABLE IF NOT EXISTS users (
            id $id, email {$str(190)} NOT NULL UNIQUE, name {$str(120)} NOT NULL DEFAULT '',
            role {$str(16)} NOT NULL DEFAULT 'editor', password_hash {$str(255)} NULL,
            totp_secret {$str(64)} NULL, totp_enabled INTEGER NOT NULL DEFAULT 0,
            active INTEGER NOT NULL DEFAULT 1, setup_token_hash {$str(64)} NULL, setup_expires {$str(19)} NULL,
            failed_logins INTEGER NOT NULL DEFAULT 0, locked_until {$str(19)} NULL,
            created_at {$str(19)} NOT NULL, last_login {$str(19)} NULL)$opts",
        "CREATE TABLE IF NOT EXISTS sessions (
            id {$str(64)} PRIMARY KEY, user_id INTEGER NOT NULL, csrf {$str(64)} NOT NULL,
            ip {$str(64)} NOT NULL DEFAULT '', ua {$str(255)} NOT NULL DEFAULT '',
            created_at {$str(19)} NOT NULL, last_seen {$str(19)} NOT NULL, pending_2fa INTEGER NOT NULL DEFAULT 0)$opts",
        "CREATE TABLE IF NOT EXISTS login_attempts (id $id, ip {$str(64)} NOT NULL, email {$str(190)} NOT NULL, at {$str(19)} NOT NULL)$opts",
        // One-time codes for signing in when the authenticator phone is lost (stored hashed)
        "CREATE TABLE IF NOT EXISTS recovery_codes (id $id, user_id INTEGER NOT NULL, code_hash {$str(64)} NOT NULL, used_at {$str(19)} NULL)$opts",
        "CREATE TABLE IF NOT EXISTS content_docs (
            doc_key {$str(120)} PRIMARY KEY, draft $text NOT NULL, published $text NULL,
            updated_by INTEGER NULL, updated_at {$str(19)} NOT NULL, published_at {$str(19)} NULL)$opts",
        "CREATE TABLE IF NOT EXISTS revisions (
            id $id, doc_key {$str(120)} NOT NULL, data $text NOT NULL, user_id INTEGER NULL,
            note {$str(255)} NOT NULL DEFAULT '', created_at {$str(19)} NOT NULL)$opts",
        "CREATE TABLE IF NOT EXISTS media (
            id $id, filename {$str(190)} NOT NULL, original_name {$str(255)} NOT NULL DEFAULT '',
            width INTEGER NOT NULL DEFAULT 0, height INTEGER NOT NULL DEFAULT 0, bytes INTEGER NOT NULL DEFAULT 0,
            alt_en {$str(255)} NOT NULL DEFAULT '', alt_ar {$str(255)} NOT NULL DEFAULT '',
            user_id INTEGER NULL, created_at {$str(19)} NOT NULL)$opts",
        "CREATE TABLE IF NOT EXISTS audit_log (
            id $id, user_id INTEGER NULL, action {$str(64)} NOT NULL, target {$str(190)} NOT NULL DEFAULT '',
            detail $text NULL, ip {$str(64)} NOT NULL DEFAULT '', created_at {$str(19)} NOT NULL)$opts",
        // Website form submissions (bookings, contact messages, job applications)
        "CREATE TABLE IF NOT EXISTS submissions (
            id $id, kind {$str(16)} NOT NULL, name {$str(190)} NOT NULL DEFAULT '', email {$str(190)} NOT NULL DEFAULT '',
            phone {$str(64)} NOT NULL DEFAULT '', summary {$str(255)} NOT NULL DEFAULT '', data $text NOT NULL,
            file_name {$str(190)} NULL, file_path {$str(255)} NULL, status {$str(16)} NOT NULL DEFAULT 'new',
            email_sent INTEGER NOT NULL DEFAULT 0, ip {$str(64)} NOT NULL DEFAULT '', created_at {$str(19)} NOT NULL)$opts",
    ];
    foreach ($tables as $sql) $pdo->exec($sql);
    foreach (['CREATE INDEX IF NOT EXISTS idx_rev_doc ON revisions(doc_key, id)',
              'CREATE INDEX IF NOT EXISTS idx_attempts ON login_attempts(ip, at)',
              'CREATE INDEX IF NOT EXISTS idx_sub_kind ON submissions(kind, id)'] as $sql) {
        try { $pdo->exec($sql); } catch (PDOException $e) {
            // MySQL < 8 has no IF NOT EXISTS for indexes; ignore "duplicate key name"
            $pdo->exec(str_replace('IF NOT EXISTS ', '', $sql));
        }
    }
    // Version 3: remember the last used 2FA code so it cannot be used twice
    try { $pdo->query('SELECT totp_last_step FROM users LIMIT 1'); } catch (PDOException $e) {
        try { $pdo->exec('ALTER TABLE users ADD COLUMN totp_last_step ' . ($sqlite ? 'INTEGER' : 'BIGINT') . ' NOT NULL DEFAULT 0'); }
        catch (PDOException $e2) { $pdo->query('SELECT totp_last_step FROM users LIMIT 1'); } // another request added it first
    }
    $up = $sqlite ? "INSERT OR REPLACE INTO cms_meta (k, v) VALUES ('version', ?)"
                  : "REPLACE INTO cms_meta (k, v) VALUES ('version', ?)";
    $pdo->prepare($up)->execute([(string)CMS_VERSION]);
}

function client_ip(): string {
    return substr($_SERVER['REMOTE_ADDR'] ?? 'cli', 0, 64);
}

function audit(?int $userId, string $action, string $target = '', $detail = null): void {
    // The target column is 190 characters on MySQL: keep long targets (e.g. "publish everything") in the detail.
    if (mb_strlen($target) > 190) {
        $detail = ['target' => $target] + (is_array($detail) ? $detail : ($detail === null ? [] : ['detail' => $detail]));
        $target = mb_substr($target, 0, 186) . ' …';
    }
    db()->prepare('INSERT INTO audit_log (user_id, action, target, detail, ip, created_at) VALUES (?,?,?,?,?,?)')
        ->execute([$userId, $action, $target, $detail === null ? null : json_encode($detail), client_ip(), now()]);
}

function random_token(int $bytes = 32): string { return bin2hex(random_bytes($bytes)); }
