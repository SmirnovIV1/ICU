from playwright.sync_api import sync_playwright
from datetime import datetime,timezone
from pathlib import Path
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('ICU_CHROMIUM'),args=['--no-sandbox','--disable-gpu'])
 p=b.new_page(viewport={'width':390,'height':844},timezone_id='Europe/Moscow')
 p.set_default_timeout(5000); errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.route('http://icu.test/**',lambda r:r.fulfill(path=str(Path(__file__).resolve().with_name('index.html')),content_type='text/html'))
 p.route('https://fonts.**/*',lambda r:r.abort())
 p.clock.set_fixed_time(datetime(2026,12,11,11,30,tzinfo=timezone.utc))
 p.goto('http://icu.test/#gluc')
 ev=p.evaluate
 f=p.locator('[data-k="glu"]').first
 for v in ['8','6','4,2,8']:
  f.fill(v);f.blur()
 assert ev("window.__icu.D().h.glu.map(v=>v.v)")==[8,6]
 assert f.get_attribute('aria-invalid')=='true'
 ev("location.hash='dyn'")
 c=p.locator('button[data-k2="glu"][data-a="obsEd"]')
 c.first.wait_for()
 assert c.count()==2
 c.first.click();p.locator('#oe_v').fill('7,5');p.locator('#dlg').get_by_text('Сохранить',exact=True).click()
 assert ev("window.__icu.D().h.glu.map(v=>v.v)")==[7.5,6]
 p.wait_for_timeout(350);p.reload();assert ev("window.__icu.D().f.glu")==6
 ev("""() => {window.oldSet=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new Error('test quota')};window.__icu.save()}""")
 p.locator('#saveProblem').wait_for()
 ev("() => {Storage.prototype.setItem=window.oldSet}");p.locator('[data-a="retrySave"]').click();p.locator('#saveProblem').wait_for(state='hidden')
 ev("""() => {Object.defineProperty(navigator,'userAgent',{value:'iPhone',configurable:true});Object.defineProperty(document,'ontouchend',{value:null,configurable:true});Object.defineProperty(navigator,'canShare',{value:()=>true});Object.defineProperty(navigator,'share',{value:()=>Promise.reject(new DOMException('cancel','AbortError')),configurable:true})}""")
 ev("window.__icu.A.backup()");assert ev("window.__icu.S().set.lastBackup || 0")==0
 ev("Object.defineProperty(navigator,'share',{value:()=>Promise.resolve()});window.__icu.A.backup()");assert ev("window.__icu.S().set.lastBackup")>0
 ev("""() => {window.__icu.P().name='Контрольный Пациент';window.__icu.S().set.anon=true; Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(new Error('test denied'))},configurable:true});return window.__icu.A.copyCard()}""")
 text=p.locator('#dlg textarea').input_value();assert 'Контрольный' not in text and 'К.П.' in text
 p.locator('#dlg').get_by_text('Закрыть',exact=True).click()
 ev("window.__icu.importText(JSON.stringify({patient:window.__icu.P()}))")
 assert 'На устройстве' in p.locator('#dlg').inner_text() and 'В файле' in p.locator('#dlg').inner_text()
 p.select_option('#importChoice0','copy');p.locator('#dlg').get_by_text('Применить').click()
 assert ev("Object.keys(window.__icu.S().pts).length")==2
 assert not errors,errors
 print('PASS: independent observations, strict input, same-minute edit by id, reload, quota/retry, share cancel/success, clipboard fallback, restore comparison/copy')
 b.close()
