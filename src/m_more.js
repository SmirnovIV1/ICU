/* Состав растворов и сборка, динамика, ИВЛ, приём пациента, перенос между устройствами */

/* ---------- база растворов: ммоль/л, глюкоза г/л, осмолярность мОсм/л (теоретическая, по инструкциям) ---------- */
const SOLDB = {
  nacl09: { t: 'NaCl 0,9%', Na: 154, Cl: 154, osm: 308 },
  nacl045: { t: 'NaCl 0,45%', Na: 77, Cl: 77, osm: 154 },
  ringer: { t: 'Рингер', Na: 147, K: 4, Ca: 2.25, Cl: 156, osm: 309 },
  rl: { t: 'Рингера лактат', Na: 130, K: 4, Ca: 1.5, Cl: 109, lac: 28, osm: 273, n: 'состав зависит от производителя (Рингер-лактат / раствор Хартмана: Na 130–131, K 4–5,4, Ca 1,5–2)' },
  stero: { t: 'Стерофундин изотонический', Na: 145, K: 4, Ca: 2.5, Mg: 1, Cl: 127, ac: 24, mal: 5, osm: 309 },
  plyte: { t: 'Плазма-Лит 148', Na: 140, K: 5, Mg: 1.5, Cl: 98, ac: 27, gluc: 23, osm: 294 },
  iono: { t: 'Йоностерил', Na: 137, K: 4, Ca: 1.65, Mg: 1.25, Cl: 110, ac: 36.8, osm: 291 },
  glu5: { t: 'Глюкоза 5%', glu: 50, osm: 278 },
  glu10: { t: 'Глюкоза 10%', glu: 100, osm: 555 },
  nacl3: { t: 'NaCl 3%', Na: 513, Cl: 513, osm: 1027 },
  hco3_4: { t: 'Натрия гидрокарбонат 4%', Na: 476, hco3: 476, osm: 952 },
  gelo: { t: 'Гелофузин', Na: 154, Cl: 120, osm: 274, n: 'сукцинилированный желатин 40 г/л' },
  alb10: { t: 'Альбумин 10%', osm: null, n: 'изоонкотичен; содержание натрия — по инструкции производителя' },
  alb20: { t: 'Альбумин 20%', osm: null, n: 'гиперонкотичен; натрий — по инструкции' },
  mann15: { t: 'Маннитол 15%', osm: 823, n: 'осмодиуретик, только при показаниях' },
  ream: { t: 'Реамберин', osm: null, n: 'электролитный состав — по инструкции' },
  remax: { t: 'Ремаксол', osm: null, n: 'электролитный состав — по инструкции' },
};
// добавки (ампулы): тот же формат
const ADDS = {
  kcl75: { t: 'KCl 7,5%', K: 1006, Cl: 1006, osm: 2012, ml: [10, 20] },
  kcl4: { t: 'KCl 4%', K: 537, Cl: 537, osm: 1073, ml: [10, 20] },
  mg25: { t: 'Магния сульфат 25%', Mg: 1014, so4: 1014, osm: 2028, ml: [5, 10, 20] },
  nacl10: { t: 'NaCl 10%', Na: 1711, Cl: 1711, osm: 3422, ml: [10, 20] },
  cacl10: { t: 'Кальция хлорид 10%', Ca: 456, Cl: 913, osm: 1369, ml: [5, 10], n: '100 мг/мл кальция хлорида гексагидрата (как в российских инструкциях): 1 мл ≈ 0,46 ммоль Ca' },
  cagl10: { t: 'Кальция глюконат 10%', Ca: 223, gluc: 446, osm: 669, ml: [10, 20], n: '1 мл ≈ 0,22 ммоль (9,3 мг) Ca' },
  glu40: { t: 'Глюкоза 40%', glu: 400, osm: 2220, ml: [10, 20, 40] },
  hco3_84: { t: 'Натрия гидрокарбонат 8,4%', Na: 1000, hco3: 1000, osm: 2000, ml: [20, 50] },
  hco3_4a: { t: 'Натрия гидрокарбонат 4%', Na: 476, hco3: 476, osm: 952, ml: [50, 100] },
};
const IONS = [['Na', 'Na⁺'], ['K', 'K⁺'], ['Ca', 'Ca²⁺'], ['Mg', 'Mg²⁺'], ['Cl', 'Cl⁻'], ['hco3', 'HCO₃⁻'], ['ac', 'ацетат'], ['lac', 'лактат'], ['mal', 'малат'], ['gluc', 'глюконат'], ['so4', 'SO₄²⁻']];
const solComp = x => { const o = {}; for (const [k] of IONS) if (x[k]) o[k] = x[k]; if (x.glu) o.glu = x.glu; if (x.osm) o.osm = x.osm; return o; };
// поступление ионов за сутки по строкам баланса с известным составом
function ionsIn(d) {
  const r = { ml: 0, Na: 0, K: 0, Cl: 0, Ca: 0, Mg: 0, glu: 0 };
  for (const x of d.bal.in) { if (!x.comp || !isN(x.ml)) continue; r.ml += x.ml; for (const k of ['Na', 'K', 'Cl', 'Ca', 'Mg', 'glu']) r[k] += (x.comp[k] || 0) * x.ml / 1000; }
  return r;
}
function mixCalc(b) {
  const base = SOLDB[b.base]; const parts = [];
  if (base && isN(b.vol) && b.vol > 0) parts.push([base, b.vol]);
  for (const a of b.adds || []) if (ADDS[a.k] && isN(a.ml) && a.ml > 0) parts.push([ADDS[a.k], a.ml]);
  const V = parts.reduce((s, [, ml]) => s + ml, 0); if (!V) return null;
  const mm = {}; let osmN = 0, osmKnown = true, glu = 0;
  for (const [x, ml] of parts) { for (const [k] of IONS) if (x[k]) mm[k] = (mm[k] || 0) + x[k] * ml / 1000; if (x.glu) glu += x.glu * ml / 1000; if (isN(x.osm)) osmN += x.osm * ml / 1000; else osmKnown = false; }
  const osm = osmKnown ? osmN / (V / 1000) : null;
  const per = {}; for (const k in mm) per[k] = mm[k] / (V / 1000);
  const label = [base ? `${base.t} ${fmt(b.vol)}` : '', ...(b.adds || []).filter(a => ADDS[a.k] && a.ml > 0).map(a => `${ADDS[a.k].t} ${fmt(a.ml, 1)} мл`)].filter(Boolean).join(' + ') + (isN(b.ins) && b.ins > 0 ? ` + инсулин ${fmt(b.ins)} ЕД` : '');
  const comp = { ...per, glu: glu / (V / 1000), osm };
  return { V, mm, per, osm, glu, label, comp };
}
const bld = () => (S.set.bld ||= { base: 'stero', vol: 500, adds: [{ k: 'mg25', ml: 10 }], hrs: null, ins: null });
reg({
  id: 'sol', g: 'Инфузия и баланс', t: 'Растворы: состав и сборка', s: 'ионы, осмолярность, добавки',
  sum() { const m = mixCalc(bld()); return m ? `${fmt(m.V)} мл · ${isN(m.osm) ? fmt(m.osm) + ' мОсм/л' : ''}` : ''; },
  view() {
    const b = bld();
    const addRow = (a, i) => `<div class="brow mix"><select data-bi="${i}" data-bf="k">${Object.entries(ADDS).map(([k, v]) => `<option value="${k}" ${a.k === k ? 'selected' : ''}>${v.t}</option>`).join('')}</select><span class="fi"><input type="text" inputmode="decimal" data-bi="${i}" data-bf="ml" value="${isN(a.ml) ? String(a.ml).replace('.', ',') : ''}"><em>мл</em></span><span class="vols">${(ADDS[a.k] || { ml: [] }).ml.map(v => `<button type="button" class="chip sol" data-a="addMl" data-i="${i}" data-ml="${v}">${v}</button>`).join('')}</span><button type="button" class="x" data-a="addDel" data-i="${i}" aria-label="Убрать добавку">×</button></div>`;
    return sec('Основа', `<label class="fld w"><span class="fl">Раствор</span><span class="fi"><select data-bf="base">${Object.entries(SOLDB).map(([k, v]) => `<option value="${k}" ${b.base === k ? 'selected' : ''}>${v.t}</option>`).join('')}</select></span></label>` +
      `<div class="row wrap">${[100, 200, 250, 400, 500, 1000].map(v => `<button type="button" class="chip sol" data-a="baseVol" data-ml="${v}" aria-pressed="${b.vol === v}">${v}</button>`).join('')}<span class="fi" style="flex:1;min-width:110px"><input type="text" inputmode="decimal" data-bf="vol" value="${isN(b.vol) ? b.vol : ''}"><em>мл</em></span></div>`) +
      sec('Добавки', (b.adds || []).map(addRow).join('') + `<div class="chips">${Object.entries(ADDS).map(([k, v]) => `<button type="button" class="chip" data-a="addAdd" data-k2="${k}">+ ${v.t}</button>`).join('')}</div>` +
        grid(`<label class="fld"><span class="fl">Инсулин</span><span class="fi"><input type="text" inputmode="decimal" data-bf="ins" value="${isN(b.ins) ? b.ins : ''}"><em>ЕД</em></span></label>`, `<label class="fld"><span class="fl">Время введения</span><span class="fi"><input type="text" inputmode="decimal" data-bf="hrs" value="${isN(b.hrs) ? String(b.hrs).replace('.', ',') : ''}" placeholder="для скорости K⁺"><em>ч</em></span></label>`) +
        seg('mx_line', [['p', 'Периферическая вена'], ['c', 'ЦВК']], { l: 'Доступ', def: 'p', w: 1 })) +
      `<div id="out"></div>` +
      sec('', det('Состав всех растворов (на 1 л)', solTable()));
  },
  out() {
    const m = mixCalc(bld()); if (!m) return need([]) + call('Выберите основу и объём.', 'info');
    const b = bld(); const line = get('mx_line') || 'p';
    let h = `<div class="bigs">${big('Объём', fmt(m.V), 'мл', esc(m.label))}${big('Осмолярность', isN(m.osm) ? fmt(m.osm) : '—', 'мОсм/л', isN(m.osm) ? (m.osm > 900 ? 'выше 900 — только через ЦВК' : m.osm > 600 ? '600–900 — периферически с осторожностью, в крупную вену' : 'можно в периферическую вену') : 'состав основы неизвестен', isN(m.osm) && m.osm > 900 ? 'bad' : isN(m.osm) && m.osm > 600 ? 'warn' : 'ok')}</div>`;
    const rows = IONS.filter(([k]) => m.mm[k] > 0).map(([k, t]) => `<tr><td>${t}</td><td>${fmt(m.mm[k], 1)}</td><td>${fmt(m.per[k], 1)}</td></tr>`).join('') + (m.glu > 0 ? `<tr><td>Глюкоза</td><td>${fmt(m.glu, 1)} г</td><td>${fmt(m.glu / (m.V / 1000), 1)} г/л · ${fmt(m.glu * 3.4)} ккал</td></tr>` : '');
    h += `<table class="tb"><thead><tr><th>Компонент</th><th>Во флаконе, ммоль</th><th>Концентрация, ммоль/л</th></tr></thead><tbody>${rows}</tbody></table>`;
    const kc = m.per.K || 0, kmm = m.mm.K || 0;
    if (kc > 0) {
      if (line === 'p' && kc > 40) h += call(`K⁺ ${fmt(kc)} ммоль/л — в периферическую вену не больше 40 ммоль/л.`, 'bad');
      if (isN(b.hrs) && b.hrs > 0) { const rate = kmm / b.hrs; const lim = line === 'p' ? 10 : 20; h += res('Скорость введения K⁺', fmt(rate, 1), 'ммоль/ч', `предел ${lim} ммоль/ч (${line === 'p' ? 'периферически' : 'ЦВК'}); ${fmt(m.V / b.hrs)} мл/ч`, rate > lim ? 'bad' : 'ok'); }
    }
    if (isN(b.hrs) && b.hrs > 0 && !kc) h += res('Скорость', fmt(m.V / b.hrs), 'мл/ч');
    if (isN(b.ins) && b.ins > 0 && m.glu > 0) h += res('Инсулин на глюкозу', fmt(m.glu / b.ins, 1), 'г глюкозы на 1 ЕД');
    const caAdd = (b.adds || []).some(a => (a.k === 'cacl10' || a.k === 'cagl10') && a.ml > 0), so4 = (b.adds || []).some(a => a.k === 'mg25' && a.ml > 0);
    if ((m.mm.hco3 || 0) > 0 && (m.mm.Ca || 0) > 0) h += call('Гидрокарбонат и кальций в одном флаконе — осадок карбоната кальция. Вводить раздельно.', 'bad');
    else if (caAdd && so4) h += call('Препарат кальция и магния сульфат в одном флаконе — риск осадка сульфата кальция. Лучше вводить раздельно.', 'warn');
    if (m.mm.Ca > 0 && ['rl', 'ringer', 'stero', 'iono'].includes(b.base)) h += call('Растворы с кальцием не смешивают с компонентами крови (цитрат) и гидрокарбонатом. Совместимость добавок проверяйте по инструкции.', 'info');
    h += `<div class="row wrap"><button type="button" class="btn" data-a="mixBal">Добавить в баланс за сутки</button><button type="button" class="btn ghost" data-a="mixSave">Сохранить в «Мои растворы»</button></div>`;
    return h + basis([[false, 'Состав и осмолярность — по инструкциям производителей; кальция хлорид 10% — гексагидрат 100 мг/мл (российские инструкции)', 'инструкции к препаратам (vidal.ru, rlsnet.ru)'], [false, 'Пределы: осмолярность > 900 мОсм/л — центральная вена; K⁺ ≤ 40 ммоль/л и ≤ 10 ммоль/ч периферически', 'ESPEN (парентеральное питание), общепринятая практика; в КР РФ не найдено']]);
  }
});
function solTable() {
  const all = [...Object.values(SOLDB), ...Object.values(ADDS)];
  return `<div class="scroll"><table class="tb"><thead><tr><th>Раствор</th><th>Na</th><th>K</th><th>Ca</th><th>Mg</th><th>Cl</th><th>Буфер</th><th>Глюк., г/л</th><th>мОсм/л</th></tr></thead><tbody>${all.map(x => `<tr><td>${x.t}${x.n ? `<small class="osm">${x.n}</small>` : ''}</td><td>${x.Na || ''}</td><td>${x.K || ''}</td><td>${x.Ca || ''}</td><td>${x.Mg || ''}</td><td>${x.Cl || ''}</td><td>${[x.ac ? 'ацетат ' + x.ac : '', x.lac ? 'лактат ' + x.lac : '', x.mal ? 'малат ' + x.mal : '', x.gluc ? 'глюконат ' + x.gluc : '', x.hco3 ? 'HCO₃ ' + x.hco3 : ''].filter(Boolean).join(', ')}</td><td>${x.glu || ''}</td><td>${isN(x.osm) ? fmt(x.osm) : '—'}</td></tr>`).join('')}</tbody></table></div><p class="mini">Ионы — ммоль/л. Плазма: Na 135–145, K 3,5–5, Cl 98–107, осмоляльность 275–295.</p>`;
}
// поля конструктора хранятся в S.set.bld
document.addEventListener('input', e => {
  const el = e.target; if (!el.dataset || !el.dataset.bf || el.tagName === 'SELECT') return;
  const b = bld(); const v = parse(el.value);
  if (el.dataset.bi !== undefined) b.adds[+el.dataset.bi][el.dataset.bf] = v; else b[el.dataset.bf] = v;
  save(); refreshOut();
});
document.addEventListener('change', e => {
  const el = e.target; if (!el.dataset || !el.dataset.bf || el.tagName !== 'SELECT') return;
  const b = bld(); if (el.dataset.bi !== undefined) b.adds[+el.dataset.bi].k = el.value; else b.base = el.value;
  save(); render(true);
});
A.baseVol = x => { bld().vol = +x.dataset.ml; save(); render(true); };
A.addAdd = x => { const k = x.dataset.k2; bld().adds.push({ k, ml: ADDS[k].ml[0] }); save(); render(true); };
A.addMl = x => { bld().adds[+x.dataset.i].ml = +x.dataset.ml; save(); render(true); };
A.addDel = x => { bld().adds.splice(+x.dataset.i, 1); save(); render(true); };
A.mixBal = () => { const m = mixCalc(bld()); if (!m) return; D().bal.in.push({ c: 'inf', t: m.label, ml: m.V, comp: m.comp }); save(); toast(`В баланс за ${dShort(P().day)}: ${fmt(m.V)} мл`); };
A.mixSave = () => { const m = mixCalc(bld()); if (!m) return; (S.set.my ||= []).push({ n: m.label, ml: m.V, c: 'inf', comp: m.comp }); save(); toast('Сохранено в «Мои растворы» (Гидробаланс)'); };

