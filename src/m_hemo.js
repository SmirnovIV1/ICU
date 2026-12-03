/* Гемодинамика: вазопрессоры и кардиотоники, Фик, ОПСС, ЦВД, НПВ */
const DRUGS = {
  ne: { t: 'Норадреналин', mg: 8, ml: 50, st: [0.05, 0.1, 0.2, 0.3, 0.5], r: [0.05, 0.5], mx: 1, salt: 1, amp: 'Норадреналина тартрат 2 мг/мл (= 1 мг/мл основания), ампулы 4 и 8 мл', kr: 1, n: 'Препарат первого выбора при септическом шоке: старт 0,1–0,3 мкг/кг/мин (по основанию), титровать до САД ≥ 65. При дозе > 0,5 мкг/кг/мин — гидрокортизон 200 мг/сут (по SSC-2021 — уже с ≥ 0,25). Лучше через ЦВК.' },
  epi: { t: 'Адреналин', mg: 5, ml: 50, st: [0.01, 0.05, 0.1, 0.2, 0.5], r: [0.01, 0.5], mx: 1, amp: '1 мг/мл, ампулы 1 мл', kr: 1, n: 'Добавляется, если на норадреналине АД недостаточно: 1–10 мкг/мин; при дисфункции миокарда — норадреналин + добутамин или один адреналин. Повышает лактат, тахиаритмии.' },
  dopa: { t: 'Дофамин', mg: 200, ml: 50, st: [2, 5, 10, 15, 20], r: [2, 20], mx: 20, amp: '4% (40 мг/мл) 5 мл = 200 мг; 0,5% (5 мг/мл)', kr: 1, n: 'Альтернатива норадреналину только при абсолютной или относительной брадикардии: выше летальность и чаще аритмии.' },
  dobu: { t: 'Добутамин', mg: 250, ml: 50, st: [2.5, 5, 10, 15, 20], r: [2.5, 20], mx: 20, amp: 'флакон 250 мг', kr: 1, n: 'При сепсис-индуцированной гипотензии с дисфункцией миокарда — в сочетании с норадреналином. Может снижать АД, тахикардия.' },
  phe: { t: 'Фенилэфрин (мезатон)', mg: 10, ml: 50, st: [0.5, 1, 2, 3], r: [0.5, 3], mx: 6, amp: '1% (10 мг/мл) 1 мл', n: 'Чистый α-агонист: при вазоплегии без низкого СВ, при тахиаритмиях. Может снижать СВ и вызывать рефлекторную брадикардию.' },
  vaso: { t: 'Вазопрессин', mg: 20, ml: 50, st: [0.01, 0.02, 0.03, 0.04], r: [0.01, 0.04], mx: 0.06, U: 1, amp: '20 МЕ/мл', n: 'Добавляется к норадреналину при дозе 0,25–0,5 мкг/кг/мин (SSC 2021). Доза не зависит от массы. Ишемия пальцев и кишечника.' },
  levo: { t: 'Левосимендан', mg: 12.5, ml: 250, st: [0.05, 0.1, 0.15, 0.2], r: [0.05, 0.2], mx: 0.2, amp: '2,5 мг/мл, флакон 5 мл = 12,5 мг', kr: 1, n: '0,05–0,2 мкг/кг/мин при подтверждённой дисфункции миокарда и стойкой гипотензии; преимущества по летальности перед добутамином не доказано. Нагрузочную дозу обычно не вводят. Не применять при КК < 30.' },
  mil: { t: 'Милринон', mg: 10, ml: 50, st: [0.375, 0.5, 0.625, 0.75], r: [0.375, 0.75], mx: 0.75, amp: '1 мг/мл, 10 мл', n: 'Ингибитор ФДЭ-3: инотроп и вазодилататор, полезен при лёгочной гипертензии и на β-блокаторах. При ОПП — снижать дозу. Гипотензия.' },
};
const doseU = id => DRUGS[id].U ? 'ЕД/мин' : 'мкг/кг/мин';
function conc(id, mg, ml, salt) { const base = salt ? mg / 2 : mg; return DRUGS[id].U ? base / ml : base * 1000 / ml; } // мкг/мл или ЕД/мл
function rateFor(id, dose, c, w) { return DRUGS[id].U ? dose * 60 / c : dose * w * 60 / c; }
function doseFor(id, rate, c, w) { return DRUGS[id].U ? rate * c / 60 : rate * c / (60 * w); }
// скорость инфузии в момент t (по журналу смен скорости); mode 'max' — максимальная за сутки
function rateAt(x, t) {
  if (!x.log || !x.log.length) return x.rate;
  if (t === 'max') return Math.max(...x.log.map(z => z.rate).filter(isN), isN(x.rate) ? x.rate : 0);
  const L = x.log.slice().sort((a, b) => (a.t || '') < (b.t || '') ? -1 : 1); let r = L[0].rate;
  for (const z of L) if ((z.t || '') <= t) r = z.rate; return r;
}
function infDoses(t) {
  const out = { other: false }; const w = P().weight; if (!isN(w)) return out;
  for (const x of D().inf || []) {
    const rate = t === undefined ? x.rate : rateAt(x, t);
    if (!DRUGS[x.d] || !isN(rate) || !isN(x.mg) || !isN(x.ml) || x.ml <= 0) continue;
    const c = conc(x.d, x.mg, x.ml, x.salt); const d = doseFor(x.d, rate, c, w);
    const k = x.d === 'vaso' ? 'vasoUmin' : x.d; out[k] = (out[k] || 0) + d;
    if (['vaso', 'phe', 'levo', 'mil'].includes(x.d) && d > 0) out.other = true;
  }
  return out;
}

