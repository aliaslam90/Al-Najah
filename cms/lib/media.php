<?php
declare(strict_types=1);

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_IMAGE_SIDE = 2400;
const MAX_VIDEO_BYTES = 60 * 1024 * 1024;

function uploads_dir(): string {
    return rtrim(cms_config()['PUBLIC_ROOT'], '/') . '/uploads';
}

/** Uploaded files are images and MP4 videos only: never execute anything in this folder. */
function uploads_htaccess(): string {
    return "Options -Indexes -ExecCGI\nRemoveHandler .php .phtml .php3 .php4 .php5 .php7 .php8 .phar .pl .py .cgi .sh\n"
        . "RemoveType .php .phtml .phar\n<FilesMatch \"\\.(?!(webp|jpe?g|png|mp4)$)[^.]+$\">\n  Require all denied\n</FilesMatch>\n"
        . "<IfModule mod_php.c>\n  php_flag engine off\n</IfModule>\n<IfModule mod_headers.c>\n  Header set X-Content-Type-Options nosniff\n  Header set Content-Security-Policy \"default-src 'none'\"\n</IfModule>\n";
}

function ensure_uploads_dir(): void {
    $dir = uploads_dir();
    if (!is_dir($dir) && !mkdir($dir, 0755, true)) throw new RuntimeException('Cannot create uploads folder');
    $ht = "$dir/.htaccess";
    if (!is_file($ht) || file_get_contents($ht) !== uploads_htaccess()) file_put_contents($ht, uploads_htaccess());
}

/**
 * Accept one uploaded image, verify it by content, re-encode it to WebP (strips metadata and any embedded payload).
 */
function handle_upload(array $file, int $userId): array {
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) fail(400, 'Upload failed');
    if (!is_uploaded_file($file['tmp_name']) && PHP_SAPI !== 'cli') fail(400, 'Upload failed');

    $finfo0 = finfo_open(FILEINFO_MIME_TYPE);
    if (finfo_file($finfo0, $file['tmp_name']) === 'video/mp4') return handle_video_upload($file, $userId);
    if ($file['size'] > MAX_UPLOAD_BYTES) fail(413, 'Image is larger than 10 MB');

    $info = @getimagesize($file['tmp_name']);
    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    $mime = finfo_file($finfo, $file['tmp_name']);
    $allowed = ['image/jpeg' => IMAGETYPE_JPEG, 'image/png' => IMAGETYPE_PNG, 'image/webp' => IMAGETYPE_WEBP];
    if (!$info || !isset($allowed[$mime]) || $info[2] !== $allowed[$mime]) fail(415, 'Only JPEG, PNG or WebP images are allowed');
    [$w, $h] = $info;
    if ($w < 1 || $h < 1 || $w * $h > 40_000_000) fail(422, 'Image dimensions not allowed');

    $src = match ($mime) {
        'image/jpeg' => @imagecreatefromjpeg($file['tmp_name']),
        'image/png' => @imagecreatefrompng($file['tmp_name']),
        'image/webp' => @imagecreatefromwebp($file['tmp_name']),
    };
    if (!$src) fail(422, 'Image could not be read');

    $scale = min(1, MAX_IMAGE_SIDE / max($w, $h));
    $nw = max(1, (int)round($w * $scale));
    $nh = max(1, (int)round($h * $scale));
    $dst = imagecreatetruecolor($nw, $nh);
    imagealphablending($dst, false);
    imagesavealpha($dst, true);
    imagecopyresampled($dst, $src, 0, 0, 0, 0, $nw, $nh, $w, $h);

    ensure_uploads_dir();
    // Large images also get an 800px copy for phones; the "r" in the name tells the website it exists
    $small = $nw > 960;
    $base = gmdate('Ym') . '-' . random_token(10) . ($small ? 'r' : '');
    $name = "$base.webp";
    $path = uploads_dir() . '/' . $name;
    if (!imagewebp($dst, $path, 84)) fail(500, 'Could not save image');
    if ($small) {
        $sm = imagecreatetruecolor(800, max(1, (int)round($nh * 800 / $nw)));
        imagealphablending($sm, false);
        imagesavealpha($sm, true);
        imagecopyresampled($sm, $dst, 0, 0, 0, 0, 800, imagesy($sm), $nw, $nh);
        if (!imagewebp($sm, uploads_dir() . "/$base-800.webp", 80)) { @unlink($path); fail(500, 'Could not save image'); }
    }

    $original = mb_substr(preg_replace('/[^\pL\pN ._-]/u', '', basename((string)$file['name'])) ?? '', 0, 200);
    db()->prepare('INSERT INTO media (filename, original_name, width, height, bytes, user_id, created_at) VALUES (?,?,?,?,?,?,?)')
        ->execute([$name, $original, $nw, $nh, filesize($path), $userId, now()]);
    $id = (int)db()->lastInsertId();
    audit($userId, 'media_upload', $name);
    return media_row($id);
}