/* ---------- динамика по суткам ---------- */
function withDay(iso, fn) { const p = P(); const old = p.day; p.day = iso; try { return fn(); } finally { p.day = old; } }
const DYN = [
  ['bal', 'Баланс за сутки', 'мл', d => { const b = balSum(d); return b.in || b.out ? b.bal : null; }],
  ['cum', 'Кумулятивный баланс', 'мл', (d, iso) => { const r = cumBal().rows.find(x => x.d === iso); return r ? r.cum : null; }],
  ['uo', 'Диурез', 'мл', d => { const v = d.f.uo24; if (isN(v)) return v; const b = balSum(d); return b.uo || null; }],
  ['sofa2', 'SOFA-2', 'баллов', () => { const p2 = C.sofa2(sofa2In()); return Object.keys(p2).filter(k => k[0] !== '_').length ? C.sumPts(p2) : null; }],
  ['ne', 'Норадреналин', 'мкг/кг/мин', () => infDoses().ne || null],
  ['pf', 'PaO₂/FiO₂', '', () => pfNow()],
  ['t', 'Температура', '°C'], ['hb', 'Гемоглобин', 'г/л'], ['plt', 'Тромбоциты', '×10⁹/л'], ['wbc', 'Лейкоциты', '×10⁹/л'], ['crp', 'СРБ', 'мг/л'], ['pct', 'Прокальцитонин', 'нг/мл'],
  ['cr', 'Креатинин', 'мкмоль/л'], ['urea', 'Мочевина', 'ммоль/л'], ['k', 'K⁺', 'ммоль/л'], ['na', 'Na⁺', 'ммоль/л'], ['lac', 'Лактат', 'ммоль/л'], ['glu', 'Глюкоза', 'ммоль/л'],
  ['inr', 'МНО', ''], ['fib', 'Фибриноген', 'г/л'], ['bili', 'Билирубин', 'мкмоль/л'], ['alb', 'Альбумин', 'г/л'],
];
function dynSeries() {
  const p = P(); const ks = Object.keys(p.days).sort();
  return DYN.map(([k, t, u, fn]) => ({ k, t, u, pts: ks.map(iso => { const v = withDay(iso, () => fn ? fn(D(), iso) : D().f[k]); return { d: iso, v: isN(v) ? v : null }; }).filter(x => x.v !== null) }));
}
function spark(pts, u) {
  const W = 360, H = 110, pl = 24, pr = 24, pt = 18, pb = 18;
  const vs = pts.map(x => x.v); let mn = Math.min(...vs), mx = Math.max(...vs); if (mn === mx) { mn -= 1; mx += 1; }
  const x = i => pl + (pts.length === 1 ? (W - pl - pr) / 2 : i * (W - pl - pr) / (pts.length - 1)), y = v => pt + (1 - (v - mn) / (mx - mn)) * (H - pt - pb);
  const step = Math.ceil(pts.length / 7);
  return `<svg class="chart sp" viewBox="0 0 ${W} ${H}" role="img"><polyline class="cl" points="${pts.map((p, i) => x(i) + ',' + y(p.v)).join(' ')}"/>${pts.map((p, i) => `<circle class="cd" cx="${x(i)}" cy="${y(p.v)}" r="3"/>${i % step === 0 || i === pts.length - 1 ? `<text class="tx" x="${x(i)}" y="${y(p.v) - 7}">${fmt(p.v, Math.abs(p.v) < 10 ? 2 : 0)}</text><text class="tx" x="${x(i)}" y="${H - 3}">${dShort(p.d)}</text>` : ''}`).join('')}</svg>`;
}

