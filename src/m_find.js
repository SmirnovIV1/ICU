/* Общий поиск. В индекс входят названия, но не значения из карты. */
const findScales = [
  ['APACHE II','apache','апач апаче apache2 apache 2'],
  ['ШКГ · Глазго','gcs','gcs шкала комы глазго'],
  ['RASS','gcs','расс ричмонд седация','rass'],
  ['SOFA-2','sofa','софа2 софа 2'],
  ['SOFA','sofa','софа 1996'],
  ['qSOFA','sofa','ксофа кьюсофа','q_rr'],
  ...SC2.map(([tab,title])=>[title,'sc2',({
    cam:'делирий кам ику',news:'ньюс2 ньюс 2',saps:'сапс сапс2 saps2 saps 2',
    child:'чайлд пью child pugh цирроз',meld:'мелд',nrs:'нутритивный риск питание'
  })[tab],'',tab]),
  ['Каприни / Падуа','vte','caprini padua втео','pp_vm'],
  ['BPS / CPOT / ЦРШ','round','боль оценка боли nrs','rd_pm'],
  ['4Ts','plt','гит гепарин','pl_heparin'],
  ['mNUTRIC','nutr','нутрик нутритивный риск nutric','mnApache'],
  ['KDIGO','kidney','опп кдиго']
];
const panelFields={
  cr_qb:'Кровоток Qb',cr_uf:'Чистая ультрафильтрация',cr_h:'Часы работы ЗПТ',
  pl_hours:'Длительность смены',pl_expout:'Ожидаемые потери за смену',pl_en:'Питание и вода в зонд',
  uoWeight:'Масса для почасового диуреза',n_prop:'Пропофол · питание',n_gman:'Глюкоза вне баланса',
  n_po_kcal:'Калории per os',n_po_prot:'Белок per os',n_den:'Энергия смеси',n_pd:'Белок смеси',
  k_prepareForm:'Пересчёт KCl',ca_form:'Пересчёт кальция',mg_g:'Пересчёт MgSO₄',
  ph_dose:'Пересчёт фосфата',cl_ur:'Хлорид мочи',cl_conc:'Хлорид в растворе',
  s_orderForm:'Пересчёт NaHCO₃',na_sol:'Раствор · формула Адрогэ–Мадиаса',
  v_pmean:'Pсреднее',v_flow:'Пиковый поток вдоха',v_etco2:'EtCO₂',
  v_rrs:'ЧД спонтанная',v_vts:'ДО спонтанный',w_nif:'NIF / MIP',w_p01:'P0,1',
  v_pocc:'ΔPocc',v_pplps:'Pплато на PSV',v_vc:'ЖЕЛ',v_peepi:'Ауто-PEEP',
  v_tgtco2:'Целевой PaCO₂',fk_co:'СВ другим методом'
};
const panelAliases={
  ucr:'клиренс по моче реберг',uhrs:'часы сбора мочи',cr_uf:'уф uf',cr_qb:'кровоток зпт',
  mg_g:'магний сульфат магния',k_prepareForm:'хлорид калия',s_orderForm:'сода бикарбонат гидрокарбонат натрия',
  na_sol:'адроге мадиас',w_nif:'ниф мип',w_p01:'p01 р01',v_pocc:'pocc dpocc',v_pplps:'pmi',v_peepi:'peepi',v_pmean:'pmean'};
