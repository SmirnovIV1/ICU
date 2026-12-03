/* Ядро: хранение, поля, отрисовка, маршрутизация */
const APP_VER = '1.29';
const LS = 'icuref1';
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isN = C.isN;
const fmt = (x, d = 0) => isN(x) ? x.toLocaleString('ru-RU', { maximumFractionDigits: d, minimumFractionDigits: 0 }) : '—';
const sgn = (x, d = 0) => isN(x) ? (x > 0 ? '+' : x < 0 ? '−' : '') + fmt(Math.abs(x), d) : '—';
const today = () => { const t = new Date(); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
const dAdd = (iso, n) => { const t = new Date(iso + 'T12:00:00'); t.setDate(t.getDate() + n); return t.toISOString().slice(0, 10); };
const dDiff = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
const dRu = iso => iso ? iso.slice(8, 10) + '.' + iso.slice(5, 7) + '.' + iso.slice(0, 4) : '';
const dShort = iso => iso ? iso.slice(8, 10) + '.' + iso.slice(5, 7) : '';
const uid = () => Math.random().toString(36).slice(2, 9);

/* ---------- состояние ---------- */
let S;
function newPatient(n) {
  const id = uid();
  return { id, events: [], hand: {}, name: 'Пациент ' + n, bed: '', hist: '', sex: 'm', age: null, height: null, weight: null, admit: today(), dx: '', crBase: null, apttN: null, flags: {}, day: today(), days: {}, lines: [] };
}
function load() {
  try { const s = JSON.parse(localStorage.getItem(LS)); if (s && s.pts) return s; } catch (e) { }
  return null;
}
function boot() {
  S = load() || { pts: {}, cur: null, set: {} };
  if (typeof applyDept === 'function') applyDept();
  if (!S.cur || !S.pts[S.cur]) {
    const ids = Object.keys(S.pts);
    if (ids.length) S.cur = ids[0]; else { const p = newPatient(1); S.pts[p.id] = p; S.cur = p.id; }
  }
}
let saveT;
function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) { } }, 250); }
const P = () => S.pts[S.cur];
const dayObj = (p, iso) => (p.days[iso] ||= { f: {}, bal: { in: [], out: [] }, inf: [] });
const D = () => dayObj(P(), P().day);
const prevDay = () => { const p = P(); const k = dAdd(p.day, -1); return p.days[k] || null; };

/* ---------- поля ---------- */
// lvl p — поле пациента (общее для всех дней), иначе — поле текущих суток
const F = {
  name: { l: 'Пациент (ФИО / инициалы)', p: 1, t: 'text' }, bed: { l: 'Койка', p: 1, t: 'text' }, hist: { l: '№ истории', p: 1, t: 'text' },
  dx: { l: 'Диагноз', p: 1, t: 'text' }, admit: { l: 'Дата поступления', p: 1, t: 'date' },
  sex: { l: 'Пол', p: 1 }, age: { l: 'Возраст', u: 'лет', p: 1 }, height: { l: 'Рост', u: 'см', p: 1 }, weight: { l: 'Масса', u: 'кг', p: 1 },
  crBase: { l: 'Исходный креатинин', u: 'мкмоль/л', p: 1 }, apttN: { l: 'АЧТВ — верхняя граница нормы', u: 'с', p: 1, ph: '35' },
  // лаборатория
  cr: { l: 'Креатинин', u: 'мкмоль/л' }, cys: { l: 'Цистатин C', u: 'мг/л' }, ucr: { l: 'Креатинин мочи', u: 'ммоль/л' }, uvol: { l: 'Объём собранной мочи', u: 'мл' }, uhrs: { l: 'Время сбора', u: 'ч', ph: '24' }, crp: { l: 'С-реактивный белок', u: 'мг/л' }, pct: { l: 'Прокальцитонин', u: 'нг/мл' }, cr48: { l: 'Креатинин 48 ч назад', u: 'мкмоль/л' }, urea: { l: 'Мочевина', u: 'ммоль/л' },
  k: { l: 'K⁺', u: 'ммоль/л' }, na: { l: 'Na⁺', u: 'ммоль/л' }, cl: { l: 'Cl⁻', u: 'ммоль/л' }, ca: { l: 'Ca общий', u: 'ммоль/л' },
  cai: { l: 'Ca²⁺ ионизированный', u: 'ммоль/л' }, alb: { l: 'Альбумин', u: 'г/л' }, mg: { l: 'Mg²⁺', u: 'ммоль/л' }, glu: { l: 'Глюкоза', u: 'ммоль/л' }, ket: { l: 'β-гидроксибутират (кетоны крови)', u: 'ммоль/л' },
  hb: { l: 'Гемоглобин', u: 'г/л' }, hct: { l: 'Гематокрит', u: '%' }, plt: { l: 'Тромбоциты', u: '×10⁹/л' }, wbc: { l: 'Лейкоциты', u: '×10⁹/л' },
  inr: { l: 'МНО', u: '' }, pti: { l: 'ПТИ', u: '%' }, aptt: { l: 'АЧТВ', u: 'с' }, fib: { l: 'Фибриноген', u: 'г/л' }, bili: { l: 'Билирубин общий', u: 'мкмоль/л' },
  ph: { l: 'pH', u: '' }, pao2: { l: 'PaO₂', u: 'мм рт. ст.' }, paco2: { l: 'PaCO₂', u: 'мм рт. ст.' }, hco3: { l: 'HCO₃⁻', u: 'ммоль/л' }, be: { l: 'BE', u: 'ммоль/л' },
  lac: { l: 'Лактат', u: 'ммоль/л' }, fio2: { l: 'FiO₂', u: '%' }, spo2: { l: 'SpO₂', u: '%' }, sao2: { l: 'SaO₂', u: '%' }, scvo2: { l: 'ScvO₂ / SvO₂', u: '%' },
  pvco2: { l: 'PvCO₂ (центр. вена)', u: 'мм рт. ст.' }, pvo2: { l: 'PvO₂', u: 'мм рт. ст.' },
  // витальные
  sbp: { l: 'АД сист.', u: 'мм рт. ст.' }, dbp: { l: 'АД диаст.', u: 'мм рт. ст.' }, map: { l: 'САД (среднее)', u: 'мм рт. ст.' }, hr: { l: 'ЧСС', u: '/мин' }, rr: { l: 'ЧД', u: '/мин' },
  t: { l: 'Температура (макс.)', u: '°C' }, icp: { l: 'ВЧД', u: 'мм рт. ст.' }, cvp: { l: 'ЦВД', u: '' }, uo24: { l: 'Диурез за сутки', u: 'мл' },
};