/* ---------- ИВЛ ---------- */
const PEEP_TAB = [[0.3, '5–10'], [0.4, '10–18'], [0.5, '18–20'], [0.6, '20'], [0.7, '20'], [0.8, '20–22'], [0.9, '22'], [1.0, '22–24']];
reg({
  id: 'mv', g: 'Шкалы', t: 'ИВЛ: расчёты и ОРДС', s: 'ДО по ИдМТ, ΔP, податливость, PEEP/FiO₂',
  sum() { const p = P(); const i = C.ibw(p.height, p.sex); const vt = n('v_vt'); return isN(vt) && isN(i) ? `ДО ${fmt(vt / i, 1)} мл/кг ИдМТ` : isN(i) ? `ДО 6–8 мл/кг = ${fmt(6 * i)}–${fmt(8 * i)} мл` : ''; },
  view() {
    return sec('Параметры ИВЛ', sel('v_mode', [['', '—'], ...VMODES.map(m => [m, m])], { l: 'Режим', w: 1 }) + grid(num('v_ps', { l: 'PS / Pinsp', u: 'см вод. ст.' }), num('v_vt', { l: 'Дыхательный объём', u: 'мл' }), num('v_rr', { l: 'ЧД аппарата / общая', u: '/мин' }), num('v_peep', { l: 'PEEP', u: 'см вод. ст.' }), num('v_ppeak', { l: 'Pпик', u: 'см вод. ст.' }), num('v_pplat', { l: 'Pплато (пауза вдоха)', u: 'см вод. ст.' }), num('v_pmean', { l: 'Pсреднее', u: 'см вод. ст.' }), num('v_flow', { l: 'Пиковый поток вдоха', u: 'л/мин', h: 'для сопротивления (VC, прямоугольный поток)' }), num('v_etco2', { l: 'EtCO₂', u: 'мм рт. ст.' }))) +
      sec('Газы', grid(num('fio2'), num('pao2'), num('paco2'), num('spo2'), num('ph'))) +
      sec('Отлучение (на спонтанном дыхании / PS)', grid(num('v_rrs', { l: 'ЧД спонтанная', u: '/мин' }), num('v_vts', { l: 'ДО спонтанный', u: 'мл' }), num('w_nif', { l: 'NIF / MIP (отриц. инсп. сила)', u: 'см вод. ст.', h: 'со знаком минус, например −25' }), num('w_p01', { l: 'P0,1', u: 'см вод. ст.' }), num('v_pocc', { l: 'ΔPocc (окклюзия на вдохе)', u: 'см вод. ст.', h: 'перепад при окклюзии на выдохе, напр. −10' }), num('v_pplps', { l: 'Pплато на PSV (пауза вдоха)', u: 'см вод. ст.', h: 'для PMI' }), num('v_vc', { l: 'ЖЕЛ', u: 'мл' }), num('v_peepi', { l: 'Ауто-PEEP (PEEPi)', u: 'см вод. ст.' }), num('v_tgtco2', { l: 'Целевой PaCO₂', u: 'мм рт. ст.', ph: '40' })) + `<div class="togs">${tog('w_cough', 'Кашель восстановлен')}${tog('w_nobr', 'Бронхореи нет')}</div>`) +
      ventJournalView() + `<div id="out"></div>` + `<a class="start ivl" href="https://smirnoviv1.github.io/IVL/" target="_blank" rel="noopener"><b>Режимы ИВЛ →</b><span>Режимы разных аппаратов, классы, тревоги и кривые — отдельное приложение</span></a>`;
  },
  out() {
    const p = P(); const ib = C.ibw(p.height, p.sex); if (!isN(ib)) return need(['height', 'sex']);
    const vt = n('v_vt'), rr = n('v_rr'), peep = n('v_peep'), pk = n('v_ppeak'), pl = n('v_pplat'), f = fio2f();
    let h = `<div class="bigs">${big('Идеальная (должная) масса', fmt(ib, 1), 'кг', `ДО 6 / 7 / 8 мл/кг: ${fmt(6 * ib)} / ${fmt(7 * ib)} / ${fmt(8 * ib)} мл`)}${isN(vt) ? big('Текущий ДО', fmt(vt / ib, 1), 'мл/кг ИдМТ', vt / ib > 8 ? 'выше 8 мл/кг — уменьшить' : vt / ib < 6 ? 'ниже 6 мл/кг' : 'в пределах 6–8', vt / ib > 8 ? 'bad' : 'ok') : ''}</div>`;
    let r = '';
    const dp = isN(pl) && isN(peep) ? pl - peep : null;
    if (isN(pl)) r += res('Давление плато', fmt(pl), 'см вод. ст.', pl > 30 ? '> 30 — превышен безопасный предел' : pl > 25 ? '> 25 — сниженная податливость, вероятно высокая рекрутабельность' : 'в безопасных пределах', pl > 30 ? 'bad' : pl > 25 ? 'warn' : 'ok');
    if (isN(dp)) r += res('Движущее давление (ΔP)', fmt(dp), 'см вод. ст.', `Pплато − PEEP. ${nokr()}цель ≤ 15 (Amato 2015); ${dp > 18 ? 'КР: > 18 — фактор риска острого лёгочного сердца' : ''}`, dp > 15 ? 'bad' : 'ok');
    const cs = C.cstat(vt, pl, peep); if (isN(cs)) r += res('Статическая податливость', fmt(cs, 1), 'мл/см вод. ст.', 'ДО / (Pплато − PEEP); < 30 — сниженная', cs < 30 ? 'warn' : 'ok');
    if (isN(pk) && isN(pl) && isN(n('v_flow')) && n('v_flow') > 0) { const rw = (pk - pl) / (n('v_flow') / 60); r += res('Сопротивление', fmt(rw, 1), 'см вод. ст./л/с', `${nokr()}(Pпик − Pплато) / поток; норма на интубированном 5–10`, rw > 15 ? 'warn' : 'ok'); }
    const mp = C.mechPower(rr, vt, pk, pl, peep); if (isN(mp)) r += res('Механическая мощность', fmt(mp, 1), 'Дж/мин', `${nokr()}упрощённая формула Gattinoni; > 17 Дж/мин связано с худшим исходом`, mp > 17 ? 'warn' : 'ok');
    const vr = C.ventRatio(rr, vt, n('paco2'), ib); if (isN(vr)) r += res('Ventilatory ratio', fmt(vr, 2), '', 'ЧД × ДО × PaCO₂ / (ДМТ × 100 × 37,5); растёт с мёртвым пространством, норма ≈ 1');
    if (isN(n('paco2')) && isN(n('v_etco2'))) { const vd = (n('paco2') - n('v_etco2')) / n('paco2'); r += res('Мёртвое пространство Vd/Vt', fmt(vd * 100), '%', `${nokr()}(PaCO₂ − EtCO₂) / PaCO₂ — оценка; норма 30%`); }
    const oi = C.oxIndex(n('v_pmean'), f, n('pao2')); if (isN(oi)) r += res('Индекс оксигенации', fmt(oi, 1), '', `${nokr()}Pсреднее × FiO₂ × 100 / PaO₂; > 16 — тяжёлая гипоксемия`, oi > 16 ? 'bad' : '');
    const pf = pfNow(), sf = isN(f) && isN(n('spo2')) && n('spo2') <= 97 ? n('spo2') / f : null;
    if (isN(pf) || isN(sf)) {
      const v = isN(pf) ? pf : null; const sev = isN(pf) ? (pf < 100 ? 'тяжёлый' : pf < 200 ? 'среднетяжёлый' : pf <= 300 ? 'лёгкий' : 'нет ОРДС по оксигенации') : (sf < 148 ? 'тяжёлый' : sf < 235 ? 'среднетяжёлый' : sf <= 315 ? 'лёгкий' : 'нет ОРДС по оксигенации');
      h += `<div class="bigs">${big(isN(pf) ? 'PaO₂/FiO₂' : 'SpO₂/FiO₂', fmt(isN(pf) ? pf : sf), '', `${kr('ards')}ОРДС (при PEEP ≥ 5 и двусторонних изменениях): ${sev}`, (isN(pf) ? pf < 150 : sf < 190) ? 'bad' : (isN(pf) ? pf <= 300 : sf <= 315) ? 'warn' : 'ok')}</div>`;
    }
    h += `<div class="rs">${r}</div>`;
    h += ventIndices(ib, f);
    const tc = n('v_tgtco2') ?? 40; if (isN(rr) && isN(n('paco2'))) h += res(`ЧД для PaCO₂ ${fmt(tc)}`, fmt(rr * n('paco2') / tc), '/мин', `${nokr()}ЧД × PaCO₂ / цель (при неизменном ДО)`);
    const pr = isN(f) ? PEEP_TAB.find(([x]) => f <= x + 0.04) : null;
    h += sec('ОРДС: что делать', steps([
      `${kr('ards')}ДО 6–8 мл/кг должной массы (${fmt(6 * ib)}–${fmt(8 * ib)} мл).`,
      `${kr('ards')}Цели: PaO₂ 90–105 мм рт. ст., SpO₂ 95–98%; PaO₂ > 150 нежелателен. PaCO₂ 30–50 (при тяжёлом ОРДС без патологии мозга допустимо до 60).`,
      `${kr('ards')}PEEP: старт 10–15 см вод. ст.; при среднетяжёлом и тяжёлом ОРДС — по таблице FiO₂/PEEP${pr ? ` (сейчас FiO₂ ${fmt(f * 100)}% → <b>PEEP ${pr[1]}</b>)` : ''}; или по минимальному ΔP / максимальной податливости; при ИМТ > 30 — не ниже 10–12.`,
      `${kr('ards')}Прон-позиция при среднетяжёлом и тяжёлом ОРДС — не менее 16 ч в сутки; прекращать, если PaO₂/FiO₂ > 200 при PEEP < 10 держится ≥ 4 ч.`,
      `${kr('ards')}PaO₂/FiO₂ < 120 при PEEP > 5 и ДО 6–8 мл/кг — цисатракурий первые 48 ч (болюс 15 мг, затем 37,5 мг/ч).`,
      `${kr('ards')}Рекрутмент — только при высокой рекрутабельности, не дольше 60 с.`,
      `${kr('ards')}ЭКМО: PaO₂/FiO₂ < 80 не менее 6 ч при соблюдении протокола и/или pH < 7,25 при ЧД 35 и Pплато ≤ 30. На ЭКМО — ДО 3–6 мл/кг, ЧД 10–14, ΔP < 12.`,
      `${kr('ards')}Отлучение: PaO₂/FiO₂ > 300, кашель, нет бронхореи, индекс Тобина < 105. Тест спонтанного дыхания 30 мин: PS 4–8, PEEP ≤ 5; прекратить при ЧД > 35, ЧСС > 140, SpO₂ < 90%, САД < 90, участии вспомогательных мышц, ШКГ ≤ 13.`]));
    h += det('Таблица FiO₂ / PEEP (КР «ОРДС», 2025)', `<table class="tb"><thead><tr><th>FiO₂</th>${PEEP_TAB.map(([x]) => `<th>${fmt(x, 1)}</th>`).join('')}</tr></thead><tbody><tr><td>PEEP</td>${PEEP_TAB.map(([, p]) => `<td><b>${p}</b></td>`).join('')}</tr></tbody></table><p class="mini">Для среднетяжёлого и тяжёлого ОРДС без морбидного ожирения.</p>`);
    h += ventJournalOut() + weaningOut();
    return h + basis([[true, 'ДО 6–8 мл/кг ДМТ, формулы ДМТ, Cstat, ΔP, ventilatory ratio, степени ОРДС, целевые газы, PEEP и таблица FiO₂/PEEP, прон-позиция, миорелаксанты, рекрутмент, ЭКМО, индекс Тобина, тест спонтанного дыхания', 'ards'], [false, 'Цель ΔP ≤ 15, механическая мощность, сопротивление, Vd/Vt, индекс оксигенации, расчёт ЧД по PaCO₂', 'Amato 2015; Gattinoni 2016; общепринятые формулы']]);
  }
});