function findFieldName(k){
  return Object.hasOwn(panelFields,k)?panelFields[k]:Object.hasOwn(F,k)?F[k].l:'';
}
const findTargets={vaso:'vz_d',abx_dose:'ab_k',fick:'fk_vo2m'};
const findAliases = {
  fick:'vo2 vo₂ броди brody do2 опс',mv:'индекс оксигенации pao2 fio2 pf пип',
  abg:'кщс кислотно основное состояние газы',bal:'водный баланс диурез',
  vaso:'номограмма норэпинефрин '+Object.values(DRUGS).map(d=>d.t).join(' '),
  abx_dose:ABX_OPTIONS.map(x=>x[1]).join(' '),dyn:'график история показатели',
  sync:'экспорт импорт резервная копия',card:'excel xlsx печать'
};
function findScaleRows(){
  return findScales.map(([title,id,alias,field,tab])=>({title,id,alias,field,tab,tool:scaleKey(title,id,tab),
    sub:'Шкалы · '+(tab?'Открыть вкладку':MI[id].t)})).filter(x=>!deptHidden(x.id));
}
function findMatches(query){
  const words=qWords(query), key=words.join('');
  if(!key) return [];
  const rows=findScaleRows();
  const quick=new Set(QG.flatMap(([,ks])=>ks));
  for(const k of quick) rows.push({title:qLab(k),id:'quick',quick:k,
    alias:k+' '+(SYN[k]||'')+(k==='bp'?' sbp dbp '+SYN.sbp+' '+SYN.dbp:''),
    sub:'Внести замер · '+qUnit(k)});
  for(const m of MODS) if(m.id!=='home' && !deptHidden(m.id)){
    rows.push({title:m.t,id:m.id,tool:m.id,field:findTargets[m.id],alias:[m.s,m.g,findAliases[m.id]].filter(Boolean).join(' '),
      sub:m.g||'Раздел'});
  }
  for(const [k,ids] of Object.entries(qIndex())){
    if(!findFieldName(k) || quick.has(k) || ['sbp','dbp'].includes(k)) continue;
    for(const id of ids) if(!deptHidden(id)) rows.push({title:findFieldName(k),id,field:k,alias:panelAliases[k]||SYN[k]||'',sub:'Поле · '+MI[id].t});
  }
  const hits=[],seen=new Set();
  for(const row of rows){
    const t=qTok(row.title),a=qTok(row.alias||''),full=t.join('');
    const rank=full===key?0:t.includes(key)?1:a.includes(key)?2:
      full.startsWith(key)?3:words.every(w=>t.some(v=>v.startsWith(w)))?4:
      words.every(w=>[...t,...a].some(v=>v.startsWith(w)))?5:6;
    const token=row.id+'|'+row.title;
    if(rank<6 && !seen.has(token)){hits.push({...row,rank});seen.add(token);}
  }
  return hits.sort((a,b)=>a.rank-b.rank);
}
function findList(rows){
  return rows.map(x=>`<div class="toolResult"><a class="qhit findHit" data-tool="${esc(toolKey(x))}" href="#${x.id}" data-a="findGo" data-id="${x.id}" data-field="${esc(x.field)}" data-tab="${esc(x.tab)}" data-quick="${esc(x.quick)}"><b>${esc(x.title)}</b><small>${esc(x.sub)}</small></a>${toolStar(toolKey(x))}</div>`).join('');
}
function findStart(){
  return '<div class="findTools"><button data-a="findBrowse" data-kind="scores">Шкалы</button><button data-a="findBrowse" data-kind="fields">Показатели</button><a href="#dyn" data-a="findGo" data-id="dyn">Динамика</a></div><div class="findBrowse"></div>';
}
A.findBrowse=b=>{
  const active=b.getAttribute('aria-expanded')!=='true';
  for(const el of b.parentElement.children) if(el.tagName==='BUTTON') el.setAttribute('aria-expanded',String(active && el===b));
  const box=b.parentElement.nextElementSibling;
  if(!active){box.innerHTML='';return;}
  box.innerHTML=b.dataset.kind==='scores'?findList(findScaleRows().sort((a,b)=>a.title.localeCompare(b.title,'ru'))):
    QG.map(([name,keys])=>'<h4>'+name+'</h4>'+findList(keys.map(k=>({title:qLab(k),quick:k,id:'quick',sub:qUnit(k)})))).join('');
};
A.findExpand=b=>{
  const groups=[...document.querySelectorAll('.catalog')],open=groups.some(g=>!g.open);
  groups.forEach(g=>g.open=open);
  b.textContent=open?'Свернуть все':'Развернуть все';
};
document.addEventListener('toggle',e=>{
  if(e.target.classList?.contains('catalog')){
    const button=$('[data-a="findExpand"]');
    if(button)button.textContent=$('.catalog:not([open])')?'Развернуть все':'Свернуть все';
  }
},true);
A.findOpen=()=>{
  const dialog=$('#finder');
  $('#finderInput').value='';
  $('#finderHits').innerHTML=findStart();
  dialog.showModal();
  $('#finderInput').focus();
};
A.findClose=()=>{if($('#finder').open) $('#finder').close();};
function findBox(el){return el.id==='hs'?$('#hres'):el.id==='finderInput'?$('#finderHits'):null;}
document.addEventListener('input',e=>{
  const el=e.target,box=findBox(el);
  if(!box)return;
  if(!el.value.trim()){box.innerHTML=findStart();return;}
  const rows=findMatches(el.value),drugs=drugMatches(el.value);
  box.innerHTML=rows.length||drugs?drugs+smartResults(rows):
    '<p role="status">Ничего не найдено. Попробуйте сокращение или начало слова.</p>'+findStart();
});
document.addEventListener('keydown',e=>{
  const el=e.target,box=findBox(el);
  if(!box || e.isComposing)return;
  if(e.key==='Escape' && el.id==='hs'){el.value='';box.innerHTML=findStart();el.blur();}
  if(e.key==='Enter' && el.value.trim()){e.preventDefault();box.querySelector('.findHit')?.click();}
});
let findPending=null;
function findFocus({field,quick}){
  if(quick && $('#setBar'))filterQuick([quick==='sbp'||quick==='dbp'?'bp':quick],'Один показатель · для полного списка нажмите «Все».');
  if(quick && $('#qs')?.value){
    $('#qs').value='';$('#qs').dispatchEvent(new Event('input',{bubbles:true}));
  }
  const el=quick?$(`[data-q="${quick==='bp'?'sbp':quick}"]`):
    $(`#main [data-k="${field}"],#main [data-seg="${field}"]`);
  if(!el){toast('Поле зависит от выбранного режима. Проверьте настройки раздела.');return;}
  for(let n=el.parentElement;n;n=n.parentElement) if(n.tagName==='DETAILS')n.open=true;
  el.focus({preventScroll:true});
  el.scrollIntoView({block:'center'});
}
A.findGo=b=>{
  const {id,field,tab,quick}=b.dataset;
  if(view==='quick' && id!=='quick' && [...document.querySelectorAll('[data-q]')].some(el=>el.value.trim())){
    if(!window.confirm('В замере есть несохранённые значения. Перейти и потерять их?'))return;
  }
  A.findClose();
  if(tab && id==='sc2' && SC2.some(([key])=>key===tab))set('sc2_t',tab);
  const tool=b.dataset.tool||toolKey(b.dataset);
  if(id===view){
    rememberTool(tool);
    if(tab)render();
    if(field||quick)findFocus({field,quick});
    else window.scrollTo(0,0);
    return;
  }
  findPending={id,field,quick,tool};
  location.hash='#'+id;
};
window.addEventListener('hashchange',()=>{
  A.findClose();
  const next=findPending;findPending=null;
  if(next && view===next.id && (next.field||next.quick))findFocus(next);
});

