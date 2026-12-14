/* Ядро: хранение, поля, отрисовка, маршрутизация */
const APP_VER = '1.30-rc.8.4';
const LS = 'icuref1';
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isN = C.isN;
const fmt = (x, d = 0) => isN(x) ? x.toLocaleString('ru-RU', { maximumFractionDigits: d, minimumFractionDigits: 0 }) : '—';
const sgn = (x, d = 0) => isN(x) ? (x > 0 ? '+' : x < 0 ? '−' : '') + fmt(Math.abs(x), d) : '—';
const today = () => { const t = new Date(); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
const dAdd = (iso, n) => { const t = new Date(iso + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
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
let storageReadFailed = false;
let storedRaw = null;
let writeConflict = false;
let conflictDraftKey;
const DRAFT_PREFIX = LS + ':conflict:';
function load() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = storedRaw = localStorage.getItem(LS);
    if (raw == null || raw === '') return null;
    const s = JSON.parse(raw);
    if (s && s.pts && typeof s.pts === 'object' && !Array.isArray(s.pts) &&
        Object.values(s.pts).every(p => p && p.days && typeof p.days === 'object')) {
      s.set ||= {};
      return s;
    }
  } catch {}
  storageReadFailed = true;
  const banner = document.getElementById?.('saveProblem');
  if (banner) {
    banner.hidden = false;
    banner.innerHTML = '<b>Не удалось прочитать карты. Запись отключена, чтобы сохранить исходные данные.</b> Не вводите новые данные. Проверьте доступ к хранилищу и перезапустите приложение. <button class="btn sm" data-a="backup">Скачать текущие карты</button>';
  }
  return null;
}
function boot() {
  S = load() || { pts: {}, cur: null, set: {} };
  if (typeof applyDept === 'function') applyDept();
  ensureCurrentPatient(S);
}
function ensureCurrentPatient(state) {
  if (state.cur && Object.hasOwn(state.pts, state.cur)) return;
  const ids = Object.keys(state.pts);
  if (ids.length) state.cur = ids[0];
  else {
    const p = newPatient(1);
    state.pts[p.id] = p;
    state.cur = p.id;
  }
}
let saveT;
let dirty = false;
function makeConflictDraft() {
  const prior = JSON.parse(storedRaw || '{}').pts || {};
  const cards = Object.fromEntries(Object.entries(S.pts).filter(([id, p]) =>
    JSON.stringify(prior[id]) !== JSON.stringify(p)));
  // Intentionally not an importable patient backup; review and transfer manually.
  return { type: 'icu-conflict-draft', version: 1, at: new Date().toISOString(), cards };
}
function preserveConflictDraft() {
  try {
    const draft = makeConflictDraft();
    if (!Object.keys(draft.cards).length) return 'empty';
    conflictDraftKey ||= DRAFT_PREFIX + Date.now().toString(36) + '-' + uid();
    localStorage.setItem(conflictDraftKey, JSON.stringify(draft));
    return 'saved';
  } catch { return 'failed'; }
}
function showWriteConflict() {
  writeConflict = true;
  const result = preserveConflictDraft();
  const banner = document.getElementById('writeConflict');
  if (banner) {
    banner.hidden = false;
    const message = banner.querySelector('span');
    if (message) message.textContent = result === 'saved'
      ? 'Локальные правки сохранены отдельно в «Черновиках».'
      : result === 'empty' ? 'Изменений в картах для черновика нет.'
      : 'Не удалось сохранить черновик. Не закрывайте вкладку; скачайте черновик этой вкладки, прежде чем обновлять.';
    const reload = banner.querySelector('[data-a="conflictReload"]');
    if (reload) reload.disabled = result === 'failed';
  }
  return false;
}
function saveWarning() {
  const banner = document.getElementById('saveProblem');
  if (banner) banner.hidden = false;
  return false;
}
function commitState(makeNext) {
  const commit = () => {
    if (realCards || storageReadFailed) return false;
    try {
      // Read and write under the same lock in browsers that provide Web Locks.
      const raw = localStorage.getItem(LS);
      if (writeConflict || raw !== storedRaw) return showWriteConflict();
      const next = makeNext();
      if (!next) return false;
      if (JSON.stringify(next) !== raw) {
        const updated = { ...next, _rev: Date.now().toString(36) + '-' + uid() };
        const encoded = JSON.stringify(updated);
        localStorage.setItem(LS, encoded);
        storedRaw = encoded;
        S = updated;
      } else {
        S = next;
      }
      dirty = false;
      const banner = document.getElementById('saveProblem');
      if (banner) banner.hidden = true;
      return true;
    } catch { return saveWarning(); }
  };
  try {
    const locks = globalThis.navigator?.locks;
    return locks ? locks.request(LS + ':write', commit).catch(saveWarning) : Promise.resolve(commit());
  } catch { return Promise.resolve(saveWarning()); }
}
function flushSave() {
  clearTimeout(saveT);
  if (realCards || storageReadFailed || !dirty) return Promise.resolve(false);
  return commitState(() => dirty ? S : null);
}
function save() {
  if(realCards)return;
  dirty = true;
  clearTimeout(saveT);
  saveT = setTimeout(flushSave, 250);
}
function finishInput() {
  const el = document.activeElement;
  if (el?.matches('input, textarea')) el.blur();
  return flushSave();
}
window.addEventListener('pagehide', finishInput);
document.addEventListener('visibilitychange', () => { if (document.hidden) finishInput(); });
const P = () => S.pts[S.cur];
const dayObj = (p, iso) => (p.days[iso] ||= { f: {}, bal: { in: [], out: [] }, inf: [] });
const D = () => dayObj(P(), P().day);
const prevDay = () => { const p = P(); const k = dAdd(p.day, -1); return p.days[k] || null; };

/* ---------- поля ---------- */
// lvl p — поле пациента (общее для всех дней), иначе — поле текущих суток
const F = {
  name: { l: 'Пациент (ФИО / инициалы)', p: 1, t: 'text' }, bed: { l: 'Койка', p: 1, t: 'text' }, hist: { l: '№ истории', p: 1, t: 'text' },
  dx: { l: 'Диагноз', p: 1, t: 'text' }, admit: { l: 'Дата поступления в ОРИТ', p: 1, t: 'date' }, admitTime: { l: 'Время поступления в ОРИТ', p: 1, t: 'time' },
  sex: { l: 'Пол', p: 1 }, age: { l: 'Возраст', u: 'лет', p: 1 }, height: { l: 'Рост', u: 'см', p: 1 }, weight: { l: 'Масса', u: 'кг', p: 1 },
  mnApache:{p:1}, mnSofa:{p:1}, mnComorb:{p:1}, mnPre:{p:1},
  spCohort:{p:1}, spUo24:{p:1}, spPf24:{p:1}, spMv24:{p:1}, spChr24:{p:1},
  apGcs24:{p:1}, apArf:{p:1}, apAdm:{p:1}, apChronic:{p:1}, apChronicReviewed:{p:1},
  rf_startDate:{l:'Дата начала питания',t:'date',p:1}, rf_startTime:{l:'Время начала питания',t:'time',p:1},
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
function parse(value) {
  const raw = String(value ?? '').trim();
  const text = /^[+-]?\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?:[.,]\d+)?$/.test(raw) ? raw.replace(/[ \u00a0\u202f]/g, '') : raw;
  if (!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(text)) return null;
  const number = Number(text.replace(',', '.'));
  return Number.isFinite(number) ? number : null;
}
function validNumber(el) {
  const key = el.dataset.k || el.dataset.q || el.dataset.of || el.dataset.measurement;
  const number = parse(el.value);
  const isOxygen = key === 'fio2';
  const ok = !el.value.trim() || (number !== null && (!isOxygen || fio2Percent(number) !== null));
  el.setCustomValidity(ok ? '' : isOxygen ? 'Введите FiO₂ от 21 до 100% или долю от 0,21 до 1.' : 'Введите одно число с точкой или запятой.');
  el.setAttribute('aria-invalid', String(!ok));
  return ok;
}
const isP = k => (F[k] && F[k].p) || k.startsWith('fl_') || k.startsWith('pp_');
function get(k) { const value = isP(k) ? P()[k] : D().f[k]; return k === 'fio2' ? fio2Percent(value) : value; }
function resetElectrolyteReview(k) {
  const confirm = ['k','k_hi','k_lo','k_ecg','k_prepareForm','k_dose','k_perMl','k_finalVol','k_hours'].includes(k) ? 'k_verified' :
    ['ca_form','ca_order','ca_perMl','cai'].includes(k) ? 'ca_verified' : '';
  if (!confirm) return;
  delete D().f[confirm];
  const box = document.querySelector?.('[data-k="'+confirm+'"]');
  if (box) box.checked = false;
}
function set(k, v) {
  if (get(k) !== v) resetElectrolyteReview(k);
  if (/^(ab_|sk(?!Checked)|fl_|rrt$)/.test(k) && get(k)!==v) {
    delete D().f.skCheckedCA;
    delete D().f.skCheckedHA;
  }
  if (k === 'v_mode' && get(k) !== v) { delete D().f.v_mp_ok; delete D().f.v_intubated; }
  if (k === 'skHours' && isN(v)) delete D().f.ab_fev48;
  if (k === 'dx_hfno' && v) delete D().f.v_intubated;
  if (k === 'v_intubated' && v) delete D().f.dx_hfno;
  if (k === 'weight') {
    for (const d of Object.values(P().days)) {
      if (d.f.insOn && !isN(d.f.insWeight) && P().weight > 0) d.f.insWeight = P().weight;
      if (d.uoh?.length) captureUrineContext(d);
    }
  }
  if (k === 'sd_d' && (get(k) || 'prop1') !== v) {
    for (const key of ['sd_mg','sd_ml','sd_dose','sd_rate']) delete D().f[key];
  }
  if (k === 'ic_p' && String(get(k) ?? 0) !== String(v ?? 0)) {
    for (const key of ['ic_a','ic_v','ic_au','ic_u','ic_d','ic_r','ic_esLiver','ic_esHemostasis']) delete D().f[key];
  }
  if (k === 'ic_u' && (get(k) || iPreset()[4]) !== v) delete D().f.ic_d;
  if (k === 'ic_au' && (get(k) || iPreset()[2]) !== v) {
    delete D().f.ic_a;
    delete D().f.ic_d;
    delete D().f.ic_r;
  }
  if (k === 'vz_absMode' && Boolean(get(k)) !== Boolean(v)) delete D().f.vz_dose;
  if (k === 'hp_phase' && get(k) !== v) delete D().f.hp_verified;
  if (k === 'vz_d' && (get(k) || 'ne') !== v) {
    for (const key of ['vz_mg', 'vz_ml', 'vz_dose', 'vz_rate', 'vz_salt', 'vz_absMode']) delete D().f[key];
  }
  if (k === 'insOn' && v && !isN(D().f.insWeight) && P().weight > 0) D().f.insWeight = P().weight;
  if (isP(k)) P()[k] = v; else if (TRACK.has(k)) recordObs(k, v); else D().f[k] = v; save(); }
/* ---------- замеры по времени: у отслеживаемых показателей хранится история за сутки ---------- */
const TRACK = new Set(['sbp', 'dbp', 'map', 'hr', 'rr', 't', 'cvp', 'icp', 'spo2', 'fio2', 'pao2', 'paco2', 'ph', 'hco3', 'be', 'lac', 'sao2', 'scvo2', 'pvco2', 'hb', 'hct', 'plt', 'wbc', 'crp', 'pct', 'inr', 'pti', 'aptt', 'fib', 'cr', 'urea', 'bili', 'alb', 'glu', 'ket', 'na', 'k', 'cl', 'ca', 'cai', 'mg', 'cys']);
const BPK = new Set(['sbp', 'dbp', 'map']);
const hhmm = (d = new Date()) => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
const tSort = (a, b) => (a.t || '') < (b.t || '') ? -1 : (a.t || '') > (b.t || '') ? 1 : (a.ts || 0) - (b.ts || 0);
// снимок вазопрессоров на момент измерения давления
function vasoNow() { return vasoStr(typeof infDoses === 'function' ? infDoses() : {}); }
function vasoStr(d) {
  const parts = [];
  for (const [id,label,dec] of [['ne','НА',2],['epi','А',2],['dopa','ДА',1],['phe','ФЭ',2],['dobu','добутамин',1],['levo','левосимендан',2],['mil','милринон',2]]) {
    if (d[id]) parts.push(label+' '+fmt(d[id],dec)+' мкг/кг/мин');
  }
  if (d.vasoUmin) parts.push('ВП '+fmt(d.vasoUmin,3)+' ЕД/мин');
  for (const id of d.pending || []) parts.push(DRUGS[id].t+' (доза не рассчитана)');
  return parts.length ? 'на фоне '+parts.join(' + ') : '';
}
const vasoTag = () => { const v = vasoNow(); return v ? `<span class="vp on">${v}</span>` : `<span class="vp">без вазопрессоров (по текущим инфузиям)</span>`; };
function hist(k, d = D()) {
  const records = d.h?.[k] || [];
  if (records.length) {
    for (const x of records) x.id ||= uid();
    const sorted = records.slice().sort(tSort);
    return k === 'fio2' ? sorted.map(x=>({...x,v:fio2Percent(x.v)})).filter(x=>x.v !== null) : sorted;
  }
  const value = k === 'fio2' ? fio2Percent(d.f[k]) : d.f[k];
  return isN(value) ? [{t:'',v:value,legacy:1}] : [];
}
function syncF(d, k) {
  if (k === 'k') delete d.f.k_verified;
  if (k === 'cai') delete d.f.ca_verified;
  const a = hist(k, d).filter(x => !x.legacy); if (!a.length) { if (d.h && d.h[k]) delete d.f[k]; return; } d.f[k] = a[a.length - 1].v; }
function recordObs(k, v, t, d = D(), vp) {
  if (k === 'fio2') v = fio2Percent(v);
  if (!isN(v)) return;
  const arr = ((d.h ||= {})[k] ||= []);
  if (!arr.length && isN(d.f[k])) arr.push({id:uid(), t:'', v:d.f[k], ts:0});
  const time = t ?? (P().day === today() ? hhmm() : '');
  const point = {id:uid(), t:time, ts:Date.now(), v};
  if (BPK.has(k)) point.vp = vp ?? vasoNow();
  arr.push(point);
  syncF(d,k);
}
// худшее значение за сутки (по всем замерам)
function worst(k, dir) { const a = hist(k).map(x => x.v).filter(isN); if (!a.length) return null; return dir === 'min' ? Math.min(...a) : Math.max(...a); }
const n = k => { const v = get(k); return isN(v) ? v : null; };
const on = k => !!get(k) || (k === 'rrt' && get('rrt') !== false && isN(get('cr_qb'))); // ЗПТ считается включённой, если введены параметры процедуры

// производные, используемые многими модулями
// САД: измеренное, а если АД сист./диаст. измерено позже (или САД не вводили) — расчётное
function mapSelection() {
  const t = key => hist(key).at(-1)?.t || '';
  const sbp = n('sbp'), dbp = n('dbp'), measured = n('map');
  const estimate = C.mapCalc(sbp, dbp);
  const calculated = isN(estimate) && (!isN(measured) || t('sbp') > t('map'));
  return {value:calculated ? estimate : measured, calculated, sbp, dbp};
}
function mapNow() { return mapSelection().value; }
// автоматические значения для полей, которые можно вычислить из уже введённого
const AUTO = {
  map: () => { const c = C.mapCalc(n('sbp'), n('dbp')); return isN(c) ? [c, `расчёт из АД ${fmt(n('sbp'))}/${fmt(n('dbp'))}`] : null; },
  uo24: () => { const b = balSum(D()); return b.uoSource === 'manual' || b.uoHours === 24 ? [b.uo, 'из гидробаланса'] : null; },
  crBase: () => { const v = crBaseAuto(); return v ? [v.v, `минимальный за 7 сут (${dShort(v.d)})`] : null; },
  cr48: () => { const v = cr48Auto(); return v ? [v.v, `${dShort(v.d)} ${v.t} · ${fmt(v.hours,1)} ч назад`] : null; },
  v_rrs: () => spontMode() && isN(n('v_rr')) ? [n('v_rr'), 'режим спонтанный — ЧД аппарата'] : null,
  v_vts: () => spontMode() && isN(n('v_vt')) ? [n('v_vt'), 'режим спонтанный — ДО аппарата'] : null,
};
const auto = k => { if (!AUTO[k]) return null; try { const r = AUTO[k](); return r && isN(r[0]) ? r : null; } catch (e) { return null; } };
const na = k => n(k) ?? (auto(k) ? auto(k)[0] : null); // значение или автоматическое
function spontMode() { const m = get('v_mode') || ''; return /PSV|CPAP|спонтанн|НИВЛ/.test(m); }
function creatinineHistory(hours) {
  const p = P();
  const current = hist('cr').at(-1);
  if (!current?.t || !(current.v > 0)) return null;
  const end = new Date(p.day + 'T' + current.t).getTime();
  let best = null;
  for (let i=0; i<=Math.ceil(hours/24); i++) {
    const day = dAdd(p.day,-i), d = p.days[day];
    if (!d) continue;
    for (const point of hist('cr',d)) {
      if (!point.t || !(point.v > 0)) continue;
      const elapsed = (end - new Date(day + 'T' + point.t).getTime())/3600000;
      if (elapsed > 0 && elapsed <= hours && (!best || point.v < best.v)) best = {v:point.v,d:day,t:point.t,hours:elapsed};
    }
  }
  return best;
}
const crBaseAuto = () => creatinineHistory(168);
const cr48Auto = () => creatinineHistory(48);
function akiNow() {
  const cr = n('cr'), previous = cr48Auto();
  const manual = n('cr48'), manualInWindow = on('kd_confirm48') && manual > 0;
  const rise48 = cr > 0 && (manualInWindow || previous) ? cr - (manualInWindow ? manual : previous.v) : null;
  const manualBase = on('kd_confirm7') && P().crBase > 0;
  const baseline = manualBase ? null : crBaseAuto();
  const base = manualBase ? P().crBase : baseline?.v ?? null;
  const ratio = cr > 0 && base > 0 ? cr/base : null;
  const uoCat = uoCatNow();
  const rrt = on('rrt') && on('kd_rrtAcute');
  const st = C.kdigo({cr,base,rise48,uoCat,rrt});
  return {st,rise48,ratio,base,baseline,uoCat,rrt,previous:manualInWindow ? null : previous,ref48:manualInWindow ? manual : previous?.v ?? null};
}
function uo24() {
  const v = n('uo24');
  if (v !== null) return v;
  const b = balSum(D());
  return b.uoSource === 'manual' || b.uoHours === 24 ? b.uo : null;
}
function fio2Percent(value) {
  if (!isN(value)) return null;
  if (value >= 21 && value <= 100) return value;
  return value >= 0.21 && value <= 1 ? Number((value * 100).toFixed(8)) : null;
}
function fio2f(value = n('fio2')) {
  const percent = fio2Percent(value);
  return percent === null ? null : percent / 100;
}
function crcl() { const p = P(); const w = C.cgWeight(p.weight, p.height, p.sex); return C.cockcroft(p.age, w.w, n('cr'), p.sex); }

/* ---------- элементы формы ---------- */
const lab = k => (F[k] && F[k].l) || k;
function num(k, o = {}) {
  const f = F[k] || {}; const v = get(k); const u = o.u ?? f.u ?? '';
  let extra = '';
  if (TRACK.has(k) && !(F[k] && F[k].p)) { const hs = hist(k).filter(x => !x.legacy); extra += `<small><a href="#quick" data-a="qGo" data-k2="${k}">Новый замер</a> · <a href="#dyn">История и исправление</a></small>`; if (hs.length > 1 || (hs.length === 1 && hs[0].t)) extra += `<small class="obsn">${hs.length > 1 ? `замеров: ${hs.length} · ` : ''}${hs[hs.length - 1].t ? 'последний ' + hs[hs.length - 1].t : ''}</small>`; }
  if (BPK.has(k)) extra += `<small>${vasoTag()}</small>`;
  if(TRACK.has(k)&&isN(v))extra+=ageMark(k);
  const au = !isN(v) ? auto(k) : null; if (au) extra += `<small class="auto">авто: ${au[1]}</small>`;
  return `<label class="fld${o.w ? ' w' : ''}${au ? ' hasauto' : ''}"><span class="fl">${o.l || f.l || k}</span><span class="fi"><input type="text" inputmode="decimal" autocomplete="off" data-k="${k}" value="${isN(v) ? String(v).replace('.', ',') : ''}" placeholder="${au ? fmt(au[0], Math.abs(au[0]) < 10 ? 1 : 0) : o.ph || f.ph || ''}">${u ? `<em>${u}</em>` : ''}</span>${o.h ? `<small>${o.h}</small>` : ''}${extra}</label>`;
}
function txt(k, o = {}) {
  const f = F[k] || {}; const v = get(k);
  return `<label class="fld${o.w ? ' w' : ''}"><span class="fl">${o.l || f.l}</span><span class="fi"><input type="${['date','time'].includes(f.t) ? f.t : 'text'}" data-k="${k}" data-t="s" value="${esc(v || '')}" placeholder="${o.ph || ''}"></span></label>`;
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
  return `<label class="fld${o.w ? ' w' : ''}"><span class="fl">${o.l}</span><span class="fi"><select data-k="${k}" data-t="s">${opts.map(([val, t]) => `<option value="${esc(val)}" ${String(v) === String(val) ? 'selected' : ''}>${t}</option>`).join('')}</select></span>${o.h ? `<small>${o.h}</small>` : ''}</label>`;
}
const grid = (...a) => `<div class="grid">${a.join('')}</div>`;
const sec = (t, body, o = {}) => `<section class="card${o.cls ? ' ' + o.cls : ''}">${t ? `<h3>${t}</h3>` : ''}${body}</section>`;
const det = (t, body, open) => `<details class="more"${open ? ' open' : ''}><summary>${t}</summary><div>${body}</div></details>`;
function calcDetails(title, steps, source = null) {
  const paragraphs = steps.filter(Boolean).map(step=>'<p>'+esc(step)+'</p>').join('');
  const link = source ? '<p><a target="_blank" rel="noopener noreferrer" href="'+esc(source[0])+'">'+esc(source[1])+'</a></p>' : '';
  return det('Как рассчитано · '+esc(title),paragraphs+link);
}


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
  dic: 'МР ФАР «Диагностика и интенсивная терапия синдрома ДВС при массивной кровопотере в акушерстве», 2022 (Анестезиология и реаниматология, 2022, № 2)',
  farRen: 'МР ФАР «Периоперационное ведение пациентов с почечной недостаточностью», 2021 (Анестезиология и реаниматология, 2021, № 5)',
  mdr24: 'МР «Диагностика и антимикробная терапия инфекций, вызванных полирезистентными микроорганизмами» (обновление 2024; Вестник анестезиологии и реаниматологии, 2025, т. 22, № 2)',
  mdr: 'МР «Диагностика и антимикробная терапия инфекций, вызванных полирезистентными штаммами микроорганизмов» (Ассоциация анестезиологов-реаниматологов, АКХиМ, МАКМАХ, Сепсис Форум), обновление 2022',
  dm: '«Алгоритмы специализированной медицинской помощи больным сахарным диабетом», 12-й выпуск, под ред. И.И. Дедова, М.В. Шестаковой, О.Ю. Сухаревой, 2025 (отражают ключевые позиции КР по СД, но не являются нормативным документом)',
  ards: 'КР «Острый респираторный дистресс-синдром (у взрослых пациентов)», пересмотр 2025',
};
const RU_LINK = {
  sup:'https://intensive-care.ru/index.php/acc/issue/download/2026-1/3#page=14',
  ards:'https://intensive-care.ru/index.php/acc/article/view/776',
  sepsis:'https://cr.minzdrav.gov.ru/view-cr/898_1'
};
function basisBadge(r, from) {
  if (r === true && /^МР /.test(RU[from] || from)) r = 'm';
  if (r === true && from === 'dm') r = 'a';
  const label = ({d:'КР РФ (проект)',a:'Алгоритмы СД',m:'МР РФ',g:'ГОСТ Р',p:'Приказ МЗ',i:'Инструкция'})[r] || (r ? 'КР РФ' : 'Иной источник');
  return `<span class="bdg ${!r?'no':r===true||r==='d'?'ru':'ra'}" title="${esc(RU[from] || from || label)}">${label}</span>`;
}
const kr = k => basisBadge(true,k);
const nokr = () => basisBadge(false);
const mr = () => `<span class="bdg ra" title="${esc(RU.mdr)}">МР РФ</span>`;
const alg = () => `<span class="bdg ra" title="${esc(RU.dm)}">Алгоритмы СД</span>`;
// rows: [true|false, 'что', 'источник' (ключ RU или текст)]
function basis(rows) {
  return `<section class="card basis"><h3>Основание</h3><div class="bas">${rows.map(([r, what, from]) => {
    const link = RU_LINK[from];
    const citation = link ? `<a href="${link}" target="_blank" rel="noopener noreferrer">${RU[from]}</a>` : RU[from] || from;
    return `<div class="br">${basisBadge(r,from)}<div><b>${what}</b><small>${citation}</small></div></div>`;
  }).join('')}</div></section>`;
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
// When events have only dates, do not assume a midnight start.
function ventilationDateGap() {
  const events = (P().events || []).filter(e => e.d && e.d <= P().day && ['mv','mvoff'].includes(e.cat)).sort((a,b)=>a.d.localeCompare(b.d));
  const last = events.at(-1);
  return last?.cat === 'mv' ? dDiff(last.d,P().day) : null;
}
const FL_AUTO = {
  mv48: () => ventilationDateGap() > 2,
  surg: () => (P().events || []).some(e => e.cat === 'surg' && dDiff(e.d, P().day) >= 0 && dDiff(e.d, P().day) <= 30),
};
const flAuto = k => !!(FL_AUTO[k] && FL_AUTO[k]());
const fl = k => on('fl_' + k) || flAuto(k);
const bmiNow = () => C.bmi(P().weight, P().height);
const activeLine = (...ty) => P().lines.some(l => !l.out && ty.includes(l.ty));

/* ---------- модули ---------- */
const MODS = [], MI = {};
function reg(m) { MODS.push(m); MI[m.id] = m; }
const GROUPS = ['Пациент', 'Шкалы', 'Питание', 'Инфузия и баланс', 'Электролиты и КОС', 'Диабет и глюкоза', 'Кровь', 'Гемодинамика', 'Профилактика', 'Антибиотики', 'Катетеры и карта'];
const A = {
  retrySave: flushSave,
  conflictReload: async () => {
    await finishInput();
    if (preserveConflictDraft() === 'failed') { showWriteConflict(); return; }
    location.reload();
  }
}; // действия по data-a

/* ---------- баланс (нужен ядру) ---------- */
const BAL_IN = [['inf', 'Инфузия'], ['drug', 'Препараты в разведении'], ['en', 'Энтерально в зонд'], ['po', 'Per os'], ['pn', 'Парентеральное питание'], ['blood', 'Кровь и компоненты'], ['oth', 'Другое']];
const BAL_OUT = [['uo', 'Диурез'], ['drain', 'Дренажи'], ['stool', 'Стул'], ['vom', 'Рвота / сброс по зонду'], ['uf', 'Ультрафильтрация'], ['bl', 'Кровопотеря'], ['oth', 'Другое']];
function balSum(d) {
  const r = { in: 0, out: 0, uo: 0, inf: 0, insens: 0, cat: {} };
  if (!d) return r;
  for (const x of d.bal.in) { const v = isN(x.ml) ? x.ml : 0; r.in += v; r.cat['in_' + x.c] = (r.cat['in_' + x.c] || 0) + v; if (x.c === 'inf' || x.c === 'drug' || x.c === 'blood' || x.c === 'pn') r.inf += v; }
  const hourly = urineHours(d);
  const manual = d.bal.out.filter(x=>x.c==='uo' && isN(x.ml) && x.ml>=0);
  const useHours = hourly.values.size && (!manual.length || d.f.uoSource === 'hourly');
  r.uoHours = hourly.values.size;
  r.uoDuplicates = hourly.duplicates;
  r.uoManual = manual.length ? manual.reduce((a,x)=>a+x.ml,0) : null;
  r.uoHourly = hourly.values.size ? hourly.total : null;
  r.uoSource = useHours ? 'hourly' : manual.length ? 'manual' : null;
  for (const x of d.bal.out) { if (x.c === 'uo' && (useHours || !isN(x.ml) || x.ml < 0)) continue; const v = isN(x.ml) ? x.ml : 0; r.out += v; r.cat['out_' + x.c] = (r.cat['out_' + x.c] || 0) + v; if (x.c === 'uo') r.uo += v; }
  if (useHours) { r.uo = hourly.total; r.out += r.uo; r.cat.out_uo = r.uo; }
  if (d.f.insOn) { r.insens = insens(d); r.out += r.insens; }
  r.bal = r.in - r.out;
  return r;
}
// неощутимые потери: 0,5 мл/кг/ч + 10% на каждый °C выше 37 (упрощённо — 2,5 мл/кг/сут на °C)
function insens(d) {
  const custom = d.f.insMl; if (isN(custom)) return custom;
  const w = d.f.insWeight ?? P().weight; if (!(w > 0)) return 0;
  const t = d.f.t; const add = isN(t) && t > 37 ? (t - 37) * 2.5 * w : 0;
  return Math.round(w * 12 + add);
}

/* ---------- отрисовка ---------- */
let view = 'home';
function hdr() {
  const p = P(); const dn = dDiff(p.admit || p.day, p.day) + 1;
  const bits = [p.bed ? 'койка ' + esc(p.bed) : '', isN(p.weight) ? fmt(p.weight, 1) + ' кг' : '', isN(p.height) ? fmt(p.height) + ' см' : '', isN(p.age) ? p.age + ' лет' : ''].filter(Boolean).join(' · ');
  $('#pchip').innerHTML = realCards?'<b>Разовый расчёт</b><span>Выйти без сохранения</span>': `<b>${esc(p.name || 'Без имени')}</b><span>${bits || 'заполните данные пациента'}</span>`;
  if(realCards)$('#pchip').dataset.a='workspace';else delete $('#pchip').dataset.a;
  $('#dlab').innerHTML = `<b>${dShort(p.day)}</b><span>${p.day === today() ? 'сутки ' + (dn > 0 ? dn : '—') : 'не сегодня'}</span>`;
  const ds = $('#dsel'); if (ds) ds.value = p.day;
  document.querySelectorAll('#nav a').forEach(a => a.setAttribute('aria-current', a.dataset.v === view || (a.dataset.v === 'home' && MI[view] && !['pt', 'bal', 'lines', 'card'].includes(view)) ? 'page' : 'false'));
}
const compactViews = new Set(['mv','fick','vaso','infc','abx_emp','abx_dose',
  'kidney','crrt','bal','plan','nutr','refeed','k','na','ca','mg','phos','cl','abg']);
function extraPanel(key,title,hint,body,keys,expanded=false){
  const count=keys.filter(k=>![null,undefined,'',false].includes(get(k))).length;
  return `<details class="more extraPanel" data-panel="${key}" ${count||expanded?'open':''}><summary>${title}<span class="extraCount">${count?'Заполнено · '+count:''}</span><small>${hint}</small></summary><div>${body}</div></details>`;
}
function panelCounts(){
  if(!compactViews.has(view))return;
  for(const panel of document.querySelectorAll('#main .extraPanel')){
    const count=[...panel.querySelectorAll('[data-k]')].filter(el=>el.type==='checkbox'?el.checked:el.value.trim()!=='').length;
    panel.querySelector('.extraCount').textContent=count?'Заполнено · '+count:'';
  }
}
function compactNav(){
  return '<div class="compactNav"><button type="button" data-a="toInputs">К полям</button><button type="button" id="sbar" data-a="toOut">Результаты ↓</button></div>';
}
function render(keepScroll) {
  const y = window.scrollY;
  const m = MI[view] || MI.home;
  const main = $('#main');
  const scope=JSON.stringify([S.cur,P().day,view]);
  const opened=keepScroll && main.dataset.scope===scope
    ? new Map([...main.querySelectorAll('.extraPanel')].map(el=>[el.dataset.panel,el.open])) : new Map();
  main.dataset.scope=scope;
  main.dataset.size=deskPrefs().size||'normal';
  main.innerHTML = (m.id === 'home' ? '' : `<div class="mh"><a href="#home" class="back" aria-label="К списку разделов">←</a><div><h2>${m.t}</h2>${m.d ? `<p>${m.d}</p>` : ''}</div></div>`) + (compactViews.has(view) ? compactNav() : m.sum && m.id !== 'home' ? `<button type="button" class="sbar" id="sbar" data-a="toOut" hidden></button>` : '') + `<div class="mb">${m.view()}</div>`;
  for(const el of main.querySelectorAll('.extraPanel'))if(opened.has(el.dataset.panel))el.open=opened.get(el.dataset.panel);
  if(loggable(view) && !realCards)main.querySelector('.mh')?.insertAdjacentHTML('afterend',logButtons());
  const mb = $('.mb', main), o = mb && mb.querySelector(':scope > #out');
  if (o && o === mb.lastElementChild) { const l = document.createElement('div'); l.className = 'lcol'; while (mb.firstChild !== o) l.appendChild(mb.firstChild); mb.insertBefore(l, o); mb.classList.add('two'); }
  refreshOut();
  hdr();
  if (keepScroll) window.scrollTo(0, y); else window.scrollTo(0, 0);
}
function refreshOut() {
  const m = MI[view]; const o = $('#out');
  if (m && m.out && o) { try { o.innerHTML = m.out(); } catch (e) { o.innerHTML = call('Ошибка расчёта: ' + esc(e.message), 'bad'); console.error(e); } }
  const sb = $('#sbar'); if (sb && m.sum) { let t = ''; try { t = m.sum(); } catch (e) { } sb.textContent = compactViews.has(view) ? (t ? t+' · ' : '')+'Результаты ↓' : t ? t + '  ↓' : ''; sb.hidden = !t && !compactViews.has(view); }
  panelCounts();
  updateAgeMarks();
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
  if (/^inf\.\d+\.d$/.test(path) && o.d !== el.value) Object.assign(o,{mg:null,ml:null,rate:null,salt:false});
  o[last] = el.type === 'checkbox' ? el.checked : el.dataset.t === 'n' ? parse(el.value) : el.value;
  save();
}
// Показываем результат при наборе; в историю сохраняется только подтверждённое поле.
function previewNumber(el) {
  const path = el.dataset.row;
  const key = el.dataset.k;
  if (key && parse(el.value) !== get(key)) resetElectrolyteReview(key);
  const obj = path ? (path.startsWith('P:') ? P() : D()) : isP(key) ? P() : D().f;
  const parts = path ? path.replace(/^P:/,'').split('.') : [key];
  const field = parts.pop();
  const target = parts.reduce((value, part) => value?.[part], obj);
  if (!target) return;
  const had = Object.hasOwn(target, field), old = target[field];
  try {
    target[field] = parse(el.value);
    refreshOut();
  } finally {
    if (had) target[field] = old;
    else delete target[field];
  }
}
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.matches('input[inputmode="decimal"][data-k],input[data-row][data-t="n"]')) {
    e.preventDefault(); e.target.blur();
  }
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.matches('input[inputmode="decimal"]') && !validNumber(el)) { refreshOut(); return; }
  if (el.dataset.row && el.dataset.t === 'n') { previewNumber(el); return; }
  if (el.dataset.k && el.inputMode === 'decimal' && !el.dataset.t) { previewNumber(el); return; }
  if (el.dataset && el.dataset.row && el.dataset.t !== 'c') { setRow(el); refreshOut(); return; }
  const k = el.dataset && el.dataset.k; if (!k) return;
  if (el.dataset.t === 'b' || el.tagName === 'SELECT' || ['date','time'].includes(el.type)) return;
  set(k, el.dataset.t === 's' ? el.value : parse(el.value));
  refreshOut();
});
document.addEventListener('change', e => {
  const el = e.target; const k = el.dataset && el.dataset.k;
  if (el.matches('input[inputmode="decimal"]') && !validNumber(el)) { el.reportValidity(); return; }
  if (k && el.inputMode === 'decimal' && !el.dataset.t) {
    const v = parse(el.value);
    if (TRACK.has(k) && v === null) {
      const current = n(k);
      el.value = current === null ? '' : String(current).replace('.', ',');
      if (current !== null) toast('Удалить отдельный замер можно в истории.');
      return;
    }
    set(k,v);
    if (k === 'fio2' && v !== null) el.value = String(fio2Percent(v)).replace('.',',');
    refreshOut();
    return;
  }
  if (k) {
    if (el.dataset.t === 'b') set(k, el.checked);
    else if (el.tagName === 'SELECT' || ['date','time'].includes(el.type)) set(k, el.value);
    else return;
    render(true); return;
  }
  if (el.dataset && el.dataset.row) { setRow(el); if (el.dataset.t === 'c' || el.tagName === 'SELECT' || el.type === 'checkbox' || el.type === 'date' || el.type === 'datetime-local') render(true); else refreshOut(); }
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-seg],[data-a]'); if (!b) return;
  if (b.dataset.seg) { set(b.dataset.seg, b.dataset.v); render(true); return; }
  const f = A[b.dataset.a]; if (f) { if (b.type !== 'checkbox') e.preventDefault(); f(b); }
});

A.toInputs=()=>window.scrollTo(0,0);
A.toOut = () => { const o = $('#out'); o && o.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
A.dayPrev = () => { P().day = dAdd(P().day, -1); save(); render(true); };
A.dayNext = () => { P().day = dAdd(P().day, 1); save(); render(true); };
A.dayToday = () => { P().day = today(); save(); render(true); };

/* ---------- всплывающее окно (вместо alert/confirm) ---------- */
function dlg(html, btns) {
  const d = $('#dlg'); d.innerHTML = `<div class="dbox" role="dialog" aria-modal="true">${html}<div class="dbtn">${btns.map((b, i) => `<button type="button" class="btn ${b.cls || ''}" data-i="${i}">${b.t}</button>`).join('')}</div></div>`;
  d.hidden = false;
  const close = () => { d.querySelectorAll('input[type="password"]').forEach(el=>{el.value='';}); d.hidden = true; };
  d.onclick = e => { const b = e.target.closest('[data-i]'); if (b) { const action = btns[+b.dataset.i]; if (action.validate && !action.validate()) return; close(); action.f?.(); } else if (e.target === d) close(); };
}
function toast(t) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(el._t); el._t = setTimeout(() => el.hidden = true, 2600); }
