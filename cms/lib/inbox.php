<?php
declare(strict_types=1);
/**
 * Inbox: every case request and newsletter signup sent from the website is saved here,
 * as well as emailed. Only admins can read it. CVs are kept in a private folder outside the website.
 */

const INBOX_KINDS = ['case', 'newsletter'];
const INBOX_MAX_FILE = 10 * 1024 * 1024;

/** Folder for CVs: config 'PRIVATE_DIR', else next to the SQLite file. Never inside the website. */
function inbox_private_dir(): ?string {
    $c = cms_config();
    $dir = $c['PRIVATE_DIR'] ?? null;
    if (!$dir && str_starts_with((string)$c['DB_DSN'], 'sqlite:')) $dir = dirname(substr((string)$c['DB_DSN'], 7)) . '/files';
    if (!$dir) return null;
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    if (!is_file("$dir/.htaccess")) @file_put_contents("$dir/.htaccess", "Require all denied\n");
    return is_dir($dir) ? $dir : null;
}

function inbox_clip($v, int $max): string {
    $s = trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', (string)$v) ?? '');
    return mb_substr($s, 0, $max);
}

/**
 * Called by the form scripts in api/. Returns the new id, or null if saving failed (the email still goes out).
 * $fields: plain key => value pairs shown in the admin. $file: ['name' => ..., 'base64' => ...] for a CV.
 */
function inbox_save(string $kind, string $name, string $email, string $phone, string $summary, array $fields, ?array $file = null): ?int {
    try {
        if (!in_array($kind, INBOX_KINDS, true)) return null;
        $clean = [];
        foreach ($fields as $k => $v) $clean[inbox_clip($k, 60)] = inbox_clip(is_scalar($v) ? $v : json_encode($v), 5000);
        $fileName = $filePath = null;
        if ($file && !empty($file['base64']) && ($dir = inbox_private_dir())) {
            $bin = base64_decode((string)$file['base64'], true);
            if ($bin !== false && strlen($bin) <= INBOX_MAX_FILE) {
                $fileName = preg_replace('/[^a-zA-Z0-9._-]/', '_', inbox_clip($file['name'] ?? 'CV.pdf', 120)) ?: 'CV.pdf';
                $ext = strtolower(pathinfo($fileName, PATHINFO_EXTENSION));
                $filePath = bin2hex(random_bytes(16)) . '.' . (in_array($ext, ['pdf', 'doc', 'docx'], true) ? $ext : 'bin');
                file_put_contents("$dir/$filePath", $bin);
                @chmod("$dir/$filePath", 0600);
            }
        }
        db()->prepare('INSERT INTO submissions (kind, name, email, phone, summary, data, file_name, file_path, ip, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)')
            ->execute([$kind, inbox_clip($name, 190), inbox_clip($email, 190), inbox_clip($phone, 64), inbox_clip($summary, 255),
                json_encode($clean, JSON_UNESCAPED_UNICODE), $fileName, $filePath, client_ip(), now()]);
        return (int)db()->lastInsertId();
    } catch (Throwable $e) {
        error_log('[cms inbox] ' . $e->getMessage());
        return null;
    }
}

function inbox_mark_sent(?int $id, bool $sent): void {
    if (!$id) return;
    try { db()->prepare('UPDATE submissions SET email_sent = ? WHERE id = ?')->execute([$sent ? 1 : 0, $id]); } catch (Throwable $e) {}
}

function inbox_row(array $r): array {
    return ['id' => (int)$r['id'], 'kind' => $r['kind'], 'name' => $r['name'], 'email' => $r['email'], 'phone' => $r['phone'],
        'summary' => $r['summary'], 'fields' => json_decode((string)$r['data'], true) ?: [], 'fileName' => $r['file_name'],
        'status' => $r['status'], 'emailSent' => (bool)$r['email_sent'], 'createdAt' => $r['created_at']];
}

function inbox_list(?string $kind): array {
    $sql = 'SELECT * FROM submissions' . ($kind ? ' WHERE kind = ?' : '') . ' ORDER BY id DESC LIMIT 1000';
    $st = db()->prepare($sql);
    $st->execute($kind ? [$kind] : []);
    return array_map('inbox_row', $st->fetchAll());
}

function inbox_counts(): array {
    $out = ['case' => 0, 'newsletter' => 0];
    foreach (db()->query("SELECT kind, COUNT(*) AS n FROM submissions WHERE status = 'new' GROUP BY kind")->fetchAll() as $r) $out[$r['kind']] = (int)$r['n'];
    return $out;
}

function inbox_get(int $id): array {
    $st = db()->prepare('SELECT * FROM submissions WHERE id = ?');
    $st->execute([$id]);
    $r = $st->fetch();
    if (!$r) fail(404, 'Not found');
    return $r;
}

function inbox_delete(int $id): void {
    $r = inbox_get($id);
    if ($r['file_path'] && ($dir = inbox_private_dir())) @unlink("$dir/" . basename((string)$r['file_path']));
    db()->prepare('DELETE FROM submissions WHERE id = ?')->execute([$id]);
}

/** Send the stored CV to a signed-in admin. */
function inbox_send_file(int $id): never {
    $r = inbox_get($id);
    $dir = inbox_private_dir();
    $path = $dir && $r['file_path'] ? "$dir/" . basename((string)$r['file_path']) : '';
    if (!$path || !is_file($path)) fail(404, 'File not found');
    $types = ['pdf' => 'application/pdf', 'doc' => 'application/msword', 'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    header('Content-Type: ' . ($types[pathinfo($path, PATHINFO_EXTENSION)] ?? 'application/octet-stream'));
    header('Content-Disposition: attachment; filename="' . preg_replace('/[^a-zA-Z0-9._-]/', '_', (string)$r['file_name']) . '"');
    header('Content-Length: ' . filesize($path));
    header('X-Content-Type-Options: nosniff');
    readfile($path);
    exit;
}

/** For the form scripts: load the CMS only if it is installed next to api/. */
function inbox_available(): bool { return true; }
