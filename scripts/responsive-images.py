#!/usr/bin/env python3
"""Makes smaller WebP copies of the website's images for phones and writes src/site/responsive.json.
Run after changing a built-in image:  python3 scripts/responsive-images.py   (needs cwebp and sips)
Photos uploaded in the CMS get their phone copy on the server."""
import json, re, subprocess
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
seed = (ROOT / 'cms/seed/content.json').read_text()
paths = sorted(set(re.findall(r'"(/assets/[^"]+?\.(?:webp|png|jpe?g))"', seed)))
out = {}
for p in paths:
    f = ROOT / 'public' / p.lstrip('/')
    w = int(re.search(r'pixelWidth: (\d+)', subprocess.run(['sips', '-g', 'pixelWidth', f], capture_output=True, text=True, check=True).stdout)[1])
    target = 400 if '/partner-' in p or '/icons/' in p else 800
    if w <= target * 1.15: continue
    small = f.with_name(f'{f.stem}-{target}.webp')
    subprocess.run(['cwebp', '-quiet', '-q', '80', '-alpha_q', '90', '-resize', str(target), '0', f, '-o', small], check=True)
    if small.stat().st_size > f.stat().st_size * .85: small.unlink(); continue
    out[p] = ['/' + str(small.relative_to(ROOT / 'public')), target, w]
for name, size in (('loader-logo', 192), ('whatsapp', 144)):
    f = ROOT / f'public/assets/icons/{name}.png'
    subprocess.run(['cwebp', '-quiet', '-q', '85', '-resize', str(size), '0', f, '-o', f.with_name(f'{name}-{size}.webp')], check=True)
(ROOT / 'src/site/responsive.json').write_text(json.dumps(out, indent=1) + '\n')
old = sum((ROOT / 'public' / k.lstrip('/')).stat().st_size for k in out); new = sum((ROOT / 'public' / v[0].lstrip('/')).stat().st_size for v in out.values())
print(f'{len(out)} images, {old // 1024} KB -> {new // 1024} KB on phones')
