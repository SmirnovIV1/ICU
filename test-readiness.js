// Run after python build.py.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('dist/pwa/index.html', 'utf8').split('<script>')[1].split('\nboot();')[0];
const context = vm.createContext({
  console, window: { addEventListener() {} }, document: { querySelector(){return null}, addEventListener() {} },
  clearTimeout() {}, setTimeout() {}, setInterval() {}, assert
});
vm.runInContext(source + `
boot();
let notice='',dialog=false;
toast=x=>notice=x; dlg=()=>dialog=true; render=()=>{};
Object.assign(P(),{age:57,weight:70,height:175});
recordObs('cr',90,'09:00');
for(const id of Object.keys(DRUGS)) for(const weight of [43,70,126]){
  const c=conc(id,4,50,false);
  for(const dose of [0,0.023,1.3]) assert(Math.abs(doseFor(id,rateFor(id,dose,c,weight),c,weight)-dose)<1e-10);
}
for(const [id,g] of Object.entries(SEDS)){
  const c=sdConc(g.mg,g.ml);
  for(const dose of g.r) assert(Math.abs(sdDose(id,sdRate(id,dose,c,70),c,70)-dose)<1e-10);
}
assert.equal(sdRate('dex',0.4,0.008,70),3.5);
assert.equal(sdRate('prop1',2,10,70),14);
for(const [k,v] of Object.entries({sd_mg:500,sd_ml:50,sd_rate:2,sd_dose:2})) set(k,v);
assert(MI.sed.out().includes(infusionWarning));
set('sd_d','dex');
for(const k of ['sd_mg','sd_ml','sd_rate','sd_dose']) assert.equal(get(k),undefined);
set('vz_mg',4);set('vz_ml',50);A.infAdd();assert.equal(D().inf.length,0);
set('vz_dose',0.1);set('vz_rate',9);A.infAdd();
assert.equal(notice,infusionWarning);assert.equal(D().inf.length,0);
set('vz_rate',5.25);A.infAdd();assert.equal(D().inf.length,1);
setRow({dataset:{row:'inf.0.d'},value:'vaso'});
assert.equal(D().inf[0].rate,null);assert.equal(D().inf[0].mg,null);
for(const [i,p] of IPRE.entries()){
  set('ic_p',String(i));assert.equal(iPreset(),p);assert.equal(IA[p[2]][0],IU[p[4]][1]);
  set('ic_d',1);assert(!/NaN|Infinity|undefined/.test(MI.infc.out()));
}
set('ic_p','0');set('ic_d',2);set('ic_r',3);set('ic_u','mgh');
assert.equal(n('ic_d'),null);assert.equal(n('ic_r'),3);
set('ic_au','мкг');assert(MI.infc.out().includes('в новых единицах'));A.icSave();assert(!dialog);
set('ab_rrt','invalid');assert.equal(abxRenalContext().mode,'unknown');
set('ab_k','invalid');assert(MI.abx_dose.out().includes('заново'));
for(const [i,[key,title]] of ABX_OPTIONS.entries()){
  if(i)assert(ABX_OPTIONS[i-1][1].localeCompare(title,'ru')<=0);
  set('ab_k',key);
  for(const [mode] of ABX_RRT){
    set('ab_rrt',mode);set('ab_pirrt_h',10);
    const out=MI.abx_dose.out();
    assert(out.includes(title)&&!/NaN|Infinity|undefined/.test(out),key+' '+mode);
  }
}
for(const [a,b] of [['Биапенем','Вальпроевая кислота'],['Линезолид','Добутамин'],['Цефтриаксон','Кальция хлорид'],['Магния сульфат','Рокуроний'],['Меропенем','Вальпроат'],['Нитроглицерин','Силденафил'],['Калия хлорид','Спиронолактон']])
  assert(safeCheck([{n:a},{n:b}]).some(w=>w.drugs.length===2),a);
assert(safeCheck([{n:'Биапенем'},{n:'Депакин'}]).some(w=>w.t.includes('противопоказано')));
set('ic_p','14');assert(!MI.infc.view().includes('data-k="ic_r"'));assert(MI.infc.out().includes('href="#k"'));
assert(isPotassiumPreset(['Свой',0,0,0,0,0,'50 мл 4% = 2 г']));
set('ic_p','0');set('ic_d',20);assert(MI.infc.out().includes('1200 мг/сут'));assert(!MI.infc.out().includes('Как рассчитано · Скорость'));
set('ic_u','mgh');set('ic_d',50);assert(!MI.infc.out().includes('будет превышен'));set('ic_d',50.01);assert(MI.infc.out().includes('будет превышен'));
set('ic_au','ЕД');set('ic_a',10);set('ic_u','Uh');assert(MI.infc.out().includes('размерность'));
set('ic_p','manual');set('ic_au','ммоль');set('ic_a',10);set('ic_v',100);set('ic_u','mmolh');set('ic_d',1);
assert(MI.infc.out().includes('Скорость'));assert(!MI.infc.out().includes('Амиодарон'));
set('ab_k','mero');set('ab_rrt','crrt');set('cr_m','bad');assert(MI.abx_dose.out().includes('Неизвестный метод'));
let drafts=0;mDialog=m=>{assert.equal(m.dose,undefined);drafts++};
for(const x of ABX){
  A.abxRx({dataset:{k2:x.k}});
  for(const cc of [0.1,5,9.99,10,10.01,15,20,25,25.5,26,29.99,30,30.01,40,49.99,50,50.01,60,80,100,130]){
    const html=abxRenalOut(x,{mode:'',cc,aki:false,conflict:false});
    assert(!/NaN|Infinity|undefined/.test(html),x.k+' '+cc);
  }
}
assert.equal(drafts,ABX.length);
for(const pts of [{a:P(),b:P()},{a:{...P(),day:'__proto__'}},{a:{...P(),meds:{}}}]){
  importText(JSON.stringify({pts}));assert(!dialog);assert(notice.includes('структура'));
}
dpImport(JSON.stringify({kind:'dept',dept:{},myInf:[{n:'test',au:'мг',u:'Uh',v:50,a:1}]}));
assert(!dialog);
importText(JSON.stringify({patient:P()}));assert(dialog);
let writes=0;
globalThis.localStorage={getItem:()=>'{',setItem:()=>writes++};
document.getElementById=()=>null;
boot();save();flushSave();assert(storageReadFailed);assert.equal(writes,0);
console.log('OK · вазоактивные',Object.keys(DRUGS).length,'седация',Object.keys(SEDS).length,'пресеты',IPRE.length,'АБ',ABX_OPTIONS.length,'режимы',ABX_RRT.length);
}
`,context);
