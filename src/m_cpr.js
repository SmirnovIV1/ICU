/* Таймер СЛР с журналом — КР «Остановка сердца (взрослые пациенты)», 2025 */

RU.ca = 'КР «Остановка сердца (взрослые пациенты)», ФАР, РОСМП, НСР, РОПП, 2025 («Общая реаниматология», 2025, т. 21, № 4)';
EVT.cpr = 'СЛР';
const CPR_RH = { vf: 'ФЖ / ЖТ без пульса', asys: 'Асистолия', pea: 'Электрическая активность без пульса' };
const H4T4 = [['hypox', 'Гипоксия'], ['hypov', 'Гиповолемия'], ['kmet', 'Гипо-/гиперкалиемия, метаболические'], ['hypot', 'Гипотермия'], ['thromb', 'Тромбоз: ТЭЛА / коронарный'], ['tamp', 'Тампонада сердца'], ['ptx', 'Напряжённый пневмоторакс'], ['tox', 'Токсины, отравления']];
const cprS = () => { const L = P().cpr || []; const s = L[L.length - 1]; return s && !s.end ? s : null; };
const mmss = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const clk = t => new Date(t).toTimeString().slice(0, 5);
const isoL = t => new Date(t).toLocaleDateString('sv');
const CPR_DOSE_NAMES = {adr:'Адреналин',amio:'Амиодарон',lido:'Лидокаин'};
const CPR_GUIDELINE = 'https://www.reanimatology.com/rmt/article/view/2614';
function cprDose(event) {
  if (isN(event.mg) && event.mg > 0) return event.mg;
  const name = CPR_DOSE_NAMES[event.k];
  const legacy = name && event.txt?.match(new RegExp('^'+name+' ([0-9]+(?:[.,][0-9]+)?) мг'));
  return legacy ? parse(legacy[1]) : null;
}
function cprDoseSummary(s,key) {
  const values = s.log.filter(x=>x.k===key && !x.void).map(cprDose);
  const known = values.filter(isN);
  const sum = known.reduce((a,b)=>a+b,0);
  return (known.length || !values.length ? fmt(sum,3)+' мг' : 'доза неизвестна') +
    (known.length && known.length < values.length ? ' + доза не указана в '+(values.length-known.length)+' зап.' : '');
}
function cprEventText(event) {
  const corrected = event.corrections?.length ? ' · исправлено' : '';
  return event.txt + corrected + (event.void ? ' · отменена запись' : '');
}
function cprJournal(s) {
  return '<div class="cprlog">'+s.log.slice().reverse().map(x=>{
    const edit = CPR_DOSE_NAMES[x.k] && !x.void ? ` <button type="button" class="chip" data-a="cprEdit" data-session="${esc(s.id)}" data-index="${s.log.indexOf(x)}">Исправить дозу</button>` : '';
    const history = x.corrections?.length ? det('История правок',x.corrections.map(v=>'<p>'+esc(apacheDateTime(v.at)+' · '+v.from+' → '+v.to+' · '+v.reason)+'</p>').join('')) : '';
    return `<div><b>${mmss(x.t-s.t0)}</b><small>${clk(x.t)}</small><span>${esc(cprEventText(x))}${edit}${history}</span></div>`;
  }).join('')+'</div>';
}
A.cprEdit = button => {
  const episode = (P().cpr || []).find(x=>x.id===button.dataset.session);
  const event = episode?.log[Number(button.dataset.index)];
  if (!event || !CPR_DOSE_NAMES[event.k] || event.void) return;
  const before = cprDose(event);
  dlg(`<h3>${CPR_DOSE_NAMES[event.k]} · ${clk(event.t)}</h3><div class="grid">
    <label class="fld">Фактическая доза, мг<input id="cprActualDose" inputmode="decimal" value="${esc(before ?? '')}"></label>
    <label class="fld">Причина исправления<input id="cprFixReason" type="text"></label></div>`,
    [{t:'Назад',cls:'ghost'},{t:'Сохранить',f:()=>{
      const mg = parse($('#cprActualDose').value), reason = $('#cprFixReason').value.trim();
      if (!(mg > 0) || !reason) { $('#dlg').hidden=false; toast('Укажите положительную дозу и причину'); return; }
      if (mg === before) return;
      (event.corrections ||= []).push({at:Date.now(),from:isN(before) ? fmt(before,3)+' мг' : 'неизвестно',to:fmt(mg,3)+' мг',reason});
      event.originalText ??= event.txt;
      event.mg=mg;
      event.txt=CPR_DOSE_NAMES[event.k]+' '+fmt(mg,3)+' мг';
      save(); render(true);
    }}]);
};
function cprStat(s) {
  const L = s.log.filter(x=>!x.void); const cnt = k => L.filter(x => x.k === k).length;
  const last = k => { for (let i = L.length - 1; i >= 0; i--) if (k.includes(L[i].k)) return L[i]; return null; };
  const rh = last(['vf', 'asys', 'pea']);
  return { sh: cnt('shock'), adr: cnt('adr'), am: cnt('amio'), li: cnt('lido'), rh: rh && rh.k, lastRh: last(['vf', 'asys', 'pea', 'start', 'shock']), lastAdr: last(['adr']), shocks: L.filter(x => x.k === 'shock') };
}
function cprNext(s) {
  const st = cprStat(s); const now = Date.now(); const out = [];
  const sinceAdr = st.lastAdr ? now - st.lastAdr.t : null;
  if (!st.rh) out.push('Оценить ритм: ФЖ / ЖТ без пульса — разряд; асистолия или ЭАБ — компрессии и адреналин.');
  else if (st.rh === 'vf') {
    out.push(`Разряд → сразу компрессии 2 мин${st.sh ? ` (разрядов: ${st.sh})` : ''}.`);
    if (st.sh >= 3 && !st.adr) out.push('<b>После 3-го разряда: адреналин 1 мг</b>.');
    if (st.sh >= 3 && !st.am && !st.li) out.push('<b>После 3-го разряда: амиодарон 300 мг</b> (или лидокаин 100 мг).');
    if (st.sh >= 5 && st.am === 1) out.push('<b>После 5-го разряда: амиодарон 150 мг</b>.');
    if (st.sh >= 5 && st.li === 1 && !st.am) out.push('<b>После 5-го разряда: лидокаин 50 мг</b>.');
    if (st.sh >= 3) out.push('Рефрактерная ФЖ: рассмотреть смену положения электродов или двойную последовательную дефибрилляцию.');
  } else if (!st.adr) out.push('<b>Адреналин 1 мг — как можно раньше</b> после начала компрессий.');
  if (st.adr && sinceAdr != null) out.push(sinceAdr >= 300000 ? '<b>Адреналин: прошло больше 5 мин — ввести</b>.' : sinceAdr >= 180000 ? 'Адреналин можно повторить (3–5 мин).' : `Следующий адреналин через ${mmss(180000 - sinceAdr)}–${mmss(300000 - sinceAdr)}.`);
  return out;
}
function cprText(s) {
  const st = cprStat(s); const dur = (s.end || Date.now()) - s.t0;
  const head = `СЛР ${dRu(isoL(s.t0))}, начало ${clk(s.t0)}${s.end ? `, окончание ${clk(s.end)}` : ''}, длительность ${mmss(dur)}. Разрядов: ${st.sh}; адреналин: ${cprDoseSummary(s,'adr')}${st.am ? `; амиодарон: ${cprDoseSummary(s,'amio')}` : ''}${st.li ? `; лидокаин: ${cprDoseSummary(s,'lido')}` : ''}.${s.out ? ' Исход: ' + (s.out === 'rosc' ? 'восстановление спонтанного кровообращения' : 'реанимационные мероприятия прекращены') + '.' : ''}`;
  const h = Object.entries(s.h || {}).filter(([, v]) => v).map(([k, v]) => `${(H4T4.find(x => x[0] === k) || [, k])[1]} — ${v === 'y' ? 'выявлено/устраняется' : 'исключено'}`);
  return head + (h.length ? '\nОбратимые причины: ' + h.join('; ') + '.' : '') + '\n' + s.log.map(x => `${mmss(x.t - s.t0)} (${clk(x.t)}) — ${cprEventText(x)}`).join('\n');
}
function cprLog(k, txt, extra) { const s = cprS(); if (!s) return; s.log.push({ t: Date.now(), k, txt, ...(extra || {}) }); save(); render(true); try { navigator.vibrate && navigator.vibrate(60); } catch (e) { } }
A.cprStart = () => { const p = P(); (p.cpr ||= []).push({ id: uid(), t0: Date.now(), end: null, out: null, h: {}, log: [{ t: Date.now(), k: 'start', txt: 'Начало СЛР: компрессии 30:2' }] }); save(); render(true); cprWake(true); };
A.cprRh = b => { const k = b.dataset.k; cprLog(k, 'Ритм: ' + CPR_RH[k]); };
A.cprShock = () => { const n = cprStat(cprS()).sh + 1; const j = parse(S.set.cprJ); cprLog('shock', `Разряд № ${n}${isN(j) ? ', ' + j + ' Дж' : ''}`); };
A.cprAdr = () => cprLog('adr', `Адреналин 1 мг (№ ${cprStat(cprS()).adr + 1})`,{mg:1});
A.cprAmio = () => { const n = cprStat(cprS()).am; cprLog('amio', `Амиодарон ${n ? 150 : 300} мг`,{mg:n ? 150 : 300}); };
A.cprLido = () => { const n = cprStat(cprS()).li; cprLog('lido', `Лидокаин ${n ? 50 : 100} мг`,{mg:n ? 50 : 100}); };
A.cprEv = b => cprLog('ev', b.dataset.t);
A.cprNote = () => dlg(`<h3>Запись в журнал СЛР</h3><div class="grid"><label class="fld w"><span class="fl">Что сделано</span><span class="fi"><input id="cpN" type="text" placeholder="например, EtCO₂ 18; K⁺ 7,2 — CaCl₂ 10 мл"></span></label></div>`, [{ t: 'Отмена' }, { t: 'Записать', cls: 'pri', f: () => { const v = $('#cpN').value.trim(); if (v) cprLog('note', v); } }]);
A.cprEt = () => dlg(`<h3>EtCO₂</h3><div class="grid"><label class="fld"><span class="fl">EtCO₂</span><span class="fi"><input id="cpE" type="text" inputmode="decimal"><em>мм рт. ст.</em></span></label></div>`, [{ t: 'Отмена' }, { t: 'Записать', cls: 'pri', f: () => { const v = parse($('#cpE').value); if (isN(v)) cprLog('et', `EtCO₂ ${fmt(v)} мм рт. ст.`, { v }); } }]);
A.cprUndo = () => {
  const s = cprS();
  const event = s?.log.findLast(x=>!x.void && x.k!=='start');
  if (!event) return;
  event.void = Date.now();
  save(); render(true); toast('Отменено: '+event.txt);
};
A.cprH = b => { const s = cprS() || (P().cpr || []).slice(-1)[0]; if (!s) return; const k = b.dataset.k; const v = (s.h ||= {})[k]; s.h[k] = v === 'y' ? 'n' : v === 'n' ? '' : 'y'; save(); render(true); };
A.cprEnd = b => { const s = cprS(); if (!s) return; const o = b.dataset.o; s.log.push({ t: Date.now(), k: o, txt: o === 'rosc' ? 'Восстановление спонтанного кровообращения' : 'Реанимационные мероприятия прекращены' }); s.end = Date.now(); s.out = o; (P().events ||= []).push({ id: uid(), d: P().day, cat: 'cpr', t: `СЛР ${mmss(s.end - s.t0)} — ${o === 'rosc' ? 'ВСК' : 'прекращена'}` }); save(); cprWake(false); cprMetro(false); render(true); };
A.cprCopy = b => { const L = P().cpr || []; const s = L.find(x => x.id === b.dataset.id) || L[L.length - 1]; if (!s) return; navigator.clipboard.writeText(cprText(s)).then(() => toast('Протокол скопирован'), () => toast('Не удалось скопировать')); };
A.cprDel = b => dlg('<p>Стереть этот протокол СЛР?</p>', [{ t: 'Отмена', cls: 'ghost' }, { t: 'Стереть', cls: 'danger', f: () => { const p = P(); p.cpr = (p.cpr || []).filter(x => x.id !== b.dataset.id); save(); render(true); } }]);
A.cprMet = () => cprMetro(!cprMetro.on);