// В настройках хранятся только идентификаторы. Названия берём из текущей версии приложения.
function scaleKey(title,id,tab){
  if(tab)return 'tab:'+tab;
  if(id==='apache')return id;
  const variant={'ШКГ · Глазго':'gcs',RASS:'rass','SOFA-2':'sofa2',SOFA:'sofa',qSOFA:'qsofa'};
  return 'scale:'+id+':'+(variant[title]||id);
}
function toolKey(x){
  return x.tool || (x.quick?'quick:'+x.quick:x.tab?'tab:'+x.tab:x.field?'field:'+x.id+':'+x.field:x.id);
}
function currentTool(id){
  if(id==='sc2')return 'tab:'+(get('sc2_t')||'cam');
  if(id==='quick' && S.set.qFocus)return 'quick:'+({sbp:'bp',dbp:'bp'}[S.set.qFocus]||S.set.qFocus);
  return id;
}
function toolRow(key){
  if(typeof key!=='string')return null;
  const [kind,arg,field]=key.split(':');
  if(kind==='tab'||kind==='scale')return findScaleRows().find(x=>x.tool===key);
  if(kind==='quick' && arg && QG.some(([,ks])=>ks.includes(arg)) && key==='quick:'+arg)
    return {id:'quick',quick:arg,title:qLab(arg),sub:'Замер · '+qUnit(arg)};
  if(kind==='field' && Object.hasOwn(MI,arg) && !deptHidden(arg) && findFieldName(field) && key==='field:'+arg+':'+field)
    return {id:arg,field,title:findFieldName(field),sub:MI[arg].t};
  if(key!=='home' && Object.hasOwn(MI,key) && !deptHidden(key))
    return {id:key,tool:key,field:findTargets[key],title:MI[key].t,sub:MI[key].g||'Раздел'};
  return null;
}
function toolKeys(name){
  return Array.isArray(S.set[name])?S.set[name].filter(k=>typeof k==='string'):[];
}
function rememberTool(key){
  if(!toolRow(key))return;
  // Navigating must not advance the patient database version in another tab.
  S.set.recentTools=[key,...toolKeys('recentTools').filter(k=>k!==key)].slice(0,8);
}
document.addEventListener('click',e=>{
  const tab=e.target.closest('[data-seg="sc2_t"]');
  if(tab)rememberTool('tab:'+tab.dataset.v);
});
function toolStar(key){
  const row=toolRow(key);
  if(!row)return '';
  const on=toolKeys('pinnedTools').includes(key);
  return `<button type="button" class="toolStar" data-a="toolPin" data-pin="${esc(key)}" aria-pressed="${on}" aria-label="${on?'Убрать из избранного':'В избранное'} · ${esc(row.title)}">${on?'★':'☆'}</button>`;
}
let toolTab='';
function toolPanel(){
  const pins=toolKeys('pinnedTools').map(toolRow).filter(Boolean);
  const recent=toolKeys('recentTools').map(toolRow).filter(Boolean);
  const frequent=Object.entries(S.set.vis||{}).filter(([id,n])=>n>=2 && toolRow(id) && MI[id].g)
    .sort((a,b)=>b[1]-a[1]).slice(0,6).map(([id])=>{
      let value='';
      try{value=MI[id].sum?.()||'';}catch{}
      return {...toolRow(id),sub:value?String(value).replace(/<[^>]+>/g,''):MI[id].g};
    });
  const active=toolTab||(pins.length?'pins':recent.length?'recent':frequent.length?'often':'pins');
  const tabs=[['pins','Избранное'],['recent','Недавние'],['often','Частые']];
  const rows={pins,recent,often:frequent}[active];
  const empty={pins:'Нажмите ☆ у названия раздела или в поиске, чтобы закрепить инструмент.',recent:'Здесь появятся последние открытые инструменты.',often:'Здесь появятся разделы, которые вы открывали несколько раз.'};
  return '<div class="toolTabs">'+tabs.map(([k,t])=>`<button type="button" data-a="toolSwitch" data-mode="${k}" aria-pressed="${active===k}">${t}</button>`).join('')+'</div>'+
    (rows.length?'<div class="toolGrid">'+findList(rows)+'</div>':'<p class="mini">'+empty[active]+'</p>')+
    (active==='recent' && rows.length?'<button type="button" class="btn sm ghost" data-a="toolClear">Очистить недавние</button>':'');
}
function updateTools(){
  const panel=$('#myTools');
  if(panel)panel.innerHTML=toolPanel();
}
A.toolSwitch=b=>{toolTab=b.dataset.mode;updateTools();};
A.toolClear=()=>{S.set.recentTools=[];save();updateTools();};
A.toolPin=b=>{
  const key=b.dataset.pin;
  if(!toolRow(key))return;
  const keys=toolKeys('pinnedTools'),on=keys.includes(key);
  S.set.pinnedTools=on?keys.filter(k=>k!==key):[key,...keys];
  save();
  if(!on && !b.closest('#myTools'))toolTab='pins';
  const restore=document.activeElement===b;
  const owner=b.closest('#myTools,#finder,#main');
  for(const star of document.querySelectorAll('.toolStar')){
    if(star.dataset.pin===key)star.outerHTML=toolStar(key);
  }
  updateTools();
  if(restore && owner){
    const target=[...owner.querySelectorAll('.toolStar')].find(el=>el.dataset.pin===key);
    (target||owner.querySelector('.toolTabs [aria-pressed="true"]'))?.focus({preventScroll:true});
  }
};
