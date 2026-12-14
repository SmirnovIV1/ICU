/* Изолированный режим без записи в базу пациентов. */
let realCards=null;
async function changeWorkspace(){
  if(!realCards){
    if(cprS())return toast('Сначала завершите активный сеанс СЛР');
    await finishInput();
    if(dirty)return toast('Не удалось сохранить карту. Сначала сохраните резервную копию.');
    const p=newPatient(1);
    p.name='Разовый расчёт';
    realCards=S;
    S={cur:p.id,pts:{[p.id]:p},set:{seenHelp:1}};
    for(const k of ['dept','pinnedTools','wardPins','my','myInf','myNut','workspace','shiftH'])
      if(realCards.set[k]!=null)S.set[k]=JSON.parse(JSON.stringify(realCards.set[k]));
  }else{
    S=realCards; realCards=null;
  }
  applyDept();NAV.length=0;findPending=null;toolTab='';navBack=false;
}
A.workspace=()=>{
  if(realCards && cprS())return toast('Сначала завершите активный сеанс СЛР');
  const switchNow=async()=>{
    await changeWorkspace();
    if(location.hash!=='#home')location.hash='#home';else render();
  };
  if(realCards)dlg('<h3>Вернуться к карте?</h3><p>Все данные разового расчёта будут удалены.</p>',[{t:'Отмена'},{t:'Выйти',f:switchNow}]);
  else switchNow();
};
function workspaceActions(){
  return realCards?'<p class="call info">Разовый расчёт · без записи в карту. При выходе или перезагрузке значения исчезнут. <button class="btn sm" data-a="workspace">Вернуться к карте</button></p>':
    '<div class="row wrap workActions"><button class="btn sm ghost" data-a="workspace">Разовый расчёт</button><button class="btn sm ghost" data-a="deskEdit">Настроить главную</button><button class="btn sm ghost" data-a="calcLog">История расчётов</button></div>';
}
const deskPrefs=()=>S.set.workspace||{};
function orderedList(base,order=[]){
  return [...new Set([...order,...base])].filter(k=>base.includes(k));
}
function deskGroups(){
  const cfg=deskPrefs();
  return orderedList(GROUPS,cfg.groups).filter(g=>!cfg.hidden?.includes(g));
}
function deskReading(k){
  const x=hist(k).at(-1);
  return x?fmt(x.v,4)+' '+qUnit(k)+' · '+(x.t||'без времени'):'Нет замеров за сутки';
}
function deskVitals(){
  const keys=(deskPrefs().vitals||[]).filter(k=>TRACK.has(k));
  return keys.length?'<div class="toolGrid">'+findList(keys.map(k=>({id:'quick',quick:k,title:qLab(k),sub:deskReading(k)})))+'</div>':'';
}
function sortWidget(key,title,checked,hide=false){
  return `<div class="sortWidget" data-sort="${esc(key)}"><label>${hide?'<input type="checkbox" '+(checked?'checked':'')+'> ':''}${esc(title)}</label><button type="button" class="chip" data-a="deskMove" data-dir="-1" aria-label="Выше · ${esc(title)}">↑</button><button type="button" class="chip" data-a="deskMove" data-dir="1" aria-label="Ниже · ${esc(title)}">↓</button></div>`;
}
A.deskMove=b=>{
  const row=b.closest('.sortWidget'),up=b.dataset.dir==='-1',adj=up?row.previousElementSibling:row.nextElementSibling;
  if(adj)up?adj.before(row):adj.after(row);
};
A.deskEdit=()=>{
  const cfg=deskPrefs(),pins=toolKeys('pinnedTools'),keys=QG.flatMap(g=>g[1]).filter(k=>TRACK.has(k));
  const html='<h3>Главный экран</h3><label>Размер карточек <select id="deskSize">'+[['normal','Обычные'],['small','Компактные'],['large','Крупные']].map(([k,t])=>`<option value="${k}" ${cfg.size===k?'selected':''}>${t}</option>`).join('')+'</select></label>'+
    det('Показатели на главной', '<div id="deskVitals">'+orderedList(keys,cfg.vitals).map(k=>sortWidget(k,qLab(k),cfg.vitals?.includes(k),true)).join('')+'</div>')+
    det('Порядок избранного','<div id="deskPins">'+(pins.map(k=>sortWidget(k,toolRow(k)?.title||'Скрытый раздел')).join('')||'Добавьте инструмент звёздочкой.')+'</div>')+
    det('Видимость и порядок разделов','<p class="mini">Скрытые группы остаются в поиске.</p><div id="deskGroups">'+orderedList(GROUPS,cfg.groups).map(g=>sortWidget(g,g,!cfg.hidden?.includes(g),true)).join('')+'</div>')+
    '<p class="mini">Напоминание о давности замеров задаётся в расчётной карточке.</p>';
  const list=(id,checked)=>[...document.querySelectorAll('#'+id+' .sortWidget')].filter(el=>checked==null||el.querySelector('input').checked===checked).map(el=>el.dataset.sort);
  dlg(html,[{t:'Отмена'},{t:'Сбросить вид',f:()=>{delete S.set.workspace;save();render();}},{t:'Сохранить',f:()=>{
    S.set.workspace={size:$('#deskSize').value,groups:list('deskGroups'),hidden:list('deskGroups',false),vitals:list('deskVitals',true)};
    S.set.pinnedTools=list('deskPins');save();render(true);
  }}]);
};
// Венозные значения хранятся отдельно от артериальных.
const veinFields={vph:['pH венозной крови','',2],vpo2:['PvO₂ венозной крови','мм рт. ст.',1],vhco3:['HCO₃⁻ венозной крови','ммоль/л',1],vbe:['BE венозной крови','ммоль/л',1],vlac:['Лактат венозной крови','ммоль/л',2]};
for(const [k,[l,u,precision]] of Object.entries(veinFields)){
  F[k]={l,u};DEC[k]=precision;TRACK.add(k);LABK.push(k);
}
QG.push(['Венозная кровь',Object.keys(veinFields)]);
OBS_G.push(['Венозная кровь',Object.keys(veinFields)]);
const quickSets=[
 ['Газы артерии',['ph','pao2','paco2','hco3','be','sao2','fio2','lac']],
 ['Венозная проба',['scvo2','pvco2',...Object.keys(veinFields)]],
 ['Биохимия',['glu','na','k','cl','ca','cai','mg','cr','urea','bili','alb','crp','pct','cys']],
 ['ОАК',['hb','hct','plt','wbc']],['Коагулограмма',['inr','pti','aptt','fib']],
 ['Гемодинамика',['bp','map','hr','cvp','lac']],['ИВЛ',['fio2','spo2','pao2','paco2','ph','v_vt','v_rr','v_peep','v_ppeak','v_pplat','v_ps']]
];
const quickVent={v_vt:['ДО','мл'],v_rr:['ЧД аппарата','/мин'],v_peep:['PEEP','см вод. ст.'],v_ppeak:['Pпик','см вод. ст.'],v_pplat:['Pплато','см вод. ст.'],v_ps:['PS / Pinsp','см вод. ст.']};
function setBar(){
  return '<div class="chips" id="setBar">'+[...quickSets,['Все']].map(([t],i)=>`<button class="chip" type="button" data-a="chooseSet" data-set="${i}">${t}</button>`).join('')+'</div><p class="mini" id="setNote"></p>';
}
function filterQuick(keys,caption){
  $('#qs').value='';$('#qres').innerHTML='';
  document.querySelectorAll('.qg').forEach(g=>{
    let visible=false;
    for(const row of g.querySelectorAll('.qrow')){
      const key=row.querySelector('[data-q]').dataset.q;
      const filled=[...row.querySelectorAll('[data-q]')].some(el=>el.value.trim());
      row.hidden=!!keys&&!keys.includes(key==='sbp'?'bp':key)&&!filled;
      if(!row.hidden)visible=true;
    }
    g.hidden=!visible;
    if(g.tagName==='DETAILS')g.open=!!keys&&visible;
  });
  $('#setNote').textContent=caption||'';
}
A.chooseSet=b=>{
  const i=+b.dataset.set,keys=quickSets[i]?.[1];
  filterQuick(keys,keys?'Заполненные поля других наборов также сохранятся. '+(i===1?'Венозные значения сохраняются отдельно. ScvO₂ — только для центральной венозной пробы.':i===6?'Параметры ИВЛ обновят текущие настройки и журнал за указанное время.':''):'');
  document.querySelectorAll('#setBar button').forEach(el=>el.classList.toggle('on',el===b));
};
function drugMatches(query){
  const words=qWords(query);
  if(!words.length||words.join('').length<3)return '';
  const options=[...ABX_OPTIONS.map(([k,t])=>['abx_dose',k,t]),...Object.entries(DRUGS).map(([k,d])=>['vaso',k,d.t])];
  return options.filter(([id,k,t])=>!deptHidden(id)&&qHit(t,words)).map(([id,k,t])=>
    `<button class="qhit findHit drugChoice" type="button" data-a="openDrug" data-id="${id}" data-drug="${esc(k)}"><b>${esc(t)}</b><small>${id==='vaso'?'Открыть калькулятор инфузии':'Открыть дозы и коррекцию по функции почек'}</small></button>`).join('');
}
A.openDrug=b=>{
  const {id,drug}=b.dataset,vaso=id==='vaso';
  if(!['vaso','abx_dose'].includes(id)||!Object.hasOwn(vaso?DRUGS:ABXI,drug))return;
  if(view==='quick'&&[...document.querySelectorAll('[data-q]')].some(el=>el.value.trim())&&!window.confirm('Выйти без сохранения замера?'))return;
  if(vaso&&(get('vz_d')||'ne')!==drug&&['vz_mg','vz_ml','vz_rate','vz_dose'].some(k=>isN(n(k)))&&!window.confirm('Смена препарата очистит разведение, дозу и скорость в калькуляторе. Продолжить?'))return;
  A.findClose();set(vaso?'vz_d':'ab_k',drug);
  if(view===id)render();else location.hash='#'+id;
};
function smartResults(rows){
  const enriched=rows.map(x=>x.quick?{...x,sub:'Внести замер · '+(qLast(x.quick)||'нет замеров за сутки')+' '+qUnit(x.quick)}:x);
  const x=enriched.find(r=>r.quick);
  if(!x)return findList(enriched);
  const k=x.quick;
  const related=({lac:['abg','fick'],cr:['kidney','abx_dose'],bp:['fick','vaso'],spo2:['mv'],fio2:['mv'],hb:['anem','trf'],uoh:['bal','kidney']})[k]||(MI[k]?[k]:[]);
  for(const id of related)if(MI[id]&&!deptHidden(id)&&!enriched.some(r=>r.id===id))enriched.push(toolRow(id));
  return enriched.map(row=>findList([row])+(row.quick===k?`<button type="button" class="btn sm ghost trendBtn" data-a="showTrend" data-key="${esc(k)}">Динамика · ${esc(qLab(k))}</button>`:'')).join('');
}
A.showTrend=b=>{
  const key=b.dataset.key;
  if(view==='quick'&&[...document.querySelectorAll('[data-q]')].some(el=>el.value.trim())&&!window.confirm('Выйти без сохранения замера?'))return;
  A.findClose();
  if(key!=='uoh'){S.set.obsSel=key==='bp'?['sbp','dbp']:[key];S.set.obsHl=S.set.obsSel[0];S.set.dynTab='day';save();}
  const dest=key==='uoh'?'bal':'dyn';
  if(view===dest)render();else location.hash='#'+dest;
  if(key==='uoh')setTimeout(()=>A.balanceJump({dataset:{place:'hourly'}}),120);
};
A.qRecentGo=b=>findFocus({quick:b.dataset.key});
function ageInfo(k){
  const day=P().day;
  if(k==='map' && !isN(n('map')) && auto('map')){
    const parts=['sbp','dbp'].map(ageInfo);
    return {warn:parts.some(x=>!x||x.warn),text:'Исходное АД · '+parts.map(x=>x?.text||'без времени').join(' / ')};
  }
  const obs=hist(k).at(-1);
  if(!obs)return null;
  const limit=S.set.ageHours?.[view];
  const elapsed=obs.t?(Date.now()-new Date(day+'T'+obs.t).getTime())/3600000:NaN;
  const reason=!Number.isFinite(elapsed)?'Время не указано':elapsed<0?'Время в будущем':
    limit>0&&elapsed>limit?'Старше '+limit+' ч':day!==today()?'Другие сутки':'';
  return {warn:!!reason,text:[dShort(day),obs.t,reason].filter(Boolean).join(' · ')};
}
function ageMark(k){
  const m=ageInfo(k);
  return m?`<small data-age="${k}" class="${m.warn?'ageWarn':'mini'}">${esc(m.text)}</small>`:'';
}
function updateAgeMarks(){
  for(const el of document.querySelectorAll('#main input[data-k]')){
    const k=el.dataset.k;
    if(!TRACK.has(k))continue;
    const fld=el.closest('.fld');
    if(!fld)continue;
    const mark=fld.querySelector('[data-age]'),html=ageMark(k);
    if(mark)mark.outerHTML=html;else if(html)fld.insertAdjacentHTML('beforeend',html);
  }
}
setInterval(()=>{if(!document.hidden)updateAgeMarks();},60000);
function loggable(id){
  return !!MI[id]?.out && !['card','dyn','meds','ward','round','diary','list','sync','dept','help','pt','cpr','lines','dx','route','safe','ysite'].includes(id);
}
function logButtons(){
  return '<div class="row wrap workActions"><button class="btn sm ghost" data-a="calcCapture">Сохранить расчёт</button><button class="btn sm ghost" data-a="calcLog">История</button><button class="btn sm ghost" data-a="ageLimit">Давность'+(S.set.ageHours?.[view]?' · '+S.set.ageHours[view]+' ч':'')+'</button></div>';
}
A.ageLimit=()=>dlg('<h3>Давность замеров</h3><p>Личное напоминание для раздела «'+esc(MI[view].t)+'». Пустое поле отключает порог. Расчёты не меняются.</p><label>Подсветить замеры старше, ч <input type="number" step="any" min="0" id="ageHours" value="'+(S.set.ageHours?.[view]||'')+'"></label>',[{t:'Отмена'},{t:'Сохранить',validate:()=>$('#ageHours').reportValidity(),f:()=>{
  (S.set.ageHours||={})[view]=Number($('#ageHours').value)||0;save();render(true);
}}]);
function logItems(){
  return Object.entries(P().days).flatMap(([day,d])=>(Array.isArray(d.calcLog)?d.calcLog:[]).filter(x=>x&&typeof x.output==='string').map(x=>({...x,day}))).sort((a,b)=>b.at-a.at);
}
function logStore(title,inputs,output){
  if(realCards||!output.trim())return false;
  (D().calcLog||=[]).push({id:uid(),at:Date.now(),title,inputs,output,version:APP_VER});
  save();return true;
}
A.calcCapture=async()=>{
  await finishInput();refreshOut();
  const inputs=[];
  for(const el of document.querySelectorAll('#main .mb [data-k],#main .mb [data-seg][aria-checked="true"],#main .mb [data-row]')){
    if(el.closest('#out'))continue;
    const k=el.dataset.k||el.dataset.seg||el.dataset.row;
    const label=el.closest('.fld')?.querySelector('.fl')?.textContent||el.closest('.tog')?.querySelector('.tl>span')?.textContent||lab(k);
    const value=el.dataset.seg?el.textContent:el.type==='checkbox'?(el.checked?'Да':'Нет'):el.tagName==='SELECT'?el.selectedOptions[0]?.textContent:el.value;
    if(!value)continue;
    const unit=el.closest('.fi')?.querySelector('em')?.textContent;
    inputs.push([label,value,unit,TRACK.has(k)?hist(k).at(-1)?.t:''].filter(Boolean).join(' · '));
  }
  const out=$('#out');if(!out)return;
  if($('#main [aria-invalid="true"]'))return toast('Проверьте введённые значения');
  const times=[...document.querySelectorAll('#main .mb input[data-k]')].filter(el=>TRACK.has(el.dataset.k)).flatMap(el=>hist(el.dataset.k).map(r=>[lab(el.dataset.k),r.v,qUnit(el.dataset.k),r.t||'без времени'].join(' ')));
  if(times.length)inputs.push('Замеры показателей формы за сутки',...times);
  const output=[out,$('#out2')].filter(Boolean).map(x=>x.innerText).join('\n');
  const formulae=[...out.querySelectorAll('details:not([open])')].filter(el=>el.querySelector('summary')?.textContent.includes('Как рассчитано')).map(el=>el.textContent.trim());
  if(formulae.length)inputs.push('Расшифровка расчёта',...formulae);
  if(!output.trim()||output.includes('Ошибка расчёта'))return toast('Нет результата для сохранения');
  const title=view==='sc2'?SC2.find(x=>x[0]===(get('sc2_t')||'cam'))[1]:MI[view].t;
  const p=P();
  if(!inputs.length&&!output.trim())return;
  inputs.unshift('Масса '+(p.weight??'—')+' кг · Рост '+(p.height??'—')+' см · Возраст '+(p.age??'—')+' · Пол '+(p.sex||'—'));
  if(logStore(title,inputs,output)){await flushSave();toast(dirty?'Не удалось сохранить':'Расчёт сохранён');}
};
A.calcLog=()=>{
  const rows=logItems();
  dlg('<h3>История расчётов</h3><p class="mini">'+esc(P().name)+' · сохранённые вручную результаты и поля формы на момент записи</p>'+
    (rows.map(r=>det(esc(r.title)+' · '+dRu(r.day),'<small>Сохранено '+esc(new Date(r.at).toLocaleString('ru-RU'))+' · '+esc(r.version)+'</small><h4>Поля формы</h4><div class="logText">'+esc((Array.isArray(r.inputs)?r.inputs:[]).join('\n'))+'</div><h4>Результат</h4><div class="logText">'+esc(r.output)+'</div>')).join('')||'<p>Откройте расчёт и нажмите «Сохранить расчёт».</p>'),[{t:'Закрыть'}]);
};