// метроном 110/мин и удержание экрана
let cprAC = null, cprMT = null, cprWL = null;
function cprBeep(f = 880, d = 0.05, v = 0.25) { try { cprAC ||= new (window.AudioContext || window.webkitAudioContext)(); const o = cprAC.createOscillator(), g = cprAC.createGain(); o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(cprAC.destination); o.start(); o.stop(cprAC.currentTime + d); } catch (e) { } }
function cprMetro(on) { cprMetro.on = on; clearInterval(cprMT); if (on) cprMT = setInterval(() => cprBeep(1000, 0.03, 0.2), 60000 / 110); const b = $('#cprMetB'); if (b) b.classList.toggle('on', on); }
async function cprWake(on) { try { if (on && navigator.wakeLock && !cprWL) cprWL = await navigator.wakeLock.request('screen'); if (!on && cprWL) { cprWL.release(); cprWL = null; } } catch (e) { } }
// тик: обновляем только часы, без перерисовки
setInterval(() => {
  const s = cprS(); const T = $('#cprT'); if (!s || !T) return;
  const now = Date.now(); const st = cprStat(s); T.textContent = mmss(now - s.t0);
  const c = now - (st.lastRh ? st.lastRh.t : s.t0); const C = $('#cprC'); const box = $('#cprCyc');
  if (C) C.textContent = c < 120000 ? mmss(120000 - c) : '+' + mmss(c - 120000);
  if (box) box.classList.toggle('due', c >= 120000);
  const cyc = Math.floor(c / 120000); if (cyc >= 1 && s._beep !== st.lastRh?.t + ':' + cyc) { s._beep = st.lastRh?.t + ':' + cyc; cprBeep(660, 0.25, 0.35); setTimeout(() => cprBeep(660, 0.25, 0.35), 350); try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch (e) { } }
  const Ad = $('#cprA'); if (Ad) { const a = st.lastAdr ? now - st.lastAdr.t : null; Ad.textContent = a == null ? '—' : mmss(a); const ab = $('#cprAdrBox'); if (ab) { ab.classList.toggle('due', a != null && a >= 180000); ab.classList.toggle('over', a != null && a >= 300000); } }
  const Nx = $('#cprNext'); if (Nx && now % 5000 < 300) Nx.innerHTML = cprNext(s).map(x => `<li>${x}</li>`).join('');
}, 250);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && cprS()) cprWake(true); });

