(async()=>{
const {P,D,S,MI,A}=window.__icu,wait=t=>new Promise(r=>setTimeout(r,t));
if(location.pathname=='/old.html'){
P().name='Legacy';P().weight=76;P().meds=[{id:'m1',name:'Тест',dose:3,unit:'мг',start:P().day,freq:'once',times:['08:00']}];D().mar={m1:[{t:'08:00',at:'08:05',st:'g'}]};localStorage.setItem('icuref1',JSON.stringify(S()));location.replace('/ICU/');return}
if(!Object.values(S().pts).some(p=>p.name==='Legacy'&&p.weight===76&&p.meds[0].dose===3&&p.days[p.day].mar.m1[0].at==='08:05')) throw Error('data loss');
await send(['migrated',innerWidth,!!navigator.serviceWorker]);
if(sessionStorage.off){await send('offline OK','/done');return}
if(!sessionStorage.up){
let reg=await navigator.serviceWorker.ready;
for(let i=0;i<80&&!navigator.serviceWorker.controller;i++)await wait(55);
if(!navigator.serviceWorker.controller)throw Error('control');
await (await caches.open('icu-1111111111')).put('/ICU/',new Response('old'));
await (await caches.open('icu-2222222222')).put('/Other/',new Response('neighbor'));
await send('RC1 ready','/upgrade');
await reg.update();
for(let i=0;i<90&&document.querySelector('#upd').hidden;i++)await wait(55);
if(document.querySelector('#upd').hidden)throw Error('update');
sessionStorage.up='1';document.querySelector('#updGo').click();return
}
const keys=await caches.keys();
if(!keys.includes('icu-2222222222')||keys.includes('icu-1111111111'))throw Error('cache');
await send(['upgrade OK',keys]);
const $=q=>document.querySelector(q),check=(v,k)=>{if(!v)throw Error('FAILED '+k)},input=(q,v)=>{
const e=$(q);check(e,q);e.focus();e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));e.blur()
},btn=t=>{let b=Array.from(document.querySelectorAll('#dlg button')).find(e=>e.textContent.trim()===t);check(b,t);b.click()},go=async id=>{location.hash=id;await wait(150)};
if(!sessionStorage.obs){
await go('gluc');
for(let v of ['8','6','4,2,8'])input('[data-k="glu"]',v);
check(JSON.stringify(D().h.glu.map(v=>v.v))==='[8,6]','values');
check($('[data-k="glu"]').getAttribute('aria-invalid')==='true','invalid');
await go('dyn');
const e=document.querySelectorAll('button[data-k2="glu"][data-a="obsEd"]');check(e.length===2,'history');e[0].click();
input('#oe_v','7,5');btn('Сохранить');await wait(400);
check(JSON.stringify(D().h.glu.map(v=>v.v))==='[7.5,6]','edit');
await send('input OK');sessionStorage.obs=1;location.reload();return
}
check(D().f.glu===6,'reload');
let orig=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('quota')};window.__icu.save();await wait(400);
check(!$('#saveProblem').hidden,'quota');Storage.prototype.setItem=orig;$('[data-a="retrySave"]').click();await wait(360);check($('#saveProblem').hidden,'retry');
await send('quota OK');
Object.defineProperty(navigator,'userAgent',{value:'iPhone',configurable:true});Object.defineProperty(document,'ontouchend',{value:null,configurable:true});Object.defineProperty(navigator,'canShare',{value:()=>true});Object.defineProperty(navigator,'share',{value:()=>Promise.reject(new DOMException('cancel','AbortError')),configurable:true});
await A.backup();check(!S().set.lastBackup,'cancel');
Object.defineProperty(navigator,'share',{value:()=>Promise.resolve()});await A.backup();check(S().set.lastBackup>0,'share');
P().name='Контрольный Пациент';S().set.anon=true;Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(Error('denied'))},configurable:true});await A.copyCard();
const t=$('#dlg textarea').value;check(!t.includes('Контрольный')&&t.includes('К.П.'),'anon');btn('Закрыть');P().name='Legacy';
window.__icu.importText(JSON.stringify({patient:P()}));check($('#dlg').textContent.includes('На устройстве')&&$('#dlg').textContent.includes('В файле'),'compare');
$('#importChoice0').value='copy';btn('Применить');check(Object.keys(S().pts).length===2,'copy');
await send('share cancel + success, clipboard fallback, JSON copy OK');
await go('sed');input('[data-k="sd_dose"]','2');input('[data-k="sd_d"]','dex');check(!$('[data-k="sd_dose"]').value,'sed');
await go('infc');input('[data-k="ic_p"]','14');check(!$('#main [data-k="ic_r"]')&&$('#out a[href="#k"]'),'KCl route');
await go('k');input('[data-k="k"]','6,5');input('[data-k="k_prepareForm"]','bufus');input('[data-k="k_dose"]','20');input('[data-k="k_finalVol"]','500');input('[data-k="k_hours"]','4');$('[data-k="k_verified"]').click();
check(!$('#out').textContent.includes('Скорость раствора')&&$('#out').textContent.includes('остановлен'),'high K');
input('[data-k="k"]','3,2');check(!$('[data-k="k_verified"]').checked,'reset');$('[data-k="k_verified"]').click();
check($('#out').textContent.includes('Скорость раствора'),'dose');
await send('KCl and sedation OK');
await go('vaso');input('[data-k="weight"]','70');input('[data-k="vz_mg"]','8');input('[data-k="vz_ml"]','50');input('[data-k="vz_dose"]','0,1');
check($('#out').textContent.includes('2,625'),'vaso rate');
input('[data-k="vz_d"]','vaso');check(!$('[data-k="vz_dose"]').value&&!$('[data-k="vz_mg"]').value,'vaso reset');
await go('abg');input('[data-k="ph"]','7,29');input('[data-k="hco3"]','14');input('[data-k="paco2"]','29');
check($('#main').textContent.includes('1,5 × 14 + 8 = 29'),'Winter');
await go('abx_dose');let names=Array.from($('[data-k="ab_k"]').options,o=>o.text);check(names.length===41&&names.every((n,i)=>!i||names[i-1].localeCompare(n,'ru')<=0),'AB sort');
$('[data-seg="ab_rrt"][data-v="pirrt"]').click();check($('#main').textContent.includes('Укажите фактическую длительность ПИГД'),'pirrt missing');
input('[data-k="ab_pirrt_h"]','10');check($('#main').textContent.includes('Справочная строка таблицы 6: нагрузка 1 г'),'pirrt');
$('[data-a="abxRx"]').click();check($('#md_d').value==='','abx draft');btn('Отмена');
await send('vaso, Winter, ABX, PIRRT, order OK');
await go('home');$('.finderIcon').click();input('#finderInput','NIF');await wait(300);$('#finderHits [data-field="w_nif"]').click();await wait(300);check($('[data-panel="wean"][open] [data-k="w_nif"]'),'finder NIF');
await go('home');$('.finderIcon').click();input('#finderInput','NEWS2');await wait(300);$('#finderHits [data-pin="tab:news"]').click();$('#finderInput').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));await wait(300);
check($('[data-seg="sc2_t"][data-v="news"][aria-checked="true"]'),'NEWS');await go('home');check($('#myTools [data-tool="tab:news"]'),'pins');
await send('NIF, NEWS2 + pins OK');
await go('card');P().name='Контрольный Пациент';S().set.anon=true;
window.print=()=>{};A.pdf();check($('#printArea').textContent.includes('К.П.')&&!$('#printArea').textContent.includes('Контрольный Пациент'),'print privacy');
let capture;Object.defineProperty(navigator,'share',{value:async obj=>{capture=obj.files[0]},configurable:true});await A.xlsx();check(capture.name.endsWith('.xlsx'),'XLSX action');await fetch('/xlsx',{method:'POST',body:await capture.arrayBuffer()});
const bytes=await window.__icu.buildXlsx().arrayBuffer();
check(bytes.byteLength>1500,'xlsx bytes');await fetch('/direct',{method:'POST',body:bytes});
P().name='Legacy';window.__icu.save();await wait(400);
await send('print and XLSX OK');
A.demo();
let widths=[];
for(const id of Object.keys(MI)){
location.hash=id;await wait(42);if(document.documentElement.scrollWidth>innerWidth)widths.push(id)}
check(!widths.length&&Object.keys(MI).length===62,'viewport '+widths);await send(['views',Object.keys(MI).length,widths]);
location.hash='home';await wait(400);
if(navigator.serviceWorker?.controller){sessionStorage.off='1';await send('simulate outage','/off');location.reload()}else await send('no SW','/done')
})()