// числа по-русски: запятая → точка
const parse = v => { if (v === '' || v == null) return null; const n = parseFloat(String(v).replace(',', '.').replace(/\s/g, '')); return isFinite(n) ? n : null; };
const isP = k => (F[k] && F[k].p) || k.startsWith('fl_') || k.startsWith('pp_');
function get(k) { return isP(k) ? P()[k] : D().f[k]; }
function set(k, v) { if (isP(k)) P()[k] = v; else if (TRACK.has(k)) recordObs(k, v); else D().f[k] = v; save(); }
/* ---------- замеры по времени: у отслеживаемых показателей хранится история за сутки ---------- */
const TRACK = new Set(['sbp', 'dbp', 'map', 'hr', 'rr', 't', 'cvp', 'icp', 'spo2', 'fio2', 'pao2', 'paco2', 'ph', 'hco3', 'be', 'lac', 'sao2', 'scvo2', 'pvco2', 'hb', 'hct', 'plt', 'wbc', 'crp', 'pct', 'inr', 'pti', 'aptt', 'fib', 'cr', 'urea', 'bili', 'alb', 'glu', 'ket', 'na', 'k', 'cl', 'ca', 'cai', 'mg', 'cys']);
const BPK = new Set(['sbp', 'dbp', 'map']);
const hhmm = (d = new Date()) => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
const tSort = (a, b) => (a.t || '') < (b.t || '') ? -1 : (a.t || '') > (b.t || '') ? 1 : (a.ts || 0) - (b.ts || 0);
// снимок вазопрессоров на момент измерения давления
function vasoNow() { return vasoStr(typeof infDoses === 'function' ? infDoses() : {}); }
function vasoStr(d) {
  const parts = [];
  if (d.ne) parts.push('НА ' + fmt(d.ne, 2)); if (d.epi) parts.push('А ' + fmt(d.epi, 2)); if (d.dopa) parts.push('ДА ' + fmt(d.dopa, 1)); if (d.phe) parts.push('ФЭ ' + fmt(d.phe, 2)); if (d.vasoUmin) parts.push('ВП ' + fmt(d.vasoUmin, 3) + ' ЕД/мин');
  const ino = []; if (d.dobu) ino.push('добутамин ' + fmt(d.dobu, 1)); if (d.levo) ino.push('левосимендан ' + fmt(d.levo, 2)); if (d.mil) ino.push('милринон ' + fmt(d.mil, 2));
  if (!parts.length && !ino.length) return '';
  return (parts.length ? 'на фоне ' + parts.join(' + ') + ' мкг/кг/мин' : '') + (ino.length ? (parts.length ? '; ' : 'на фоне ') + ino.join(', ') : '');
}
const vasoTag = () => { const v = vasoNow(); return v ? `<span class="vp on">${v}</span>` : `<span class="vp">без вазопрессоров (по текущим инфузиям)</span>`; };
function hist(k, d = D()) { const a = (d.h && d.h[k]) || []; if (a.length) return a.slice().sort(tSort); return isN(d.f[k]) ? [{ t: '', v: d.f[k], legacy: 1 }] : []; }
function syncF(d, k) { const a = hist(k, d).filter(x => !x.legacy); if (!a.length) { if (d.h && d.h[k]) delete d.f[k]; return; } d.f[k] = a[a.length - 1].v; }
function recordObs(k, v, t, d = D(), vp) {
  const H = (d.h ||= {}); const arr = (H[k] ||= []);
  if (!arr.length && isN(d.f[k]) && t === undefined) arr.push({ t: '', v: d.f[k], ts: 0 }); // старое значение без времени
  const now = Date.now();
  if (t === undefined) {
    const last = arr.reduce((a, b) => (b.ts || 0) > ((a && a.ts) || 0) ? b : a, null);
    if (last && last.ts && now - last.ts < 15 * 60e3) { if (v === null) arr.splice(arr.indexOf(last), 1); else { last.v = v; last.ts = now; if (BPK.has(k)) last.vp = vasoNow(); } }
    else if (v !== null) arr.push({ t: P().day === today() ? hhmm() : '', v, ts: now, ...(BPK.has(k) ? { vp: vasoNow() } : {}) });
  } else if (v !== null) arr.push({ t, v, ts: now, ...(BPK.has(k) ? { vp: vp ?? vasoNow() } : {}) });
  if (!arr.length) { delete H[k]; delete d.f[k]; } else syncF(d, k);
}
// худшее значение за сутки (по всем замерам)
function worst(k, dir) { const a = hist(k).map(x => x.v).filter(isN); if (!a.length) return null; return dir === 'min' ? Math.min(...a) : Math.max(...a); }
const n = k => { const v = get(k); return isN(v) ? v : null; };
const on = k => !!get(k) || (k === 'rrt' && get('rrt') !== false && isN(get('cr_qb'))); // ЗПТ считается включённой, если введены параметры процедуры

