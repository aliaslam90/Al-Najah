<?php
// Local development only: php -S 127.0.0.1:8090 cms/dev-router.php
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (preg_match('#^/(content|uploads)/#', $path)) {
    $file = realpath(__DIR__ . '/../.cms-data/public' . $path);
    $base = realpath(__DIR__ . '/../.cms-data/public');
    if ($file && str_starts_with($file, $base) && is_file($file)) {
        $types = ['json' => 'application/json', 'webp' => 'image/webp', 'mp4' => 'video/mp4'];
        header('Content-Type: ' . ($types[pathinfo($file, PATHINFO_EXTENSION)] ?? 'application/octet-stream'));
        readfile($file);
        return true;
    }
    http_response_code(404);
    return true;
}
putenv('CMS_CONFIG=' . __DIR__ . '/../.cms-data/config.php');
require __DIR__ . '/index.php';
