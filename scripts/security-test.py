#!/usr/bin/env python3
"""Security regression tests for the CMS API and the contact form.

Runs only against a throwaway local copy: temporary MariaDB, temporary folder, mail captured to a file.
Usage: python3 scripts/security-test.py      (needs php and mariadb installed)
"""
import base64, hashlib, hmac, http.client, json, os, re, secrets, shutil, statistics, struct, subprocess, sys, tempfile, time, zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
T = Path(tempfile.mkdtemp(prefix='anj-sec-', dir='/tmp'))
SITE, MAIL, SOCK = T / 'site', T / 'mail.txt', T / 'db.sock'
DBP, WEB = 3397, 8097
PRIV = 'SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX'
results = []

def check(name, ok, evidence=''):
    results.append(bool(ok)); print(('PASS  ' if ok else 'FAIL  ') + name + (f'   [{evidence}]' if evidence != '' else ''))

def sql(q):
    return subprocess.run(['mariadb', '-uroot', f'--socket={SOCK}', '-N', 't_cms', '-e', q], capture_output=True, text=True, check=True).stdout.strip()

class Client:
    def __init__(s): s.cookie = s.csrf = None; s.setcookie = ''
    def req(s, m, p, data=None, headers=None, raw=None, csrf=True, api=True):
        h = {'Content-Type': 'application/json'}
        if s.cookie: h['Cookie'] = s.cookie
        if csrf and s.csrf: h['X-CSRF-Token'] = s.csrf
        h.update(headers or {})
        c = http.client.HTTPConnection('127.0.0.1', WEB, timeout=30)
        c.request(m, ('/cms/api' if api else '') + p, raw if raw is not None else (json.dumps(data) if data is not None else None), h)
        r = c.getresponse(); b = r.read()
        for k, v in r.getheaders():
            if k.lower() == 'set-cookie': s.setcookie = v; s.cookie = v.split(';')[0]
        try: j = json.loads(b)
        except ValueError: j = None
        return r.status, j, b
    def login(s, e, p):
        st, j, _ = s.req('POST', '/auth/login', {'email': e, 'password': p})
        if st == 200: s.csrf = j['csrf']
        return st, j
    def upload(s, name, blob, ctype='image/png'):
        bd = secrets.token_hex(8)
        body = f'--{bd}\r\nContent-Disposition: form-data; name="file"; filename="{name}"\r\nContent-Type: {ctype}\r\n\r\n'.encode() + blob + f'\r\n--{bd}--\r\n'.encode()
        return s.req('POST', '/media', raw=body, headers={'Content-Type': f'multipart/form-data; boundary={bd}'})

def reset(): sql('DELETE FROM login_attempts; UPDATE users SET failed_logins=0, locked_until=NULL')
def png(w=8, h=8):
    ch = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    return b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + ch(b'IDAT', zlib.compress((b'\0' + b'\x20\x60\x50' * w) * h)) + ch(b'IEND', b'')