reg({
  id: 'vaso', g: 'Гемодинамика', t: 'Вазопрессоры и кардиотоники', s: 'доза ⇄ скорость, текущие инфузии, VIS',
  sum() { const d = infDoses(); return d.ne ? `НА ${fmt(d.ne, 2)} мкг/кг/мин` : (D().inf || []).length ? `${D().inf.length} инфуз.` : ''; },
  view() {
    const id = get('vz_d') || 'ne'; const g = DRUGS[id];
    const rows = (D().inf || []).map((x, i) => `<div class="brow inf"><select data-row="inf.${i}.d" data-t="c">${Object.entries(DRUGS).map(([k, v]) => `<option value="${k}" ${x.d === k ? 'selected' : ''}>${v.t}</option>`).join('')}</select><span class="fi"><input type="text" inputmode="decimal" data-row="inf.${i}.mg" data-t="n" value="${isN(x.mg) ? x.mg : ''}"><em>${DRUGS[x.d] && DRUGS[x.d].U ? 'ЕД' : 'мг'}</em></span><span class="fi"><input type="text" inputmode="decimal" data-row="inf.${i}.ml" data-t="n" value="${isN(x.ml) ? x.ml : ''}"><em>мл</em></span><span class="fi"><input type="text" inputmode="decimal" data-row="inf.${i}.rate" data-t="n" value="${isN(x.rate) ? x.rate : ''}" placeholder="скорость"><em>мл/ч</em></span><button type="button" class="x" data-a="infDel" data-i="${i}" aria-label="Удалить">×</button><button type="button" class="chip tm" data-a="infRate" data-i="${i}">⏱ смена скорости</button>${x.log && x.log.length ? `<span class="mini lg">${x.log.slice().sort((a, b) => (a.t || '') < (b.t || '') ? -1 : 1).map(z => `${z.t || 'начало'}: ${fmt(z.rate, 1)} мл/ч`).join(' → ')}</span>` : ''}${x.d === 'ne' ? `<label class="mini chk"><input type="checkbox" data-row="inf.${i}.salt" ${x.salt ? 'checked' : ''}> указан тартрат (соль)</label>` : ''}</div>`).join('');
    return sec('Калькулятор', sel('vz_d', Object.entries(DRUGS).map(([k, v]) => [k, v.t]), { l: 'Препарат', def: 'ne', w: 1 }) + `<p class="mini">${g.amp}</p>` +
      grid(num('vz_mg', { l: g.U ? 'В шприце, ЕД' : 'В шприце, мг', u: g.U ? 'ЕД' : 'мг', ph: String(g.mg).replace('.', ',') }), num('vz_ml', { l: 'Общий объём', u: 'мл', ph: String(g.ml) }), num('weight'), num('vz_dose', { l: 'Доза', u: doseU(id), h: '→ скорость' }), num('vz_rate', { l: 'или скорость', u: 'мл/ч', h: '→ доза' })) +
      (g.salt ? `<div class="togs">${tog('vz_salt', 'Указана масса тартрата (соли)', 'Норадреналина тартрат 2 мг = 1 мг основания. SOFA-2 и дозы в рекомендациях — по основанию')}</div>` : '') +
      `<div id="out"></div><button type="button" class="btn" data-a="infAdd">Добавить в текущие инфузии</button>`) +
      sec('Текущие инфузии (за эти сутки)', (rows || '<p class="mini">Нет инфузий. Добавьте из калькулятора — дозы автоматически попадут в SOFA-2 и VIS.</p>') + `<div id="out2"></div>`);
  },
  out() {
    const id = get('vz_d') || 'ne'; const g = DRUGS[id]; const w = P().weight;
    const mg = n('vz_mg') ?? g.mg, ml = n('vz_ml') ?? g.ml; const salt = g.salt && on('vz_salt');
    const c = conc(id, mg, ml, salt);
    let h = '';
    if (!g.U && !isN(w)) h += need(['weight']);
    else {
      const ds = n('vz_dose'), rt = n('vz_rate');
      h += `<div class="bigs">`;
      if (isN(ds)) h += big('Скорость', fmt(rateFor(id, ds, c, w), 1), 'мл/ч', `для ${fmt(ds, 3)} ${doseU(id)}`, ds > g.mx ? 'bad' : '');
      if (isN(rt)) { const d = doseFor(id, rt, c, w); h += big('Доза', fmt(d, 3), doseU(id), `при ${fmt(rt, 1)} мл/ч`, d > g.mx ? 'bad' : d > g.r[1] ? 'warn' : 'ok'); }
      h += `</div>${res('Концентрация', fmt(c, g.U ? 3 : 1), g.U ? 'ЕД/мл' : 'мкг/мл', `${fmt(mg, 2)} ${g.U ? 'ЕД' : 'мг'}${salt ? ' тартрата (= ' + fmt(mg / 2, 2) + ' мг основания)' : ''} в ${fmt(ml)} мл`)}`;
      const steps5 = g.st;
      h += `<div class="scroll"><table class="tb"><thead><tr><th>Доза, ${doseU(id)}</th>${steps5.map(d => `<th>${fmt(d, 3)}</th>`).join('')}</tr></thead><tbody><tr><td>мл/ч</td>${steps5.map(d => `<td><b>${fmt(rateFor(id, d, c, w), 1)}</b></td>`).join('')}</tr></tbody></table></div>`;
      h += call(`${g.kr ? kr('sepsis') : nokr()}<b>${g.t}:</b> ${g.n} ${g.kr ? '' : `Обычный диапазон ${fmt(g.r[0], 3)}–${fmt(g.r[1], 3)} ${doseU(id)} — по инструкции и SSC 2021.`}`, 'info');
      if (id === 'epi' && isN(w)) h += res('1–10 мкг/мин для этой массы', fmt(1 / w, 3) + '–' + fmt(10 / w, 3), 'мкг/кг/мин', `${fmt(rateFor(id, 1 / w, c, w), 1)}–${fmt(rateFor(id, 10 / w, c, w), 1)} мл/ч`);
    }
    return h + basis([[true, 'Норадреналин — первый выбор, старт 0,1–0,3 мкг/кг/мин, САД ≥ 65; адреналин 1–10 мкг/мин; дофамин — только при брадикардии; добутамин или адреналин при дисфункции миокарда; левосимендан 0,05–0,2; гидрокортизон 200 мг/сут', 'sepsis'], [true, 'Норадреналин при гиповолемическом шоке в дополнение к инфузии; формула норадреналинового эквивалента', 'hyp'], [false, 'Вазопрессин, фенилэфрин, милринон; VIS', 'SSC 2021; инструкции к препаратам; Gaies 2010 (VIS)']]);
  },
});
// вторая область результатов (сводка по инфузиям)
const _vasoOut = MI.vaso.out;
MI.vaso.out = () => {
  const o2 = $('#out2');
  if (o2) {
    const d = infDoses(); const w = P().weight;
    const list = (D().inf || []).map(x => { if (!DRUGS[x.d] || !isN(x.rate) || !isN(w)) return ''; const c = conc(x.d, x.mg, x.ml, x.salt); return res(DRUGS[x.d].t, fmt(doseFor(x.d, x.rate, c, w), 3), doseU(x.d), `${fmt(x.rate, 1)} мл/ч`); }).join('');
    const visv = C.vis({ ...d, vasoUkgmin: d.vasoUmin && isN(w) ? d.vasoUmin / w : 0 });
    const neev = C.nee(d); const s2 = C.sofa2(sofa2In()).cv;
    o2.innerHTML = list ? `<div class="rs">${list}</div><div class="bigs">${big('VIS', fmt(visv, 1), '', 'вазоактивно-инотропный индекс: ДА + ДОБ + 100·А + 100·НА + 10·МИЛ + 10000·ВП (ЕД/кг/мин)', visv > 30 ? 'bad' : visv > 15 ? 'warn' : '')}${big('Норадреналиновый эквивалент', fmt(neev, 3), 'мкг/кг/мин', 'НА + А + ДА/100 + ФЭ/10 + ВП (ЕД/мин) × 2,5')}${big('SOFA-2: кровообращение', isN(s2) ? s2 : '—', 'балла', 'с учётом других препаратов и САД')}</div>${(D().inf || []).some(x => x.log && x.log.length) ? (() => { const mx = vasoStr(infDoses('max')); return mx ? `<p class="mini">Максимальные дозы за сутки по журналу скоростей: ${mx.replace(/^на фоне /, '')} — их берёт SOFA.</p>` : ''; })() : ''}` : '';
  }
  return _vasoOut();
};
A.infAdd = () => {
  const id = get('vz_d') || 'ne'; const g = DRUGS[id];
  (D().inf ||= []).push({ d: id, mg: n('vz_mg') ?? g.mg, ml: n('vz_ml') ?? g.ml, salt: g.salt && on('vz_salt'), rate: n('vz_rate') ?? (isN(n('vz_dose')) && isN(P().weight) ? Math.round(rateFor(id, n('vz_dose'), conc(id, n('vz_mg') ?? g.mg, n('vz_ml') ?? g.ml, g.salt && on('vz_salt')), P().weight) * 10) / 10 : null) });
  save(); render(true); toast('Добавлено в текущие инфузии');
};
A.infDel = b => { D().inf.splice(+b.dataset.i, 1); save(); render(true); };

