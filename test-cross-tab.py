"""Same-origin browser regressions for stale ICU tabs. Synthetic cards only."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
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
url = f'http://127.0.0.1:{server.server_port}/'
seed = """({name, active, tool}) => {
  const d = '2026-12-14';
  const p = (id, name) => ({id, name, admit:d, day:d, days:{[d]:{f:{},bal:{in:[],out:[]},inf:[]}}, lines:[], events:[], hand:{}});
  localStorage.setItem('icuref1', JSON.stringify({
    pts:{keep:p('keep','Учебная А'), drop:p('drop','Учебная Б')}, cur:active,
    set:{seenHelp:1,recentTools:[tool]}, _rev:name
  }));
}"""
name_input = '[data-k="name"]'
storage_expr = "JSON.parse(localStorage.getItem('icuref1'))"
drafts_expr = """() => Object.keys(localStorage).filter(k=>k.startsWith('icuref1:conflict:'))
                           .map(k=>JSON.parse(localStorage.getItem(k)))"""


def enter_name(page, value):
    page.locator(name_input).fill(value)
    page.locator(name_input).press('Tab')


try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('ICU_CHROMIUM'),
                                     args=['--no-sandbox', '--disable-gpu', '--no-zygote'])
        for scenario in ('edit', 'delete', 'stale-delete', 'simultaneous', 'draft-failure', 'no-locks'):
            ctx = browser.new_context(viewport={'width':390,'height':844}, is_mobile=True,
                                      has_touch=True, service_workers='block', accept_downloads=True)
            errors = []
            ctx.on('page', lambda p: p.on('pageerror', lambda e: errors.append(str(e))))
            if scenario == 'no-locks':
                ctx.add_init_script("Object.defineProperty(navigator,'locks',{value:undefined})")
            a, b = ctx.new_page(), ctx.new_page()
            a.set_default_timeout(6000); b.set_default_timeout(6000)
            a.goto(url+'#about')
            active, tool = ('drop','pt') if scenario == 'delete' else ('keep','pt')
            a.evaluate(seed, {'name':scenario,'active':active,'tool':tool})
            a.goto(url+'?test=1#pt')
            b.goto(url+'#pt')
            expect(a.locator(name_input)).to_be_visible()
            expect(b.locator(name_input)).to_be_visible()
            # Let debounced navigation settle before the competing user actions.
            a.evaluate("new Promise(r => setTimeout(r, 350))")
            assert a.evaluate("Boolean(navigator.locks)") == (scenario != 'no-locks')

            if scenario == 'delete':
                a.goto(url+'#list')
                a.locator('[data-a="pdel"][data-id="drop"]').tap()
                a.locator('#dlg').get_by_role('button', name='Удалить', exact=True).tap()
                a.wait_for_function("!JSON.parse(localStorage.getItem('icuref1')).pts.drop")
                enter_name(b,'Черновик удалённой карты')
            elif scenario == 'simultaneous':
                # Both saves queue while the same Web Lock is held; only the winner commits.
                a.evaluate("""() => { navigator.locks.request('icuref1:write',
                           () => new Promise(resolve => { window.releaseTestLock=resolve; })); }""")
                a.wait_for_function('Boolean(window.releaseTestLock)')
                enter_name(a,'Учебная одновременная A')
                enter_name(b,'Учебная одновременная B')
                a.evaluate("new Promise(r => setTimeout(r, 350))")
                a.evaluate("() => {window.releaseTestLock();}")
                a.wait_for_function("JSON.parse(localStorage.getItem('icuref1')).pts.keep.name.includes('одновременная')")
                a.wait_for_function("Object.keys(localStorage).some(k=>k.startsWith('icuref1:conflict:'))")
                winner = a.evaluate(storage_expr)['pts']['keep']['name']
                drafts = a.evaluate(drafts_expr)
                assert len(drafts) == 1
                assert {winner, drafts[0]['cards']['keep']['name']} == {
                    'Учебная одновременная A', 'Учебная одновременная B'}
                assert not errors, errors
                ctx.close()
                continue
            else:
                enter_name(a,'Актуальная учебная А')
                a.wait_for_function("JSON.parse(localStorage.getItem('icuref1')).pts.keep.name === 'Актуальная учебная А'")
                if scenario == 'draft-failure':
                    b.evaluate("""() => {const set=Storage.prototype.setItem;
                      Storage.prototype.setItem=function(k,v){
                        if(k.startsWith('icuref1:conflict:')) throw new DOMException('test','QuotaExceededError');
                        return set.call(this,k,v);
                      };}""")
                if scenario == 'stale-delete':
                    b.goto(url+'#list')
                    b.locator('[data-a="pdel"][data-id="keep"]').tap()
                    b.locator('#dlg').get_by_role('button', name='Удалить', exact=True).tap()
                else:
                    enter_name(b,'Черновик другой вкладки')

            expect(b.locator('#writeConflict')).to_be_visible()
            expected = a.evaluate(storage_expr)
            if scenario == 'delete':
                assert 'drop' not in expected['pts']
                assert a.evaluate(drafts_expr)[0]['cards']['drop']['name'] == 'Черновик удалённой карты'
            else:
                assert expected['pts']['keep']['name'] == 'Актуальная учебная А'
                assert expected['pts']['drop']['name'] == 'Учебная Б'

            if scenario == 'draft-failure':
                expect(b.locator('[data-a="conflictReload"]')).to_be_disabled()
                assert not a.evaluate(drafts_expr)
                with b.expect_download() as downloaded:
                    b.locator('[data-a="exportCurrentDraft"]').tap()
                assert downloaded.value.suggested_filename.startswith('orit-chernovik-')
            elif scenario == 'stale-delete':
                assert not a.evaluate(drafts_expr)
                expect(b.locator('[data-a="pdel"][data-id="keep"]')).to_be_visible()
            else:
                b.locator('[data-a="conflictReload"]').tap()
                expect(b.locator('#writeConflict')).to_be_hidden()
                b.goto(url+'#sync')
                b.get_by_role('button',name='Открыть черновики').tap()
                b.get_by_role('button',name='Просмотреть').tap()
                expect(b.locator('#dlg textarea')).to_contain_text(
                    'Черновик удалённой карты' if scenario=='delete' else 'Черновик другой вкладки')
                assert a.evaluate(storage_expr)['pts'] == expected['pts']
            assert not errors, errors
            ctx.close()
        print('OK: stale edit after deletion, stale delete after edit, simultaneous writes, draft write failure, no-lock fallback')
finally:
    server.shutdown()
