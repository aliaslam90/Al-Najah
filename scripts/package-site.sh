#!/bin/bash
# Builds the upload zips for one website:   scripts/package-site.sh beta|live
#   <beta|live>-package/site.zip    first install: website + CMS + one-time setup page
#   <beta|live>-package/update.zip  later updates: same files, without the setup page
# Neither contains cms/config.php, content/ or uploads/, so an update never touches the server's own data.
# The setup link, with its secret key, goes to SETUP-LINK.txt. Nothing in these folders goes in git.
set -euo pipefail
cd "$(dirname "$0")/.."
TARGET="${1:-}"
case "$TARGET" in
  beta) URL="https://beta.alnajahlab.com" ;;
  live) URL="https://alnajahlab.com" ;;
  *) echo "Usage: $0 beta|live"; exit 1 ;;
esac
OUT="$TARGET-package"
export OUT
npm run cms:seed >/dev/null
npm run build >/dev/null
rm -rf "$OUT" && mkdir -p "$OUT"/site
cp -R dist/. "$OUT"/site/
# Leave out images nothing on the site refers to (old design files, originals)
python3 - <<'PY'
import os, glob
site = os.environ['OUT'] + '/site'
code = ''
for pat in ('*.html', '*.webmanifest', 'assets/*.js', 'assets/*.css', 'admin/*.html'):
    for f in glob.glob(f'{site}/{pat}'): code += open(f, encoding='utf-8').read()
code += open('cms/seed/content.json', encoding='utf-8').read()
kept = dropped = 0
for root, _, files in os.walk(f'{site}/assets', topdown=False):
    for n in files:
        p = os.path.join(root, n)
        rel = os.path.relpath(p, site)
        top = os.path.dirname(rel) == 'assets'
        used = (top and n.endswith(('.js', '.css'))) or n in code or rel.startswith('assets/icons/') or '/contact-page/' in rel
        if used and n != '.DS_Store': kept += 1
        else: os.remove(p); dropped += 1
    if not os.listdir(root): os.rmdir(root)
print(f'images and files kept: {kept}, unused left out: {dropped}')
PY
cp -R cms "$OUT"/site/cms
rm -f "$OUT"/site/cms/config.php "$OUT"/site/cms/dev-router.php "$OUT"/site/cms/setup.php
KEY=$(openssl rand -hex 24)
HASH=$(printf %s "$KEY" | shasum -a 256 | cut -d' ' -f1)
sed -e "s|__KEY_HASH__|$HASH|" -e "s|__SITE_URL__|$URL|" scripts/web-setup.php > "$OUT"/site/cms-setup.php
if [ "$TARGET" = beta ]; then
  # Beta only: keep it out of Google and mark its emails
  printf 'User-agent: *\nDisallow: /\n' > "$OUT"/site/robots.txt
  printf '\n# Beta copy: keep out of search engines\n<IfModule mod_headers.c>\n  Header always set X-Robots-Tag "noindex, nofollow"\n</IfModule>\n' >> "$OUT"/site/.htaccess
  sed -i '' -e "s/'New case enquiry/'[BETA TEST] New case enquiry/" -e "s/'Newsletter subscription/'[BETA TEST] Newsletter subscription/" "$OUT"/site/api/send-email.php
  grep -q 'BETA TEST' "$OUT"/site/api/send-email.php
fi
# Fingerprint of every installed file, for the CMS file check
python3 - <<'PY'
import hashlib, json, os
site = os.environ['OUT'] + '/site'
skip = {'cms/files.json', 'cms-setup.php', 'sitemap.xml'}
out = {}
for root, _, files in os.walk(site):
    for n in files:
        p = os.path.join(root, n); rel = os.path.relpath(p, site)
        if n == '.DS_Store': os.remove(p)
        elif rel not in skip: out[rel] = hashlib.sha256(open(p, 'rb').read()).hexdigest()
json.dump(dict(sorted(out.items())), open(f'{site}/cms/files.json', 'w'), indent=0)
PY
(cd "$OUT"/site && zip -qr ../site.zip . && zip -qr ../update.zip . -x cms-setup.php sitemap.xml)
printf "%s\nSetup key: %s\n" "$URL/cms-setup.php" "$KEY" > "$OUT"/SETUP-LINK.txt
chmod 600 "$OUT"/SETUP-LINK.txt
du -h "$OUT"/*.zip
