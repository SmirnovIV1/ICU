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
D().f.lac=2;
P().weight=71;
const before=JSON.stringify(S);
for(const [term,id,quick] of [
  ['лактат','quick','lac'],['АД','quick','bp'],['Глазго','gcs'],['апач','apache'],
  ['SOFA','sofa'],['sofa2','sofa'],['qSOFA','sofa'],['SpO2','quick','spo2'],
  ['VO₂','fick'],['Броди','fick'],['Падуа','vte'],['сапс','sc2'],
  ['сатурация','quick','spo2'],['Норадреналин','vaso'],['ричмонд','gcs'],
  ['Креатинин','quick','cr'],['чаЙлд пью','sc2'],['camicu','sc2'],
  ['news 2','sc2'],['NRS2002','sc2'],['Меропенем','abx_dose'],['mNUTRIC','nutr']
]){
  const hit=findMatches(term)[0];
  assert.equal(hit?.id,id,term);
  if(quick)assert.equal(hit.quick,quick,term);
}
assert.equal(findMatches('неизвестно1234').length,0);
assert.equal(JSON.stringify(S),before,'search must not change the patient or settings');
const home=MI.home.view();
assert(home.includes('cprhome') && home.includes('findBrowse') && home.includes('wardPinSettings'));
assert.equal(home.split('class="grp catalog"').length-1,GROUPS.length);
for(const m of MODS){
  const html=m.view();
  assert.equal(typeof html,'string',m.id);
  if(m.g)assert(home.includes('href="#'+m.id+'"'),m.id);
  if(m.out)m.out();
}
for(const row of findScaleRows()){
  const page=MI[row.id].view();
  if(row.field)assert(page.includes('data-k="'+row.field+'"')||page.includes('data-seg="'+row.field+'"'),row.title);
}
document.querySelector=selector=>selector==='#finder'?{open:false}:null;
const location={hash:''};
for(const [tab,title] of SC2){
  view='home';
  const hit=findMatches(title)[0];
  assert.equal(hit.tab,tab);
  A.findGo({dataset:hit});
  assert.equal(location.hash,'#sc2');
  assert.equal(get('sc2_t'),tab);
  assert(MI.sc2.view().includes('aria-checked="true" data-seg="sc2_t" data-v="'+tab+'"'));
  MI.sc2.out();
}
// Переход по ярлыку должен раскрывать панель до установки фокуса.
for(const [term,field] of [['NIF','w_nif'],['MIP','w_nif'],['P0,1','w_p01'],['pocc','v_pocc'],['EtCO2','v_etco2'],['peepi','v_peepi'],['СВ другим методом','fk_co']]){
  const hit=findMatches(term).find(x=>x.field===field);
  assert(hit,term);
  const target=toolRow(toolKey(hit));
  assert.equal(target.field,field);
  const panel={tagName:'DETAILS',open:false};
  let focused=false;
  document.querySelector=s=>s.includes('data-k="'+field+'"')?{parentElement:panel,focus(){focused=panel.open},scrollIntoView(){}}:null;
  findFocus(target);
  assert(focused,field);
}
document.querySelector=()=>null;
for(const id of compactViews){
  assert(MI[id].view().includes('id="out"'),id);
  assert.equal(typeof MI[id].sum,'function');
}
assert(!MI.mv.view().includes('data-panel="wean" open'));
D().f.w_nif=0;
assert(MI.mv.view().includes('data-panel="wean" open'));
delete D().f.w_nif;
D().f.w_cough='no';
assert(MI.mv.view().includes('data-panel="readiness" open'));
delete D().f.w_cough;
D().f.ab_cand=true;
assert(MI.abx_emp.view().includes('data-panel="candida" open'));
delete D().f.ab_cand;
const antibiotics=MI.abx_dose.view();
assert(antibiotics.indexOf('data-k="ab_k"')<antibiotics.indexOf('data-k="age"'));
assert(antibiotics.includes('data-k="ab_ecmo"')&&antibiotics.includes('data-k="ab_unstable"'));
// Новые секции раскрываются даже для введённого нуля. Поиск работает и для полей в них.
for(const [id,panel,k,term] of [
  ['kidney','urineClearance','ucr','реберг'],['nutr','otherIntake','n_po_kcal','калории per os'],
  ['k','potassiumDose','k_prepareForm','KCl'],['ca','calciumDose','ca_form','пересчёт кальция'],
  ['mg','magnesiumDose','mg_g','MgSO4'],['phos','phosphateDose','ph_dose','пересчёт фосфата'],
  ['cl','chlorideVolume','cl_conc','хлорид в растворе'],['abg','bicarbonateDose','s_orderForm','NaHCO3']
]){
  const marker='data-panel="'+panel+'" open';
  assert(!MI[id].view().includes(marker),id);
  const hit=findMatches(term).find(x=>x.id===id&&x.field===k);
  assert(hit,term);
  assert.equal(toolRow(toolKey(hit)).field,k);
  D().f[k]=k==='k_prepareForm'||k==='ca_form'||k==='s_orderForm'?'label':0;
  assert(MI[id].view().includes(marker),id);
  delete D().f[k];
}
assert(MI.abg.view().indexOf('data-k="s_lact"')<MI.abg.view().indexOf('data-panel="bicarbonateDose"'));
assert(MI.plan.view().indexOf('data-k="pl_goal"')<MI.plan.view().indexOf('data-k="pl_prevOk"'));
const balance=MI.bal.view();
for(const place of ['balanceEntries','balanceLoss','hourly'])assert(balance.includes('data-place="'+place+'"'));
const anchor={focus(){},scrollIntoView(){this.visible=true}};
const hours={open:false,querySelector:()=>anchor};
document.querySelector=()=>({closest:()=>hours});
A.balanceJump({dataset:{place:'hourly'}});
assert(hours.open && anchor.visible);
document.querySelector=()=>null;
const quickPage=MI.quick.view();
for(const k of QG.flatMap(g=>g[1])){
  const key=k==='bp'?'sbp':k;
  assert(quickPage.includes('data-q="'+key+'"'),k);
  assert(findMatches(qLab(k)).some(x=>x.quick===k),k);
  let focused=false;
  document.querySelector=s=>s==='[data-q="'+key+'"]'?{focus(){focused=true},scrollIntoView(){}}:null;
  findFocus({quick:k});
  assert(focused,k);
}
assert.equal(D().f.lac,2);
assert.equal(P().weight,71);
// Закладки и история сохраняют только идентификаторы инструментов.
const snap=JSON.stringify(P());
document.querySelector=()=>null;
document.querySelectorAll=()=>[];
const pin=key=>A.toolPin({dataset:{pin:key},closest(){return null}});
const keys=findScaleRows().map(toolKey);
assert.equal(new Set(keys).size,keys.length);
for(const row of findScaleRows()){
  const saved=toolRow(toolKey(row));
  assert.equal(saved.title,row.title);
  assert.equal(saved.tab,row.tab);
  assert.equal(saved.field,row.field);
}
for(const k of QG.flatMap(g=>g[1]))assert.equal(toolRow('quick:'+k).quick,k);
for(const m of MODS.filter(m=>m.id!=='home'))assert.equal(toolRow(m.id).id,m.id);
pin('tab:news');pin('tab:cam');pin('quick:lac');pin('fick');
assert.equal(toolKeys('pinnedTools').length,4);
assert(toolPanel().includes('data-quick="lac"'));
assert(toolPanel().includes('data-field="fk_vo2m"'));
assert(toolPanel().includes('data-tab="news"'));
assert(toolPanel().includes('data-tab="cam"'));
pin('tab:cam');
assert(!toolPanel().includes('data-tab="cam"'));
const backup=JSON.stringify(S);
S=JSON.parse(backup);
assert(toolPanel().includes('data-tab="news"'));
assert(!toolRow('__proto__'));
assert(!toolRow('field:sofa:unknown'));
for(const k of keys)rememberTool(k);
rememberTool('tab:news');rememberTool('quick:lac');rememberTool('tab:news');
assert.equal(S.set.recentTools.length,8);
assert.equal(new Set(S.set.recentTools).size,8);
assert.equal(S.set.recentTools[0],'tab:news');
assert.equal(S.set.recentTools[1],'quick:lac');
A.toolClear();
assert.equal(toolKeys('recentTools').length,0);
assert.equal(toolKeys('pinnedTools').length,3);
assert.equal(JSON.stringify(P()),snap);
const realRender=render;
render=()=>{};
document.querySelector=s=>s==='#finder'?{open:false}:null;
view='home';
A.findGo({dataset:toolRow('quick:lac')});
go('quick');
assert.equal(S.set.recentTools[0],'quick:lac');
findPending=null;
go('home');
A.findGo({dataset:toolRow('tab:news')});
go('sc2');
assert.equal(S.set.recentTools[0],'tab:news');
assert.equal(get('sc2_t'),'news');
findPending=null;
go('home');
go('mv');
assert.equal(S.set.recentTools[0],'mv');
render=realRender;
S.set.dept={on:true,hide:['apache','sc2']};
assert(!toolPanel().includes('data-tab="news"'));
assert(!findMatches('APACHE').some(x=>x.id==='apache'));
assert(!findMatches('NEWS2').some(x=>x.id==='sc2'));
console.log('OK · экранов',MODS.length,'групп',GROUPS.length,'ярлыков шкал',findScales.length,'замеров',QG.flatMap(g=>g[1]).length);
}
`,context);
