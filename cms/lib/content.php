<?php
declare(strict_types=1);

/** Doc keys: page:home, collection:doctors, settings:site, global:header ... */
function valid_doc_key(string $key): bool {
    return (bool)preg_match('/^(page|collection|settings|global):[a-z0-9][a-z0-9-]{0,60}$/', $key);
}

const RICH_TAGS = ['p' => [], 'br' => [], 'strong' => [], 'b' => [], 'em' => [], 'i' => [], 'u' => [],
    'ul' => [], 'ol' => [], 'li' => [], 'h3' => [], 'h4' => [], 'a' => ['href']];

/** Allowlist HTML sanitizer for rich-text fields (keys ending in "Html"). */
function sanitize_html(string $html): string {
    if (trim($html) === '') return '';
    $doc = new DOMDocument();
    libxml_use_internal_errors(true);
    $doc->loadHTML('<?xml encoding="utf-8"?><div id="root">' . $html . '</div>', LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD | LIBXML_NONET);
    libxml_clear_errors();
    $root = $doc->getElementById('root');
    if (!$root) return htmlspecialchars($html, ENT_QUOTES);
    $clean = function (DOMNode $node) use (&$clean, $doc) {
        foreach (iterator_to_array($node->childNodes) as $child) {
            if ($child instanceof DOMText) continue;
            if (!($child instanceof DOMElement)) { $node->removeChild($child); continue; }
            $tag = strtolower($child->tagName);
            if (!array_key_exists($tag, RICH_TAGS)) {
                if (in_array($tag, ['script', 'style', 'iframe', 'object', 'embed', 'svg', 'math', 'form', 'template'], true)) {
                    $node->removeChild($child);
                } else {
                    $clean($child);
                    while ($child->firstChild) $node->insertBefore($child->firstChild, $child);
                    $node->removeChild($child);
                }
                continue;
            }
            foreach (iterator_to_array($child->attributes) as $attr) {
                if (!in_array($attr->name, RICH_TAGS[$tag], true)) $child->removeAttribute($attr->name);
            }
            if ($tag === 'a') {
                $href = trim($child->getAttribute('href'));
                if (!preg_match('#^(https?://|mailto:|tel:|/)#i', $href) || str_starts_with($href, '//')) {
                    $child->removeAttribute('href');
                } else {
                    if (preg_match('#^https?://#i', $href)) {
                        $child->setAttribute('target', '_blank');
                        $child->setAttribute('rel', 'noopener noreferrer');
                    }
                }
            }
            $clean($child);
        }
    };
    $clean($root);
    $out = '';
    foreach ($root->childNodes as $c) $out .= $doc->saveHTML($c);
    return $out;
}

/**
 * Walk content: strip control chars, cap sizes, sanitize *Html fields, validate URLs in image/href fields.
 */
function sanitize_content($v, string $key = '', int $depth = 0) {
    if ($depth > 20) fail(422, 'Content nested too deeply');
    if (is_array($v)) {
        if (count($v) > 2000) fail(422, 'Too many items');
        $out = [];
        foreach ($v as $k => $item) {
            if (is_string($k) && (!preg_match('/^[A-Za-z0-9_-]{1,64}$/', $k) || in_array(strtolower($k), ['__proto__', 'constructor', 'prototype'], true))) fail(422, 'Invalid field name');
            $out[$k] = sanitize_content($item, is_string($k) ? $k : $key, $depth + 1);
        }
        return $out;
    }
    if (is_string($v)) {
        $v = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $v) ?? '';
        if (mb_strlen($v) > 100000) fail(422, 'Text too long');
        if (str_ends_with($key, 'Html')) return sanitize_html($v);
        if (preg_match('/(image|Image|img|src|href|url|Url|link|Link|video)$/', $key) && $v !== '') {
            if (!preg_match('#^(https?://|/|mailto:|tel:|\#)#i', $v) || preg_match('#^\s*javascript:#i', $v) || str_starts_with($v, '//')) {
                fail(422, "Invalid URL in $key");
            }
        }
        return $v;
    }
    if (is_int($v) || is_float($v) || is_bool($v) || $v === null) return $v;
    fail(422, 'Unsupported value');
}

