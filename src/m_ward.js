/* «Мой пост»: все пациенты на одном экране, передача смены, дневник за сутки */

function withPatient(id, fn) { const keep = S.cur; S.cur = id; try { return fn(); } finally { S.cur = keep; } }
const sTry = (f, d = '') => { try { const v = f(); return v === undefined || v === null ? d : v; } catch (e) { return d; } };
const rng = k => { const a = hist(k).map(x => x.v).filter(isN); if (!a.length) return null; const mn = Math.min(...a), mx = Math.max(...a); const dc = a.some(v => v % 1) ? 1 : 0; return mn === mx ? fmt(mn, dc) : `${fmt(mn, dc)}–${fmt(mx, dc)}`; };
const pname = p => S.set.anon ? initials(p.name) : p.name;
const WARD_OUTCOMES = {transfer:'Переведён',discharge:'Выписан',death:'Умер'};
const wardPatients = () => Object.values(S.pts).filter(p=>!p.wardOutcome);
const openWardTasks = p => (p.wardTasks || []).filter(t=>!t.doneAt).slice().sort((a,b)=>
  (a.due || '9999').localeCompare(b.due || '9999') || a.createdAt-b.createdAt);
const wardTaskDeadline = t => t.due ? dRu(t.due.slice(0,10))+' '+t.due.slice(11) : 'без срока';
function wardPressorText() {
  const doses = infDoses();
  const pressors = ['ne','epi','dopa','phe','vaso','vasoUmin'];
  const documented = pressors.some(id=>doses[id]>0 || doses.pending.includes(id));
  const status = documented || get('wardPressors')==='yes' ? 'вазопрессоры получает' :
    get('wardPressors')==='no' ? 'отсутствие вазопрессоров подтверждено' : 'сведений о вазопрессорах нет';
  const details = vasoStr(doses);
  return status + (details ? ' · '+details : '');
}
function wardButton(action,label,p,task=null) {
  return `<button type="button" class="btn sm ghost" data-a="${action}" data-patient="${esc(p.id)}" data-id="${esc(task?.id || '')}">${label}</button>`;
}
function wardHourRows(now = Date.now()) {
  const groups = {overdue: [], soon: [], undated: []};
  for (const p of wardPatients()) for (const t of openWardTasks(p)) {
    const due = t.due ? new Date(t.due).getTime() : NaN;
    if (!Number.isFinite(due)) groups.undated.push({p,t,due});
    else if (due < now) groups.overdue.push({p,t,due});
    else if (due <= now + 60 * 60 * 1000) groups.soon.push({p,t,due});
  }
  for (const key of ['overdue','soon','undated']) groups[key].sort((a,b) =>
    (key === 'undated' ? 0 : a.due-b.due) || (a.t.createdAt || 0)-(b.t.createdAt || 0));
  return groups;
}
function wardHourContent() {
  const groups = wardHourRows();
  return [['overdue','Просрочено'],['soon','В ближайшие 60 минут'],['undated','Без срока']].map(([key,title]) => {
    const rows = groups[key];
    return `<section class="wardHourGroup" data-ward-hour-group="${key}"><h4>${title} · ${rows.length}</h4>${rows.length ? rows.map(({p,t,due}) => `<div class="res"><span class="rl"><b>${esc(t.text)}</b><small>${esc(pname(p))}${p.bed && !S.set.anon ? ' · койка '+esc(p.bed) : ''} · ${Number.isFinite(due) ? esc(wardTaskDeadline(t)) : t.due ? 'срок не распознан' : 'срок не указан'}</small></span>${wardButton('wardTaskEdit','Открыть',p,t)}</div>`).join('') : '<p class="mini">Нет задач</p>'}</section>`;
  }).join('');
}
A.wardHourRefresh = () => {
  const el = $('#ward-hour-content');
  if (el) el.innerHTML = wardHourContent();
};
function wardTaskList(p, tasks) {
  return tasks.map(t=>{
    const overdue = !t.doneAt && t.due && new Date(t.due).getTime() < Date.now();
    return `<div class="res"><span class="rl"><b>${esc(t.text)}</b><small>${overdue ? 'Просрочено · ' : ''}${esc(wardTaskDeadline(t))}</small></span>
      ${wardButton('wardTaskToggle',t.doneAt ? 'Вернуть' : 'Выполнено',p,t)}${wardButton('wardTaskEdit','Изменить',p,t)}</div>`;
  }).join('');
}
A.wardTaskEdit = b => {
  const p = S.pts[b.dataset.patient];
  if (!p || p.wardOutcome) return;
  const task = (p.wardTasks || []).find(t=>t.id===b.dataset.id);
  if (b.dataset.id && !task) return;
  dlg(`<h3>${task ? 'Изменить задачу' : 'Задача следующей смене'} · ${esc(pname(p))}</h3>
    <div class="grid"><label class="fld wide">Что сделать<textarea id="wardTaskText" rows="3" maxlength="400">${esc(task?.text || '')}</textarea></label>
    <label class="fld">Срок<input type="datetime-local" id="wardTaskDue" value="${esc(task?.due || '')}"></label></div>`,
    [{t:'Назад',cls:'ghost'},{t:'Сохранить',f:()=>{
      const text = $('#wardTaskText').value.trim(), due = $('#wardTaskDue').value;
      if (!text || text.length>400) { $('#dlg').hidden=false; toast('Введите описание задачи'); return; }
      if (task) Object.assign(task,{text,due});
      else (p.wardTasks ||= []).push({id:uid(),text,due,createdAt:Date.now()});
      save(); render(true);
    }}]);
};
A.wardTaskToggle = b => {
  const p = S.pts[b.dataset.patient];
  const task = p?.wardTasks?.find(t=>t.id===b.dataset.id);
  if (!task || p.wardOutcome) return;
  task.doneAt = task.doneAt ? null : Date.now();
  save(); render(true);
};
A.wardArchive = b => {
  const p = S.pts[b.dataset.patient];
  if (!p || p.wardOutcome) return;
  dlg(`<h3>Завершить лечение в ОРИТ</h3><div class="grid"><label class="fld">Статус<select id="wardOutcome">
    ${Object.entries(WARD_OUTCOMES).map(([v,label])=>`<option value="${v}">${label}</option>`).join('')}</select></label>
    <label class="fld">Дата<input type="date" id="wardOutcomeDay" value="${today()}"></label></div>`,
    [{t:'Назад',cls:'ghost'},{t:'В архив',f:()=>{
      const status = $('#wardOutcome').value, day = $('#wardOutcomeDay').value;
      if (!WARD_OUTCOMES[status] || !day || day>today() || (p.admit && day<p.admit)) {
        $('#dlg').hidden=false; toast('Проверьте дату завершения лечения'); return;
      }
      p.wardOutcome = {status,day};
      save(); render(true);
    }}]);
};
A.wardRestore = b => {
  const p = S.pts[b.dataset.patient];
  if (!p?.wardOutcome) return;
  delete p.wardOutcome; save(); render(true);
};
function wardSources(p) {
  const observations = ['map','sbp','dbp','lac','pao2','fio2'].flatMap(key=>{
    const point = hist(key).at(-1);
    return point ? [res(lab(key),fmt(point.v,3),F[key].u,observationSource(key))] : [];
  });
  const infusions = (D().inf || []).flatMap(x=>{
    const drug = DRUGS[x.d];
    if (!drug) return [];
    const concentration = conc(x.d,x.mg,x.ml,x.salt);
    const dose = doseFor(x.d,x.rate,concentration,p.weight);
    const time = (x.log || []).slice().sort(tSort).at(-1)?.t;
    const context = [
      dRu(p.day)+(time ? ' · изменение скорости '+time : ' · время не указано'),
      isN(concentration) ? fmt(concentration,4)+(drug.U ? ' ЕД/мл' : ' мкг/мл'+(x.d==='ne' ? ' по основанию' : '')) : 'концентрация не рассчитана',
      isN(x.rate) ? fmt(x.rate,3)+' мл/ч' : 'скорость не указана',
      !drug.U && p.weight>0 ? 'масса в карте '+fmt(p.weight,2)+' кг' : ''
    ].filter(Boolean).join(' · ');
    const steps = isN(dose) ? calcDetails('Доза · '+drug.t, [
      drug.U ? 'Скорость (мл/ч) × концентрация (ЕД/мл) / 60' : 'Скорость (мл/ч) × концентрация (мкг/мл) / (60 × масса в кг)',
      `${fmt(x.rate,3)} × ${fmt(concentration,4)} / ${drug.U ? '60' : '(60 × '+fmt(p.weight,2)+')'} ≈ ${fmt(dose,4)} ${doseU(x.d)}`
    ]) : '';
    return [res(drug.t,isN(dose) ? fmt(dose,4) : '—',isN(dose) ? doseU(x.d) : '',context)+steps];
  });
  const content = [...observations,...infusions].join('');
  return content ? det('Исходные значения и время',content) : '';
}
const WARD_SHORTCUTS = {ward:'Мой пост',quick:'Новый замер',round:'Чек-лист обхода',meds:'Назначения',bal:'Гидробаланс',dyn:'Динамика',diary:'Дневник'};
function wardShortcuts() {
  const pins = (S.set.wardPins || []).filter(key=>Object.hasOwn(WARD_SHORTCUTS,key) && MI[key]).slice(0,4);
  return `<nav class="row wrap" aria-label="Быстрые действия">${pins.map(key=>`<a class="btn sm" href="#${key}">${WARD_SHORTCUTS[key]}</a>`).join('')}
    <button type="button" class="btn sm ghost" data-a="wardPinSettings">Настроить быстрые действия</button></nav>`;
}
A.wardPinSettings = () => {
  const current = S.set.wardPins || [];
  dlg('<h3>Быстрые действия</h3><p>Выберите до четырёх разделов.</p>'+Object.entries(WARD_SHORTCUTS).map(([key,title])=>
    `<label class="fld"><span><input type="checkbox" data-ward-pin="${key}" ${current.includes(key)?'checked':''}> ${title}</span></label>`).join(''),
    [{t:'Назад',cls:'ghost'},{t:'Сохранить',f:()=>{
      const pins = Array.from(document.querySelectorAll('#dlg [data-ward-pin]:checked'), x=>x.dataset.wardPin);
      if (pins.length>4) { $('#dlg').hidden=false; toast('Выберите максимум четыре действия'); return; }
      S.set.wardPins = pins; save(); render(true);
    }}]);
};
const wardStamp = (day,time) => day+'T'+time;
const wardClock = stamp => dRu(stamp.slice(0,10))+' '+stamp.slice(11,16);
function wardChanges(p,from,to) {
  const rows = [];
  const add = (stamp,text) => { if (stamp>from && stamp<=to) rows.push({stamp,text}); };
  const dateEvent = (day,text) => {
    if (!day || day<from.slice(0,10) || day>to.slice(0,10)) return;
    rows.push({stamp:day,text:text+' · время не указано'});
  };
  for (const [day,d] of Object.entries(p.days)) {
    for (const [id,records] of Object.entries(d.mar || {})) {
      const med = (p.meds || []).find(x=>x.id===id);
      for (const record of records) {
        const name = record.plan?.name || med?.name;
        if (!name || !record.at) continue;
        const actual = record.actualDay || day;
        add(wardStamp(actual,record.at),'Лист введения · '+name+' · '+(MAR_STATUS[record.st] || record.st));
      }
    }
    if (day<from.slice(0,10) || day>to.slice(0,10)) continue;
    for (const key of TRACK) {
      for (const x of hist(key,d)) {
        if (x.t) add(wardStamp(day,x.t),lab(key)+' '+fmt(x.v,3)+(F[key]?.u ? ' '+F[key].u : ''));
      }
    }
    for (const infusion of d.inf || []) {
      if (!DRUGS[infusion.d]) continue;
      for (const x of infusion.log || []) {
        if (x.t && isN(x.rate)) add(wardStamp(day,x.t),DRUGS[infusion.d].t+' · скорость '+fmt(x.rate,3)+' мл/ч');
      }
    }
  }
  for (const vent of p.vent || []) {
    if (!vent.d) continue;
    const oxygen = fio2Percent(vent.fio2);
    const details = ['ИВЛ',vent.mode,isN(oxygen)?'FiO₂ '+fmt(oxygen,2)+'%':'',isN(vent.peep)?'PEEP '+fmt(vent.peep,1):''].filter(Boolean).join(' · ');
    if (vent.t) add(wardStamp(vent.d,vent.t),details);
    else dateEvent(vent.d,details);
  }
  for (const drug of p.meds || []) {
    dateEvent(drug.start,'Начало назначения · '+drug.name);
    dateEvent(drug.stop,'Последний день назначения · '+drug.name);
    for (const [idx,version] of (drug.history || []).entries()) {
      if (!version.until) continue;
      const revised = drug.history[idx+1]?.order || drug;
      add(version.until,'Изменено назначение · '+mStr(revised));
    }
  }
  for (const device of p.lines || []) {
    const name = [LINES[device.ty]?.t || 'Устройство',device.site].filter(Boolean).join(' · ');
    dateEvent(device.dt,'Установлено · '+name);
    dateEvent(device.out,'Удалено · '+name);
  }
  for (const culture of p.cult || []) {
    if (culture.org) dateEvent(culture.resultDay,'Результат посева · '+culture.mat+' · '+culture.org);
  }
  return rows.sort((a,b)=>a.stamp.localeCompare(b.stamp));
}
A.wardCompare = b => {
  const p = S.pts[b.dataset.patient];
  if (!p) return;
  const now = today()+'T'+hhmm(), end = p.day>=today() ? now : p.day+'T23:59';
  const fallback = dAdd(end.slice(0,10),-1)+'T'+(end.slice(11) || '00:00');
  const dialog = (start = p.wardCompareFrom || fallback, rows = null) => {
    const results = rows ? (rows.length ? '<ul>'+rows.map(r=>'<li>'+esc(wardClock(r.stamp).trim()+' · '+r.text)+'</li>').join('')+'</ul>' :
      '<p>За этот интервал записей нет.</p>') : '';
    dlg(`<h3>После прошлого обхода · ${esc(pname(p))}</h3>
      <label class="fld">С какого момента<input type="datetime-local" id="wardCompareFrom" value="${esc(start)}" max="${esc(end)}"></label>
      <p class="mini">До ${wardClock(end)}. Записи без времени показаны за весь день, если он входит в интервал.</p>${results}`,
      [{t:'Закрыть',cls:'ghost'},{t:'Показать',f:()=>{
        const from = $('#wardCompareFrom').value;
        if (!from || from >= end) { $('#dlg').hidden=false; toast('Укажите время раньше конца интервала'); return; }
        p.wardCompareFrom=from; save(); dialog(from,wardChanges(p,from,end));
      }}]);
  };
  dialog();
};
function wardBalanceSnapshot(d) {
  const b = balSum(d);
  return {in:b.in,out:b.out,balance:b.bal,urine:b.uoSource ? urineReport(d) : '',cumulative:cumBal().cum};
}
const wardBalanceText = b => 'Введено '+fmt(b.in,3)+' мл · потери '+fmt(b.out,3)+' мл · баланс '+sgn(b.balance,3)+' мл · кумулятивный '+sgn(b.cumulative,3)+' мл' +
  (b.urine ? ' · диурез '+b.urine : '');