def totp(secret, off=0):
    d = hmac.new(base64.b32decode(secret), struct.pack('>Q', int(time.time()) // 30 + off), hashlib.sha1).digest(); o = d[19] & 15
    return f'{(struct.unpack(">I", d[o:o+4])[0] & 0x7fffffff) % 10**6:06d}'

def step2(c, email):
    # Finish two-step login for a test user, setting it up the first time
    reset(); sql(f"UPDATE users SET totp_last_step=0 WHERE email='{email}'")
    on, sec = sql(f"SELECT totp_enabled, COALESCE(totp_secret,'-') FROM users WHERE email='{email}'").split('\t')
    if on == '0':
        sec = c.req('POST', '/auth/2fa/enroll', {})[1]['secret']; return c.req('POST', '/auth/2fa/confirm', {'code': totp(sec)})
    r = c.req('POST', '/auth/2fa', {'code': totp(sec)}); c.csrf = r[1].get('csrf', c.csrf); return r
def full(c, e, p): c.login(e, p); step2(c, e); return c

def run():
    pw = {k: 'Aa1!' + secrets.token_urlsafe(18) for k in ('admin', 'editor')}
    AD, ED = 'owner@example.test', 'writer@example.test'
    def php(*a): return subprocess.run(['php', str(SITE / 'cms/setup.php'), *a], capture_output=True, text=True, check=True).stdout
    link = php('admin', AD, 'Owner'); php('seed', str(SITE / 'cms/seed/content.json')); php('publish')
    print('\n# Clean page addresses')
    sql("UPDATE content_docs SET draft=REPLACE(REPLACE(draft,'\"/about\"','\"/about.html\"'),'/contact#start','/contact.html#start')"); php('publish')
    pub = (SITE / 'content/site.json').read_text(); smap = (SITE / 'sitemap.xml').read_text()
    check('old .html links are published without .html', '.html' not in pub and '"/about"' in pub and '/contact#start' in pub)
    check('sitemap lists pages without .html', '.html' not in smap and '/about<' in smap and '/case-study?case=' in smap)
    anon = Client(); tok = re.search(r'token=(\w+)', link)[1]
    print('\n# Accounts and sessions')
    check('weak password refused', anon.req('POST', '/auth/setup', {'token': tok, 'password': 'short'})[0] == 422)
    check('setup link works once', anon.req('POST', '/auth/setup', {'token': tok, 'password': pw['admin']})[0] == 200 and anon.req('POST', '/auth/setup', {'token': tok, 'password': pw['admin']})[0] == 400)
    a = Client(); a.cookie = 'ancms_sid=' + 'a' * 64
    check('session fixation: planted id replaced at login', a.login(AD, pw['admin'])[0] == 200 and 'a' * 64 not in a.cookie)
    check('cookie HttpOnly, Secure, SameSite=Strict', all(x in a.setcookie.lower() for x in ('httponly', 'secure', 'samesite=strict')))
    check('two-step login is optional: password alone opens the CMS', a.req('GET', '/docs')[0] == 200 and a.req('GET', '/users')[0] == 200)
    rec = step2(a, AD)[1]['recoveryCodes']; check('a user can turn two-step login on; 10 recovery codes given', a.req('GET', '/docs')[0] == 200 and len(set(rec)) == 10)
    hashes = sql('SELECT password_hash FROM users'); check('password stored as argon2id/bcrypt', hashes.startswith(('$argon2id$', '$2y$')), hashes[:9])
    check('session id stored hashed', sql(f"SELECT COUNT(*) FROM sessions WHERE id='{a.cookie.split('=')[1]}'") == '0')
    st, j, _ = a.req('POST', '/users', {'email': ED, 'name': 'Writer', 'role': 'editor'}); eid = j['id']
    anon.req('POST', '/auth/setup', {'token': j['setupLink'].split('token=')[1], 'password': pw['editor']})
    e = Client(); check('editor can sign in', e.login(ED, pw['editor'])[0] == 200 and e.req('GET', '/docs')[0] == 200)
    print('\n# Access control')
    adm = [('GET', '/users'), ('POST', '/users'), ('PATCH', f'/users/{eid}'), ('DELETE', '/users/1'), ('GET', '/inbox'), ('GET', '/inbox/1/file'), ('PATCH', '/inbox/1'), ('DELETE', '/inbox/1'), ('GET', '/audit'), ('GET', '/integrity'), ('POST', '/integrity/scan'), ('POST', '/integrity/approve'), ('POST', '/revisions/1/restore'), ('PUT', '/docs/settings:site')]
    codes = [e.req(m, p, None if m == 'GET' else {'role': 'admin', 'email': 'z@example.test', 'data': {}})[0] for m, p in adm]
    check('editor refused on every admin action', codes == [403] * len(adm), codes)
    check('editor cannot publish settings', e.req('POST', '/publish', {'keys': ['settings:site']})[0] == 403)
    check('editor role unchanged', sql(f'SELECT role FROM users WHERE id={eid}') == 'editor')
    both = [('GET', '/docs'), ('PUT', '/docs/page:home'), ('POST', '/publish'), ('GET', '/preview'), ('GET', '/media'), ('POST', '/media'), ('DELETE', '/media/1')] + adm
    both += [('GET', '/docs/page:home'), ('GET', '/revisions/page:home'), ('PATCH', '/media/1'), ('GET', '/inbox/counts'), ('GET', '/auth/me'), ('POST', '/auth/password'), ('POST', '/auth/2fa'), ('POST', '/auth/2fa/enroll'), ('POST', '/auth/2fa/confirm'), ('POST', '/auth/2fa/recovery')]
    codes = [e.req('GET', p)[0] for p in ('/docs', '/docs/page:home', '/preview', '/media', '/revisions/page:home', '/inbox/counts', '/auth/me')]
    check('editor can do their own work', codes == [200] * 7 and e.req('GET', '/inbox/counts')[1]['counts'] is None, codes)
    codes = [Client().req(m, p, None if m == 'GET' else {'data': {}, 'code': '123456'})[0] for m, p in both]
    check('logged-out visitor refused everywhere', codes == [401] * len(both), codes)
    d = a.req('GET', '/docs/page:home')[1]['doc']['draft']
    check('CSRF: write without token refused', a.req('PUT', '/docs/page:home', {'data': d}, csrf=False)[0] == 403)
    check('CSRF: write from another website refused', a.req('PUT', '/docs/page:home', {'data': d}, headers={'Origin': 'https://evil.example'})[0] == 403)
    codes = [a.req('PATCH', '/users/1', {'active': v})[0] for v in (False, 0, '', None)]
    check('admin cannot disable own account by accident', sql('SELECT active FROM users WHERE id=1') == '1', codes); sql('UPDATE users SET active=1')
    if a.req('GET', '/auth/me')[0] != 200: full(a, AD, pw['admin'])
    print('\n# Injection')
    inj = ["' OR '1'='1", "x' UNION SELECT 1-- ", "owner@example.test'--"]
    reset(); check('SQL injection in login refused', all(Client().login(x, x)[0] == 401 for x in inj)); reset()
    from urllib.parse import quote
    check('SQL injection / traversal in document key refused', all(a.req('GET', '/docs/' + quote(x, safe=''))[0] in (400, 404) for x in inj + ['page:../../config', 'page:home%00', '../../cms/config.php']))
    bad = '<p onclick="x()">ok<script>x()</script><img src=x onerror=x()><svg onload=x()></svg><a href="javascript:x()">l</a><a href="jAvA&#x09;script:x()">m</a><iframe src="//e"></iframe></p>'
    s2 = json.loads(json.dumps(d)); s2['hero']['zzHtml'] = bad; st = a.req('PUT', '/docs/page:home', {'data': s2})[0]
    out = a.req('GET', '/docs/page:home')[1]['doc']['draft']['hero'].get('zzHtml', '')
    check('stored XSS stripped from rich text', st == 200 and not re.search(r'script|onerror|onload|onclick|<svg|<img|<iframe', out, re.I), out)
    codes = []
    for v in ('javascript:x()', ' javascript:x()', 'data:text/html,x', '//evil.example', 'vbscript:x'):
        s2 = json.loads(json.dumps(d)); s2['hero']['buttonLink'] = v; codes.append(a.req('PUT', '/docs/page:home', {'data': s2})[0])
    check('dangerous links refused', codes == [422] * 5, codes)
    codes = [a.req('PUT', '/docs/page:home', raw=r)[0] for r in ('{"data":{"__proto__":{"a":1}}}', '{"data":' + '[' * 40 + ']' * 40 + '}', '{bad', '{"data":"' + 'x' * (5 * 1024 * 1024 + 9) + '"}')]
    check('malformed, over-deep and oversized input refused', codes == [422, 422, 400, 413], codes)
    a.req('PUT', '/docs/page:home', {'data': d})
    rev = a.req('GET', '/docs/page:home')[1]['doc'].get('rev'); s2 = json.loads(json.dumps(d)); s2['hero']['button'] = 'Edited by writer'
    codes = [e.req('PUT', '/docs/page:home', {'data': s2, 'rev': rev})[0], a.req('PUT', '/docs/page:home', {'data': d, 'rev': rev})[0]]
    check('two people editing: older version cannot overwrite newer one', codes == [200, 409], codes); a.req('PUT', '/docs/page:home', {'data': d})
    print('\n# Uploads')
    php_code = b'<?php echo "pwned"; ?>'
    files = [('shell.php', php_code, 'image/png'), ('shell.php.png', php_code, 'image/png'), ('a.svg', b'<svg xmlns="http://www.w3.org/2000/svg" onload="x()"/>', 'image/svg+xml'), ('a.gif', b'GIF89a' + php_code, 'image/gif'), ('.htaccess', b'AddType application/x-httpd-php .webp', 'image/png'), ('a.html', b'<script>x()</script>', 'text/html'), ('a.mp4', php_code, 'video/mp4')]
    codes = [a.upload(*f)[0] for f in files]; check('scripts, SVG, HTML and fake files refused', all(c in (400, 415, 422) for c in codes), codes)
    st, j, _ = a.upload('../../evil.php', png() + php_code); stored = SITE / j['media']['url'].lstrip('/') if st == 201 else None
    check('image with hidden PHP is re-encoded clean', stored and b'<?php' not in stored.read_bytes())
    check('server picks a random safe filename', stored and re.fullmatch(r'\d{6}-[0-9a-f]{20}r?\.webp', stored.name) and stored.parent == SITE / 'uploads', stored.name if stored else st)
    bomb = png(); bomb = bomb[:16] + struct.pack('>II', 30000, 30000) + bomb[24:29] + struct.pack('>I', zlib.crc32(b'IHDR' + struct.pack('>II', 30000, 30000) + bomb[24:29])) + bomb[33:]
    check('oversized image dimensions refused', a.upload('b.png', bomb)[0] == 422)
    check('logged-out upload refused', Client().upload('a.png', png())[0] == 401)
    check('uploads folder has execution-blocking rules', 'Require all denied' in (SITE / 'uploads/.htaccess').read_text())
    print('\n# Login abuse')
    def t(em):
        r = []
        for _ in range(9): reset(); s0 = time.perf_counter(); Client().login(em, 'Wrong-pass-123'); r.append(time.perf_counter() - s0)
        return statistics.median(r) * 1000
    k, u = t(AD), t('nobody@example.test'); check('login timing does not reveal which emails exist', max(k, u) / min(k, u) < 1.35, f'known {k:.0f} ms, unknown {u:.0f} ms')
    reset(); known = [Client().login(AD, 'Wrong-pass-123') for _ in range(7)]; reset(); unk = [Client().login('nobody@example.test', 'Wrong-pass-123') for _ in range(7)]
    check('lockout message does not reveal which emails exist', [x[0] for x in known] == [x[0] for x in unk], f'known {[x[0] for x in known]} unknown {[x[0] for x in unk]}')
    reset(); [Client().login(AD, 'Wrong-pass-123') for _ in range(5)]
    check('account locks after 5 wrong passwords (right one refused too)', Client().login(AD, pw['admin'])[0] != 200)
    reset(); codes = [Client().login(f'n{i}@example.test', 'x')[0] for i in range(22)]; check('address blocked after 20 failures', codes[-1] == 429, codes[-3:])
    reset()
    with ThreadPoolExecutor(24) as ex: codes = list(ex.map(lambda _: Client().login(AD, 'Wrong-pass-123')[0], range(24)))
    n = int(sql('SELECT COUNT(*) FROM login_attempts')); check('parallel guessing cannot slip past the lock', n <= 8, f'{n} guesses evaluated at once'); 
    check('failed logins appear in the activity log', int(sql("SELECT COUNT(*) FROM audit_log WHERE action LIKE 'login_failed%'")) > 0); reset()
    print('\n# Two-step login')
    sec = sql(f"SELECT totp_secret FROM users WHERE email='{AD}'"); reset(); sql('UPDATE users SET totp_last_step=0')
    check('2FA cannot be re-set-up or turned off by a stolen session', a.req('POST', '/auth/2fa/enroll', {})[0] == 409 and a.req('POST', '/auth/2fa/confirm', {'code': totp(sec)})[0] == 409)
    p = Client(); j = p.login(AD, pw['admin'])[1]; check('once turned on, password alone is not enough', j.get('needs2fa') and p.req('GET', '/docs')[0] == 401)
    code = totp(sec, 1); ok1 = p.req('POST', '/auth/2fa', {'code': code}); p.csrf = (ok1[1] or {}).get('csrf')
    q = Client(); q.login(AD, pw['admin']); check('a used 2FA code cannot be replayed', ok1[0] == 200 and q.req('POST', '/auth/2fa', {'code': code})[0] == 401, ok1[0])
    reset(); q = Client(); q.login(AD, pw['admin']); wrong = [q.req('POST', '/auth/2fa', {'code': '000000'})[0] for _ in range(6)]
    sql("UPDATE login_attempts SET ip='203.0.113.9'"); r = Client(); st, j = r.login(AD, pw['admin']); st2 = r.req('POST', '/auth/2fa', {'code': '000001'})[0] if st == 200 else st
    check('2FA guessing locks the account, whatever address it comes from', st2 in (423, 429) or st in (401, 423, 429), f'{wrong} then {st}/{st2}'); reset()
    def rc(code): c = Client(); c.login(AD, pw['admin']); st = c.req('POST', '/auth/2fa', {'code': code})[0]; reset(); return st
    check('recovery code signs in once only; made-up code refused', [rc(rec[0]), rc(rec[0]), rc('abcd-abcd-abcd-abcd')] == [200, 401, 401])
    check('recovery codes stored hashed', rec[1].replace('-', '') not in sql('SELECT GROUP_CONCAT(code_hash) FROM recovery_codes'))
    print('\n# Sessions ending')
    old = e.cookie; e.req('POST', '/auth/logout', {}); x = Client(); x.cookie = old; check('logout ends the session on the server', x.req('GET', '/docs')[0] == 401)
    e = full(Client(), ED, pw['editor']); a = full(Client(), AD, pw['admin']); a.req('PATCH', f'/users/{eid}', {'active': False}); check('disabling a user ends their session at once', e.req('GET', '/docs')[0] == 401)
    print('\n# File change monitoring')
    scan = lambda: a.req('POST', '/integrity/scan', {})[1]
    r0 = scan(); check('clean site reports no changes', r0['available'] and not r0['issues'], r0['issues'][:4])
    (SITE / 'uploads/x.php').write_text('test'); (SITE / 'robots.txt').write_text('changed'); (SITE / 'about.html').unlink(); (SITE / 'uploads/.htaccess').write_text('')
    r1 = {(i['type'], i['file']) for i in scan()['issues']}
    check('planted script, changed, deleted and weakened files are all reported', r1 == {('added', 'uploads/x.php'), ('changed', 'robots.txt'), ('missing', 'about.html'), ('changed', 'uploads/.htaccess')}, sorted(r1))
    check('file changes are written to the activity log', int(sql("SELECT COUNT(*) FROM audit_log WHERE action='files_changed'")) == 1)
    a.req('POST', '/integrity/approve', {}); check('website files cannot be approved away', len(scan()['issues']) == 4)
    print('\n# Database permissions')
    check('CMS works with a database user that cannot drop or administer anything', 'ALL PRIVILEGES' not in sql("SHOW GRANTS FOR 'cms'@'127.0.0.1'"))
    print('\n# Backup and restore')
    tables = sql('SHOW TABLES').split('\n'); count = lambda: [sql(f'SELECT COUNT(*) FROM {t}') for t in tables]
    docs = a.req('GET', '/docs/page:home')[1]; before = count()
    dump = subprocess.run(['mariadb-dump', '-uroot', f'--socket={SOCK}', 't_cms'], capture_output=True, check=True).stdout
    for t in tables: sql(f'DROP TABLE {t}')
    lost = a.req('GET', '/docs')[0]
    subprocess.run(['mariadb', '-uroot', f'--socket={SOCK}', 't_cms'], input=dump, check=True)
    check('after losing every table, a database backup brings the CMS back complete', lost != 200 and count() == before and a.req('GET', '/docs/page:home')[1] == docs, f'{len(tables)} tables, rows {before}')
    sql("UPDATE sessions SET last_seen='2020-01-01 00:00:00'"); check('idle session expires', a.req('GET', '/docs')[0] == 401)
    print('\n# Contact form')
    f = Client(); H = {'Origin': 'https://alnajahlab.com'}; base = {'type': 'case', 'name': 'Test', 'email': 'visitor@example.test', 'phone': '+971 50 000 0000', 'clinic': '<b>x</b>', 'service': 'Crowns'}
    post = lambda d, h=H: f.req('POST', '/api/send-email.php', d, headers=h, api=False)
    check('form refuses other websites', post(base, {'Origin': 'https://evil.example'})[0] == 403)
    check('form works on its own address', post({**base, 'email': 'bad'}, {'Origin': f'http://127.0.0.1:{WEB}'})[0] == 422)
    check('email header injection refused', post({**base, 'email': 'a@example.test\r\nBcc: z@example.test'})[0] == 422 and post({**base, 'name': 'a\nBcc: z'})[0] == 422)
    check('spam trap refuses bots', post({**base, 'website': 'x'})[0] == 422); check('no mail sent for refused forms', not MAIL.exists())
    sent = post(base); check('valid enquiry is emailed and saved', sent[0] == 200 and MAIL.exists() and sql("SELECT CONCAT(name,'/',email_sent) FROM submissions") == 'Test/1', sent[1])
    codes = [post(base)[0] for _ in range(6)]; check('form limited to 5 per 10 minutes', codes[-1] == 429, codes)
    check('phone number with letters refused', post({**base, 'phone': 'abcdefg'})[0] == 422)
    for x in (T / 'tmp').glob('alnajah-mail-*'): x.unlink()
    MAIL.unlink(); MAIL.mkdir()  # the mail command now fails
    r = post({**base, 'name': 'NoMail'}); check('enquiry is kept and marked when the email fails', r[0] == 200 and sql("SELECT email_sent FROM submissions WHERE name='NoMail'") == '0', r[1])
    print('\n# Errors'); b = anon.req('GET', '/nope')[2] + anon.req('POST', '/auth/login', raw='[')[2]; check('errors reveal no internals', not re.search(rb'/tmp|SQL|\.php', b), b.decode())

procs = []
try:
    shutil.copytree(REPO / 'cms', SITE / 'cms', ignore=shutil.ignore_patterns('config.php')); shutil.copytree(REPO / 'public/api', SITE / 'api')
    for n in ('dev-router.php',): (SITE / 'cms' / n).unlink()
    (SITE / 'robots.txt').write_text('ok'); (SITE / 'about.html').write_text('ok')
    (SITE / 'cms/files.json').write_text(json.dumps({str(p.relative_to(SITE)): hashlib.sha256(p.read_bytes()).hexdigest() for p in SITE.rglob('*') if p.is_file() and p.name != '.DS_Store'}))
    dbpw = secrets.token_hex(12); (T / 'db').mkdir(); (T / 'tmp').mkdir()
    subprocess.run(['mariadb-install-db', f'--datadir={T}/db', '--auth-root-authentication-method=normal'], check=True, capture_output=True)
    procs.append(subprocess.Popen(['mariadbd', f'--datadir={T}/db', f'--port={DBP}', '--bind-address=127.0.0.1', f'--socket={SOCK}', f'--pid-file={T}/db.pid'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL))
    for _ in range(60):
        if subprocess.run(['mariadb', '-uroot', f'--socket={SOCK}', '-e', f"CREATE DATABASE t_cms; CREATE USER 'cms'@'127.0.0.1' IDENTIFIED BY '{dbpw}'; CREATE USER 'cms'@'localhost' IDENTIFIED BY '{dbpw}'; GRANT {PRIV} ON t_cms.* TO 'cms'@'127.0.0.1'; GRANT {PRIV} ON t_cms.* TO 'cms'@'localhost'"], capture_output=True).returncode == 0: break
        time.sleep(.25)
    (SITE / 'cms/config.php').write_text(f"<?php return ['DB_DSN'=>'mysql:host=127.0.0.1;port={DBP};dbname=t_cms;charset=utf8mb4','DB_USER'=>'cms','DB_PASS'=>'{dbpw}','PUBLIC_ROOT'=>__DIR__.'/..','SITE_URL'=>'https://example.test','SECURE_COOKIES'=>true];")
    (T / 'router.php').write_text("<?php $p=parse_url($_SERVER['REQUEST_URI'],PHP_URL_PATH); if(str_starts_with($p,'/cms/')){require '" + str(SITE) + "/cms/index.php';return true;} return false;")
    procs.append(subprocess.Popen(['php', '-d', f'sendmail_path=/bin/cat >> {MAIL}', '-d', f'sys_temp_dir={T}/tmp', '-S', f'127.0.0.1:{WEB}', '-t', str(SITE), str(T / 'router.php')], env={**os.environ, 'PHP_CLI_SERVER_WORKERS': '8'}, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True))
    time.sleep(1); run()
finally:
    for p in reversed(procs):
        try: os.killpg(p.pid, 15) if p.args[0] == 'php' else p.terminate()
        except ProcessLookupError: pass
        p.wait(20)
    shutil.rmtree(T, ignore_errors=True)
print(f'\n{sum(results)} passed, {len(results) - sum(results)} failed, {len(results)} total'); sys.exit(0 if all(results) else 1)
