<?php
declare(strict_types=1);

require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/http.php';
require __DIR__ . '/lib/auth.php';
require __DIR__ . '/lib/content.php';
require __DIR__ . '/lib/media.php';
require __DIR__ . '/lib/inbox.php';
require __DIR__ . '/lib/integrity.php';

ini_set('display_errors', '0');
security_headers();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$path = '/' . trim(preg_replace('#^.*?/cms(?=/|$)#', '', $path), '/');

try {
    require_same_origin();
    route($method, $path);
    fail(404, 'Not found');
} catch (HttpError $e) {
    json_out(['error' => $e->getMessage()] + $e->extra, $e->status);
} catch (Throwable $e) {
    error_log('[cms] ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
    json_out(['error' => 'Server error'], 500);
}

function route(string $m, string $p): void {
    $seg = explode('/', trim($p, '/'));

    /* ----- Auth ----- */
    if ($p === '/api/auth/login' && $m === 'POST') {
        $b = body();
        json_out(login(str_field($b, 'email', 190), str_field($b, 'password', 200)));
    }
    if ($p === '/api/auth/2fa' && $m === 'POST') {
        json_out(complete_2fa(str_field(body(), 'code', 30)));
    }
    if ($p === '/api/auth/logout' && $m === 'POST') {
        $s = current_session(true);
        if ($s) audit((int)$s['user_id'], 'logout');
        destroy_session();
        json_out(['ok' => true]);
    }
    if ($p === '/api/auth/me' && $m === 'GET') {
        $s = current_session() ?? dev_auto_login();
        if (!$s) fail(401, 'Not signed in');
        json_out(['user' => public_user($s), 'csrf' => $s['csrf']]);
    }
    if ($p === '/api/auth/setup' && $m === 'POST') {
        $b = body();
        consume_setup_token(str_field($b, 'token', 64), str_field($b, 'password', 200));
        json_out(['ok' => true]);
    }
    if ($p === '/api/auth/password' && $m === 'POST') {
        $s = require_user();
        $b = body();
        $st = db()->prepare('SELECT password_hash FROM users WHERE id = ?');
        $st->execute([$s['user_id']]);
        if (!password_verify(str_field($b, 'current', 200), (string)$st->fetchColumn())) fail(401, 'Current password is incorrect');
        $new = str_field($b, 'password', 200);
        validate_password($new, $s['email']);
        db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([hash_password($new), $s['user_id']]);
        db()->prepare('DELETE FROM sessions WHERE user_id = ? AND id <> ?')->execute([$s['user_id'], $s['id']]);
        audit((int)$s['user_id'], 'password_change');
        json_out(['ok' => true]);
    }
    if ($p === '/api/auth/2fa/enroll' && $m === 'POST') {
        $s = require_user();
        if ($s['totp_enabled']) fail(409, 'Two-step login is already on');
        $secret = base32_encode(random_bytes(20));
        db()->prepare('UPDATE users SET totp_secret = ? WHERE id = ? AND totp_enabled = 0')->execute([$secret, $s['user_id']]);
        $label = rawurlencode('Al Najah CMS:' . $s['email']);
        json_out(['secret' => $secret, 'uri' => "otpauth://totp/$label?secret=$secret&issuer=" . rawurlencode('Al Najah CMS')]);
    }
    if ($p === '/api/auth/2fa/confirm' && $m === 'POST') {
        $s = require_user();
        if ($s['totp_enabled']) fail(409, 'Two-step login is already on');
        $st = db()->prepare('SELECT totp_secret FROM users WHERE id = ?');
        $st->execute([$s['user_id']]);
        $secret = (string)$st->fetchColumn();
        if (!$secret || !totp_accept((int)$s['user_id'], $secret, str_field(body(), 'code', 10))) fail(422, 'Code did not match. Try again.');
        db()->prepare('UPDATE users SET totp_enabled = 1 WHERE id = ?')->execute([$s['user_id']]);
        db()->prepare('DELETE FROM sessions WHERE user_id = ? AND id <> ?')->execute([$s['user_id'], $s['id']]);
        audit((int)$s['user_id'], '2fa_enabled');
        json_out(['ok' => true, 'recoveryCodes' => new_recovery_codes((int)$s['user_id'])]);
    }
    if ($p === '/api/auth/2fa/recovery' && $m === 'POST') {
        $s = require_user();
        begin_attempt('2fa:' . $s['email'], MAX_FAILS_PER_ACCOUNT);
        $st = db()->prepare('SELECT totp_secret FROM users WHERE id = ?');
        $st->execute([$s['user_id']]);
        if (!totp_accept((int)$s['user_id'], (string)$st->fetchColumn(), str_field(body(), 'code', 10))) fail(422, 'Code did not match. Wait for a new code and try again.');
        clear_attempts($s['email']);
        audit((int)$s['user_id'], 'recovery_codes_new');
        json_out(['recoveryCodes' => new_recovery_codes((int)$s['user_id'])]);
    }

    /* ----- Content ----- */
    if ($p === '/api/docs' && $m === 'GET') {
        require_user();
        json_out(['docs' => list_docs()]);
    }
    if (($seg[1] ?? '') === 'docs' && isset($seg[2]) && count($seg) === 3) {
        $key = urldecode($seg[2]);
        if (!valid_doc_key($key)) fail(400, 'Invalid document');
        if ($m === 'GET') { require_user(); json_out(['doc' => get_doc($key)]); }
        if ($m === 'PUT') {
            $s = require_user();
            if (str_starts_with($key, 'settings:') && $s['role'] !== 'admin') fail(403, 'Admins only');
            $b = body();
            if (!array_key_exists('data', $b)) fail(422, 'data is required');
            // The editor sends the version it opened: don't silently overwrite someone else's newer changes
            if (isset($b['rev']) && ($cur = get_doc($key)) && $cur['rev'] !== $b['rev']) {
                fail(409, 'Someone else changed this page while you were editing. Copy your text, then reload to get the newest version.');
            }
            save_draft($key, $b['data'], (int)$s['user_id']);
            audit((int)$s['user_id'], 'save_draft', $key);
            json_out(['doc' => get_doc($key)]);
        }
    }
    if ($p === '/api/publish' && $m === 'POST') {
        $s = require_user();
        $b = body();
        $keys = null;
        if (isset($b['keys'])) {
            if (!is_array($b['keys'])) fail(422, 'keys must be a list');
            $keys = array_values(array_filter($b['keys'], fn($k) => is_string($k) && valid_doc_key($k)));
            if ($s['role'] !== 'admin' && array_filter($keys, fn($k) => str_starts_with($k, 'settings:'))) fail(403, 'Admins only');
        } elseif ($s['role'] !== 'admin') {
            $keys = array_values(array_filter(array_column(list_docs(), 'key'), fn($k) => !str_starts_with($k, 'settings:')));
        }
        json_out(['published' => publish($keys, (int)$s['user_id'], is_string($b['note'] ?? null) ? $b['note'] : '')]);
    }
    if (($seg[1] ?? '') === 'revisions') {
        if ($m === 'GET' && isset($seg[2]) && count($seg) === 3) {
            require_user();
            $key = urldecode($seg[2]);
            if (!valid_doc_key($key)) fail(400, 'Invalid document');
            json_out(['revisions' => list_revisions($key)]);
        }
        if ($m === 'POST' && isset($seg[3]) && $seg[3] === 'restore' && ctype_digit($seg[2])) {
            $s = require_user('admin');
            json_out(['restored' => restore_revision((int)$seg[2], (int)$s['user_id'])]);
        }
    }
    // Draft preview of the whole site (signed-in users only): same shape as site.json but with drafts
    if ($p === '/api/preview' && $m === 'GET') {
        require_user();
        $site = ['version' => 1, 'preview' => true, 'pages' => [], 'collections' => [], 'settings' => [], 'global' => []];
        $map = ['page' => 'pages', 'collection' => 'collections', 'settings' => 'settings', 'global' => 'global'];
        foreach (db()->query('SELECT doc_key, draft FROM content_docs')->fetchAll() as $r) {
            [$t, $n] = explode(':', $r['doc_key'], 2);
            $site[$map[$t]][$n] = json_decode($r['draft'], true);
        }
        foreach ($map as $group) if (!$site[$group]) $site[$group] = new stdClass();
        json_out($site);
    }

    /* ----- Media ----- */
    if ($p === '/api/media' && $m === 'GET') { require_user(); json_out(['media' => list_media()]); }
    if ($p === '/api/media' && $m === 'POST') {
        $s = require_user();
        if (!isset($_FILES['file'])) fail(400, 'No file');
        json_out(['media' => handle_upload($_FILES['file'], (int)$s['user_id'])], 201);
    }
    if (($seg[1] ?? '') === 'media' && isset($seg[2]) && ctype_digit($seg[2])) {
        $id = (int)$seg[2];
        if ($m === 'PATCH') {
            $s = require_user();
            $b = body();
            db()->prepare('UPDATE media SET alt_en = ?, alt_ar = ? WHERE id = ?')
                ->execute([str_field($b, 'altEn', 255, false), str_field($b, 'altAr', 255, false), $id]);
            json_out(['media' => media_row($id)]);
        }
        if ($m === 'DELETE') { $s = require_user(); delete_media($id, (int)$s['user_id']); json_out(['ok' => true]); }
    }

    /* ----- Users (admin) ----- */
    if ($p === '/api/users' && $m === 'GET') {
        require_user('admin');
        $rows = db()->query('SELECT id, email, name, role, active, totp_enabled, last_login, created_at, password_hash IS NOT NULL AS has_pw FROM users ORDER BY id')->fetchAll();
        $locked = locked_emails();
        json_out(['users' => array_map(fn($u) => [
            'id' => (int)$u['id'], 'email' => $u['email'], 'name' => $u['name'], 'role' => $u['role'], 'active' => (bool)$u['active'],
            'totpEnabled' => (bool)$u['totp_enabled'], 'lastLogin' => $u['last_login'], 'createdAt' => $u['created_at'],
            'invitePending' => !$u['has_pw'], 'locked' => in_array($u['email'], $locked, true),
        ], $rows)]);
    }
    if ($p === '/api/users' && $m === 'POST') {
        $s = require_user('admin');
        $b = body();
        $email = strtolower(str_field($b, 'email', 190));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail(422, 'Invalid email');
        $role = in_array($b['role'] ?? '', ['admin', 'editor'], true) ? $b['role'] : 'editor';
        $dup = db()->prepare('SELECT 1 FROM users WHERE email = ?');
        $dup->execute([$email]);
        if ($dup->fetchColumn()) fail(409, 'A user with that email already exists');
        db()->prepare('INSERT INTO users (email, name, role, created_at) VALUES (?,?,?,?)')
            ->execute([$email, str_field($b, 'name', 120, false), $role, now()]);
        $id = (int)db()->lastInsertId();
        audit((int)$s['user_id'], 'user_invite', $email, ['role' => $role]);
        json_out(['id' => $id, 'setupLink' => issue_setup_link($id)], 201);
    }
    if (($seg[1] ?? '') === 'users' && isset($seg[2]) && ctype_digit($seg[2])) {
        $s = require_user('admin');
        $id = (int)$seg[2];
        if ($m === 'PATCH') {
            $b = body();
            if ($id === (int)$s['user_id'] && (isset($b['role']) && $b['role'] !== 'admin' || array_key_exists('active', $b) && !$b['active'])) {
                fail(422, 'You cannot demote or disable yourself');
            }
            if (isset($b['role']) && in_array($b['role'], ['admin', 'editor'], true)) db()->prepare('UPDATE users SET role = ? WHERE id = ?')->execute([$b['role'], $id]);
            if (isset($b['name'])) db()->prepare('UPDATE users SET name = ? WHERE id = ?')->execute([str_field($b, 'name', 120, false), $id]);
            if (isset($b['active'])) {
                db()->prepare('UPDATE users SET active = ? WHERE id = ?')->execute([$b['active'] ? 1 : 0, $id]);
                if (!$b['active']) db()->prepare('DELETE FROM sessions WHERE user_id = ?')->execute([$id]);
            }
            if (!empty($b['unlock'])) {
                $em = db()->prepare('SELECT email FROM users WHERE id = ?');
                $em->execute([$id]);
                clear_attempts((string)$em->fetchColumn());
            }
            if (!empty($b['reset2fa'])) db()->prepare('UPDATE users SET totp_enabled = 0, totp_secret = NULL, totp_last_step = 0 WHERE id = ?')->execute([$id]);
            if (!empty($b['reset2fa'])) foreach (['recovery_codes', 'sessions'] as $t) db()->prepare("DELETE FROM $t WHERE user_id = ?")->execute([$id]);
            audit((int)$s['user_id'], 'user_update', (string)$id, array_intersect_key($b, array_flip(['role', 'active', 'unlock', 'reset2fa'])));
            $out = ['ok' => true];
            if (!empty($b['resetPassword'])) {
                $out['setupLink'] = issue_setup_link($id);
                db()->prepare('DELETE FROM sessions WHERE user_id = ?')->execute([$id]);
            }
            json_out($out);
        }
        if ($m === 'DELETE') {
            if ($id === (int)$s['user_id']) fail(422, 'You cannot delete yourself');
            db()->prepare('DELETE FROM sessions WHERE user_id = ?')->execute([$id]);
            db()->prepare('DELETE FROM recovery_codes WHERE user_id = ?')->execute([$id]);
            db()->prepare('DELETE FROM users WHERE id = ?')->execute([$id]);
            audit((int)$s['user_id'], 'user_delete', (string)$id);
            json_out(['ok' => true]);
        }
    }

    /* ----- Inbox: website form submissions (admin) ----- */
    if ($p === '/api/inbox' && $m === 'GET') {
        require_user('admin');
        $kind = in_array($_GET['kind'] ?? '', INBOX_KINDS, true) ? $_GET['kind'] : null;
        json_out(['items' => inbox_list($kind), 'counts' => inbox_counts()]);
    }
    if ($p === '/api/inbox/counts' && $m === 'GET') {
        $s = require_user();
        json_out(['counts' => $s['role'] === 'admin' ? inbox_counts() : null]);
    }
    if (($seg[1] ?? '') === 'inbox' && isset($seg[2]) && ctype_digit($seg[2])) {
        $s = require_user('admin');
        $id = (int)$seg[2];
        if (($seg[3] ?? '') === 'file' && $m === 'GET') { audit((int)$s['user_id'], 'inbox_file', (string)$id); inbox_send_file($id); }
        if ($m === 'PATCH') {
            $status = (string)(body()['status'] ?? '');
            if (!in_array($status, ['new', 'done'], true)) fail(422, 'Invalid status');
            inbox_get($id);
            db()->prepare('UPDATE submissions SET status = ? WHERE id = ?')->execute([$status, $id]);
            json_out(['ok' => true]);
        }
        if ($m === 'DELETE') { inbox_delete($id); audit((int)$s['user_id'], 'inbox_delete', (string)$id); json_out(['ok' => true]); }
    }

    /* ----- File change monitoring (admin) ----- */
    if ($p === '/api/integrity' && $m === 'GET') { $s = require_user('admin'); json_out(integrity_status((int)$s['user_id'])); }
    if ($p === '/api/integrity/scan' && $m === 'POST') { $s = require_user('admin'); json_out(integrity_scan((int)$s['user_id'])); }
    if ($p === '/api/integrity/approve' && $m === 'POST') { $s = require_user('admin'); json_out(integrity_approve((int)$s['user_id'])); }

    /* ----- Audit log (admin) ----- */
    if ($p === '/api/audit' && $m === 'GET') {
        require_user('admin');
        $rows = db()->query('SELECT a.*, u.email FROM audit_log a LEFT JOIN users u ON u.id = a.user_id ORDER BY a.id DESC LIMIT 300')->fetchAll();
        json_out(['entries' => array_map(fn($r) => ['id' => (int)$r['id'], 'user' => $r['email'], 'action' => $r['action'],
            'target' => $r['target'], 'ip' => $r['ip'], 'at' => $r['created_at']], $rows)]);
    }
}
