"""Regression test for laboratory highlighting. Uses only synthetic cards."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


root = Path(__file__).resolve().parent
server = ThreadingHTTPServer(
    ('127.0.0.1', 0), partial(QuietHandler, directory=Path(os.environ.get('ICU_TEST_BUILD', root / 'dist' / 'pwa')))
)
Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/#list'

try:
    with sync_playwright() as pw:
        browser = pw.webkit.launch(executable_path=os.environ["ICU_WEBKIT"]) if os.getenv("ICU_WEBKIT") else pw.chromium.launch(executable_path=os.environ.get('ICU_CHROMIUM'),
                                     args=['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--no-zygote'])
        page = browser.new_page(viewport={'width': 390, 'height': 844},
                                is_mobile=True, has_touch=True, device_scale_factor=3,
                                service_workers='block')
        page.set_default_timeout(5000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(url.replace('#list','#k'))
        page.evaluate("""() => {
            const state = window.__icu.S(), p = window.__icu.P();
            p.name = 'Учебный пример';
            p.age = 56;
            Object.assign(p.days[p.day].f,{k:3.2,mg:1.15,ph:7.36});
            localStorage.setItem('icuref1',JSON.stringify(state));
        }""")
        page.reload()
        def field(k):
            return page.locator('[data-lab-field]').filter(has=page.locator(f'input[data-k="{k}"]'))
        def state(k, arrow):
            if arrow:
                expect(field(k)).to_have_attribute('data-lab-flag',arrow)
                expect(field(k).locator('.labFlag')).to_have_text('↓ Ниже референса' if arrow=='low' else '↑ Выше референса')
            else:
                assert field(k).get_attribute('data-lab-flag') is None
        state('k','low'); state('mg','high');state('ph',None)
        expect(field('ph').locator('.labFlag')).to_have_text('Без оценки: уточните тип пробы')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        if os.getenv('ICU_SCREENSHOT'):
            page.screenshot(path=os.environ['ICU_SCREENSHOT'],animations='disabled')
        k=field('k').locator('input')
        for value, marker in [('3,5',None),('5,3',None),('5,31','high'),('foo',None),('',None),('0',None),('3,4','low')]:
            k.fill(value);state('k',marker)
        k.press('Enter')
        expect(k).to_have_value('3,4')
        field('k').locator('[data-lab=k]').click()
        page.fill('#refLo','3,1');page.fill('#refHi','4,9')
        page.locator('#dlg').get_by_role('button',name='Сохранить',exact=True).click()
        state('k',None)
        page.reload();state('k',None)
        field('k').locator('[data-lab=k]').click()
        page.locator('#dlg').get_by_role('button',name='Сбросить',exact=True).click()
        state('k','low')
        page.evaluate("""() => {
            const s=window.__icu.S(), p=window.__icu.P();
            Object.assign(p.days[p.day].f,{k_lo:3,k_hi:3.3}); p.age=17;
            localStorage.setItem('icuref1',JSON.stringify(s));
        }""")
        page.reload()
        state('k','high')
        expect(field('k').locator('.labRef')).to_contain_text('Карта за сутки')
        expect(field('mg')).to_have_count(0)
        expect(field('ph')).to_have_count(0)
        assert not errors,errors
        print('Lab highlighting: mobile layout, out-of-range drafts, invalid/empty, boundaries, specimen, local and day references, age OK')
finally:
    server.shutdown()
