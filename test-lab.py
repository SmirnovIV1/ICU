"""Regression test for laboratory intervals. Uses only synthetic cards."""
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
        def edit(k):
            page.locator(f'[data-lab="{k}"]').first.click()
        def click(t):
            page.locator('#dlg').get_by_role('button',name=t,exact=True).click()
        edit('k')
        expect(page.locator('#refLo')).to_have_value('3,5')
        page.fill('#refHi','3')
        click('Сохранить')
        expect(page.locator('#refError')).not_to_be_empty()
        page.fill('#refHi','4,9')
        click('Сохранить')
        page.reload()
        edit('k')
        expect(page.locator('#refHi')).to_have_value('4,9')
        click('Сбросить')
        for k in ['k','mg','ph']:
            edit(k)
            expect(page.locator('#dlg')).to_contain_text('нижняя граница')
            click('Отмена')
        for route,k in [('ca','cai'),('mg','mg'),('phos','phos'),('cl','cl')]:
            page.goto(url.replace('#list','#'+route))
            edit(k)
            click('Отмена')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.goto(url.replace('#list','#k'))
        page.evaluate("""() => {
            const state=window.__icu.S(), p=window.__icu.P();
            Object.assign(p.days[p.day].f,{k:4.9,k_lo:3.3,k_hi:4.7,k_dose:10});
            localStorage.setItem('icuref1',JSON.stringify(state));
            localStorage.setItem('icuref1:lab:v1:k','[3.5,5.3]');
        }""")
        page.reload()
        expect(page.locator('#out')).to_contain_text('Пересчёт KCl остановлен')
        edit('k')
        expect(page.locator('#refHi')).to_have_value('4,7')
        click('Отмена')
        assert not errors,errors
        print('Lab intervals OK')
finally:
    server.shutdown()
