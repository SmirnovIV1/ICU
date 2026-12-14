"""Mobile browser test for the ward queue; no real records."""
from datetime import datetime, timezone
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
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('ICU_CHROMIUM'),
                                     args=['--no-sandbox','--disable-gpu','--no-zygote'])
        page = browser.new_page(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True,
                                timezone_id='Europe/Moscow', service_workers='block')
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.clock.set_fixed_time(datetime(2026, 12, 14, 20, 30, tzinfo=timezone.utc))
        page.add_init_script("""(() => {
            if (localStorage.getItem('icuref1')) return;
            const task = (id,text,due,doneAt=null) => ({id,text,due,doneAt,createdAt:1});
            const p = (id,name,bed,day,wardTasks) => ({
                id,name,bed,day,wardTasks,admit:'2026-12-10',days:{},events:[],lines:[],hand:{}
            });
            const a=p('a','Учебная А','1','2026-12-13',[
                task('same','Просроченная задача А','2026-12-14T23:29'),
                task('zero','Задача на сейчас','2026-12-14T23:30'),
                task('done','Выполненная задача','2026-12-14T23:50',1)
            ]);
            const b=p('b','Учебная Б','2','2026-12-12',[
                task('same','Задача Б ровно через час','2026-12-15T00:30'),
                task('future','Задача позже часа','2026-12-15T00:31'),
                task('blank','Задача без даты','')
            ]);
            const c=p('c','Учебная В','3','2026-12-14',[
                task('arch','Задача из архива','2026-12-14T23:25')
            ]);
            c.wardOutcome={status:'transfer',day:'2026-12-14'};
            localStorage.setItem('icuref1',JSON.stringify({pts:{a,b,c},cur:'a',set:{seenHelp:1}}));
        })()""")
        page.goto(f'http://127.0.0.1:{server.server_port}/#ward')
        queue = page.locator('#ward-hour-content')
        overdue = queue.locator('[data-ward-hour-group="overdue"]')
        soon = queue.locator('[data-ward-hour-group="soon"]')
        undated = queue.locator('[data-ward-hour-group="undated"]')
        expect(overdue.locator('.res')).to_have_count(1)
        expect(soon.locator('.res')).to_have_count(2)
        expect(undated.locator('.res')).to_have_count(1)
        if os.environ.get("ICU_WARD_SCREENSHOT"):
            queue.evaluate("el => { const nav=document.querySelector('#nav'); nav.style.visibility='hidden'; }")
            queue.locator("..").screenshot(path=os.environ["ICU_WARD_SCREENSHOT"])
            queue.evaluate("el => { document.querySelector('#nav').style.visibility=''; }")
        expect(soon.locator('b')).to_have_text(['Задача на сейчас','Задача Б ровно через час'])
        for hidden in ('Выполненная задача','Задача из архива','Задача позже часа'):
            expect(queue).not_to_contain_text(hidden)

        soon.locator('[data-a="wardTaskEdit"][data-patient="b"][data-id="same"]').tap()
        expect(page.locator('#dlg h3')).to_contain_text('Учебная Б')
        expect(page.locator('#wardTaskText')).to_have_value('Задача Б ровно через час')
        page.locator('#wardTaskText').fill('Изменена только задача Б')
        page.locator('#dlg').get_by_role('button', name='Сохранить', exact=True).tap()
        expect(soon).to_contain_text('Изменена только задача Б')
        expect(overdue).to_contain_text('Просроченная задача А')
        assert page.evaluate("""() => {const s=window.__icu.S();
            return [s.cur,s.pts.a.day,s.pts.b.day,s.pts.a.wardTasks[0].text];}""") == [
            'a','2026-12-13','2026-12-12','Просроченная задача А'
        ]
        page.clock.set_fixed_time(datetime(2026, 12, 14, 21, 31, tzinfo=timezone.utc))
        page.locator('[data-a="wardHourRefresh"]').tap()
        expect(overdue).to_contain_text('Изменена только задача Б')
        expect(soon).to_contain_text('Задача позже часа')
        assert not errors, errors
        print('OK: mobile queue, local midnight, exact boundaries, archived/completed filters, exact task edit, manual refresh')
finally:
    server.shutdown()