// производные, используемые многими модулями
// САД: измеренное, а если АД сист./диаст. измерено позже (или САД не вводили) — расчётное
function mapNow() {
  const lt = k => { const h = hist(k); const l = h[h.length - 1]; return l ? (l.t || '') : null; };
  const c = C.mapCalc(n('sbp'), n('dbp')); const m = n('map');
  if (!isN(m)) return c; if (!isN(c)) return m;
  return (lt('sbp') || '') > (lt('map') || '') ? c : m;
}
// автоматические значения для полей, которые можно вычислить из уже введённого
const AUTO = {
  map: () => { const c = C.mapCalc(n('sbp'), n('dbp')); return isN(c) ? [c, `расчёт из АД ${fmt(n('sbp'))}/${fmt(n('dbp'))}`] : null; },
  uo24: () => { const b = balSum(D()); return b.uo > 0 ? [b.uo, 'из гидробаланса'] : null; },
  crBase: () => { const v = crBaseAuto(); return v ? [v.v, `минимальный за 7 сут (${dShort(v.d)})`] : null; },
  cr48: () => { const v = cr48Auto(); return v ? [v.v, `за ${dShort(v.d)}`] : null; },
  v_rrs: () => spontMode() && isN(n('v_rr')) ? [n('v_rr'), 'режим спонтанный — ЧД аппарата'] : null,
  v_vts: () => spontMode() && isN(n('v_vt')) ? [n('v_vt'), 'режим спонтанный — ДО аппарата'] : null,
};
const auto = k => { if (!AUTO[k]) return null; try { const r = AUTO[k](); return r && isN(r[0]) ? r : null; } catch (e) { return null; } };
const na = k => n(k) ?? (auto(k) ? auto(k)[0] : null); // значение или автоматическое
function spontMode() { const m = get('v_mode') || ''; return /PSV|CPAP|спонтанн|НИВЛ/.test(m); }
function crBaseAuto() { const p = P(); let best = null; for (let i = 1; i <= 7; i++) { const iso = dAdd(p.day, -i); const d = p.days[iso]; if (!d) continue; for (const x of hist('cr', d)) if (isN(x.v) && (!best || x.v < best.v)) best = { v: x.v, d: iso }; } return best; }
function cr48Auto() { const p = P(); for (const i of [2, 3]) { const iso = dAdd(p.day, -i); const d = p.days[iso]; if (!d) continue; const h = hist('cr', d); if (h.length) return { v: h[h.length - 1].v, d: iso }; } return null; }
function uo24() { const v = n('uo24'); if (v !== null) return v; const b = balSum(D()); return b.uo > 0 ? b.uo : null; }
function fio2f() { const v = n('fio2'); return v === null ? null : v > 1 ? v / 100 : v; }
function crcl() { const p = P(); const w = C.cgWeight(p.weight, p.height, p.sex); return C.cockcroft(p.age, w.w, n('cr'), p.sex); }