/** Page addresses have no .html (/about). Content saved with the old addresses is cleaned when it is read. */
function clean_page_links($v) {
    if (is_array($v)) return array_map('clean_page_links', $v);
    return is_string($v) ? (preg_replace('~(?<![\w.])/(about|services|technology|education|cases|case-study|faq|contact)\.html(?![\w.-])~', '/$1', $v) ?? $v) : $v;
}

function get_doc(string $key): ?array {
    $st = db()->prepare('SELECT * FROM content_docs WHERE doc_key = ?');
    $st->execute([$key]);
    $r = $st->fetch();
    if (!$r) return null;
    return [
        'key' => $r['doc_key'], 'draft' => clean_page_links(json_decode($r['draft'], true)),
        'published' => $r['published'] === null ? null : clean_page_links(json_decode($r['published'], true)),
        'updatedAt' => $r['updated_at'], 'publishedAt' => $r['published_at'],
        'hasUnpublished' => $r['published'] !== $r['draft'], 'rev' => sha1($r['draft']),
    ];
}

function list_docs(): array {
    $rows = db()->query('SELECT doc_key, updated_at, published_at, (CASE WHEN published = draft THEN 0 ELSE 1 END) AS dirty FROM content_docs ORDER BY doc_key')->fetchAll();
    return array_map(fn($r) => ['key' => $r['doc_key'], 'updatedAt' => $r['updated_at'], 'publishedAt' => $r['published_at'], 'hasUnpublished' => (bool)$r['dirty']], $rows);
}

function encode_doc($data): string {
    return json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
}

function save_draft(string $key, $data, int $userId): void {
    $json = encode_doc(sanitize_content($data));
    $pdo = db();
    $exists = $pdo->prepare('SELECT 1 FROM content_docs WHERE doc_key = ?');
    $exists->execute([$key]);
    if ($exists->fetchColumn()) {
        $pdo->prepare('UPDATE content_docs SET draft = ?, updated_by = ?, updated_at = ? WHERE doc_key = ?')->execute([$json, $userId, now(), $key]);
    } else {
        $pdo->prepare('INSERT INTO content_docs (doc_key, draft, updated_by, updated_at) VALUES (?,?,?,?)')->execute([$key, $json, $userId, now()]);
    }
}

/** Publish the given docs (or all with unpublished changes), then rebuild site.json + sitemap. */
function publish(?array $keys, int $userId, string $note = ''): array {
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $rows = $pdo->query('SELECT doc_key, draft, published FROM content_docs')->fetchAll();
        $done = [];
        foreach ($rows as $r) {
            if ($keys !== null && !in_array($r['doc_key'], $keys, true)) continue;
            if ($r['published'] === $r['draft']) continue;
            $pdo->prepare('UPDATE content_docs SET published = draft, published_at = ? WHERE doc_key = ?')->execute([now(), $r['doc_key']]);
            $pdo->prepare('INSERT INTO revisions (doc_key, data, user_id, note, created_at) VALUES (?,?,?,?,?)')
                ->execute([$r['doc_key'], $r['draft'], $userId, mb_substr($note, 0, 255), now()]);
            $done[] = $r['doc_key'];
        }
        $pdo->commit();
    } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    write_public_files();
    if ($done) audit($userId, 'publish', implode(',', $done));
    return $done;
}

function build_site_json(): array {
    $site = ['version' => 1, 'generatedAt' => gmdate('c'), 'pages' => [], 'collections' => [], 'settings' => [], 'global' => []];
    $rows = db()->query('SELECT doc_key, published FROM content_docs WHERE published IS NOT NULL')->fetchAll();
    $map = ['page' => 'pages', 'collection' => 'collections', 'settings' => 'settings', 'global' => 'global'];
    foreach ($rows as $r) {
        [$type, $name] = explode(':', $r['doc_key'], 2);
        $site[$map[$type]][$name] = clean_page_links(json_decode($r['published'], true));
    }
    foreach ($map as $group) if (!$site[$group]) $site[$group] = new stdClass(); // {} not [] in JSON
    return $site;
}