reg({
  id: 'cpr', g: 'Гемодинамика и шок', t: 'СЛР: таймер и журнал', s: 'циклы 2 мин, адреналин, разряды, протокол',
  sum() { if (location.hash === '#cpr') return ''; const s = cprS(); if (s) return `идёт ${mmss(Date.now() - s.t0)}`; const n = (P().cpr || []).length; return n ? `протоколов: ${n}` : ''; },
  view() {
    const s = cprS();
    if (!s) return `<section class="card cprgo"><button type="button" class="btn cprstart" data-a="cprStart">▶ Начать СЛР</button><p class="mini">Запустит часы, 2-минутные циклы со звуком и вибрацией, таймер адреналина и журнал. Экран не будет гаснуть.</p></section>` + `<div id="out"></div>`;
    const st = cprStat(s);
    return `<section class="card cprbox"><div class="cprtop"><div><small>от начала</small><b id="cprT">${mmss(Date.now() - s.t0)}</b></div><div id="cprCyc"><small>до проверки ритма</small><b id="cprC">2:00</b></div><div id="cprAdrBox"><small>после адреналина</small><b id="cprA">—</b></div></div>` +
      `<div class="cprcnt"><span>Ритм: <b>${st.rh ? CPR_RH[st.rh] : '—'}</b></span><span>Разрядов: <b>${st.sh}</b></span><span>Адреналин: <b>${cprDoseSummary(s,'adr')}</b></span>${st.am ? `<span>Амиодарон: <b>${cprDoseSummary(s,'amio')}</b></span>` : ''}${st.li ? `<span>Лидокаин: <b>${cprDoseSummary(s,'lido')}</b></span>` : ''}</div>` +
      `<ul class="cprnext" id="cprNext">${cprNext(s).map(x => `<li>${x}</li>`).join('')}</ul></section>` +
      sec('Проверка ритма (каждые 2 мин, пауза ≤ 5 с, смена компрессора)', `<div class="cprbtns">${Object.entries(CPR_RH).map(([k, t]) => `<button type="button" class="btn ${st.rh === k ? 'pri' : ''}" data-a="cprRh" data-k="${k}">${t}</button>`).join('')}</div>`) +
      sec('Действия', `<div class="cprbtns cprbig"><button type="button" class="btn shock" data-a="cprShock">⚡ Разряд</button><button type="button" class="btn adr" data-a="cprAdr">Адреналин 1 мг</button><button type="button" class="btn" data-a="cprAmio">Амиодарон ${st.am ? 150 : 300} мг</button><button type="button" class="btn" data-a="cprLido">Лидокаин ${st.li ? 50 : 100} мг</button></div>` +
        `<div class="cprbtns">${['Интубация трахеи', 'Надгортанный воздуховод', 'Доступ в/в', 'Доступ в/к', 'Механический компрессор', 'УЗИ сердца'].map(t => `<button type="button" class="chip" data-a="cprEv" data-t="${t}">${t}</button>`).join('')}<button type="button" class="chip" data-a="cprEt">EtCO₂…</button><button type="button" class="chip" data-a="cprNote">Своя запись…</button><button type="button" class="chip" id="cprMetB" data-a="cprMet">♪ Метроном 110/мин</button><button type="button" class="chip" data-a="cprUndo">↶ Отменить последнее</button></div>` +
        grid(`<label class="fld"><span class="fl">Энергия разряда (по желанию)</span><span class="fi"><input type="text" inputmode="decimal" data-a2="cprJ" value="${esc(S.set.cprJ || '')}" placeholder="—"><em>Дж</em></span></label>`)) +
      sec('Обратимые причины (4Г / 4Т)', `<div class="cprh">${H4T4.map(([k, t]) => { const v = (s.h || {})[k]; return `<button type="button" class="chip ${v === 'y' ? 'bad' : v === 'n' ? 'ok' : ''}" data-a="cprH" data-k="${k}">${v === 'y' ? '! ' : v === 'n' ? '✓ ' : ''}${t}</button>`; }).join('')}</div><p class="mini">Нажатие: «!» выявлено → «✓» исключено → снять отметку. УЗИ — по локальному протоколу.</p>`) +
      sec('Завершение', `<div class="cprbtns"><button type="button" class="btn pri" data-a="cprEnd" data-o="rosc">ВСК — кровообращение восстановлено</button><button type="button" class="btn danger" data-a="cprEnd" data-o="stop">Прекратить реанимацию</button></div>`) + `<div id="out"></div>`;
  },
  out() {
    const s = cprS(); const L = (P().cpr || []).slice().reverse(); let h = '';
    if (s) {
      const m = (Date.now() - s.t0) / 60000; const st = cprStat(s); const et = s.log.filter(x => x.k === 'et' && !x.void).slice(-1)[0];
      if (st.rh === 'vf' && st.sh >= 3 && m < 12) h += call(`${kr('ca')}Рефрактерная ФЖ/ЖТ: решение об ЭК-СЛР — не позднее 10 мин реанимации или после 3 безуспешных циклов (при программе ЭКМО и обратимой причине).`, 'warn');
      if (et && isN(et.v)) h += call(`${kr('ca')}EtCO₂ ${fmt(et.v)}: < 10 мм рт. ст. связано с плохим прогнозом, > 20 — с лучшей выживаемостью; резкий рост (обычно > 25) — признак ВСК. Не использовать как единственный критерий прекращения.`, et.v < 10 ? 'warn' : 'info');
      if (m >= 30) h += call(`${kr('ca')}30 мин квалифицированной СЛР без устойчивого восстановления кровообращения — основание прекратить реанимацию, кроме: общей гипотермии, повторяющейся ФЖ/ЖТ без пульса, ЭК-СЛР (Постановление Правительства РФ № 950).`, 'warn');
      h += sec('Журнал',cprJournal(s));
    }
    const lastE = L.find(x => x.end); if (!s && lastE && lastE.out === 'rosc' && Date.now() - lastE.end < 48 * 3600e3) h += sec('После восстановления кровообращения', steps([
      `${kr('ca')}Алгоритм ABCDE.`, `${kr('ca')}SpO₂ 94–98%, нормокапния (PaCO₂ 35–45 мм рт. ст.) — избегать гипероксии и гипокапнии.`, `${kr('ca')}ЭКГ в 12 отведениях; выявлять и устранять причину остановки (коронарная — ангиография).`, `${kr('ca')}Целевое управление температурой тела.`, 'Перейти: <a href="#abg">КОС</a>, <a href="#mv">ИВЛ</a>, <a href="#vaso">вазопрессоры</a>, <a href="#k">калий</a>.']));
    const done = L.filter(x => x.end);
    if (done.length) h += sec('Протоколы', done.map(x => { const st = cprStat(x); return `<div class="res"><span class="rl">${dRu(isoL(x.t0))}, ${clk(x.t0)} · ${mmss(x.end - x.t0)}<small>${x.out === 'rosc' ? 'ВСК' : 'прекращена'} · разрядов ${st.sh} · адреналин ${cprDoseSummary(x,'adr')}</small></span><span class="rv"><button type="button" class="chip" data-a="cprCopy" data-id="${x.id}">Копировать</button><button type="button" class="chip del" data-a="cprDel" data-id="${x.id}" aria-label="Стереть">×</button></span></div>`; }).join('') + `<p class="mini">Протокол попадает в «События», Excel-карту (лист «СЛР») и «Дневник за сутки».</p>`);
    if (done.length) h += sec('Записи завершённых протоколов',done.map(x=>det(`СЛР · ${dRu(isoL(x.t0))} ${clk(x.t0)}`,cprJournal(x))).join(''));
    h += '<p class="mini"><a href="'+CPR_GUIDELINE+'" target="_blank" rel="noopener noreferrer">Остановка сердца (взрослые пациенты) · ФАР и соавт., 2025</a></p>';
    if (!s) h += sec('Алгоритм кратко', steps([
      `${kr('ca')}Компрессии 100–120/мин, глубина 5–6 см, 30:2, минимум пауз; смена компрессора и проверка ритма каждые 2 мин, пауза ≤ 5 с.`,
      `${kr('ca')}ФЖ / ЖТ без пульса — немедленный разряд; адреналин после 3-го разряда, далее каждые 3–5 мин; амиодарон 300 мг после 3-го и 150 мг после 5-го разряда (или лидокаин 100 и 50 мг). Рефрактерная ФЖ — смена положения электродов или двойная последовательная дефибрилляция.`,
      `${kr('ca')}Асистолия и ЭАБ — адреналин как можно раньше, далее каждые 3–5 мин.`,
      `${kr('ca')}Кальций, магний, бикарбонат — не рутинно (бикарбонат — при тяжёлом ацидозе, отравлении ТЦА и др.); КОС не реже 1 раза за первые 30 мин.`,
      `${kr('ca')}Эпинефрин 1 мг в/в или в/к. Энергия разряда — по рекомендации производителя дефибриллятора; обычно 120–150 Дж для бифазного импульса (3-й разряд 150–360 Дж), 360 Дж для монофазного; заряжать во время компрессий, паузы до и после разряда ≤ 5 с.`]));
    return h + basis([
      [true, 'Компрессии, смена каждые 2 мин, пауза ≤ 5 с; немедленный разряд; адреналин после 3-го разряда (ФЖ/ЖТ) или сразу (асистолия, ЭАБ), далее каждые 3–5 мин; амиодарон 300/150 или лидокаин 100/50 после 3-го/5-го разряда; рефрактерная ФЖ; кальций, магний, бикарбонат не рутинно; 4Г/4Т; УЗИ; механические компрессоры; ЭК-СЛР ≤ 10 мин; EtCO₂; прекращение через 30 мин', 'ca'],
      [true, 'Эпинефрин 1 мг; энергия разряда 120–150 Дж бифазный (3-й — 150–360 Дж), 360 Дж монофазный; после ВСК — ABCDE, SpO₂ 94–98%, нормокапния, ЭКГ в 12 отведениях, устранение причины, целевое управление температурой', 'ca'],
      [false, 'Метроном 110/мин (середина диапазона 100–120 из КР)', 'приложение']]);
  }
});
document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.a2 === 'cprJ') { S.set.cprJ = e.target.value; save(); } });