/* ---------- события и приём пациента в середине лечения ---------- */
const EVT = { mv: 'Начало ИВЛ / интубация', mvoff: 'Экстубация / конец ИВЛ', trach: 'Трахеостомия', surg: 'Операция', transf: 'Трансфузия', abx: 'Антибиотик начат / сменён', rrt: 'ЗПТ', cult: 'Посев', shock: 'Шок / вазопрессоры', other: 'Другое' };
function evView() {
  const p = P(); p.events ||= []; p.hand ||= {};
  const ev = p.events.map((e, i) => [e, i]).sort((a, b) => a[0].d < b[0].d ? -1 : 1);
  return sec('Пациент принят в середине лечения', `<p class="mini">Если пациента передали не с первых суток: укажите дату, с которой ведёте, и кумулятивный баланс на эту дату — дальше баланс будет считаться от него. Прошлые сутки можно открыть и дополнить (анализы, баланс) — нажмите на дату в шапке.</p>` +
    `<div class="grid"><label class="fld"><span class="fl">Веду с даты</span><span class="fi"><input type="date" data-row="P:hand.d" value="${p.hand.d || ''}"></span></label><label class="fld"><span class="fl">Кумулятивный баланс на эту дату</span><span class="fi"><input type="text" inputmode="decimal" data-row="P:hand.bal0" data-t="n" value="${isN(p.hand.bal0) ? p.hand.bal0 : ''}" placeholder="например, +3200"><em>мл</em></span></label><label class="fld w"><span class="fl">Что известно на момент передачи</span><span class="fi"><textarea data-row="P:hand.note" rows="2" placeholder="Операции, осложнения, АБТ, особенности">${esc(p.hand.note || '')}</textarea></span></label></div>` +
    `<h4>Важные события</h4>${ev.map(([e, i]) => `<div class="brow ev"><input type="date" data-row="P:events.${i}.d" data-t="c" value="${e.d || ''}"><select data-row="P:events.${i}.cat" data-t="c">${Object.entries(EVT).map(([k, t]) => `<option value="${k}" ${e.cat === k ? 'selected' : ''}>${t}</option>`).join('')}</select><input type="text" data-row="P:events.${i}.t" value="${esc(e.t || '')}" placeholder="подробности"><button type="button" class="x" data-a="evDel" data-i="${i}" aria-label="Удалить событие">×</button></div>`).join('') || '<p class="mini">Нет событий.</p>'}` +
    `<div class="chips">${Object.entries(EVT).map(([k, t]) => `<button type="button" class="chip" data-a="evAdd" data-k2="${k}">+ ${t}</button>`).join('')}</div><p class="mini">«Начало ИВЛ» старше 48 ч без экстубации и операция за последний месяц сами отмечаются в факторах риска (стресс-язвы, ВТЭО).</p>`);
}
A.evAdd = x => { (P().events ||= []).push({ id: uid(), d: P().day, cat: x.dataset.k2, t: '' }); save(); render(true); };
A.evDel = x => { P().events.splice(+x.dataset.i, 1); save(); render(true); };