/* ---------- элементы формы ---------- */
const lab = k => (F[k] && F[k].l) || k;
function num(k, o = {}) {
  const f = F[k] || {}; const v = get(k); const u = o.u ?? f.u ?? '';
  let extra = '';
  if (TRACK.has(k) && !(F[k] && F[k].p)) { const hs = hist(k).filter(x => !x.legacy); if (hs.length > 1 || (hs.length === 1 && hs[0].t)) extra += `<small class="obsn">${hs.length > 1 ? `замеров: ${hs.length} · ` : ''}${hs[hs.length - 1].t ? 'последний ' + hs[hs.length - 1].t : ''} <a href="#dyn">все</a></small>`; }
  if (BPK.has(k)) extra += `<small>${vasoTag()}</small>`;
  const au = !isN(v) ? auto(k) : null; if (au) extra += `<small class="auto">авто: ${au[1]}</small>`;
  return `<label class="fld${o.w ? ' w' : ''}${au ? ' hasauto' : ''}"><span class="fl">${o.l || f.l || k}</span><span class="fi"><input type="text" inputmode="decimal" autocomplete="off" data-k="${k}" value="${isN(v) ? String(v).replace('.', ',') : ''}" placeholder="${au ? fmt(au[0], Math.abs(au[0]) < 10 ? 1 : 0) : o.ph || f.ph || ''}">${u ? `<em>${u}</em>` : ''}</span>${o.h ? `<small>${o.h}</small>` : ''}${extra}</label>`;
}
function txt(k, o = {}) {
  const f = F[k] || {}; const v = get(k);
  return `<label class="fld${o.w ? ' w' : ''}"><span class="fl">${o.l || f.l}</span><span class="fi"><input type="${f.t === 'date' ? 'date' : 'text'}" data-k="${k}" data-t="s" value="${esc(v || '')}" placeholder="${o.ph || ''}"></span></label>`;
}
function seg(k, opts, o = {}) {
  const v = get(k) ?? o.def;
  return `<div class="fld${o.w ? ' w' : ''}">${o.l ? `<span class="fl">${o.l}</span>` : ''}<div class="seg" role="radiogroup">${opts.map(([val, t]) => `<button type="button" role="radio" aria-checked="${String(v) === String(val)}" data-seg="${k}" data-v="${esc(val)}">${t}</button>`).join('')}</div>${o.h ? `<small>${o.h}</small>` : ''}</div>`;
}
function tog(k, l, h = '') {
  if (k.startsWith('fl_') && !on(k) && flAuto(k.slice(3))) return `<label class="tog"><input type="checkbox" checked disabled><span class="tg"></span><span class="tl"><span>${l}<span class="auto">авто — из событий</span></span>${h ? `<small>${h}</small>` : ''}</span></label>`;
  return `<label class="tog"><input type="checkbox" data-k="${k}" data-t="b" ${on(k) ? 'checked' : ''}><span class="tg"></span><span class="tl"><span>${l}</span>${h ? `<small>${h}</small>` : ''}</span></label>`;
}
function sel(k, opts, o = {}) {
  const v = get(k) ?? o.def;
  return `<label class="fld${o.w ? ' w' : ''}"><span class="fl">${o.l}</span><span class="fi"><select data-k="${k}" data-t="s">${opts.map(([val, t]) => `<option value="${esc(val)}" ${String(v) === String(val) ? 'selected' : ''}>${t}</option>`).join('')}</select></span></label>`;
}
const grid = (...a) => `<div class="grid">${a.join('')}</div>`;
const sec = (t, body, o = {}) => `<section class="card${o.cls ? ' ' + o.cls : ''}">${t ? `<h3>${t}</h3>` : ''}${body}</section>`;
const det = (t, body, open) => `<details class="more"${open ? ' open' : ''}><summary>${t}</summary><div>${body}</div></details>`;

