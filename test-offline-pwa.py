"""Run after build.py. Isolated browser profile, fictional card, no remote access.
Optional ICU_PREVIOUS_REV=9fd8498 checks a real same-address update.
ICU_ENGINE=webkit selects Playwright WebKit instead of Chromium.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import expect, sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_GET(self):
        if self.server.disconnected:
            self.send_error(503)
        else:
            super().do_GET()

    def log_message(self, *_):
        pass


ROOT = Path(__file__).resolve().parent
PWA = ROOT / 'dist' / 'pwa'
READY = 'Готово к работе без интернета'
MARKER = 'Учебная офлайн-карта Q7'
engine = os.environ.get('ICU_ENGINE', 'chromium')
previous = os.environ.get('ICU_PREVIOUS_REV')

with TemporaryDirectory() as tmp, sync_playwright() as pw:
    path = Path(tmp)
    app = path / 'public' / 'ICU'
    shutil.copytree(PWA, app)
    if previous:
        for name in ('index.html', 'sw.js'):
            (app / name).write_bytes(subprocess.check_output(
                ['git', 'show', previous + ':' + name], cwd=ROOT))
    else:
        # A nonessential asset must not hold the entire app hostage.
        (app / 'icon-512.png').unlink()
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=path / 'public'))
    server.disconnected = False
    Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}/ICU/'
    ctx = getattr(pw, engine).launch_persistent_context(
        str(path / 'profile'), executable_path=os.environ.get('ICU_' + engine.upper()),
        viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    ctx.set_default_timeout(12000)
    errors = []
    ctx.on('page', lambda p: p.on('pageerror', lambda e: errors.append(str(e))))
    try:
        page = ctx.new_page()
        page.goto(url + '#pt')
        page.wait_for_function('!!navigator.serviceWorker.controller')
        name = page.locator('[data-k="name"]')
        name.fill(MARKER)
        name.blur()
        page.wait_for_function("value => localStorage.getItem('icuref1')?.includes(value)", arg=MARKER)
        stored = page.evaluate("localStorage.getItem('icuref1')")
        page.locator('a[data-v="home"]').tap()
        page.wait_for_selector('#hs')
        page.evaluate("""async () => {
          const c = await caches.open('neighbor-test');
          await c.put('/Other/', new Response('untouched'));
        }""")
        if previous:
            shutil.copytree(PWA, app, dirs_exist_ok=True)
            page.evaluate("async () => { await (await navigator.serviceWorker.getRegistration()).update(); }")
            page.locator('#updGo').tap()
        expect(page.locator('#offlineStatus')).to_have_text(READY, timeout=16000)
        assert page.evaluate("localStorage.getItem('icuref1')") == stored
        assert page.evaluate("caches.keys()").count('neighbor-test') == 1
        print(engine, 'OK: installed', previous or 'fresh (one icon unavailable)', flush=True)

        # Simulate another worker deleting origin caches, then immediately go
        # offline; no intervening online launch or status check is permitted.
        server.disconnected = True
        if engine == 'chromium':
            ctx.set_offline(True)
        server.shutdown()
        server.server_close()
        keys = page.evaluate("""async () => {
          for (const k of await caches.keys()) if (k.startsWith('icu-pwa:')) await caches.delete(k);
          return caches.keys();
        }""")
        assert not any(k.startswith('icu-pwa:') for k in keys)
        page.close()
        page = ctx.new_page()
        response = page.goto(url, wait_until='domcontentloaded')
        assert response.ok
        if engine == 'chromium':
            assert response.from_service_worker
        expect(page.locator('#offlineStatus')).to_have_text(READY)
        assert page.evaluate("localStorage.getItem('icuref1')") == stored
        assert any(k.startswith('icu-pwa:') for k in page.evaluate('caches.keys()'))
        assert page.evaluate("caches.open('neighbor-test').then(c=>c.match('/Other/')).then(r=>r.text())") == 'untouched'
        page.locator('a[data-v="pt"]').tap()
        expect(page.locator('[data-k="name"]')).to_have_value(MARKER)
        page.goto(url + 'index.html?from=icon#k')
        field = page.locator('[data-k="k"]').first
        field.fill('3,8')
        field.blur()
        page.wait_for_function("JSON.parse(localStorage.getItem('icuref1')).pts[window.__icu.P().id].days[window.__icu.P().day].f.k === 3.8")
        page.reload()
        expect(page.locator('[data-k="k"]').first).to_have_value('3,8')
        assert page.evaluate('window.__icu.P().name') == MARKER
        assert not errors, errors
        print(engine, 'OK: saved card, offline recovery after cache eviction, navigation, lab entry, reload', flush=True)
    finally:
        ctx.close()
        server.shutdown()