reg({
  id: 'fick', g: 'Гемодинамика', t: 'СВ по Фику и ОПСС', s: 'сердечный выброс, доставка O₂, ОПСС',
  sum() { const r = fickCalc(); return r && isN(r.co) ? `СВ ${fmt(r.co, 1)} л/мин` : ''; },
  view() {
    return sec('Кислород', grid(num('hb'), num('sao2', { h: 'или SpO₂' }), num('pao2'), num('scvo2'), num('pvo2', { h: 'необязательно' }), num('paco2'), num('pvco2'))) +
      sec('Потребление O₂', seg('fk_vo2m', [['bsa', '125 мл/мин/м²'], ['kg', '3,5 мл/кг/мин'], ['man', 'Измерено']], { def: 'bsa', w: 1 }) + grid(num('fk_vo2', { l: 'VO₂ измеренное', u: 'мл/мин' }))) +
      sec('Давление', grid(num('sbp'), num('dbp'), num('map'), num('hr'), num('cvp', { u: cvpUL() }), num('fk_co', { l: 'СВ другим методом', u: 'л/мин', h: 'если есть — ОПСС по нему' }))) + `<div id="out"></div>`;
  },
  out() {
    const r = fickCalc(); if (!r) return need(['hb', 'sao2', 'scvo2', 'weight', 'height']);
    let h = '';
    if (isN(r.co)) h += `<div class="bigs">${big('Сердечный выброс', fmt(r.co, 2), 'л/мин', `VO₂ ${fmt(r.vo2)} мл/мин / (CaO₂ − CvO₂) ${fmt(r.ca - r.cv, 2)} мл/дл × 10`, r.ci < 2.2 ? 'bad' : 'ok')}${big('Сердечный индекс', fmt(r.ci, 2), 'л/мин/м²', 'норма 2,5–4,0', r.ci < 2.2 ? 'bad' : r.ci < 2.5 ? 'warn' : 'ok')}</div>`;
    let s = res('CaO₂', fmt(r.ca, 1), 'мл/дл', '1,34 × Hb × SaO₂ + 0,0031 × PaO₂') + res('CvO₂', fmt(r.cv, 1), 'мл/дл');
    if (isN(r.co)) s += res('Доставка O₂ (DO₂)', fmt(r.do2), 'мл/мин', `индекс ${fmt(r.do2 / r.bsa)} мл/мин/м² (норма 500–600)`) + res('Экстракция O₂', fmt(r.er * 100), '%', 'норма 20–30%; > 40% — доставка не покрывает потребность', r.er > 0.4 ? 'warn' : 'ok');
    if (isN(r.sv)) s += res('Ударный объём', fmt(r.sv), 'мл', `индекс ${fmt(r.sv / r.bsa)} мл/м²`);
    if (isN(r.svr)) s += res('ОПСС', fmt(r.svr), 'дин·с·см⁻⁵', `80 × (САД − ЦВД) / СВ; норма 800–1200. ИОПСС ${fmt(r.svr * r.bsa)} (1970–2390). ${vasoNow() ? 'Рассчитано на фоне вазопрессоров: ' + vasoNow().replace(/^на фоне /, '') : 'Без вазопрессоров'}`, r.svr < 700 ? 'warn' : r.svr > 1600 ? 'warn' : 'ok');
    if (isN(r.gap)) s += res('Pv-aCO₂', fmt(r.gap, 1), 'мм рт. ст.', r.gap > 6 ? '> 6 — недостаточный кровоток (низкий СВ)' : '≤ 6 — кровоток, вероятно, достаточен', r.gap > 6 ? 'warn' : 'ok');
    if (isN(r.gap) && r.ca > r.cv) { const q = r.gap / (r.ca - r.cv); s += res('Pv-aCO₂ / Ca-vO₂', fmt(q, 2), '', q > 1.4 ? '> 1,4 — признак анаэробного метаболизма' : 'нет признаков анаэробиоза', q > 1.4 ? 'warn' : 'ok'); }
    h += `<div class="rs">${s}</div>`;
    if (isN(r.svr)) h += call(r.svr < 700 ? 'Низкое ОПСС — вазоплегия (сепсис, анафилаксия, после ИК): вазопрессор.' : r.svr > 1600 ? 'Высокое ОПСС — вазоконстрикция (низкий СВ, гиповолемия, избыток вазопрессора): оценить СВ и преднагрузку.' : 'ОПСС в пределах нормы.', 'info');
    h += call('Метод Фика с расчётным VO₂ даёт лишь ориентир (ошибка до 25–40%): у пациента в седации на ИВЛ потребление ниже, при лихорадке и сепсисе — выше. ScvO₂ из ЦВК примерно на 5% выше SvO₂.', 'info');
    return h + basis([[true, 'ScvO₂ (ориентир 70%) и веноартериальный градиент CO₂ — при катетеризированной верхней полой вене и отсутствии ответа на терапию', 'hyp'], [false, 'Расчёт СВ по Фику с расчётным VO₂, DO₂, экстракция, ОПСС, Pv-aCO₂/Ca-vO₂', 'физиологические формулы; Mallat и др., Ann Intensive Care 2016']]);
  }
});
function fickCalc() {
  const p = P(); const bsa = C.bsa(p.weight, p.height);
  const sa = n('sao2') ?? n('spo2'), hb = n('hb'), sv = n('scvo2');
  if (![sa, hb, sv].every(isN)) return null;
  const ca = C.cao2(hb, sa, n('pao2')), cv = C.cao2(hb, sv, n('pvo2'));
  const m = get('fk_vo2m') || 'bsa';
  const vo2 = m === 'man' ? n('fk_vo2') : m === 'kg' ? (isN(p.weight) ? 3.5 * p.weight : null) : (isN(bsa) ? 125 * bsa : null);
  const coF = C.fick(vo2, ca, cv); const co = n('fk_co') ?? coF;
  const map = mapNow(); const cvp = cvpMm();
  return { bsa, ca, cv, vo2, co: coF, ci: isN(coF) && bsa ? coF / bsa : null, do2: isN(coF) ? coF * ca * 10 : null, er: (ca - cv) / ca, sv: isN(coF) && isN(n('hr')) ? coF * 1000 / n('hr') : null, svr: C.svr(map, cvp, co), gap: isN(n('pvco2')) && isN(n('paco2')) ? n('pvco2') - n('paco2') : null };
}
const cvpU0 = () => (S.set.dept && S.set.dept.on && S.set.dept.cvpU) || 'mm';
const cvpUL = () => ({ mm: 'мм рт. ст.', cm: 'см вод. ст.', mmw: 'мм вод. ст.' }[get('cvpU') || cvpU0()]);
function cvpMm() { const v = n('cvp'); if (!isN(v)) return null; const u = get('cvpU') || cvpU0(); return u === 'cm' ? v / 1.36 : u === 'mmw' ? v / 13.6 : v; }

