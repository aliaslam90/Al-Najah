<?php
/**
 * Command line only. Examples:
 *   php cms/setup.php admin you@example.com "Your Name"   -> creates an admin and prints a one-time setup link
 *   php cms/setup.php seed cms/seed/content.json          -> loads content as drafts (only docs that don't exist yet)
 *   php cms/setup.php seed cms/seed/content.json --force  -> overwrites drafts too
 *   php cms/setup.php publish                             -> publishes all drafts and writes content/site.json
 */
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }

require __DIR__ . '/lib/bootstrap.php';
require __DIR__ . '/lib/http.php';
require __DIR__ . '/lib/auth.php';
require __DIR__ . '/lib/content.php';

try {
    $cmd = $argv[1] ?? '';
    if ($cmd === 'admin') {
        $email = strtolower($argv[2] ?? '');
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) exit("Usage: php setup.php admin EMAIL [NAME]\n");
        $st = db()->prepare('SELECT id FROM users WHERE email = ?');
        $st->execute([$email]);
        $id = $st->fetchColumn();
        if (!$id) {
            db()->prepare("INSERT INTO users (email, name, role, created_at) VALUES (?,?,'admin',?)")->execute([$email, $argv[3] ?? '', now()]);
            $id = db()->lastInsertId();
        } else {
            db()->prepare("UPDATE users SET role = 'admin', active = 1 WHERE id = ?")->execute([$id]);
        }
        audit(null, 'cli_admin', $email);
        echo "Admin ready: $email\nOne-time setup link (valid 72 hours):\n" . issue_setup_link((int)$id) . "\n";
    } elseif ($cmd === 'seed') {
        $file = $argv[2] ?? '';
        $force = in_array('--force', $argv, true);
        $docs = json_decode((string)@file_get_contents($file), true);
        if (!is_array($docs)) exit("Could not read $file\n");
        $n = 0;
        foreach ($docs as $key => $data) {
            if (!valid_doc_key($key)) { echo "skip invalid key $key\n"; continue; }
            if (!$force && get_doc($key)) continue;
            save_draft($key, $data, 0);
            $n++;
        }
        audit(null, 'cli_seed', basename($file), ['docs' => $n]);
        echo "Seeded $n documents\n";
    } elseif ($cmd === 'publish') {
        $done = publish(null, 0, 'Published from command line');
        echo 'Published: ' . (implode(', ', $done) ?: 'nothing new') . "\nWrote content/site.json and sitemap.xml\n";
    } else {
        echo "Commands: admin EMAIL [NAME] | seed FILE [--force] | publish\n";
    }
} catch (HttpError $e) {
    fwrite(STDERR, 'Error: ' . $e->getMessage() . "\n");
    exit(1);
}