/* ---------- перенос между устройствами ---------- */
reg({
  id: 'sync', g: 'Катетеры и карта', t: 'Перенос и резервная копия', s: 'файл .json между устройствами',
  sum() { const t = S.set.lastBackup; return t ? 'копия ' + new Date(t).toLocaleDateString('ru-RU') : 'копий не было'; },
  view() {
    const t = S.set.lastBackup;
    return sec('Сохранить', `<p class="mini">${t ? `Последняя копия: ${new Date(t).toLocaleString('ru-RU')}.` : 'Резервная копия ещё не сохранялась.'} Файл можно отправить себе в мессенджер, почту, AirDrop или сохранить в «Файлы» / iCloud.</p><div class="row wrap"><button type="button" class="btn" data-a="backup">Все пациенты (.json)</button><button type="button" class="btn ghost" data-a="exportOne">Только «${esc(P().name)}»</button><button type="button" class="btn ghost" data-a="copyJson">Скопировать как текст</button></div>`) +
      sec('Загрузить на этом устройстве', `<label class="drop" id="drop"><input type="file" accept=".json,application/json,text/plain" id="restore"><b>Выбрать файл .json</b><span>или перетащите его сюда</span></label><details class="more"><summary>Вставить текст копии (если файл пришёл сообщением)</summary><div><label class="fld w"><span class="fi"><textarea id="pasteJson" rows="4" placeholder="Вставьте сюда текст, начинающийся с {"></textarea></span></label><button type="button" class="btn" data-a="pasteImport">Загрузить из текста</button></div></details>`) +
      sec('Как перенести', steps(['На старом устройстве: «Все пациенты (.json)» → отправить файл себе.', 'На новом: открыть приложение с экрана «Домой» → этот раздел → «Выбрать файл .json».', 'Совпадающих пациентов можно заменить или сохранить копией — приложение спросит.'])) + `<div id="out"></div>`;
  },
  out() { let s = ''; try { s = (JSON.stringify(S).length / 1024).toFixed(0); } catch (e) { } return `<p class="mini">Сейчас в памяти: ${Object.keys(S.pts).length} пациент(ов), ≈ ${s} КБ.${persistState ? ' Постоянное хранилище: ' + persistState + '.' : ''}</p>`; }
});
let persistState = '';
const pack = (type, data) => JSON.stringify({ app: 'icu-ref', v: APP_VER, type, date: new Date().toISOString(), ...data });
A.backup = async () => { await saveFile(new Blob([pack('backup', { pts: S.pts })], { type: 'application/json' }), `orit-kopiya-${today()}.json`); S.set.lastBackup = Date.now(); save(); if (view === 'sync' || view === 'home') render(true); };
A.exportOne = () => saveFile(new Blob([pack('patient', { patient: P() })], { type: 'application/json' }), `orit-${(P().name || 'pacient').replace(/[^\p{L}\p{N}]+/gu, '_')}-${today()}.json`);
A.copyJson = async () => { const t = pack('backup', { pts: S.pts }); try { await navigator.clipboard.writeText(t); S.set.lastBackup = Date.now(); save(); toast('Скопировано — вставьте в сообщение себе'); } catch (e) { dlg(`<p>Скопируйте текст вручную:</p><textarea class="ta" rows="8">${esc(t)}</textarea>`, [{ t: 'Закрыть' }]); } };
A.pasteImport = () => importText($('#pasteJson').value);
function importText(txt) {
  let o; try { o = JSON.parse(txt.trim()); } catch (e) { toast('Это не похоже на копию справочника'); return; }
  const pts = o.pts ? o.pts : o.patient ? { [o.patient.id]: o.patient } : (o.id && o.days ? { [o.id]: o } : null);
  if (!pts) { toast('В файле нет пациентов'); return; }
  const list = Object.values(pts); const clash = list.filter(p => S.pts[p.id]);
  const doIt = mode => { for (const p of list) { if (S.pts[p.id] && mode === 'copy') { const c = JSON.parse(JSON.stringify(p)); c.id = uid(); c.name += ' (копия)'; S.pts[c.id] = c; } else S.pts[p.id] = p; } if (list.length === 1) S.cur = (S.pts[list[0].id] && mode !== 'copy') ? list[0].id : S.cur; save(); render(); toast(`Загружено пациентов: ${list.length}`); };
  const names = list.slice(0, 4).map(p => esc(p.name)).join(', ') + (list.length > 4 ? '…' : '');
  if (clash.length) dlg(`<p>В файле: ${names}. ${clash.length} уже есть на этом устройстве.</p>`, [{ t: 'Отмена', cls: 'ghost' }, { t: 'Сохранить копией', cls: 'ghost', f: () => doIt('copy') }, { t: 'Заменить', f: () => doIt('replace') }]);
  else dlg(`<p>Загрузить: ${names}?</p>`, [{ t: 'Отмена', cls: 'ghost' }, { t: 'Загрузить', f: () => doIt('replace') }]);
}
document.addEventListener('change', e => { if (e.target.id === 'restore' && e.target.files[0]) { e.target.files[0].text().then(importText); e.target.value = ''; } });
document.addEventListener('dragover', e => { const d = e.target.closest && e.target.closest('#drop'); if (d) { e.preventDefault(); d.classList.add('over'); } });
document.addEventListener('dragleave', e => { const d = e.target.closest && e.target.closest('#drop'); if (d) d.classList.remove('over'); });
document.addEventListener('drop', e => { const d = e.target.closest && e.target.closest('#drop'); if (!d) return; e.preventDefault(); d.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) f.text().then(importText); });
A.snooze = () => { S.set.snooze = Date.now(); save(); render(true); };
function backupBanner() {
  const has = Object.values(S.pts).some(p => Object.keys(p.days).length);
  const last = S.set.lastBackup || 0, sn = S.set.snooze || 0;
  if (!has || Date.now() - last < 3 * 864e5 || Date.now() - sn < 864e5) return '';
  const d = last ? Math.floor((Date.now() - last) / 864e5) : null;
  return `<div class="call warn bb"><b>${d ? `Резервной копии нет ${d} дн.` : 'Резервная копия ещё не сохранялась.'}</b> Данные хранятся только на этом устройстве. <span class="row wrap"><button type="button" class="btn sm" data-a="backup">Сохранить копию</button><button type="button" class="btn sm ghost" data-a="snooze">Позже</button></span></div>`;
}