reg({
  id: 'cvp', g: 'Гемодинамика', t: 'ЦВД и НПВ', s: 'интерпретация, перфузионное давление',
  sum() { const v = cvpMm(); return isN(v) ? `ЦВД ${fmt(v)} мм рт. ст.` : ''; },
  view() {
    return sec('ЦВД', grid(num('cvp', { u: cvpUL() })) + seg('cvpU', [['mm', 'мм рт. ст.'], ['cm', 'см вод. ст.'], ['mmw', 'мм вод. ст.']], { l: 'Единицы', def: cvpU0(), w: 1 }) + grid(num('map'), num('sbp'), num('dbp'))) +
      sec('Нижняя полая вена (УЗИ)', grid(num('ivc_max', { l: 'Диаметр максимальный', u: 'мм' }), num('ivc_min', { l: 'Диаметр минимальный', u: 'мм' })) + seg('ivc_v', [['sp', 'Самостоятельное дыхание'], ['mv', 'ИВЛ']], { l: 'Дыхание', def: 'sp', w: 1 })) + `<div id="out"></div>`;
  },
  out() {
    const c = cvpMm(), map = mapNow(); let h = '';
    if (isN(c)) {
      const tone = c > 12 ? 'warn' : c < 2 ? 'warn' : 'ok';
      h += `<div class="bigs">${big('ЦВД', fmt(c, 1), 'мм рт. ст.', `= ${fmt(c * 1.36, 1)} см вод. ст. = ${fmt(c * 13.6)} мм вод. ст.; норма 2–8 мм рт. ст.`, tone)}${isN(map) ? big('Перфузионное давление органов', fmt(map - c), 'мм рт. ст.', `САД − ЦВД; < 60 связано с ОПП. САД ${fmt(map)} — ${vasoNow() || 'без вазопрессоров'}`, map - c < 60 ? 'bad' : 'ok') : ''}</div>`;
      h += call(`${kr('hyp')}Изолированно ЦВД для решения об инфузии не используют. Ориентир: при ЦВД < 6 мм рт. ст. ответ на жидкость вероятнее, при > 15 — маловероятен (при < 8 отвечают около ⅔, при > 12 — около ⅓). ${c > 12 ? 'Высокое ЦВД — риск венозного застоя (почки, печень, кишечник); подумать о дисфункции ПЖ, тампонаде, высоком ПДКВ.' : c < 6 ? 'Проверьте ответ динамическим тестом (раздел «Нужен ли болюс?»).' : ''}`, 'info');
    }
    const mx = n('ivc_max'), mn = n('ivc_min');
    if (isN(mx) && isN(mn) && mx > 0) {
      if ((get('ivc_v') || 'sp') === 'sp') {
        const ci = (mx - mn) / mx * 100; let ra, why;
        if (mx < 21 && ci > 50) { ra = '0–5'; why = `${kr('hyp')}НПВ < 2,1 см и спадается > 50%`; } else if (mx > 21 && ci < 50) { ra = '> 10'; why = `${kr('hyp')}иная комбинация; ${nokr()}по ASE при НПВ > 2,1 см и спадении < 50% — 10–20 (≈ 15)`; } else { ra = '5–10'; why = `${kr('hyp')}промежуточная комбинация (ASE ≈ 8)`; }
        h += `<div class="bigs">${big('Давление в ПП (оценка)', ra, 'мм рт. ст.', `индекс коллабирования ${fmt(ci)}%`, '')}</div><p class="mini">${why}</p>` + call(`${nokr()}Коллабирование > 40% при спонтанном дыхании — слабый признак ответа на объём; глубокий вдох его усиливает, ИАГ и дисфункция ПЖ искажают.`, 'info');
      } else {
        const di = (mx - mn) / mn * 100;
        h += `<div class="bigs">${big('Индекс растяжимости НПВ', fmt(di), '%', di > 18 ? '> 18% — вероятен ответ на объём (только при ДО ≥ 8 мл/кг без попыток пациента)' : '≤ 18% — ответ на объём маловероятен', di > 18 ? 'warn' : '')}</div>` + call('На ИВЛ размер НПВ не оценивает давление в ПП: формула ASE для этого не применяется.', 'info');
      }
    }
    return (h || need(['cvp'])) + basis([[true, 'ЦВД изолированно не используют; ориентиры < 6 / > 15 мм рт. ст.; давление в ПП по НПВ (< 2,1 см и спадение > 50% → 0–5 мм рт. ст.)', 'hyp'], [false, 'Детальные градации ASE, растяжимость НПВ > 18% на ИВЛ, перфузионное давление < 60', 'Rudski и др., ASE 2010; Barbier 2004']]);
  }
});

A.infRate = b => {
  const x = D().inf[+b.dataset.i];
  dlg(`<h3>${DRUGS[x.d].t}: смена скорости</h3><div class="grid"><label class="fld"><span class="fl">Время</span><span class="fi"><input type="time" id="ir_t" value="${P().day === today() ? hhmm() : '12:00'}"></span></label><label class="fld"><span class="fl">Новая скорость</span><span class="fi"><input type="text" inputmode="decimal" id="ir_r" value="${isN(x.rate) ? String(x.rate).replace('.', ',') : ''}"><em>мл/ч</em></span></label></div><p class="mini">Время смен сохраняется: SOFA берёт максимальную дозу суток, а у замеров АД — дозу на момент измерения.</p>`,
    [{ t: 'Отмена', cls: 'ghost' }, { t: 'Сохранить', f: () => { const r = parse($('#ir_r').value); if (!isN(r)) return; x.log ||= []; if (!x.log.length && isN(x.rate)) x.log.push({ t: '', rate: x.rate }); x.log.push({ t: $('#ir_t').value || '', rate: r }); x.rate = rateAt(x, '99:99'); save(); render(true); } }]);
};
