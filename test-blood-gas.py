"""Regression test for typed blood gas records. Uses only synthetic cards."""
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
        page.set_default_timeout(15000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(url.replace('#list','#abg'))
        page.evaluate("""() => {
            const state=window.__icu.S(), p=window.__icu.P();
            p.name='Учебный пример';p.age=56;
            Object.assign(p.days[p.day].f,{ph:7.19,paco2:68,pao2:52,hco3:23,na:142,cl:106});
            localStorage.setItem('icuref1',JSON.stringify(state));
        }""")
        page.reload()
        expect(page.get_by_text('Прежние значения · тип пробы не указан')).to_be_visible()
        expect(page.locator('#out')).to_contain_text('нужна выбранная артериальная проба')
        raw=lambda:page.evaluate("""() => {
          const s=JSON.parse(localStorage.getItem('icuref1')), p=s.pts[s.cur];
          return p.days[p.day];
        }""")
        before=raw()
        def add(kind,t,vals):
            page.locator(f'[data-a=gasEdit][data-kind={kind}]:not([data-id])').tap()
            page.fill('#gas-time',t)
            for k,v in vals.items():
                page.fill(f'#gas-{k}',v)
            if kind=='art' and vals.get('ph')=='7,28':
                expect(page.locator('#gas-msg-ph')).to_have_text('↓ Ниже референса')
            if kind=='ven':
                expect(page.locator('#gas-msg-ph')).to_have_text('↓ Ниже референса')
            page.get_by_role('button',name='Сохранить пробу',exact=True).click()
            expect(page.locator('#dlg')).to_be_hidden()
        add('ven','10:09',{'ph':'7,30','pc':'54','po':'38','hco3':'24'})
        expect(page.locator('#out')).to_contain_text('нужна выбранная артериальная проба')
        add('art','10:04',{'ph':'7,28','pc':'40','po':'97','hco3':'18','na':'140','cl':'104'})
        expect(page.locator('#out')).to_contain_text('Расчёт · артериальная проба 10:04')
        expect(page.locator('#out')).to_contain_text('PaCO₂ 40')
        expect(page.locator('#out')).not_to_contain_text('PaCO₂ 54')
        assert raw()['f']==before['f'] and raw().get('h')==before.get('h'), 'No shared values modified'
        assert [x['kind'] for x in raw()['bloodGas']]==['ven','art']
        page.reload();expect(page.get_by_text('PvO₂',exact=False).first).to_be_visible()
        assert len(raw()['bloodGas'])==2
        page.locator('[data-a=gasReference][data-kind=ven][data-key=ph]').click()
        page.fill('#gas-ref-lo','7,29')
        page.fill('#gas-ref-hi','7,42')
        page.locator('#dlg').get_by_role('button',name='Сохранить',exact=True).click()
        expect(page.locator('[data-a=gasReference][data-kind=ven][data-key=ph]')).to_have_text('Реф. 7,29–7,42')
        expect(page.locator('[data-a=gasReference][data-kind=art][data-key=ph]')).to_have_text('Реф. 7,35–7,45')
        if os.getenv('ICU_SCREENSHOT'):
            page.set_viewport_size({'width':390,'height':1090})
            page.evaluate("window.scrollTo({top:0,behavior:'instant'})")
            page.screenshot(path=os.environ['ICU_SCREENSHOT'],animations='disabled')
            page.set_viewport_size({'width':390,'height':844})
        add('art','11:04',{'ph':'7,40','pc':'36','hco3':'22'})
        expect(page.locator('#out')).to_contain_text('Расчёт · артериальная проба 10:04')
        page.get_by_role('button',name='Выбрать для расчёта').click()
        expect(page.locator('#out')).to_contain_text('Расчёт · артериальная проба 11:04')
        page.reload()
        expect(page.locator('#out')).to_contain_text('Расчёт · артериальная проба 11:04')
        page.locator('[data-a=gasEdit][data-kind=ven][data-id]').click()
        page.fill('#gas-time','')
        page.get_by_role('button',name='Сохранить пробу',exact=True).click()
        expect(page.locator('#gas-error')).to_have_text('Укажите время забора.')
        page.fill('#gas-time','10:11')
        page.fill('#gas-po','39')
        page.get_by_role('button',name='Сохранить пробу',exact=True).click()
        expect(page.locator('#dlg')).to_be_hidden()
        assert len(raw()['bloodGas'])==3 and raw()['bloodGas'][0]['t']=='10:11'
        assert raw()['bloodGas'][0]['v']['po']==39 and raw()['f']==before['f']
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        packed=page.evaluate("JSON.stringify({type:'patient',patient:window.__icu.P()})")
        page.goto(url.replace('#list','#sync'))
        page.get_by_text('Вставить текст копии',exact=False).click()
        page.locator('#pasteJson').fill(packed)
        page.get_by_role('button',name='Загрузить из текста').click()
        page.get_by_role('button',name='Применить',exact=True).click()
        expect(page.get_by_text('Загружено карт: 1',exact=True)).to_be_visible()
        assert len(raw()['bloodGas'])==3 and raw()['f']==before['f']
        page.goto(url.replace('#list','#abg'))
        expect(page.locator('#out')).to_contain_text('Расчёт · артериальная проба 11:04')
        assert not errors,errors
        print('Typed gas samples: legacy preservation, separate arterial/venous, selected calculation, repeated samples, correction and reload OK')
finally:
    server.shutdown()
