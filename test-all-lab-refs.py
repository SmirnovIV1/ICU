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
        page.goto(url.replace('#list','#quick'))
        def expand():
            page.eval_on_selector_all('.qg','els=>els.forEach(el=>el.open=true)')
        expand()
        fields='pao2 paco2 ph hco3 be lac sao2 scvo2 pvco2 hb hct plt wbc crp pct inr pti aptt fib glu ket na k cl ca cai mg phos cr urea bili alb cys vph vpo2 vhco3 vbe vlac'.split()
        got=page.eval_on_selector_all('.qrow[data-lab-field] input[data-q]','els=>els.map(el=>el.dataset.q)')
        assert sorted(got)==sorted(fields),(got,errors)
        def row(k):return page.locator('.qrow').filter(has=page.locator('[data-q="'+k+'"]'))
        def check(k,v,direction):
            row(k).locator('input').fill(v)
            assert row(k).get_attribute('data-lab-flag')==direction,(k,v,row(k).inner_text(),errors)
        def edit(k):
            link=row(k).locator('[data-lab]')
            link.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
            link.click(timeout=12000)
        def click(t):page.locator('#dlg').get_by_role('button',name=t,exact=True).click()
        for k,v,d in [('crp','4,99',None),('crp','5','high'),('ca','2,2',None),('ca','2,19','low'),('vph','7,32',None),('vph','7,31','low'),('pct','24',None),('paco2','46','high'),('be','-5',None)]:
            check(k,v,d)
        edit('pct')
        click('Сохранить')
        expect(page.locator('#refError')).not_to_be_empty()
        page.fill('#refHi','24')
        click('Сохранить')
        expect(row('pct').locator('input')).to_have_value('24')
        check('pct','24',None);check('pct','24,01','high')
        edit('be')
        page.fill('#refLo','-2');page.fill('#refHi','2')
        click('Сохранить')
        row('be').locator('.labMatch').click()
        for v,d in [('-3','low'),('-2',None),('0',None),('2',None),('2,1','high'),('',None),('abc',None)]:
            check('be',v,d)
        expect(row('vbe')).to_contain_text('Указать референс')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.reload();expand()
        check('pct','25','high')
        edit('pct');click('Сбросить')
        expect(row('pct')).to_contain_text('Указать референс')
        check('pct','25',None)
        assert not errors,errors
        print('38 quick-entry analytes, drafts, one-sided inclusive/strict, signed, specimen isolation, reload/reset OK')
finally:
    server.shutdown()
