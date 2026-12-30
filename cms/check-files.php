<?php
// Daily file check for a cPanel Cron Job:  php /home/ACCOUNT/SITE_FOLDER/cms/check-files.php
// Prints nothing when all is well; cPanel emails any output to the address set on the Cron Jobs page.
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
foreach (['bootstrap', 'http', 'content', 'media', 'integrity'] as $f) require __DIR__ . "/lib/$f.php";
$r = integrity_scan();
if (!$r['available']) { echo "File list missing: cms/files.json\n"; exit(1); }
if ($r['issues']) {
    echo "Files changed on " . cms_config()['SITE_URL'] . ":\n";
    foreach ($r['issues'] as $i) echo "  {$i['type']}: {$i['file']}\n";
    exit(1);
}
