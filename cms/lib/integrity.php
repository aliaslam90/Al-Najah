<?php
declare(strict_types=1);

/**
 * File change monitoring. cms/files.json (made by scripts/package-site.sh) lists the fingerprint of every file in
 * the installed version. A check reports files that were changed, removed or added since then, so a planted script
 * or edited page is noticed. Server-specific files are compared with the fingerprints an admin last approved,
 * which are kept in the database rather than next to the files.
 */
const INTEGRITY_EVERY = 86400;
const INTEGRITY_LOCAL = ['cms/config.php', 'cms/files.json', '.user.ini', 'php.ini'];
const INTEGRITY_VOLATILE = ['content/site.json', 'sitemap.xml'];

function meta_get(string $k): ?array {
    $st = db()->prepare('SELECT v FROM cms_meta WHERE k = ?');
    $st->execute([$k]);
    $v = $st->fetchColumn();
    return is_string($v) ? (json_decode($v, true) ?: null) : null;
}

function meta_set(string $k, array $v): void {
    db()->prepare('REPLACE INTO cms_meta (k, v) VALUES (?, ?)')->execute([$k, json_encode($v, JSON_UNESCAPED_SLASHES)]);
}

function integrity_local_hashes(string $root): array {
    $out = [];
    foreach (INTEGRITY_LOCAL as $f) if (is_file("$root/$f")) $out[$f] = (string)@hash_file('sha256', "$root/$f");
    return $out;
}

function integrity_scan(?int $userId = null): array {
    $root = (string)realpath(cms_config()['PUBLIC_ROOT']);
    $list = json_decode((string)@file_get_contents(__DIR__ . '/../files.json'), true);
    if (!is_array($list) || !$list) return ['at' => now(), 'available' => false, 'checked' => 0, 'issues' => []];

    $issues = [];
    foreach ($list as $f => $hash) {
        if (!is_file("$root/$f")) $issues[] = ['type' => 'missing', 'file' => $f];
        elseif (!hash_equals($hash, (string)@hash_file('sha256', "$root/$f"))) $issues[] = ['type' => 'changed', 'file' => $f];
    }
    $local = integrity_local_hashes($root);
    $approved = meta_get('integrity_approved');
    if ($approved === null) { meta_set('integrity_approved', $local); $approved = $local; }
    foreach (INTEGRITY_LOCAL as $f) {
        if (($local[$f] ?? null) === ($approved[$f] ?? null)) continue;
        $issues[] = ['type' => !isset($local[$f]) ? 'missing' : (isset($approved[$f]) ? 'changed' : 'added'), 'file' => $f, 'approvable' => true];
    }

    // Rules the CMS writes itself: compare with exactly what it writes
    $rules = ['content/.htaccess' => content_htaccess(), 'uploads/.htaccess' => uploads_htaccess()];
    foreach ($rules as $f => $text) if (is_file("$root/$f") ? file_get_contents("$root/$f") !== $text : is_dir(dirname("$root/$f"))) {
        $issues[] = ['type' => is_file("$root/$f") ? 'changed' : 'missing', 'file' => $f];
    }

    $known = $list + $rules + array_flip(INTEGRITY_LOCAL) + array_flip(INTEGRITY_VOLATILE);
    $media = array_flip(db()->query('SELECT filename FROM media')->fetchAll(PDO::FETCH_COLUMN));
    $n = 0;
    $dirs = [''];
    while ($dirs && $n < 20000) {
        $dir = array_pop($dirs);
        foreach (@scandir("$root/$dir") ?: [] as $name) {
            if ($name === '.' || $name === '..') continue;
            $rel = ltrim("$dir/$name", '/');
            $n++;
            if (is_link("$root/$rel")) { $issues[] = ['type' => 'added', 'file' => $rel]; continue; }
            if (is_dir("$root/$rel")) { $dirs[] = $rel; continue; }
            if (isset($known[$rel])) continue;
            // Uploaded media must also be in the media library
            if (preg_match('#^uploads/([0-9]{6}-[a-f0-9]{20}r?)(-800)?\.(webp|mp4)$#', $rel, $m) && isset($media["$m[1].$m[3]"])) continue;
            // Certificate renewal leaves plain token files here
            if (preg_match('#^\.well-known/(acme-challenge|pki-validation)/[A-Za-z0-9_-]+(\.txt)?$#', $rel)) continue;
            $issues[] = ['type' => 'added', 'file' => $rel];
        }
    }
    $issues = array_slice($issues, 0, 200);
    $result = ['at' => now(), 'available' => true, 'checked' => $n, 'issues' => $issues];
    $before = meta_get('integrity_last')['issues'] ?? [];
    meta_set('integrity_last', $result);
    if ($issues && $issues != $before) audit($userId, 'files_changed', implode(', ', array_column($issues, 'file')), $issues);
    return $result;
}

/** Last result, or a new check when it is more than a day old. */
function integrity_status(?int $userId): array {
    $last = meta_get('integrity_last');
    return $last && strtotime($last['at'] . ' UTC') > time() - INTEGRITY_EVERY ? $last : integrity_scan($userId);
}

/** Approve the current server-specific files (settings, server rules). Files of the website itself can't be approved here. */
function integrity_approve(int $userId): array {
    meta_set('integrity_approved', integrity_local_hashes((string)realpath(cms_config()['PUBLIC_ROOT'])));
    audit($userId, 'files_approved');
    return integrity_scan($userId);
}
