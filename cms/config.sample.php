<?php
/**
 * Al Najah CMS config. Copy to config.php (never commit config.php).
 * On cPanel, put the private data folder OUTSIDE public_html.
 */
return [
    // MySQL on cPanel:   'mysql:host=localhost;dbname=USER_alnajahcms;charset=utf8mb4'
    // Local development: 'sqlite:' . __DIR__ . '/../.cms-data/cms.sqlite'
    'DB_DSN'  => 'mysql:host=localhost;dbname=CHANGE_ME;charset=utf8mb4',
    'DB_USER' => 'CHANGE_ME',
    'DB_PASS' => 'CHANGE_ME',

    // Public site root (where index.html lives). Publishing writes content/site.json and sitemap.xml here.
    'PUBLIC_ROOT' => __DIR__ . '/..',
    // Uploaded images go to PUBLIC_ROOT/uploads and are served at /uploads/...
    'UPLOADS_URL' => '/uploads',

    // Canonical site URL (sitemap links, setup links)
    'SITE_URL' => 'https://alnajahlab.com',

    // Extra origins allowed to read the public content (e.g. the Vercel preview). Admin API is same-origin only.
    'PUBLIC_READ_ORIGINS' => [],

    // Set false only for local http:// development
    'SECURE_COOKIES' => true,

    // Session idle timeout in seconds
    'SESSION_IDLE' => 60 * 60 * 2,
];