/** MP4 video: checked by content (MIME + "ftyp" box), stored as-is under a random name. */
function handle_video_upload(array $file, int $userId): array {
    if ($file['size'] > MAX_VIDEO_BYTES) fail(413, 'Video is larger than 60 MB. Please compress it first.');
    $fh = fopen($file['tmp_name'], 'rb');
    $head = $fh ? fread($fh, 12) : '';
    if ($fh) fclose($fh);
    if (strlen($head) < 12 || substr($head, 4, 4) !== 'ftyp') fail(415, 'Only MP4 videos are allowed');
    ensure_uploads_dir();
    $name = gmdate('Ym') . '-' . random_token(10) . '.mp4';
    $path = uploads_dir() . '/' . $name;
    if (!move_uploaded_file($file['tmp_name'], $path) && !(PHP_SAPI === 'cli' && copy($file['tmp_name'], $path))) fail(500, 'Could not save video');
    @chmod($path, 0644);
    $original = mb_substr(preg_replace('/[^\pL\pN ._-]/u', '', basename((string)$file['name'])) ?? '', 0, 200);
    db()->prepare('INSERT INTO media (filename, original_name, width, height, bytes, user_id, created_at) VALUES (?,?,?,?,?,?,?)')
        ->execute([$name, $original, 0, 0, filesize($path), $userId, now()]);
    $id = (int)db()->lastInsertId();
    audit($userId, 'media_upload', $name);
    return media_row($id);
}

function media_url(string $filename): string {
    return rtrim(cms_config()['UPLOADS_URL'] ?? '/uploads', '/') . '/' . $filename;
}

function media_row(int $id): array {
    $st = db()->prepare('SELECT * FROM media WHERE id = ?');
    $st->execute([$id]);
    $m = $st->fetch();
    if (!$m) fail(404, 'Not found');
    return format_media($m);
}

function format_media(array $m): array {
    return ['id' => (int)$m['id'], 'url' => media_url($m['filename']), 'name' => $m['original_name'],
        'width' => (int)$m['width'], 'height' => (int)$m['height'], 'bytes' => (int)$m['bytes'],
        'kind' => str_ends_with($m['filename'], '.mp4') ? 'video' : 'image', 'altEn' => $m['alt_en'], 'altAr' => $m['alt_ar'], 'createdAt' => $m['created_at']];
}

function list_media(): array {
    return array_map('format_media', db()->query('SELECT * FROM media ORDER BY id DESC LIMIT 1000')->fetchAll());
}

function delete_media(int $id, int $userId): void {
    $st = db()->prepare('SELECT filename FROM media WHERE id = ?');
    $st->execute([$id]);
    $f = $st->fetchColumn();
    if (!$f) fail(404, 'Not found');
    // Refuse to delete an image that published or draft content still uses
    $like = '%' . media_url($f) . '%';
    $used = db()->prepare('SELECT doc_key FROM content_docs WHERE draft LIKE ? OR published LIKE ?');
    $used->execute([$like, $like]);
    $where = $used->fetchAll(PDO::FETCH_COLUMN);
    if ($where) fail(409, 'Image is still used in: ' . implode(', ', $where));
    if (preg_match('/^[0-9]{6}-[a-f0-9]{20}r?\.(webp|mp4)$/', $f)) {
        @unlink(uploads_dir() . '/' . $f);
        @unlink(uploads_dir() . '/' . preg_replace('/\.webp$/', '-800.webp', $f));
    }
    db()->prepare('DELETE FROM media WHERE id = ?')->execute([$id]);
    audit($userId, 'media_delete', $f);
}