/* ---------- элементы результатов ---------- */
function res(l, v, u = '', note = '', tone = '') {
  return `<div class="res ${tone}"><span class="rl">${l}</span><span class="rv">${v}${u ? `<em>${u}</em>` : ''}</span>${note ? `<span class="rn">${note}</span>` : ''}</div>`;
}
const big = (l, v, u, note, tone) => `<div class="big ${tone || ''}"><span class="rl">${l}</span><span class="rv">${v}${u ? `<em>${u}</em>` : ''}</span>${note ? `<span class="rn">${note}</span>` : ''}</div>`;
const call = (html, tone = 'info') => `<div class="call ${tone}">${html}</div>`;
const steps = arr => `<ol class="steps">${arr.filter(Boolean).map(s => `<li>${s}</li>`).join('')}</ol>`;
const need = ks => { const miss = ks.filter(k => { const v = get(k); return v === null || v === undefined || v === ''; }); return miss.length ? `<div class="need">Для расчёта нужно: ${miss.map(k => `<b>${lab(k)}</b>`).join(', ')}</div>` : ''; };
const src = s => `<p class="src">${s}</p>`;
/* ---------- основание: российские КР или нет ---------- */
const RU = {
  sepsis: 'КР «Сепсис (у взрослых)», Минздрав России, 2024 (ID 898_1)',
  hyp: 'КР ФАР «Гиповолемический шок у взрослых», 2024',
  nut: 'КР ФАР «Метаболический мониторинг и нутритивная поддержка при проведении длительной ИВЛ», 2022',
  nutPer: 'МР ФАР «Периоперационная нутритивная поддержка», 2026',
  vte: 'КР «Тромбоз глубоких вен конечностей», Минздрав России, 2025 (ID 960_1)',
  sup: 'МР ФАР «Профилактика стресс-язв верхних отделов ЖКТ», 2026',
  cvc: 'ФКР НАСКИ «Профилактика катетер-ассоциированных инфекций кровотока и уход за ЦВК», 2017',
  inf: 'КР ФАР «Периоперационная инфузионная терапия у взрослых», 2021',
  aki: 'КР «Острое повреждение почек (ОПП)», Ассоциация нефрологов, 2020',
  ckd: 'КР «Хроническая болезнь почек (ХБП)», Минздрав России, 2024 (ID 469)',
  sed: 'МР ФАР «Седация пациентов в отделениях анестезиологии, реанимации и интенсивной терапии», 2023',
  tbi: 'КР «Очаговая травма головного мозга», Ассоциация нейрохирургов России, 2025 (ID 732_2)',
  pph: 'КР «Послеродовое кровотечение», РОАГ, ААР, АААР, МКП, 2025 (ID 119_3) — сверено по полному тексту',
  cs: 'КР ФАР «Кардиогенный шок», Вестник интенсивной терапии, 2025, № 1',
  limb: 'КР «Острая ишемия конечностей», РОАСХ при участии АССХ, АФР, РОХ, РНОИ, 2025 (одобрено НПС Минздрава 13.11.2025)',
  del: 'Проект пересмотра КР «Делирий, не обусловленный алкоголем и другими психоактивными веществами, у лиц пожилого и старческого возраста» (РОП, РАГГ; рубрикатор КР Минздрава, раздел проектов). Действующая версия — КР 2022, ID 742',
  dic: 'МР ФАР «Диагностика и интенсивная терапия синдрома ДВС при массивной кровопотере в акушерстве», 2022 (Анестезиология и реаниматология, 2022, № 2)',
  farRen: 'МР ФАР «Периоперационное ведение пациентов с почечной недостаточностью», 2021 (Анестезиология и реаниматология, 2021, № 5)',
  mdr24: 'МР «Диагностика и антимикробная терапия инфекций, вызванных полирезистентными микроорганизмами» (обновление 2024; Вестник анестезиологии и реаниматологии, 2025, т. 22, № 2)',
  mdr: 'МР «Диагностика и антимикробная терапия инфекций, вызванных полирезистентными штаммами микроорганизмов» (Ассоциация анестезиологов-реаниматологов, АКХиМ, МАКМАХ, Сепсис Форум), обновление 2022',
  dm: '«Алгоритмы специализированной медицинской помощи больным сахарным диабетом», 12-й выпуск, под ред. И.И. Дедова, М.В. Шестаковой, О.Ю. Сухаревой, 2025 (отражают ключевые позиции КР по СД, но не являются нормативным документом)',
  ards: 'КР «Острый респираторный дистресс-синдром (у взрослых пациентов)», пересмотр 2025',
};
const kr = k => `<span class="bdg ru" title="${esc(RU[k] || k)}">КР РФ</span>`;
const nokr = () => `<span class="bdg no">нет в КР РФ</span>`;
const mr = () => `<span class="bdg ra" title="${esc(RU.mdr)}">МР РФ</span>`;
const alg = () => `<span class="bdg ra" title="${esc(RU.dm)}">Алгоритмы СД</span>`;
// rows: [true|false, 'что', 'источник' (ключ RU или текст)]
function basis(rows) {
  return `<section class="card basis"><h3>Основание</h3><div class="bas">${rows.map(([r, what, from]) => `<div class="br"><span class="bdg ${r === 'a' || r === 'm' || r === 'g' || r === 'p' || r === 'i' ? 'ra' : r ? 'ru' : 'no'}">${r === 'd' ? 'КР РФ (проект)' : r === 'a' ? 'Алгоритмы СД' : r === 'm' ? 'МР РФ' : r === 'g' ? 'ГОСТ Р' : r === 'p' ? 'Приказ МЗ' : r === 'i' ? 'Инструкция' : r ? 'КР РФ' : 'нет в КР РФ'}</span><div><b>${what}</b><small>${RU[from] || from}</small></div></div>`).join('')}</div></section>`;
}

