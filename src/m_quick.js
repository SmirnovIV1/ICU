/* Быстрый ввод замеров с одного экрана + поиск показателей и разделов */

const QG = [
  ['Гемодинамика и дыхание', ['bp', 'map', 'hr', 'spo2', 'rr', 't', 'cvp', 'fio2', 'icp']],
  ['Диурез', ['uoh']],
  ['Газы и КОС', ['pao2', 'paco2', 'ph', 'hco3', 'be', 'lac', 'sao2', 'scvo2', 'pvco2']],
  ['Кровь и коагуляция', ['hb', 'hct', 'plt', 'wbc', 'crp', 'pct', 'inr', 'pti', 'aptt', 'fib']],
  ['Биохимия', ['glu', 'ket', 'na', 'k', 'cl', 'ca', 'cai', 'mg', 'cr', 'urea', 'bili', 'alb', 'cys']],
];
// синонимы для поиска
const SYN = { icp: 'вчд внутричерепное давление', sbp: 'ад давление систолическое сад', dbp: 'ад давление диастолическое', map: 'сад среднее давление', hr: 'чсс пульс', spo2: 'сатурация', rr: 'чд частота дыхания', t: 'температура', cvp: 'цвд', fio2: 'кислород фио', pao2: 'газы кислород', paco2: 'газы углекислота', ph: 'кос', hco3: 'бикарбонат кос', be: 'дефицит оснований кос', lac: 'лактат', hb: 'гемоглобин', hct: 'гематокрит', plt: 'тромбоциты', wbc: 'лейкоциты', crp: 'срб с-реактивный', pct: 'прокальцитонин пкт', inr: 'мно', pti: 'пти протромбин', aptt: 'ачтв', fib: 'фибриноген', glu: 'глюкоза сахар', ket: 'кетоны', na: 'натрий', k: 'калий', cl: 'хлор', ca: 'кальций', cai: 'кальций ионизированный', mg: 'магний', cr: 'креатинин', urea: 'мочевина', bili: 'билирубин', alb: 'альбумин', cys: 'цистатин', uoh: 'диурез моча почасовой', bp: 'ад давление' };
// правдоподобные пределы — от опечаток
const QR = { vph:[6.7,7.8],vlac:[0,30],sbp: [30, 300], dbp: [10, 200], map: [20, 200], hr: [20, 250], spo2: [40, 100], rr: [4, 70], t: [30, 43], fio2: [21, 100], ph: [6.7, 7.8], k: [1.5, 9], na: [100, 190], glu: [0.5, 80], hb: [20, 220], lac: [0, 30] };
const qLab = k => quickVent[k]?.[0] || (k === 'bp' ? 'АД сист. / диаст.' : k === 'uoh' ? 'Диурез за час' : lab(k));
const qUnit = k => quickVent[k]?.[1] || (k === 'bp' ? 'мм рт. ст.' : k === 'uoh' ? 'мл' : k === 'cvp' ? cvpUL() : (F[k] && F[k].u) || '');
function qLast(k) {
  if (k === 'uoh') { const u = D().uoh || []; const l = u[u.length - 1]; return l && isN(l.ml) ? `${fmt(l.ml)} мл в ${l.t}` : ''; }
  if(Object.hasOwn(quickVent,k))return isN(n(k))?fmt(n(k),3)+' · текущая настройка':'';
  const kk = k === 'bp' ? 'sbp' : k; const hs = hist(kk); const l = hs[hs.length - 1]; if (!l) return '';
  if (k === 'bp') { const d2 = hist('dbp').filter(x=>x.t===l.t).at(-1); return `${fmt(l.v)}${d2 ? '/' + fmt(d2.v) : ''}${l.t ? ' в ' + l.t : ''}`; }
  return `${fmt(l.v, Math.abs(l.v) < 10 && l.v % 1 ? 2 : 1).replace(/,0$/, '')}${l.t ? ' в ' + l.t : ''}`;
}
function qRow(k) {
  const s = (qLab(k) + ' ' + (SYN[k] || '') + ' ' + k).toLowerCase(); const last = qLast(k);
  const inp = kk => `<input type="text" inputmode="decimal" enterkeyhint="next" autocomplete="off" data-q="${kk}" aria-label="${esc(kk === 'dbp' ? 'АД диастолическое' : qLab(kk))}">`;
  return `<div class="qrow" data-s="${esc(s)}"><span class="ql">${qLab(k)}${last ? `<small>было ${esc(last)}</small>` : ''}</span><span class="fi${k === 'bp' ? ' bp' : ''}">${k === 'bp' ? inp('sbp') + '<i>/</i>' + inp('dbp') : inp(k)}<em>${qUnit(k)}</em></span></div>`;
}
reg({
  id: 'quick', g: '', t: 'Быстрый ввод', d: 'Все показатели на одном экране: время ставится одно на весь замер',
  view() {
    const now = P().day === today() ? hhmm() : '12:00'; const rec = (S.set.qRecent || []).filter(k => k !== 'dbp');
    let h = `<div class="qtop card"><div class="qsrch"><input type="search" id="qs" placeholder="Найти показатель или раздел…" autocomplete="off" aria-label="Поиск показателя или раздела"></div><div id="qres"></div>` +
      `<div class="grid"><label class="fld"><span class="fl">Время замера</span><span class="fi"><input type="time" id="q_t" value="${now}"></span><small>сутки ${dShort(P().day)}</small></label><label class="fld"><span class="fl">Вазопрессоры при измерении АД</span><span class="fi"><input type="text" id="q_vp" value="${esc(vasoNow())}" data-init="${esc(vasoNow())}" placeholder="без вазопрессоров"></span></label></div></div>`;
    h+=setBar();
    const recent=[...new Set(rec.map(k=>k==='sbp'?'bp':k))].filter(k=>QG.some(g=>g[1].includes(k))||Object.hasOwn(quickVent,k)).slice(0,6);
    if(recent.length)h+='<div class="chips mini">Недавние '+recent.map(k=>`<button class="chip" data-a="qRecentGo" data-key="${k}">${esc(qLab(k))}</button>`).join('')+'</div>';
    h += [...QG,['Параметры ИВЛ',Object.keys(quickVent)]].map(([g, ks], i) => `<details class="more qg" ${i === 0 ? 'open' : ''}><summary>${g}</summary><div class="qlist">${ks.map(qRow).join('')}</div></details>`).join('');
    h += `<div class="qsave"><button type="button" class="btn" data-a="qSave">Сохранить замер</button><span class="mini" id="qcnt">заполнено: 0</span></div>`;
    h += `<p class="mini">Заполните только то, что измерено. Среднее АД, если монитор его не показывает, считается само из сист./диаст. Enter — следующее поле. АД: после трёх цифр курсор сам переходит к диастолическому; можно ввести и «120/70» одной строкой. Значения сразу попадают во все расчёты и в «Динамику».</p>`;
    return h;
  }
});
function qCount() { const n2 = [...document.querySelectorAll('[data-q]')].filter(el => el.value.trim()).length; const c = $('#qcnt'); if (c) c.textContent = 'заполнено: ' + n2; }
A.qSave = () => {
  const t = $('#q_t').value || ''; const ve = $('#q_vp'); let vp = ve.value.trim();
  if (vp === ve.dataset.init && t) vp = vasoStr(infDoses(t)); vp = vp || 'без вазопрессоров';
  const got = []; const bad = []; const todo = [];
  document.querySelectorAll('[data-q]').forEach(el => {
    const k = el.dataset.q; if (!validNumber(el)) { bad.push(qLab(k)); return; } const v = k === 'fio2' ? fio2Percent(parse(el.value)) : parse(el.value); if (!isN(v)) return;
    const r = QR[k]; if(Object.hasOwn(quickVent,k)&&v<0){bad.push(qLab(k));return;} if (r && (v < r[0] || v > r[1])) bad.push(`${qLab(k)} ${el.value}`); else todo.push([k, v]);
  });
  const vent=todo.some(([k])=>Object.hasOwn(quickVent,k));
  if(vent && vjSorted().some(e=>e.d===P().day&&e.t>=t))return toast('Для более ранних или повторных настроек используйте журнал ИВЛ');
  if(vent&&!t)return toast('Укажите время замера ИВЛ');
  if (bad.length) { toast('Проверьте: ' + bad.join(', ')); return; }
  if (todo.some(([k,v])=>k==='uoh' && (!t || v<0 || D().uoh?.some(x=>x.t===t)))) {
    toast('Проверьте время и объём диуреза. Повторный час исправьте в гидробалансе.'); return;
  }
  if(vent&&!window.confirm('Обновить настройки ИВЛ и добавить запись в журнал? Для незаполненных параметров будут использованы текущие настройки.'))return;
  if (!todo.length) { toast('Ничего не введено'); return; }
  for (const [k, v] of todo) {
    if (k === 'uoh') { captureUrineContext(D()); (D().uoh ||= []).push({ t, ml: v }); D().uoh.sort((a, b) => (a.t || '') < (b.t || '') ? -1 : 1); }
    else if(Object.hasOwn(quickVent,k))D().f[k]=v;
    else recordObs(k, v, t, D(), vp);
    got.push(k);
  }
  if(vent)(P().vent||=[]).push({id:uid(),d:P().day,t,...vjSnapshot(t),vp});
  S.set.qRecent = [...new Set([...got, ...(S.set.qRecent || [])])].slice(0, 10);
  save(); render(); toast(`Замер ${t}: сохранено ${got.length}`);
};
// поиск по началу слов: «лакт» найдёт «Лактат», но не «Профилактика»
const qTok = s => s.normalize('NFKC').toLowerCase().replace(/ё/g, 'е').split(/[^a-zа-я0-9₀-₉⁺⁻²]+/i).filter(Boolean);
const qHit = (hay, words) => { const t = qTok(hay); return words.every(w => t.some(x => x.startsWith(w))); };
const qWords = q => qTok(q);
// поиск: разделы и поля
let QIDX = null;
function qIndex() {
  if (QIDX) return QIDX;
  // Некоторые формы при первом открытии создают пустые записи. Индексируем учебную карту.
  const real = S, demo = newPatient(1), idx = {};
  try {
    S = {pts:{[demo.id]:demo},cur:demo.id,set:{}};
    for (const m of MODS) {
      if (!m.g) continue;
      for (const x of m.view().matchAll(/data-k="([^"]+)"/g)) (idx[x[1]] ||= new Set()).add(m.id);
    }
    QIDX = idx;
  } finally { S = real; }
  return QIDX;
}
function qSearch(q) {
  return q.trim().length < 2 ? '' : findList(findMatches(q).filter(x=>x.id!=='quick').slice(0,8));
}
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'qs') {
    $('#setNote').textContent='';
    document.querySelectorAll('#setBar button').forEach(b=>b.classList.remove('on'));
    const q = el.value; const words = qWords(q); let n2 = 0;
    document.querySelectorAll('.qrow').forEach(r => { const ok = !words.length || qHit(r.dataset.s, words)||[...r.querySelectorAll('[data-q]')].some(x=>x.value.trim()); r.hidden = !ok; if (ok) n2++; });
    document.querySelectorAll('.qg').forEach(g => { const any = [...g.querySelectorAll('.qrow')].some(r => !r.hidden); g.hidden = !any; if (words.length && any && g.tagName === 'DETAILS') g.open = true; });
    const matches = qSearch(q);
    $('#qres').innerHTML = matches + (words.length && !n2 && !matches ? '<p class="mini">Ничего не найдено.</p>' : '');
    return;
  }
  if (el.dataset && el.dataset.q) {
    if (el.dataset.q === 'sbp') { const m = el.value.match(/^\s*(\d{2,3})\s*[\/\s.,-]\s*(\d{2,3})\s*$/); const dEl = document.querySelector('[data-q="dbp"]'); if (m) { el.value = m[1]; dEl.value = m[2]; dEl.focus(); } else if (/^\d{3}$/.test(el.value.trim())) dEl.focus(); }
    if (el.dataset.q === 'dbp' && /^[\s\/.,-]/.test(el.value)) el.value = el.value.replace(/^[\s\/.,-]+/, '');
    const k = el.dataset.q, v = k === 'fio2' ? fio2Percent(parse(el.value)) : parse(el.value), r = QR[k]; el.classList.toggle('bad', !!(r && isN(v) && (v < r[0] || v > r[1])));
    if (k === 'sbp' || k === 'dbp') { const m = C.mapCalc(parse(document.querySelector('[data-q="sbp"]').value), parse(document.querySelector('[data-q="dbp"]').value)); const me = document.querySelector('[data-q="map"]'); if (me) { me.placeholder = isN(m) ? fmt(m) + ' — расчёт' : ''; } }
    qCount();
  }
});
document.addEventListener('keydown', e => {
  const el = e.target; if (e.key !== 'Enter' || !el.dataset || !el.dataset.q) return;
  e.preventDefault(); const all = [...document.querySelectorAll('[data-q]')].filter(x => x.offsetParent); const i = all.indexOf(el);
  if (i >= 0 && i < all.length - 1) all[i + 1].focus(); else A.qSave();
});
A.qGo = x => { S.set.qFocus = x.dataset.k2; save(); location.hash = '#quick'; };
// фокус на нужное поле после перехода из поиска
const _qRender = render;
render = function (keep) { _qRender(keep); if (view === 'quick' && S.set.qFocus) { const k = S.set.qFocus === 'bp' ? 'sbp' : S.set.qFocus; delete S.set.qFocus; save(); setTimeout(() => { const el = document.querySelector(`[data-q="${k}"]`); if (el) { const d = el.closest('details'); if (d) d.open = true; el.scrollIntoView({ block: 'center' }); el.focus(); } }, 50); } };