function wardShiftSnapshot(d) {
  const generated = diaryText();
  return {at:Date.now(),generated,diary:d.f.diaryTxt ?? generated,balance:wardBalanceSnapshot(d)};
}
function wardShiftChanges(previous,next) {
  const lines = text=>text.split('\n').filter(Boolean);
  const changes = [];
  if (wardBalanceText(previous.balance)!==wardBalanceText(next.balance)) {
    changes.push('Гидробаланс · '+wardBalanceText(previous.balance)+' → '+wardBalanceText(next.balance));
  }
  for (const [label,oldText,newText] of [['Данные карты',previous.generated,next.generated],['Дневник',previous.diary,next.diary]]) {
    if (label==='Дневник' && oldText===previous.generated && newText===next.generated) continue;
    for (const row of lines(oldText)) if (!lines(newText).includes(row)) changes.push(label+' · ранее: '+row);
    for (const row of lines(newText)) if (!lines(oldText).includes(row)) changes.push(label+' · теперь: '+row);
  }
  return changes;
}
function wardShiftPanel(d) {
  const history = d.wardShift || [], current = history.at(-1);
  if (!current) return '<button type="button" class="btn ghost" data-a="wardCloseShift">Закрыть смену</button>';
  const content = history.slice().reverse().map((entry,i)=>det(
    'Редакция '+(history.length-i)+' · '+new Date(entry.at).toLocaleString('ru-RU'),
    '<p>'+esc(wardBalanceText(entry.balance))+'</p>'+
    (entry.reason ? '<p>Причина · '+esc(entry.reason)+'</p>' : '')+
    (entry.changes?.length ? '<ul>'+entry.changes.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>' : '')+
    '<textarea readonly rows="8" class="diary">'+esc(entry.diary)+'</textarea>',i===0)).join('');
  return '<p>Смена закрыта. Актуальная редакция '+history.length+'.</p>'+content+
    '<button type="button" class="btn ghost" data-a="wardCloseShift">Зафиксировать поправку</button>';
}
A.wardCloseShift = () => {
  const p = P(), day = p.day, d = D();
  const previous = d.wardShift?.at(-1);
  const snapshot = wardShiftSnapshot(d);
  const changes = previous ? wardShiftChanges(previous,snapshot) : [];
  dlg(`<h3>${previous ? 'Поправка к закрытой смене' : 'Закрыть смену'} · ${dRu(day)}</h3>
    <p>${esc(wardBalanceText(snapshot.balance))}</p>
    ${previous ? '<label class="fld">Причина или текст поправки<textarea id="wardShiftReason" rows="3" maxlength="800"></textarea></label>' : ''}
    <textarea readonly rows="8" class="diary">${esc(snapshot.diary)}</textarea>`,
    [{t:'Назад',cls:'ghost'},{t:'Зафиксировать',f:()=>{
      if (P()!==p || p.day!==day || d.wardShift?.at(-1)!==previous) return toast('Карта изменилась. Откройте смену заново');
      const reason = previous ? $('#wardShiftReason').value.trim() : '';
      if (previous && !reason) { $('#dlg').hidden=false; toast('Укажите причину или содержание поправки'); return; }
      (d.wardShift ||= []).push({...snapshot,reason,changes});
      save(); render(true);
    }}]);
};

function wardPatientActions(p) {
  const tasks = openWardTasks(p);
  const done = (p.wardTasks || []).filter(t=>t.doneAt);
  return '<div class="row wrap">'+wardButton('wardTaskEdit','+ Задача',p)+wardButton('wardCompare','После прошлого обхода',p)+wardButton('wardArchive','Завершить лечение',p)+'</div>' +
    wardSources(p) + wardTaskList(p,tasks) + (done.length ? det('Выполненные задачи · '+done.length,wardTaskList(p,done)) : '');
}
function wardArchivePanel() {
  const archive = Object.values(S.pts).filter(p=>p.wardOutcome);
  return archive.length ? det('Архив · '+archive.length, archive.map(p=>`<div class="res"><span class="rl"><b>${esc(pname(p))}</b>
    <small>${esc(WARD_OUTCOMES[p.wardOutcome.status] || '')} · ${dRu(p.wardOutcome.day)}</small></span>
    <button class="btn sm ghost" data-a="pick" data-id="${esc(p.id)}">Открыть карту</button>
    ${wardButton('wardRestore','Вернуть на пост',p)}</div>`).join('')) : '';
}
// краткая сводка по текущему пациенту
function ptBrief() {
  const p = P(); const d = D(); const b = balSum(d); const c = sTry(() => cumBal(), {});
  const sofa = sTry(() => MI.sofa.sum());
  const vp = sTry(() => wardPressorText()); const vent = sTry(() => { const L = vjSorted().filter(x=>x.d===p.day); const l = L[L.length - 1]; return (get('v_mode') || (l && l.mode) || '').split(' (')[0]; });
  const due = sTry(() => mDue(), { now: 0, over: 0 });
  const lw = linesAtDay(p,p.day).filter(l=>l.out!==p.day).map(l => [l, lineWarn(l)]).filter(([, w]) => w.length);
  const pend = (p.cult || []).filter(x=>x.d && x.d<=p.day && (!x.org || (x.resultDay ? x.resultDay>p.day : p.day<today())));
  const abx = sTry(() => medsActive('abx'), []);
  const lac = n('lac'), mp = sTry(() => mapNow());
  return { p, d, b, c, sofa, vp, vent, due, lw, pend, abx, lac, mp, day: p.admit ? dDiff(p.admit, p.day) + 1 : null };
}
reg({
  id: 'ward', g: 'Пациент', t: 'Мой пост', s: 'все пациенты на одном экране, передача смены',
  sum() { const k = wardPatients().length; return k > 1 ? `пациентов: ${k}` : ''; },
  view() {
    const ids = wardPatients().map(p=>p.id);
    let h = `<div class="row wrap"><button type="button" class="btn" data-a="handCopy">Предпросмотр передачи смены</button><a class="btn ghost" href="#diary">Дневник текущего пациента</a><a class="btn ghost" href="#list">Список пациентов</a></div>`;
    h += wardShortcuts();
    h += sec('Ближайший час', '<p class="mini">Открытые задачи активных пациентов. Назначения в этот список не входят.</p><div id="ward-hour-content">'+wardHourContent()+'</div><button type="button" class="btn sm ghost" data-a="wardHourRefresh">Обновить список</button>');
    h += ids.map(id => withPatient(id, () => {
      const r = ptBrief(); const p = r.p; const flags = [];
      if (r.due.over) flags.push(`<span class="wf bad">просрочено назначений: ${r.due.over}</span>`);
      if (r.lw.length) flags.push(`<span class="wf warn">катетеры: ${r.lw.length}</span>`);
      if (r.pend.length) flags.push(`<span class="wf">ждём посевы: ${r.pend.length}</span>`);
      sTry(() => { const b = safeCheck().filter(x => x.sev === 'bad').length; if (b) flags.push(`<span class="wf bad">противопоказания/взаимодействия: ${b}</span>`); });
      sTry(() => dxList().filter(x => x.met && !inDx(x.t)).forEach(x => flags.push(`<span class="wf bad">критерии: ${esc(x.t.split(',')[0])}</span>`)));
      sTry(() => { const I = roundItems().filter(x => x.st !== 'na'); const dn = I.filter(x => x.st !== 'todo').length; if (I.length) flags.push(`<span class="wf${dn < I.length ? ' warn' : ''}">обход ${dn}/${I.length}</span>`); });
      if (isN(r.lac) && r.lac > 2) flags.push(`<span class="wf warn">лактат ${fmt(r.lac, 1)}</span>`);
      return `<section class="card"><button type="button" class="ward${id === S.cur ? ' cur' : ''}" data-a="pick" data-id="${id}"><span class="wh"><b>${esc(pname(p))}</b><small>${[p.bed ? 'койка ' + esc(p.bed) : '', r.day > 0 ? r.day + '-е сутки' : '', 'данные за '+dRu(p.day), esc(p.dx || '')].filter(Boolean).join(' · ')}</small></span>
        <span class="wg">${r.sofa ? `<span><i>SOFA-2</i>${esc(r.sofa.replace('SOFA-2 ', ''))}</span>` : ''}${isN(r.mp) ? `<span><i>САД</i>${fmt(r.mp)}</span>` : ''}<span><i>Баланс</i>${r.b.in || r.b.out ? sgn(r.b.bal) : '—'}</span><span><i>Кумул.</i>${isN(r.c.cum) ? sgn(r.c.cum) : '—'}</span></span>
        <small class="wl">${[esc(r.vp), r.vent ? 'ИВЛ: ' + esc(r.vent) : '', r.abx.length ? 'АБ: ' + r.abx.map(m => `${esc(m.name)} ${mDay(m) || ''}-е`).join(', ') : ''].filter(Boolean).join(' · ')}</small>${flags.length ? `<span class="wfs">${flags.join('')}</span>` : ''}</button>${wardPatientActions(p)}</section>`;
    })).join('');
    if (!ids.length) h += call('На посту нет активных пациентов.','info');
    h += wardArchivePanel();
    return h + `<p class="mini">Нажмите на пациента, чтобы перейти к его карте. Данные — за выбранные у каждого пациента сутки.</p>`;
  }
});
function handText({identity=false,diagnosis=false,tasks=false,notes=false,details=false} = {}) {
  return `Передача смены ${dRu(today())} ${hhmm()}\n\n` + wardPatients().map(({id},index) => withPatient(id, () => {
    const r = ptBrief(); const p = r.p; const L = [];
    const label = identity ? [initials(p.name || ''), p.bed && !S.set.anon ? 'койка '+p.bed : ''].filter(Boolean).join(', ') : '';
    L.push(`Пациент ${index+1}${label ? ' · '+label : ''}${r.day ? `, ${r.day}-е сутки` : ''}${diagnosis && p.dx ? ' — '+p.dx : ''}`);
    L.push('Данные за '+dRu(p.day));
    const hemo = [isN(r.mp) ? `САД ${fmt(r.mp)}` : '', r.vp, isN(r.lac) ? `лактат ${fmt(r.lac, 1)}` : ''].filter(Boolean); L.push('Гемодинамика: ' + hemo.join(', '));
    if (r.vent) L.push(`ИВЛ${details ? ': '+r.vent : ''}${isN(n('fio2')) ? `, FiO₂ ${fmt(n('fio2'), 2)}%` : ''}${isN(n('v_peep')) ? `, PEEP ${fmt(n('v_peep'))}` : ''}`);
    L.push(`Баланс за смену ${r.b.in || r.b.out ? sgn(r.b.bal) + ' мл (' + balWord(r.b.bal) + ')' : '—'}, кумулятивный ${isN(r.c.cum) ? sgn(r.c.cum) + ' мл (' + balWord(r.c.cum) + ')' : '—'}${r.b.uo ? `, диурез ${fmt(r.b.uo)} мл` : ''}`);
    if (r.sofa) L.push(r.sofa);
    if (r.abx.length) L.push(details ? 'АБТ: ' + r.abx.map(m => `${m.name} (${mDay(m)}-е сут)`).join(', ') : 'АБТ: назначений ' + r.abx.length);
    if (r.pend.length) L.push('Ждём посевы: ' + (details ? r.pend.map(x => `${x.mat} от ${dShort(x.d)}`).join(', ') : r.pend.length));
    if (r.due.over) L.push(`Не отмечено назначений: ${r.due.over}`);
    if (r.lw.length) L.push('Катетеры: ' + r.lw.map(([l, w]) => `${(LINES[l.ty] || {}).t} — ${w[0]}`).join('; '));
    const open = openWardTasks(p);
    if (tasks) for (const task of open) L.push('Задача · '+wardTaskDeadline(task)+' · '+task.text);
    else if (open.length) L.push('Открытых задач: '+open.length);
    const edition = D().wardShift?.at(-1);
    if (edition) L.push('Закрытая смена · редакция '+D().wardShift.length+' · '+new Date(edition.at).toLocaleString('ru-RU'));
    const nt = get('note'); if (notes && nt) L.push('Заметки: ' + nt);
    return L.map((x, i) => (i ? '  ' : '') + x).join('\n');
  })).join('\n\n');
}
A.handCopy = () => {
  const cards = wardPatients();
  if (!cards.length) { toast('Нет активных пациентов для передачи'); return; }
  const older = cards.map((p,i)=>({p,i})).filter(({p})=>p.day && p.day < today());
  const opts = [['identity', S.set.anon ? 'Инициалы' : 'Инициалы и койка'],['diagnosis','Диагноз'],
    ['tasks','Текст задач'],['notes','Заметки'],['details','Названия препаратов, посевов и режим ИВЛ']];
  const dates = older.length ? call('Проверьте даты: прошлые сутки выбраны у '+older.map(({p,i})=>
    'пациента '+(i+1)+' ('+esc(dRu(p.day))+')').join(', ')+'. Даты не менялись.', 'warn') : '';
  dlg(`<h3>Предпросмотр передачи смены</h3>${dates}<p class="mini">Номера соответствуют порядку на посту. Даже без имени текст не обязательно анонимен. Перед копированием проверьте его целиком.</p>
    <fieldset><legend>Включить дополнительно</legend>${opts.map(([key,label])=>`<label class="fld wide"><span><input type="checkbox" data-handoff-opt="${key}"> ${label}</span></label>`).join('')}</fieldset>
    <label class="fld wide"><span class="fl">Текст для копирования</span><textarea id="wardHandoffPreview" class="ta" rows="10" readonly></textarea></label>
    <p id="wardHandoffCopyError" class="call warn" hidden role="status">Автоматическое копирование недоступно. Выделите текст и скопируйте вручную.</p>`, [
    {t:'Отмена',cls:'ghost'}, {t:'Скопировать',f:async()=>{
      const field = $('#wardHandoffPreview');
      try { await navigator.clipboard.writeText(field.value); toast('Передача смены скопирована'); }
      catch {
        if ($('#wardHandoffPreview')!==field) return;
        $('#dlg').hidden=false;
        $('#wardHandoffCopyError').hidden=false;
        field.focus(); field.select();
      }
    }}
  ]);
  const update = () => {
    const values=Object.fromEntries(Array.from($('#dlg').querySelectorAll('[data-handoff-opt]'),el=>[el.dataset.handoffOpt,el.checked]));
    $('#wardHandoffPreview').value=handText(values);
  };
  $('#dlg').querySelectorAll('[data-handoff-opt]').forEach(el=>el.addEventListener('change',update));
  update();
};

/* ---------- дневник за сутки ---------- */
function cultureAtDay(c, day) {
  if (!c.d || c.d > day) return '';
  const known = c.resultDay ? c.resultDay <= day : day >= today();
  const result = known && c.org ? c.org + (c.ph && c.ph !== 'none' && PHEN[c.ph] ? ' ('+PHEN[c.ph]+')' : '') :
    c.org && !c.resultDay ? 'дата результата не указана' : 'в работе';
  return c.mat+' '+dShort(c.d)+' — '+result;
}
function linesAtDay(p, day) {
  return (p.lines || []).filter(l=>l.dt && l.dt<=day && (!l.out || l.out>=day));
}
function diaryText() {
  const p = P(); const d = D(); const S2 = [];
  const add = (t, parts) => { parts = parts.filter(Boolean); if (parts.length) S2.push(`${t}: ${parts.join('; ')}.`); };
  const v = (k, dec) => isN(n(k)) ? fmt(n(k), dec ?? (Math.abs(n(k)) < 10 && n(k) % 1 ? 1 : 0)) : null;
  const day = p.admit ? dDiff(p.admit, p.day) + 1 : null;
  S2.push(`Дневник ${dRu(p.day)}${day ? `, ${day}-е сутки в ОРИТ` : ''}. ${p.dx ? 'Диагноз: ' + p.dx + '.' : ''}`.trim());
  const g = sTry(() => gcsVal()), rs = get('rass');
  add('Сознание', [isN(g) ? `ШКГ ${g}` : '', isN(parse(rs)) ? `RASS ${rs > 0 ? '+' : ''}${rs}` : '', sTry(() => { const a = medsActive().filter(m => /пропофол|дексмедетомидин|мидазолам|фентанил|морфин|кетамин/i.test(m.name)); return a.length ? 'седация/анальгезия: ' + a.map(m => m.name).join(', ') : ''; })]);
  const L = sTry(() => vjSorted().filter(e => e.d === p.day).map(vjCalc), []); const lv = L[L.length - 1];
  add('Дыхание', [get('v_mode') || (lv && lv.mode) ? 'ИВЛ в режиме ' + (get('v_mode') || lv.mode) : '', v('fio2', 2) ? `FiO₂ ${v('fio2', 2)}%` : '', v('v_peep') ? `PEEP ${v('v_peep')} см вод. ст.` : '', v('v_vt') ? `ДО ${v('v_vt')} мл` : '', v('v_rr') || v('rr') ? `ЧД ${v('v_rr') || v('rr')}/мин` : '', rng('spo2') ? `SpO₂ ${rng('spo2')}%` : '', sTry(() => pfNow()) ? `PaO₂/FiO₂ ${fmt(pfNow())}` : '', v('paco2') ? `PaCO₂ ${v('paco2')}` : '', v('ph', 2) ? `pH ${v('ph', 2)}` : '']);
  add('Гемодинамика', [rng('sbp') ? `АД сист. ${rng('sbp')}${rng('dbp') ? ', диаст. ' + rng('dbp') : ''} мм рт. ст.` : '', isN(sTry(() => mapNow())) ? `САД ${fmt(mapNow())}` : '', rng('hr') ? `ЧСС ${rng('hr')}/мин` : '', sTry(() => vasoNow()) || 'без вазопрессоров', rng('lac') ? `лактат ${rng('lac')} ммоль/л` : '', v('cvp') ? `ЦВД ${v('cvp')}` : '']);
  const b = balSum(d); const c = sTry(() => cumBal(), {});
  add('Почки и баланс', [b.uoSource ? 'диурез ' + urineReport(d) : '', b.in || b.out ? `введено ${fmt(b.in)} мл, потери ${fmt(b.out)} мл, баланс ${sgn(b.bal)} мл (${balWord(b.bal)})` : '', isN(c.cum) ? `кумулятивный ${sgn(c.cum)} мл (${balWord(c.cum)})` : '', v('cr') ? `креатинин ${v('cr')} мкмоль/л` : '', v('urea') ? `мочевина ${v('urea')}` : '', v('k', 1) ? `K⁺ ${v('k', 1)}` : '', v('na') ? `Na⁺ ${v('na')}` : '', on('rrt') ? 'ЗПТ' : '']);
  const en = (d.bal.in || []).filter(x => x.c === 'en').reduce((s, x) => s + (x.ml || 0), 0), pn = (d.bal.in || []).filter(x => x.c === 'pn').reduce((s, x) => s + (x.ml || 0), 0);
  add('Питание и ЖКТ', [en ? `энтерально в зонд ${fmt(en)} мл` : '', pn ? `парентерально ${fmt(pn)} мл` : '', sTry(() => { const g = nutrGot(); const r = nutrCalc(); return g.kcal && r ? `получено ${fmt(g.kcal)} ккал (${fmt(g.kcal / r.goal * 100)}% цели), белок ${fmt(g.prot)} г` : ''; }), rng('glu') ? `глюкоза ${rng('glu')} ммоль/л` : '', v('bili') ? `билирубин ${v('bili')}` : '']);
  add('Кровь и гемостаз', [v('hb') ? `Hb ${v('hb')} г/л` : '', v('plt') ? `тромбоциты ${v('plt')}` : '', v('inr', 2) ? `МНО ${v('inr', 2)}` : '', v('aptt') ? `АЧТВ ${v('aptt')} с` : '', v('fib', 1) ? `фибриноген ${v('fib', 1)}` : '']);
  const abx = sTry(() => medsActive('abx'), []);
  add('Инфекция', [rng('t') ? `t ${rng('t')} °C` : '', v('wbc', 1) ? `лейкоциты ${v('wbc', 1)}` : '', v('crp') ? `СРБ ${v('crp')}` : '', v('pct', 2) ? `ПКТ ${v('pct', 2)}` : '', abx.length ? 'АБТ: ' + abx.map(m => `${m.name} ${mStr(m).replace(/ (\d\d:\d\d, )*\d\d:\d\d$/, '')}, ${mDay(m)}-е сут`).join('; ') : '', ...((p.cult || []).map(x=>cultureAtDay(x,p.day)).filter(Boolean).map(x=>'посев '+x))]);
  add('Катетеры и устройства',linesAtDay(p,p.day).map(l=>`${(LINES[l.ty] || {}).t}${l.site ? ' ('+l.site+')' : ''} ${dDiff(l.dt,p.day)+1}-е сут${l.out===p.day ? ' · удалён' : ''}`));
  add('События за сутки',(p.events || []).filter(e=>e.d===p.day && e.cat!=='cpr').map(e=>[EVT[e.cat],e.t].filter(Boolean).join(' · ')));
  add('Шкалы', [sTry(() => MI.sofa.sum()), sTry(() => MI.apache.sum())]);
  const other = sTry(() => medsActive().filter(m => m.cat !== 'abx'), []); add('Назначения', other.map(m => `${m.name} ${mStr(m).replace(/ (\d\d:\d\d, )*\d\d:\d\d$/, '')}`));
  const nt = get('note'); if (nt) S2.push('Заметки: ' + nt);
  return S2.join('\n');
}
reg({
  id: 'diary', g: 'Катетеры и карта', t: 'Дневник за сутки', s: 'текст по системам из введённых данных',
  view() {
    const t = get('diaryTxt') || diaryText();
    return `<p class="lead">Текст собран из данных карты за ${dRu(P().day)}. Поправьте и скопируйте в историю болезни. Правки сохраняются в эти сутки; «Собрать заново» — обновить по последним данным.</p>` +
      `<label class="fld w"><span class="fi"><textarea data-k="diaryTxt" data-t="s" rows="18" class="diary">${esc(t)}</textarea></span></label>` +
      `<div class="row wrap"><button type="button" class="btn" data-a="diaryCopy">Скопировать</button><button type="button" class="btn ghost" data-a="diaryNew">Собрать заново</button></div>` + sec('Закрытие смены',wardShiftPanel(D()));
  }
});
A.diaryCopy = async () => { const t = $('textarea.diary').value; try { await navigator.clipboard.writeText(t); toast('Скопировано'); } catch (e) { toast('Не удалось скопировать — выделите текст вручную'); } };
A.diaryNew = () => { set('diaryTxt', null); render(true); };