/* ---------- сопутствующие (общие для всех суток; подставляются в шкалы и подсказки) ---------- */
const COMORB = [
  ['Сердце и сосуды', [['cad', 'ИБС / стенокардия / ПИКС'], ['acs', 'Острый коронарный синдром сейчас'], ['chf', 'Хроническая сердечная недостаточность'], ['nyha4', 'ХСН IV ФК (NYHA)'], ['af', 'Фибрилляция предсердий'], ['htn', 'Артериальная гипертензия'], ['valve', 'Порок / протез клапана'], ['vte', 'ВТЭО в анамнезе'], ['varix', 'Варикозная болезнь'], ['thromboph', 'Тромбофилия (в т. ч. АФС)']]],
  ['Лёгкие', [['copd', 'ХОБЛ'], ['copd_sev', 'Тяжёлая ХОБЛ / хроническая ДН, кислород на дому'], ['asthma', 'Бронхиальная астма'], ['pneum', 'Пневмония (< 1 мес)']]],
  ['Почки', [['ckd', 'Хроническая болезнь почек'], ['dial', 'Программный диализ']]],
  ['Печень и ЖКТ', [['liver', 'Хроническое заболевание печени / цирроз'], ['portal', 'Портальная гипертензия'], ['aliver', 'Острая печёночная недостаточность'], ['gib', 'Язвенное кровотечение за последние 12 мес'], ['pud', 'Язвенная болезнь в анамнезе'], ['ibd', 'Воспалительные заболевания кишечника']]],
  ['Эндокринные и обмен', [['dm1', 'Сахарный диабет 1 типа'], ['dm2', 'Сахарный диабет 2 типа'], ['dan', 'Диабетическая автономная нейропатия'], ['cachexia', 'Истощение / кахексия'], ['alcohol', 'Хронический алкоголизм']]],
  ['Нервная система', [['neuro', 'Острое повреждение мозга (ЧМТ, ОНМК, САК, ВЧК)'], ['stroke', 'Инсульт (< 1 мес)'], ['sci', 'Травма спинного мозга'], ['epi', 'Эпилепсия'], ['dement', 'Деменция']]],
  ['Онкология и иммунитет', [['cancer', 'Активное злокачественное новообразование'], ['chemo', 'Химио- / лучевая терапия'], ['immuno', 'Иммуносупрессия'], ['hiv', 'ВИЧ-инфекция'], ['tx', 'Трансплантация органа']]],
  ['Кровь', [['chran', 'Хроническая анемия'], ['coagchr', 'Хроническая коагулопатия / тромбоцитопения']]],
  ['Операции, травма, инфекция', [['surg', 'Операция или травма < 1 мес'], ['majsurg', 'Большая открытая операция > 45 мин'], ['card_s', 'Кардиохирургия'], ['arthro', 'Эндопротезирование крупного сустава'], ['fract', 'Перелом таза, бедра, голени'], ['trauma', 'Политравма'], ['burn', 'Ожоги ≥ 35% поверхности тела'], ['sepsis', 'Сепсис']]],
  ['Препараты', [['ac', 'Антикоагулянты'], ['ap', 'Антиагреганты / НПВС'], ['steroid', 'Глюкокортикоиды (> 250 мг гидрокортизона/сут)'], ['metf', 'Метформин (до поступления)'], ['sglt2', 'иНГЛТ-2 — глифлозины (до поступления)'], ['ins80', 'Инсулин > 80 ЕД/сут до болезни'], ['hrt', 'Оральные контрацептивы / ЗГТ']]],
  ['Прочее', [['preg', 'Беременность / послеродовый период'], ['bed', 'Постельный режим > 72 ч'], ['mv48', 'ИВЛ > 48 ч'], ['ecls', 'Экстракорпоральная поддержка (ЭКМО и др.)']]],
];
const COMORB_T = Object.fromEntries(COMORB.flatMap(g => g[1]));
const FL_AUTO = {
  mv48: () => { const ev = (P().events || []).filter(e => e.cat === 'mv' || e.cat === 'mvoff').sort((a, b) => a.d < b.d ? -1 : 1); const last = ev[ev.length - 1]; return !!last && last.cat === 'mv' && dDiff(last.d, P().day) >= 2; },
  surg: () => (P().events || []).some(e => e.cat === 'surg' && dDiff(e.d, P().day) >= 0 && dDiff(e.d, P().day) <= 30),
};
const flAuto = k => !!(FL_AUTO[k] && FL_AUTO[k]());
const fl = k => on('fl_' + k) || flAuto(k);
const bmiNow = () => C.bmi(P().weight, P().height);
const activeLine = (...ty) => P().lines.some(l => !l.out && ty.includes(l.ty));
const chronicCount = () => ['cad', 'chf', 'af', 'htn', 'valve', 'copd', 'asthma', 'ckd', 'dial', 'liver', 'dm1', 'dm2', 'cancer', 'hiv', 'dement', 'epi', 'ibd', 'thromboph', 'chran', 'alcohol'].filter(fl).length;