// индексы ИВЛ и отлучения — всё, что можно посчитать из введённого
function ventIndices(ib, f) {
  const vt = n('v_vt'), rr = n('v_rr'), peep = n('v_peep'), pk = n('v_ppeak'), pl = n('v_pplat'), ps = n('v_ps');
  const rs = na('v_rrs'), vts = na('v_vts'), nif = n('w_nif'), p01 = n('w_p01'), pocc = n('v_pocc'), pps = n('v_pplps'), pao2 = n('pao2'), paco2 = n('paco2');
  const sao2 = n('sao2') ?? n('spo2');
  let r = '';
  const mv = C.minVent(vt, rr); if (isN(mv)) r += res('Минутная вентиляция', fmt(mv, 1), 'л/мин', isN(ib) ? `${fmt(mv * 1000 / ib)} мл/кг/мин ИдМТ; норма ≈ 100` : '');
  const cd = C.cdyn(vt, pk, peep); if (isN(cd)) r += res('Динамическая податливость', fmt(cd, 1), 'мл/см вод. ст.', `${nokr()}ДО / (Pпик − PEEP)`);
  const cs = C.cstat(vt, pl, peep); if (isN(cs) && isN(n('v_flow')) && isN(pk) && isN(pl) && n('v_flow') > 0) { const rw = (pk - pl) / (n('v_flow') / 60); r += res('Постоянная времени τ', fmt(cs / 1000 * rw, 2), 'с', `${nokr()}C × R; полный выдох ≈ 3–5 τ = ${fmt(3 * cs / 1000 * rw, 1)}–${fmt(5 * cs / 1000 * rw, 1)} с`); }
  if (isN(n('v_peepi'))) r += res('PEEPi (ауто-PEEP)', fmt(n('v_peepi')), 'см вод. ст.', n('v_peepi') > 5 ? 'гиперинфляция: удлинить выдох, снизить ЧД/ДО, бронходилататоры' : '', n('v_peepi') > 5 ? 'warn' : '');
  let rsbi = null; if (isN(rs) && isN(vts) && vts > 0) { rsbi = rs / (vts / 1000); r += res('Индекс Тобина (RSBI)', fmt(rsbi), 'дых/мин/л', `${kr('ards')}< 105 — критерий отлучения; ≤ 70 — комфортно${auto('v_rrs') && !isN(n('v_rrs')) ? ' · по параметрам аппарата (спонтанный режим)' : ''}`, rsbi >= 105 ? 'bad' : 'ok'); }
  if (isN(p01)) r += res('P0,1', fmt(p01, 1), 'см вод. ст.', `${kr('ards')}1–3 — дополнительный критерий отлучения. ${nokr()}< 1 — низкий драйв (избыточная поддержка?); > 3,5–4 — высокий драйв / нагрузка`, p01 >= 1 && p01 <= 3 ? 'ok' : 'warn');
  if (isN(nif)) r += res('NIF / MIP', fmt(nif), 'см вод. ст.', `${kr('ards')}≤ −20 (по модулю ≥ 20) — дополнительный критерий; ${nokr()}≤ −30 — хорошая сила`, Math.abs(nif) >= 20 ? 'ok' : 'bad');
  if (isN(pocc)) { const pm = C.pmusOcc(pocc), dpl = C.dPLdyn(pk, peep, pocc); r += res('Pmus по ΔPocc', fmt(pm, 1), 'см вод. ст.', `${nokr()}≈ ¾ |ΔPocc| (Bertoni 2019): 5–10 — физиологично; > 15 — чрезмерное усилие; < 3–5 — избыточная поддержка`, pm > 15 ? 'bad' : pm < 3 ? 'warn' : 'ok'); if (isN(dpl)) r += res('ΔPL,dyn (транспульм. движущее)', fmt(dpl, 1), 'см вод. ст.', `${nokr()}(Pпик − PEEP) + ⅔ |ΔPocc|; > 20 — риск повреждения лёгких`, dpl > 20 ? 'bad' : 'ok'); }
  if (isN(pps) && isN(peep) && isN(ps)) { const pmi = pps - (peep + ps); r += res('PMI (индекс мышечного давления)', fmt(pmi, 1), 'см вод. ст.', `${nokr()}Pплато на PSV − (PEEP + PS); > 6 — высокое инспираторное усилие (ориентир)`, pmi > 6 ? 'warn' : 'ok'); }
  if (isN(n('v_vc')) && isN(ib)) r += res('ЖЕЛ', fmt(n('v_vc') / ib, 1), 'мл/кг ИдМТ', `${nokr()}≥ 10 мл/кг — классический критерий готовности к отлучению`, n('v_vc') / ib >= 10 ? 'ok' : 'warn');
  const pa = isN(f) ? C.pAO2(f, paco2) : null;
  if (isN(pa) && isN(pao2)) r += res('Градиент A–a', fmt(pa - pao2), 'мм рт. ст.', `${nokr()}PAO₂ ${fmt(pa)} (FiO₂ × 713 − PaCO₂/0,8); PaO₂/PAO₂ = ${fmt(pao2 / pa, 2)}`);
  const cr = C.crop(cd, nif, pao2, pa, rs ?? rr); if (isN(cr)) r += res('Индекс CROP', fmt(cr, 1), 'мл/дых', `${nokr()}Cdyn × |MIP| × (PaO₂/PAO₂) / ЧД; > 13 — вероятно успешное отлучение (Yang, Tobin 1991)`, cr > 13 ? 'ok' : 'warn');
  const iw = C.iwi(cs, sao2, rsbi); if (isN(iw)) r += res('Интегративный индекс отлучения (IWI)', fmt(iw), '', `${nokr()}Cstat × SaO₂ / RSBI; ≥ 25 — вероятно успешное отлучение (Nemer 2009)`, iw >= 25 ? 'ok' : 'warn');
  const os = C.osi(n('v_pmean'), f, n('spo2')); if (isN(os)) r += res('Индекс насыщения кислородом (OSI)', fmt(os, 1), '', `${nokr()}Pсреднее × FiO₂ × 100 / SpO₂ — замена OI без газов`);
  return r ? sec('Индексы ИВЛ и отлучения', `<div class="rs">${r}</div><p class="mini">Считаются сами, как только введены нужные параметры. В спонтанном режиме (PSV, CPAP) ЧД и ДО аппарата подставляются как спонтанные.</p>`) : '';
}
