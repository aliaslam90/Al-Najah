<?php
/**
 * One-time CMS setup in the browser, for hosting without a Terminal. Not part of the website:
 * scripts/package-beta.sh adds it to the upload zip with a key hash and site address filled in.
 * Refuses to run without the key or once cms/config.php exists, and deletes itself when it succeeds.
 */
declare(strict_types=1);
const KEY_HASH = '__KEY_HASH__';
const SITE_URL = '__SITE_URL__';

ini_set('display_errors', '0');
header('Cache-Control: no-store');
header('Referrer-Policy: no-referrer');
header('X-Robots-Tag: noindex, nofollow');
header('X-Frame-Options: DENY');

$h = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES);
$cms = __DIR__ . '/cms';
$config = "$cms/config.php";
$error = ''; $link = ''; $removed = true;
$local = PHP_SAPI === 'cli-server';
$https = $local || (($_SERVER['HTTPS'] ?? '') !== '' && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';

if (is_file($config)) { http_response_code(404); exit('Already set up.'); }

if (!$https) {
    $error = 'Open this page with https:// first. Nothing can be entered over an insecure connection.';
} elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $in = fn(string $k) => is_string($_POST[$k] ?? null) ? trim($_POST[$k]) : '';
    $pass = is_string($_POST['db_pass'] ?? null) ? $_POST['db_pass'] : '';
    $email = strtolower($in('email'));
    $written = false;
    try {
        if (!hash_equals(KEY_HASH, hash('sha256', $in('key')))) { sleep(2); throw new DomainException('The setup key is missing or wrong. It is in SETUP-LINK.txt.'); }
        if (!preg_match('/^[A-Za-z0-9_]{1,64}$/', $in('db_name')) || !preg_match('/^[A-Za-z0-9_]{1,64}$/', $in('db_user'))) throw new DomainException('Check the database name and database user.');
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) throw new DomainException('Check the admin email.');
        $dsn = 'mysql:host=' . ($local ? '127.0.0.1;port=' . (getenv('TEST_DB_PORT') ?: '3306') : 'localhost') . ';dbname=' . $in('db_name') . ';charset=utf8mb4';
        try { new PDO($dsn, $in('db_user'), $pass, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]); }
        catch (PDOException $e) { throw new DomainException('Could not connect to the database. Check the name, user and password, and that the user has ALL PRIVILEGES.'); }

        $values = ['DB_DSN' => $dsn, 'DB_USER' => $in('db_user'), 'DB_PASS' => $pass, 'UPLOADS_URL' => '/uploads',
            'SITE_URL' => SITE_URL, 'PUBLIC_READ_ORIGINS' => [], 'SECURE_COOKIES' => true, 'SESSION_IDLE' => 7200];
        $fh = @fopen($config, 'x');
        if (!$fh) throw new DomainException('Could not create cms/config.php.');
        $written = true;
        @chmod($config, 0600);
        fwrite($fh, "<?php\nreturn ['PUBLIC_ROOT' => __DIR__ . '/..'] + " . var_export($values, true) . ";\n");
        fclose($fh);

        foreach (['bootstrap', 'http', 'auth', 'content'] as $f) require "$cms/lib/$f.php";
        $docs = json_decode((string)file_get_contents("$cms/seed/content.json"), true);
        if (!is_array($docs)) throw new DomainException('cms/seed/content.json is missing.');
        foreach ($docs as $key => $data) if (valid_doc_key($key) && !get_doc($key)) save_draft($key, $data, 0);
        publish(null, 0, 'First publish');
        $st = db()->prepare('SELECT id FROM users WHERE email = ?');
        $st->execute([$email]);
        $id = $st->fetchColumn();
        if (!$id) {
            db()->prepare("INSERT INTO users (email, name, role, created_at) VALUES (?,?,'admin',?)")->execute([$email, mb_substr($in('name'), 0, 120), now()]);
            $id = db()->lastInsertId();
        }
        audit(null, 'web_setup', $email);
        $link = issue_setup_link((int)$id);
        $removed = @unlink(__FILE__);
    } catch (Throwable $e) {
        if ($written) @unlink($config);
        if (!$e instanceof DomainException) error_log('[cms setup] ' . $e->getMessage());
        $error = $e instanceof DomainException ? $e->getMessage() : 'Setup failed. Details are in the hosting error log.';
    }
}
?><!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Al Najah CMS setup</title>
<style>body{font:16px/1.5 system-ui,sans-serif;background:#f5f5f5;color:#1f2937;margin:0;padding:32px 16px}main{max-width:460px;margin:auto;background:#fff;border-radius:16px;padding:28px}h1{font-size:22px;margin:0 0 6px}h2{font-size:15px;margin:24px 0 0}label{display:block;margin-top:14px;font-size:14px}input{display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:10px;font:inherit;border:1px solid #d4d4d4;border-radius:8px}button,.go{display:inline-block;margin-top:22px;padding:11px 20px;font:inherit;border:0;border-radius:8px;background:#1a1a1a;color:#fff;cursor:pointer;text-decoration:none}.err{background:#fef2f2;color:#991b1b;padding:10px 12px;border-radius:8px}</style></head><body><main>
<?php if ($link): ?>
<h1>The CMS is ready</h1><p>Now choose your admin password. The link works once, for 72 hours.</p>
<a class="go" href="<?= $h($link) ?>">Choose my password</a>
<?php if (!$removed): ?><p class="err">Delete <b>cms-setup.php</b> in File Manager now.</p><?php endif ?>
<?php else: ?>
<h1>Al Najah CMS setup</h1><p>Fill this in once. Use the database you made in cPanel → Database Wizard.</p>
<?php if ($error): ?><p class="err"><?= $h($error) ?></p><?php endif ?>
<?php if ($https): ?><form method="post" autocomplete="off"><label>One-time setup key<input name="key" required value="<?= $h($_POST['key'] ?? '') ?>"></label>
<h2>Database</h2>
<label>Database name<input name="db_name" required value="<?= $h($_POST['db_name'] ?? '') ?>"></label>
<label>Database user<input name="db_user" required value="<?= $h($_POST['db_user'] ?? '') ?>"></label>
<label>Database password<input name="db_pass" type="password" required autocomplete="new-password"></label>
<h2>Your admin login</h2>
<label>Your name<input name="name" value="<?= $h($_POST['name'] ?? '') ?>"></label>
<label>Your email<input name="email" type="email" required value="<?= $h($_POST['email'] ?? '') ?>"></label>
<button>Set up the CMS</button></form>
<?php endif ?>
<?php endif ?>
</main></body></html>
