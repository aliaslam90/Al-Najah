# Al Najah CMS

A self-hosted content manager for alnajahlab.com. Every page, section, list, image and form label on the site can be edited at **/admin**, without touching code. It is the same CMS as Sky Dental's, adapted to this site.

## How it fits together

| Part | Where | What it does |
|------|-------|--------------|
| Website | `*.html`, `src.js` → `src/site/` | `main.js` loads the content, `render.js` builds each page, `interactions.js` runs menus, sliders, reveals |
| Built-in content | `src/content/defaults.js` | Every text, image and list of the site. Fallback and starting content |
| Admin app | `admin/index.html`, `src/admin/` → built to `dist/admin/` | The editing screens (served at `/admin/`) |
| CMS API | `cms/` (PHP 8.1+, MySQL) → upload to `/cms/` | Sign-in, drafts, publishing, images, users, history, inbox |
| Published content | `content/site.json` on the server (written by the CMS) | What visitors see |
| Uploaded images | `uploads/` on the server (written by the CMS) | Images added in the media library |

The website loads `content/site.json` and lays it over the built-in content. If the file is missing or slow, the site shows the built-in content, so the CMS can never leave the site blank.

**Publishing writes files on the server; deploying the site doesn't touch them.** `content/`, `uploads/` and `cms/config.php` are never part of `dist/`.

Case requests and newsletter signups still email info@alnajahlab.com (`api/send-email.php`) and are now also saved in the admin **Inbox** (case requests / newsletter signups) once the CMS is installed.

## Security
- Passwords: Argon2id, at least 12 characters (beta may lower this to 8 with `'MIN_PASSWORD_LEN' => 8` in config.php; remove it on live) mixing three character types, never seen by admins. New users and resets use a one-time link (72 hours).
- 5 wrong passwords lock the account for 15 minutes; 20 attempts per IP per 15 minutes are allowed.
- Optional two-step verification (authenticator app). Turn it on for every admin.
- Session cookie: httpOnly, Secure, SameSite=Strict; 2-hour idle timeout; new session ID at sign-in and after 2FA.
- Every change needs a CSRF token and must come from the same origin.
- Roles: **admin** (everything) and **editor** (pages, lists, images, publish; no users, settings, activity log or restoring old versions).
- Rich text is cleaned to a small allowlist on the server; links are limited to http(s), mailto, tel and site paths.
- Uploads: JPEG/PNG/WebP images (checked by content, re-encoded to WebP, max 10 MB) and MP4 videos (checked by content, max 60 MB); scripts can't run in `uploads/`. On cPanel set PHP `upload_max_filesize` ≥ 64M and `post_max_size` ≥ 66M (MultiPHP INI Editor) so videos can be uploaded.
- All database access uses prepared statements. Internal files (`cms/lib`, `config.php`, `setup.php`) return 403/404 over the web.
- An activity log records sign-ins, saves, publishes, uploads and user changes.

## First deployment

1. **Hosting control panel → MySQL Databases:** create a database and a user with a strong password, and give the user ALL PRIVILEGES on that database.
2. **Build:** `npm run build`.
3. **Upload:**
   - contents of `dist/` → the site root (as today; now includes `admin/` and `api/inbox-bridge.php`)
   - the `cms/` folder → `cms/` in the site root (including its hidden `.htaccess`)
4. **Config:** in `cms/`, copy `config.sample.php` to `config.php`. Fill in the database name, user and password, `SITE_URL` (`https://alnajahlab.com`) and `PUBLIC_ROOT` (the site root, normally `__DIR__ . '/..'`).
5. **Load the starting content and create the first admin.** In the hosting Terminal (or SSH), from the site root:
   ```bash
   php cms/setup.php seed cms/seed/content.json
   php cms/setup.php publish
   php cms/setup.php admin you@example.com "Your Name"
   ```
   The last command prints a one-time link. Open it and choose your password, then sign in at `/admin/` and turn on two-step verification under **My account**.
6. Check that `https://alnajahlab.com/cms/lib/auth.php` and `https://alnajahlab.com/cms/config.php` do **not** open (403/404).

Later deploys: build and upload `dist/` (and `cms/` if it changed) as before. Don't delete `content/` or `uploads/` on the server.

After the first publish, the CMS rewrites `sitemap.xml` on every publish, built from the pages and the case studies list.

## Editing (for the lab team)
- The admin opens on **Home**. Each page shows its sections as numbered tabs in the same order as the website. A live preview of the page sits on the right: changes show there as you type, and clicking any text or photo in it jumps to the box that holds it.
- **Website pages:** Home, About Us, Products & Services, Technology, Education, Gallery, Case study page layout, FAQ, Contact Us. **Case studies:** add, duplicate, reorder, hide or delete cases (each gets `/case-study.html?case=<id>` and appears in the Gallery and the home page strip). **On every page:** header & menu, footer, the “Start a Case” box & form (labels, case types, messages). **Lab details** (admins): phone, WhatsApp, email, address, hours, map address and social links, used across the whole site.
- Every list (stats, cards, steps, FAQs, partner logos, testimonials, services…) can be added to, reordered, hidden or deleted. Each item has an eye button to hide it without deleting it.
- **Save draft** keeps changes private. **Publish** makes them live at once. To check a draft first, sign in to the admin, then open any page with `?preview=1` (e.g. `/about?preview=1`).
- **History** lists every published version. Admins can load an old version back into the draft and publish it.
- The page `<head>` metadata (Google/WhatsApp previews, structured data) is static in each `.html` file; the page title and description shown in the browser come from each page's **Google search result** section.

## Local development
```bash
mkdir -p .cms-data && cp cms/config.sample.php .cms-data/config.php
# edit .cms-data/config.php: DB_DSN 'sqlite:' . __DIR__ . '/cms.sqlite', PUBLIC_ROOT __DIR__ . '/public',
# SECURE_COOKIES false, and 'DEV_AUTO_LOGIN' => true to skip the sign-in (only works with this dev server)
npm run cms:dev        # PHP API on 127.0.0.1:8090
npm run dev            # site on :5173, admin on :5173/admin/ (Vite proxies /cms, /content, /uploads)
npm run cms:seed       # rebuild cms/seed/content.json from src/content/defaults.js
CMS_CONFIG=$PWD/.cms-data/config.php php cms/setup.php seed cms/seed/content.json --force
CMS_CONFIG=$PWD/.cms-data/config.php php cms/setup.php publish
```

## Adding a new editable field (developers)
1. Add it, with today's text, to the right document in `src/content/defaults.js`.
2. Use it in the page template in `src/site/render.js` (wrap plain text in `esc()`; `…Html` fields go through `rich()`).
3. Run `npm run cms:seed`, then on the server `php cms/setup.php seed cms/seed/content.json` (adds new documents only). New fields inside existing documents show their default until someone edits them.

Plain-English section and field names live in `src/admin/labels.ts`; the admin menu is `src/admin/registry.ts`. Field naming drives the editor: `…Html` → rich text; `image`/`…Image`/`logo` → image picker; `video` → video upload; `…Link`/`href` → link (must start with `/`, `#`, `https://`, `mailto:` or `tel:`); `caseId` → case-study dropdown; `id` → URL name; `true/false` → checkbox; arrays → repeatable lists.

## Page addresses

Pages have no `.html` in their address (`/about`, `/case-study?case=<id>`). The files are still `about.html` etc.; the rules in `public/.htaccess` map one to the other and permanently redirect old `.html` links. Links saved in the CMS before December 2026 are cleaned when read (`clean_page_links()` in `cms/lib/content.php`, `cleanPath()` in `src/site/render.js`). A new page's name must be added to all three.