/* ---------- модули ---------- */
const MODS = [], MI = {};
function reg(m) { MODS.push(m); MI[m.id] = m; }
const GROUPS = ['Пациент', 'Шкалы', 'Питание', 'Инфузия и баланс', 'Электролиты и КОС', 'Диабет и глюкоза', 'Кровь', 'Гемодинамика', 'Профилактика', 'Антибиотики', 'Катетеры и карта'];
const A = {}; // действия по data-a

/* ---------- баланс (нужен ядру) ---------- */
const BAL_IN = [['inf', 'Инфузия'], ['drug', 'Препараты в разведении'], ['en', 'Энтерально в зонд'], ['po', 'Per os'], ['pn', 'Парентеральное питание'], ['blood', 'Кровь и компоненты'], ['oth', 'Другое']];
const BAL_OUT = [['uo', 'Диурез'], ['drain', 'Дренажи'], ['stool', 'Стул'], ['vom', 'Рвота / сброс по зонду'], ['uf', 'Ультрафильтрация'], ['bl', 'Кровопотеря'], ['oth', 'Другое']];
function balSum(d) {
  const r = { in: 0, out: 0, uo: 0, inf: 0, insens: 0, cat: {} };
  if (!d) return r;
  for (const x of d.bal.in) { const v = isN(x.ml) ? x.ml : 0; r.in += v; r.cat['in_' + x.c] = (r.cat['in_' + x.c] || 0) + v; if (x.c === 'inf' || x.c === 'drug' || x.c === 'blood' || x.c === 'pn') r.inf += v; }
  for (const x of d.bal.out) { const v = isN(x.ml) ? x.ml : 0; r.out += v; r.cat['out_' + x.c] = (r.cat['out_' + x.c] || 0) + v; if (x.c === 'uo') r.uo += v; }
  if (d.uoh && d.uoh.length && !d.bal.out.some(x => x.c === 'uo')) { const u = d.uoh.reduce((a, x) => a + (isN(x.ml) ? x.ml : 0), 0); r.uo += u; r.out += u; r.cat.out_uo = (r.cat.out_uo || 0) + u; r.uoh = u; }
  if (d.f.insOn) { r.insens = insens(d); r.out += r.insens; }
  r.bal = r.in - r.out;
  return r;
}
// неощутимые потери: 0,5 мл/кг/ч + 10% на каждый °C выше 37 (упрощённо — 2,5 мл/кг/сут на °C)
function insens(d) {
  const w = P().weight; if (!isN(w)) return 0;
  const custom = d.f.insMl; if (isN(custom)) return custom;
  const t = d.f.t; const add = isN(t) && t > 37 ? (t - 37) * 2.5 * w : 0;
  return Math.round(w * 12 + add);
}

