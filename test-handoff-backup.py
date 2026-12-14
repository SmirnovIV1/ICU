"""Mobile browser checks for handoff preview and protected backup (synthetic only)."""
import base64
from datetime import datetime, timezone
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


root = Path(__file__).resolve().parent
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=root / 'dist' / 'pwa'))
Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('ICU_CHROMIUM'),
                                     args=['--no-sandbox','--disable-gpu','--no-zygote'])
        page = browser.new_page(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True,
                                timezone_id='Europe/Moscow', service_workers='block', accept_downloads=True)
        page.set_default_timeout(9000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.clock.set_fixed_time(datetime(2026, 12, 14, 8, 0, tzinfo=timezone.utc))
        page.add_init_script("""(() => {
            if (localStorage.getItem('icuref1')) return;
            const d='2026-12-13';
            const p={id:'a',name:'Учебный Пациент',bed:'Учебная койка',hist:'Учебный номер',
              dx:'Учебный диагноз',admit:d,day:d,events:[],lines:[],hand:{},
              wardTasks:[{id:'one',text:'Учебная задача',due:'',createdAt:1}],
              days:{[d]:{f:{note:'Учебная заметка',fio2:0.4},bal:{in:[],out:[]},inf:[]}}};
            localStorage.setItem('icuref1',JSON.stringify({pts:{a:p},cur:'a',set:{seenHelp:1}}));
        })()""")
        url=f'http://127.0.0.1:{server.server_port}/'
        page.goto(url+'#ward')
        page.evaluate("""() => {window.copied=[]; Object.defineProperty(navigator,'clipboard',{
            configurable:true,value:{writeText: async t=>window.copied.push(t)}
        });}""")

        def dialog_button(label):
            return page.locator('#dlg').get_by_role('button',name=label,exact=True)

        def open_preview():
            page.locator('[data-a="handCopy"]').tap()
            expect(page.locator('#wardHandoffPreview')).to_be_visible()
            return page.locator('#wardHandoffPreview')

        preview = open_preview()
        expect(page.locator('#dlg')).to_contain_text('13.12.2026')
        for marker in ('Учебный Пациент','Учебная койка','Учебный номер','Учебный диагноз','Учебная задача','Учебная заметка'):
            assert marker not in preview.input_value()
        assert page.evaluate('copied') == []
        if os.environ.get('ICU_HANDOFF_SCREENSHOT'):
            page.locator('#dlg .dbox').screenshot(path=os.environ['ICU_HANDOFF_SCREENSHOT'])
        dialog_button('Отмена').tap()
        assert page.evaluate('copied') == []
        preview = open_preview()
        for option, marker in [('diagnosis','Учебный диагноз'),('tasks','Учебная задача'),('notes','Учебная заметка')]:
            page.locator(f'[data-handoff-opt="{option}"]').check()
            assert marker in preview.input_value()
            page.locator(f'[data-handoff-opt="{option}"]').uncheck()
            assert marker not in preview.input_value()
        page.locator('[data-handoff-opt="tasks"]').check()
        exact=preview.input_value()
        dialog_button('Скопировать').tap()
        assert page.evaluate('copied') == [exact]
        page.evaluate("""() => {navigator.clipboard.writeText=async()=>{throw new Error('test');};}""")
        preview=open_preview()
        exact=preview.input_value()
        dialog_button('Скопировать').tap()
        expect(page.locator('#wardHandoffCopyError')).to_be_visible()
        assert preview.input_value()==exact
        dialog_button('Отмена').tap()
        assert page.evaluate('window.__icu.S().cur')=='a'
        assert page.evaluate('window.__icu.P().day')=='2026-12-13'

        page.goto(url+'#sync')
        password='Длинная учебная фраза 2026'

        def start_backup(pw_confirm=password):
            page.locator('[data-a="backupEncrypted"]').tap()
            page.locator('#backupPassword').fill(password)
            page.locator('#backupPasswordConfirm').fill(pw_confirm)
            dialog_button('Подготовить файл').tap()

        def protected_file():
            start_backup()
            with page.expect_download() as downloaded:
                dialog_button('Сохранить защищённый файл').tap()
            assert downloaded.value.suggested_filename.endswith('-protected.json')
            return downloaded.value.path().read_bytes()

        start_backup('не совпадает')
        expect(page.locator('#backupCryptoError')).to_contain_text('не совпадают')
        dialog_button('Отмена').tap()
        assert page.locator('#backupPassword').input_value() == ''
        assert page.evaluate('window.__icu.S().set.lastBackup') is None
        start_backup()
        dialog_button('Сохранить защищённый файл').wait_for()
        dialog_button('Отмена').tap()
        assert page.evaluate('window.__icu.S().set.lastBackup') is None

        first = protected_file()
        second = protected_file()
        envelope = json.loads(first)
        other = json.loads(second)
        assert envelope['app']=='icu-ref' and envelope['type']=='backup-encrypted' and envelope['format']==1
        assert envelope['salt']!=other['salt'] and envelope['iv']!=other['iv']
        assert 'Учебный диагноз' not in first.decode() and password not in first.decode()
        expect(page.locator('#main')).to_contain_text('Последняя копия:')
        page.wait_for_function("!!JSON.parse(localStorage.getItem('icuref1')).set.lastBackup")
        original=page.evaluate("JSON.parse(localStorage.getItem('icuref1')).pts")

        def load_file(raw):
            page.locator('#restore').set_input_files({'name':'test.json','mimeType':'application/json','buffer':raw})

        def unlock(value):
            page.locator('#backupPassword').fill(value)
            dialog_button('Открыть').tap()

        load_file(first)
        unlock('Неверная учебная фраза')
        expect(page.locator('#backupCryptoError')).to_contain_text('Неверный пароль или файл повреждён')
        assert page.evaluate('window.__icu.S().pts')==original
        dialog_button('Отмена').tap()

        data = bytearray(base64.b64decode(envelope['ciphertext']))
        data[0] ^= 1
        load_file(json.dumps({**envelope,'ciphertext':base64.b64encode(data).decode()}).encode())
        unlock(password)
        expect(page.locator('#backupCryptoError')).to_contain_text('Неверный пароль или файл повреждён')
        assert page.evaluate('window.__icu.S().pts')==original
        dialog_button('Отмена').tap()

        load_file(json.dumps({**envelope,'format':99,'pts':original}).encode())
        expect(page.locator('#toast')).to_contain_text('формат не поддерживается')
        assert page.evaluate('window.__icu.S().pts')==original

        load_file(first)
        unlock(password)
        expect(page.locator('#dlg h3')).to_contain_text('Сравнение перед загрузкой')
        assert page.evaluate('window.__icu.S().pts')==original
        expect(page.locator('#importChoice0')).to_have_value('copy')
        dialog_button('Применить').tap()
        expect(page.locator('#toast')).to_contain_text('Загружено карт: 1')
        pts=page.evaluate('window.__icu.S().pts')
        assert len(pts)==2 and pts['a']==original['a']
        copied=next(v for k,v in pts.items() if k!='a')
        assert copied['dx']=='Учебный диагноз' and copied['days']['2026-12-13']['f']['note']=='Учебная заметка'

        load_file(json.dumps({'app':'icu-ref','type':'backup','pts':original}).encode())
        expect(page.locator('#dlg h3')).to_contain_text('Сравнение перед загрузкой')
        dialog_button('Отмена').tap()
        assert len(page.evaluate('window.__icu.S().pts'))==2
        assert not errors, errors
        print('OK: handoff opt-ins, exact clipboard, manual copy, protected backup, wrong password, tamper, restore as copy, legacy import')
finally:
    server.shutdown()
