<?php
/**
 * Saves each form submission in the CMS Inbox (if the CMS is installed next to api/), in addition to the email.
 * Never breaks a form: if the CMS is missing or fails, this does nothing.
 */
function api_inbox_save(string $kind, string $name, string $email, string $phone, string $summary, array $fields, ?array $file = null): ?int {
    $cms = __DIR__ . '/../cms';
    $cfg = getenv('CMS_CONFIG') ?: "$cms/config.php";
    if (!is_file("$cms/lib/inbox.php") || !is_file($cfg)) return null;
    try {
        require_once "$cms/lib/bootstrap.php";
        require_once "$cms/lib/http.php";
        require_once "$cms/lib/inbox.php";
        return inbox_save($kind, $name, $email, $phone, $summary, $fields, $file);
    } catch (Throwable $e) {
        error_log('[api inbox] ' . $e->getMessage());
        return null;
    }
}

function api_inbox_sent(?int $id, bool $sent): void {
    if ($id && function_exists('inbox_mark_sent')) inbox_mark_sent($id, $sent);
}
