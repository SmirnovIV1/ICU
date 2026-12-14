"""Regression test for the Patients screen. Uses only synthetic cards."""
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
        browser = pw.chromium.launch(executable_path=os.environ.get('ICU_CHROMIUM'),
                                     args=['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--no-zygote'])
        page = browser.new_page(viewport={'width': 390, 'height': 844},
                                is_mobile=True, has_touch=True, device_scale_factor=3,
                                service_workers='block')
        page.set_default_timeout(5000)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(url)
        page.evaluate("""() => {
            const seed = window.__icu.P();
            const p = (id, name) => ({...seed, id, name, days: {
                [seed.day]: {f: {hb: 123}, bal: {in: [], out: []}, inf: []}
            }});
            const state = window.__icu.S();
            Object.assign(state, {
                pts: {keep: p('keep', 'Учебная А'), drop: p('drop', 'Учебная Б')},
                cur: 'keep', set: {testMarker: true, recentTools: ['list']}
            });
            localStorage.setItem('icuref1', JSON.stringify(state));
        }""")
        page.reload()
        state = lambda: page.evaluate("JSON.parse(localStorage.getItem('icuref1'))")
        original = state()

        def delete_button(id):
            return page.locator(f'[data-a="pdel"][data-id="{id}"]')

        def dialog_button(label):
            return page.locator('#dlg').get_by_role('button', name=label, exact=True)

        delete_button('drop').tap()
        dialog_button('Отмена').tap()
        assert state() == original and delete_button('drop').is_visible()

        if os.environ.get('ICU_TEST_BASELINE'):
            delete_button('drop').tap()
            dialog_button('Удалить').tap()
            assert delete_button('drop').count() == 0, 'Confirmed deletion must remove the selected row'
        page.evaluate("""() => {
            const write = Storage.prototype.setItem;
            Storage.prototype.setItem = function(key, value) {
                if (key === 'icuref1') throw new DOMException('test', 'QuotaExceededError');
                return write.call(this, key, value);
            };
            window.restoreTestStorage = () => { Storage.prototype.setItem = write; };
        }""")
        delete_button('drop').tap()
        dialog_button('Удалить').tap()
        assert state() == original and delete_button('drop').is_visible()
        expect(page.locator('#toast')).to_contain_text('Не удалось сохранить')
        page.evaluate('window.restoreTestStorage()')

        delete_button('drop').tap()
        dialog_button('Удалить').tap()
        expect(delete_button('drop')).to_have_count(0)
        expected = {**original, 'pts': {'keep': original['pts']['keep']}}
        assert {k:v for k,v in state().items() if k != '_rev'} == expected
        page.reload()
        assert delete_button('drop').count() == 0 and {k:v for k,v in state().items() if k != '_rev'} == expected

        page.evaluate("""() => {
            const saved = window.__icu.S();
            saved.pts.other = {...saved.pts.keep, id: 'other', name: 'Учебная В'};
            localStorage.setItem('icuref1', JSON.stringify(saved));
        }""")
        page.reload()
        delete_button('keep').tap()
        dialog_button('Удалить').tap()
        expect(delete_button('keep')).to_have_count(0)
        assert state()['cur'] == 'other' and delete_button('other').is_visible()
        assert delete_button('keep').count() == 0

        delete_button('other').tap()
        dialog_button('Удалить').tap()
        expect(delete_button('other')).to_have_count(0)
        saved = state()
        assert 'other' not in saved['pts'] and len(saved['pts']) == 1
        assert saved['cur'] in saved['pts'] and saved['pts'][saved['cur']]['days'] == {}
        page.reload()
        assert state() == saved and delete_button('other').count() == 0
        assert not errors, errors
        print('OK: cancel, failed write, exact card, current card, last card, reload')
finally:
    server.shutdown()