// Excel: лист «СЛР»; дневник
{
  const x0 = extraSheets;
  extraSheets = function () { const r = x0(); const L = P().cpr || []; if (L.length) { const s = [{ c: ['Начало', 'Время от начала', 'Часы', 'Событие', 'Фактическая доза, мг', 'История правок'], s: 1 }]; for (const c of L) for (const x of c.log) s.push({ c: [`${new Date(c.t0).toLocaleDateString('ru-RU')} ${clk(c.t0)}`, mmss(x.t - c.t0), clk(x.t), cprEventText(x), x.void ? '' : cprDose(x) ?? '', (x.corrections || []).map(v=>apacheDateTime(v.at)+' '+v.from+' → '+v.to+' '+v.reason).join(' · ')] }); r.push(['СЛР', s, [16, 12, 8, 50, 23, 55]]); } return r; };
  const d0 = diaryText;
  diaryText = function (...a) { let t = d0(...a); const day = P().day; const L = (P().cpr || []).filter(c => isoL(c.t0) === day); for (const c of L) t += '\n' + cprText(c).split('\n')[0]; return t; };
}

// главная: красная кнопка СЛР сверху
{
  const hv = MI.home.view;
  MI.home.view = function () { const h = hv.call(this); const s = cprS(); const b = `<a class="cprhome${s ? ' live' : ''}" href="#cpr">${s ? '● СЛР идёт · ' + mmss(Date.now() - s.t0) : '▶ СЛР: таймер и журнал'}</a>`; const i = h.indexOf('<div class="hsrch'); return i >= 0 ? h.slice(0, i) + b + h.slice(i) : b + h; };
}