/* ---------- отрисовка ---------- */
let view = 'home';
function hdr() {
  const p = P(); const dn = dDiff(p.admit || p.day, p.day) + 1;
  const bits = [p.bed ? 'койка ' + esc(p.bed) : '', isN(p.weight) ? fmt(p.weight, 1) + ' кг' : '', isN(p.height) ? fmt(p.height) + ' см' : '', isN(p.age) ? p.age + ' лет' : ''].filter(Boolean).join(' · ');
  $('#pchip').innerHTML = `<b>${esc(p.name || 'Без имени')}</b><span>${bits || 'заполните данные пациента'}</span>`;
  $('#dlab').innerHTML = `<b>${dShort(p.day)}</b><span>${p.day === today() ? 'сутки ' + (dn > 0 ? dn : '—') : 'не сегодня'}</span>`;
  const ds = $('#dsel'); if (ds) ds.value = p.day;
  document.querySelectorAll('#nav a').forEach(a => a.setAttribute('aria-current', a.dataset.v === view || (a.dataset.v === 'home' && MI[view] && !['pt', 'bal', 'lines', 'card'].includes(view)) ? 'page' : 'false'));
}
function render(keepScroll) {
  const y = window.scrollY;
  const m = MI[view] || MI.home;
  const main = $('#main');
  main.innerHTML = (m.id === 'home' ? '' : `<div class="mh"><a href="#home" class="back" aria-label="К списку разделов">←</a><div><h2>${m.t}</h2>${m.d ? `<p>${m.d}</p>` : ''}</div></div>`) + (m.sum && m.id !== 'home' ? `<button type="button" class="sbar" id="sbar" data-a="toOut" hidden></button>` : '') + `<div class="mb">${m.view()}</div>`;
  const mb = $('.mb', main), o = mb && mb.querySelector(':scope > #out');
  if (o && o === mb.lastElementChild) { const l = document.createElement('div'); l.className = 'lcol'; while (mb.firstChild !== o) l.appendChild(mb.firstChild); mb.insertBefore(l, o); mb.classList.add('two'); }
  refreshOut();
  hdr();
  if (keepScroll) window.scrollTo(0, y); else window.scrollTo(0, 0);
}
function refreshOut() {
  const m = MI[view]; const o = $('#out');
  if (m && m.out && o) { try { o.innerHTML = m.out(); } catch (e) { o.innerHTML = call('Ошибка расчёта: ' + esc(e.message), 'bad'); console.error(e); } }
  const sb = $('#sbar'); if (sb && m.sum) { let t = ''; try { t = m.sum(); } catch (e) { } sb.textContent = t ? t + '  ↓' : ''; sb.hidden = !t; }
  hdr();
}
function go(v) { view = MI[v] ? v : 'home'; render(); }
window.addEventListener('hashchange', () => go(location.hash.slice(1) || 'home'));

/* ---------- события ---------- */
function setRow(el) {
  let path = el.dataset.row, root = D();
  if (path.startsWith('P:')) { root = P(); path = path.slice(2); }
  const ks = path.split('.'); let o = root;
  for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]];
  const last = ks[ks.length - 1];
  o[last] = el.type === 'checkbox' ? el.checked : el.dataset.t === 'n' ? parse(el.value) : el.value;
  save();
}
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset && el.dataset.row && el.dataset.t !== 'c') { setRow(el); refreshOut(); return; }
  const k = el.dataset && el.dataset.k; if (!k) return;
  if (el.dataset.t === 'b' || el.tagName === 'SELECT' || el.type === 'date') return;
  set(k, el.dataset.t === 's' ? el.value : parse(el.value));
  refreshOut();
});
document.addEventListener('change', e => {
  const el = e.target; const k = el.dataset && el.dataset.k;
  if (k) {
    if (el.dataset.t === 'b') set(k, el.checked);
    else if (el.tagName === 'SELECT' || el.type === 'date') set(k, el.value);
    else return;
    render(true); return;
  }
  if (el.dataset && el.dataset.row) { setRow(el); if (el.dataset.t === 'c' || el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'date' || el.type === 'datetime-local') render(true); }
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-seg],[data-a]'); if (!b) return;
  if (b.dataset.seg) { set(b.dataset.seg, b.dataset.v); render(true); return; }
  const f = A[b.dataset.a]; if (f) { if (b.type !== 'checkbox') e.preventDefault(); f(b); }
});

A.toOut = () => { const o = $('#out'); o && o.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
A.dayPrev = () => { P().day = dAdd(P().day, -1); save(); render(true); };
A.dayNext = () => { P().day = dAdd(P().day, 1); save(); render(true); };
A.dayToday = () => { P().day = today(); save(); render(true); };

/* ---------- всплывающее окно (вместо alert/confirm) ---------- */
function dlg(html, btns) {
  const d = $('#dlg'); d.innerHTML = `<div class="dbox" role="dialog" aria-modal="true">${html}<div class="dbtn">${btns.map((b, i) => `<button type="button" class="btn ${b.cls || ''}" data-i="${i}">${b.t}</button>`).join('')}</div></div>`;
  d.hidden = false;
  d.onclick = e => { const b = e.target.closest('[data-i]'); if (b) { d.hidden = true; const f = btns[+b.dataset.i].f; f && f(); } else if (e.target === d) d.hidden = true; };
}
function toast(t) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(el._t); el._t = setTimeout(() => el.hidden = true, 2600); }