function atomic_write(string $path, string $data): void {
    $dir = dirname($path);
    if (!is_dir($dir) && !mkdir($dir, 0755, true)) throw new RuntimeException("Cannot create $dir");
    $tmp = $path . '.tmp-' . random_token(4);
    if (file_put_contents($tmp, $data, LOCK_EX) === false) throw new RuntimeException("Cannot write $path");
    rename($tmp, $path);
}

function write_public_files(): void {
    $root = rtrim(cms_config()['PUBLIC_ROOT'], '/');
    $site = build_site_json();
    atomic_write("$root/content/site.json", encode_doc($site));
    atomic_write("$root/content/.htaccess", content_htaccess());
    atomic_write("$root/sitemap.xml", build_sitemap($site));
}

/** Published content is public: short cache, and readable by the allowed preview origins (e.g. Vercel). */
function content_htaccess(): string {
    $origins = array_values(array_filter(cms_config()['PUBLIC_READ_ORIGINS'] ?? [], fn($o) => preg_match('#^https://[a-z0-9.-]+$#i', $o)));
    $ht = "Options -Indexes\n<FilesMatch \"\\.(?!json$)[^.]+$\">\n  Require all denied\n</FilesMatch>\n<IfModule mod_headers.c>\n"
        . "  Header set Cache-Control \"no-cache\"\n  Header set X-Content-Type-Options nosniff\n";
    if ($origins) {
        $re = implode('|', array_map(fn($o) => preg_quote($o, '#'), $origins));
        $ht .= "  SetEnvIf Origin \"^($re)$\" CORS_ORIGIN=\$0\n  Header set Access-Control-Allow-Origin \"%{CORS_ORIGIN}e\" env=CORS_ORIGIN\n  Header merge Vary Origin\n";
    }
    return $ht . "</IfModule>\n";
}

function build_sitemap(array $site): string {
    $base = rtrim(cms_config()['SITE_URL'], '/');
    $paths = ['/' => '1.0', '/about' => '0.8', '/services' => '0.9', '/technology' => '0.8',
        '/education' => '0.7', '/cases' => '0.8', '/faq' => '0.7', '/contact' => '0.8'];
    foreach (($site['collections']['cases']['items'] ?? []) as $c) {
        $id = is_string($c['id'] ?? null) ? $c['id'] : '';
        if ($id !== '' && preg_match('/^[a-z0-9-]+$/', $id) && empty($c['hidden'])) $paths['/case-study?case=' . $id] = '0.6';
    }
    $xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n";
    foreach ($paths as $p => $prio) {
        if (!preg_match('#^/[a-z0-9/.-]*(\\?case=[a-z0-9-]+)?$#', $p)) continue;
        $loc = htmlspecialchars($base . ($p === '/' ? '/' : $p), ENT_XML1);
        $xml .= "  <url><loc>$loc</loc><changefreq>monthly</changefreq><priority>$prio</priority></url>\n";
    }
    return $xml . "</urlset>\n";
}

function list_revisions(string $key): array {
    $st = db()->prepare('SELECT r.id, r.note, r.created_at, u.name, u.email FROM revisions r LEFT JOIN users u ON u.id = r.user_id WHERE r.doc_key = ? ORDER BY r.id DESC LIMIT 100');
    $st->execute([$key]);
    return array_map(fn($r) => ['id' => (int)$r['id'], 'note' => $r['note'], 'createdAt' => $r['created_at'], 'by' => $r['name'] ?: $r['email']], $st->fetchAll());
}

/** Restore a revision into the draft (it still has to be published). */
function restore_revision(int $id, int $userId): string {
    $st = db()->prepare('SELECT doc_key, data FROM revisions WHERE id = ?');
    $st->execute([$id]);
    $r = $st->fetch();
    if (!$r) fail(404, 'Revision not found');
    save_draft($r['doc_key'], json_decode($r['data'], true), $userId);
    audit($userId, 'restore', $r['doc_key'], ['revision' => $id]);
    return $r['doc_key'];
}
