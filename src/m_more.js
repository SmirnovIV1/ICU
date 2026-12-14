/* Состав растворов и сборка, динамика, ИВЛ, приём пациента, перенос между устройствами */

/* ---------- база растворов: ммоль/л, глюкоза г/л, осмолярность мОсм/л (теоретическая, по инструкциям) ---------- */
const SOLDB = {
  nacl09: { t: 'NaCl 0,9%', Na: 154, Cl: 154, osm: 308 },
  nacl045: { t: 'NaCl 0,45%', Na: 77, Cl: 77, osm: 154 },
  ringer: { t: 'Рингер', Na: 147, K: 4, Ca: 2.25, Cl: 156, osm: 309 },
  rl: { t: 'Рингера лактат', Na: 130, K: 4, Ca: 1.5, Cl: 109, lac: 28, osm: 273, n: 'состав зависит от производителя (Рингер-лактат / раствор Хартмана: Na 130–131, K 4–5,4, Ca 1,5–2)' },
  stero: { t: 'Стерофундин изотонический', Na: 145, K: 4, Ca: 2.5, Mg: 1, Cl: 127, ac: 24, mal: 5, osm: 309 },
  plyte: { t: 'Плазма-Лит 148', Na: 140, K: 5, Mg: 1.5, Cl: 98, ac: 27, gluc: 23, osm: 295, n: 'архивная российская инструкция; сверить маркировку' },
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
const SOL_SOURCES = {
  nacl09: NACLO9_SOURCE,
  stero: ['https://files.dev.lsgeotar.ru/public/76fht4GgbOcz4739Ab3t8A.pdf','Стерофундин изотонический · инструкция, РУ ЛП-№(011850)-(РГ-RU)'],
  plyte: ['https://medvestnik.ru/ls/a0e3f400-da8e-4de6-8ed2-6073786ccc0c.html','Плазма-Лит 148 · архивная российская инструкция'],
  mg25: MG_HEPTAHYDRATE
};
function mixCalc(b) {
  const base = SOLDB[b.base], adds = b.adds || [];
  if (!base || !(isN(b.vol) && b.vol > 0) || adds.some(a => !ADDS[a.k] || !isN(a.ml) || a.ml <= 0)) return null;
  if ((isN(b.hrs) && b.hrs <= 0) || (isN(b.ins) && b.ins < 0)) return null;
  const parts = [[base,b.vol], ...adds.map(a => [ADDS[a.k],a.ml])];
  const V = parts.reduce((sum,[,ml]) => sum + ml,0), liters = V / 1000;
  const mm = {};
  for (const [part,ml] of parts) {
    for (const [ion] of IONS) if (part[ion] > 0) mm[ion] = (mm[ion] || 0) + part[ion] * ml / 1000;
  }
  const osmN = parts.every(([part]) => isN(part.osm)) ? parts.reduce((sum,[part,ml]) => sum + part.osm * ml / 1000,0) : null;
  const osm = isN(osmN) ? osmN / liters : null;
  const glu = parts.reduce((sum,[part,ml]) => sum + (part.glu || 0) * ml / 1000,0);
  const per = Object.fromEntries(Object.entries(mm).map(([ion,amount]) => [ion,amount / liters]));
  const label = parts.map(([part,ml]) => `${part.t} ${fmt(ml, 2)} мл`).join(' + ') +
    (b.ins > 0 ? ` + инсулин ${fmt(b.ins, 2)} ЕД` : '');
  const partial = ['alb10','alb20','ream','remax'].includes(b.base) || b.ins > 0;
  const conflict = mm.Ca > 0 && mm.hco3 > 0 ? 'Кальций и гидрокарбонат в одном растворе: риск осадка.' :
    mm.Ca > 0 && mm.so4 > 0 ? 'Кальций и сульфат в одном растворе: риск осадка. Проверьте совместимость конкретных препаратов.' : '';
  return {V,parts,mm,per,osm:partial ? null : osm,osmN,glu,label,partial,conflict,
    comp:partial ? null : {...per,glu:glu / liters,osm}};
}
const bld = () => (S.set.bld ||= { base: 'stero', vol: 500, adds: [], hrs: null, ins: null });
reg({
  id: 'sol', g: 'Инфузия и баланс', t: 'Растворы: состав и сборка', s: 'ионы, осмолярность, добавки',
  sum() { const m = mixCalc(bld()); return m ? fmt(m.V, 2) + ' мл' + (isN(m.osm) ? ' · ' + fmt(m.osm, 2) + ' мОсм/л' : '') : ''; },
  view() {
    const b = bld();
    const addRow = (a, i) => `<div class="brow mix"><select data-bi="${i}" data-bf="k">${Object.entries(ADDS).map(([k, v]) => `<option value="${k}" ${a.k === k ? 'selected' : ''}>${v.t}</option>`).join('')}</select><span class="fi"><input type="text" inputmode="decimal" data-bi="${i}" data-bf="ml" value="${isN(a.ml) ? String(a.ml).replace('.', ',') : ''}"><em>мл</em></span><span class="vols">${(ADDS[a.k] || { ml: [] }).ml.map(v => `<button type="button" class="chip sol" data-a="addMl" data-i="${i}" data-ml="${v}">${v}</button>`).join('')}</span><button type="button" class="x" data-a="addDel" data-i="${i}" aria-label="Убрать добавку">×</button></div>`;
    return sec('Основа', `<label class="fld w"><span class="fl">Раствор</span><span class="fi"><select data-bf="base">${Object.entries(SOLDB).map(([k, v]) => `<option value="${k}" ${b.base === k ? 'selected' : ''}>${v.t}</option>`).join('')}</select></span></label>` +
      `<div class="row wrap">${[100, 200, 250, 400, 500, 1000].map(v => `<button type="button" class="chip sol" data-a="baseVol" data-ml="${v}" aria-pressed="${b.vol === v}">${v}</button>`).join('')}<span class="fi" style="flex:1;min-width:110px"><input type="text" inputmode="decimal" aria-label="Фактический объём основы, мл" data-bf="vol" value="${isN(b.vol) ? b.vol : ''}"><em>мл</em></span></div>`) +
      sec('Добавки', (b.adds || []).map(addRow).join('') + `<div class="chips">${Object.entries(ADDS).map(([k, v]) => `<button type="button" class="chip" data-a="addAdd" data-k2="${k}">+ ${v.t}</button>`).join('')}</div>` +
        grid(`<label class="fld"><span class="fl">Инсулин</span><span class="fi"><input type="text" inputmode="decimal" data-bf="ins" value="${isN(b.ins) ? b.ins : ''}"><em>ЕД</em></span></label>`, `<label class="fld"><span class="fl">Время введения</span><span class="fi"><input type="text" inputmode="decimal" data-bf="hrs" value="${isN(b.hrs) ? String(b.hrs).replace('.', ',') : ''}" placeholder="если известно"><em>ч</em></span></label>`)) +
      `<div id="out"></div>` +
      sec('', det('Состав всех растворов (на 1 л)', solTable()));
  },
  out() {
    const b = bld(), m = mixCalc(b);
    if (!m) return call('Укажите положительный объём основы и каждой добавки. Если указано время, оно должно быть больше нуля. Количество инсулина должно быть неотрицательным.');
    const {V,parts,mm,per,osm,osmN,glu,label,partial,conflict} = m;
    const rows = IONS.filter(([k]) => mm[k] > 0).map(([k,t]) =>
      `<tr><td>${t}</td><td>${fmt(mm[k], 3)} ммоль</td><td>${fmt(per[k], 3)} ммоль/л</td></tr>`).join('') +
      (glu > 0 ? `<tr><td>Глюкоза</td><td>${fmt(glu, 3)} г</td><td>${fmt(glu / (V / 1000), 3)} г/л</td></tr>` : '');
    let h = res('Конечный объём',fmt(V, 2),'мл',esc(label)) +
      res('Расчётная осмолярность',fmt(osm, 2),'мОсм/л',isN(osm) ? 'Теоретическая оценка' : 'Недостаточно данных о полном составе');
    if (partial) h += call('Ниже показаны количества только для компонентов с известным составом. Гидробаланс учтёт общий объём.');
    if (rows) h += `<div class="scroll"><table class="tb"><thead><tr><th>Компонент</th><th>Количество</th><th>Концентрация</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    h += calcDetails('Объём, ионы и осмолярность',[
      `Конечный объём = ${parts.map(([,ml]) => fmt(ml, 2)).join(' + ')} = ${fmt(V, 2)} мл.`,
      ...IONS.filter(([k]) => mm[k] > 0).map(([k,t]) => {
        const terms = parts.filter(([x]) => x[k] > 0).map(([x,ml]) => `(${fmt(x[k], 3)} × ${fmt(ml, 2)} / 1000)`);
        return `${t}: ${terms.join(' + ')} ≈ ${fmt(mm[k], 3)} ммоль; ${fmt(mm[k], 3)} / ${fmt(V / 1000, 5)} ≈ ${fmt(per[k], 3)} ммоль/л.`;
      }),
      isN(osm) ? `Осмолярность = Σ (мОсм/л × объём каждой части в л) / конечный объём в л = ${fmt(osmN, 3)} / ${fmt(V / 1000, 5)} ≈ ${fmt(osm, 2)} мОсм/л.` : '',
      'Объём основы — фактический объём после возможного отбора жидкости. К нему прибавляются все явно введённые объёмы добавок.'
    ]);
    if (b.hrs > 0) h += res('Средняя скорость раствора',fmt(V / b.hrs, 2),'мл/ч') +
      (mm.K > 0 ? res('Количество калия за час',fmt(mm.K / b.hrs, 3),'ммоль/ч') : '') +
      calcDetails('Скорость раствора и калия',[
        `${fmt(V, 2)} мл / ${fmt(b.hrs, 2)} ч ≈ ${fmt(V / b.hrs, 2)} мл/ч.`,
        mm.K > 0 ? `${fmt(mm.K, 3)} ммоль / ${fmt(b.hrs, 2)} ч ≈ ${fmt(mm.K / b.hrs, 3)} ммоль/ч.` : ''
      ]);
    if (b.ins > 0 && glu > 0) h += res('Глюкоза на единицу указанного инсулина',fmt(glu / b.ins, 2),'г/ЕД');
    if (conflict) h += call(conflict,'bad');
    else h += '<div class="row wrap"><button type="button" class="btn" data-a="mixBal">Записать введённый объём в гидробаланс</button><button type="button" class="btn ghost" data-a="mixSave">Сохранить в «Мои растворы»</button></div>';
    const sources = [...new Set([b.base,...(b.adds || []).map(a=>a.k)])].map(k=>SOL_SOURCES[k]).filter(Boolean);
    return h + det('Маркировка и совместимость','<p>Сверьте состав, лекарственную форму, совместимость и допустимый доступ по инструкции конкретного препарата и протоколу отделения.</p>' +
      sources.map(source => src(bloodSource(source))).join(''));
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
A.addAdd = x => { const k = x.dataset.k2; bld().adds.push({ k, ml: null }); save(); render(true); };
A.addMl = x => { bld().adds[+x.dataset.i].ml = +x.dataset.ml; save(); render(true); };
A.addDel = x => { bld().adds.splice(+x.dataset.i, 1); save(); render(true); };
A.mixBal = () => { const m = mixCalc(bld()); if (!m || m.conflict) return; D().bal.in.push({ c: 'inf', t: m.label, ml: m.V, comp: m.comp }); save(); toast(`В баланс за ${dShort(P().day)}: ${fmt(m.V)} мл`); };
A.mixSave = () => { const m = mixCalc(bld()); if (!m || m.conflict) return; (S.set.my ||= []).push({ n: m.label, ml: m.V, c: 'inf', comp: m.comp }); save(); toast('Сохранено в «Мои растворы» (Гидробаланс)'); };

/* ---------- динамика по суткам ---------- */
function withDay(iso, fn) { const p = P(); const old = p.day; p.day = iso; try { return fn(); } finally { p.day = old; } }
const DYN = [
  ['bal', 'Баланс за сутки', 'мл', d => { const b = balSum(d); return b.in || b.out ? b.bal : null; }],
  ['cum', 'Кумулятивный баланс', 'мл', (d, iso) => { const r = cumBal().rows.find(x => x.d === iso); return r ? r.cum : null; }],
  ['uo', 'Диурез', 'мл', d => { const v = d.f.uo24; if (isN(v)) return v; const b = balSum(d); return b.uo || null; }],
  ['sofa2', 'SOFA-2', 'баллов', () => {
    const points = scoreCoverage(C.sofa2(sofa2In()), SOFA2_SYSTEMS);
    return points.count === points.total ? points.sum : null;
  }],
  ['ne', 'Норадреналин', 'мкг/кг/мин', () => infDoses().ne || null],
  ['pf', 'PaO₂/FiO₂', ''],
  ['t', 'Температура', '°C'], ['hb', 'Гемоглобин', 'г/л'], ['plt', 'Тромбоциты', '×10⁹/л'], ['wbc', 'Лейкоциты', '×10⁹/л'], ['crp', 'СРБ', 'мг/л'], ['pct', 'Прокальцитонин', 'нг/мл'],
  ['cr', 'Креатинин', 'мкмоль/л'], ['urea', 'Мочевина', 'ммоль/л'], ['k', 'K⁺', 'ммоль/л'], ['na', 'Na⁺', 'ммоль/л'], ['lac', 'Лактат', 'ммоль/л'], ['glu', 'Глюкоза', 'ммоль/л'],
  ['cl', 'Хлорид', 'ммоль/л'], ['mg', 'Магний', 'ммоль/л'], ['phos', 'Фосфор', 'ммоль/л'],
  ['inr', 'МНО', ''], ['fib', 'Фибриноген', 'г/л'], ['bili', 'Билирубин', 'мкмоль/л'], ['alb', 'Альбумин', 'г/л'],
];
function dailyTrendPoint(key, calculate, iso) {
  const day = P().days[iso];
  if (key === 'pf') {
    for (const reading of hist('pao2',day).reverse()) {
      const ratio = oxygenRatioAt('pao2',reading.t || '',day);
      if (ratio) return {v:ratio.value,note:`PaO₂ ${fmt(ratio.reading.v, 2)} (${ratio.reading.t || 'б/вр'}) · FiO₂ ${fmt(ratio.oxygen.v, 2)}% (${ratio.oxygen.t || 'б/вр'})`};
    }
    return {v:null};
  }
  if (calculate) return {v:withDay(iso, () => calculate(day,iso))};
  const point = hist(key,day).at(-1);
  return point ? {v:point.v,note:point.t || 'время не указано'} : {v:null};
}
function dynSeries() {
  const dates = Object.keys(P().days).sort();
  return DYN.map(([k,t,u,calculate]) => ({ k,t,u,pts:dates.map(d => ({ d,...dailyTrendPoint(k,calculate,d) })).filter(point => isN(point.v)) }));
}
function spark(pts, u) {
  const W = 360, H = 110, pl = 24, pr = 24, pt = 18, pb = 18;
  const vs = pts.map(x => x.v); let mn = Math.min(...vs), mx = Math.max(...vs); if (mn === mx) { mn -= 1; mx += 1; }
  const x = i => pl + (pts.length === 1 ? (W - pl - pr) / 2 : i * (W - pl - pr) / (pts.length - 1)), y = v => pt + (1 - (v - mn) / (mx - mn)) * (H - pt - pb);
  const step = Math.ceil(pts.length / 7);
  return `<svg class="chart sp" viewBox="0 0 ${W} ${H}" role="img"><polyline class="cl" points="${pts.map((p, i) => x(i) + ',' + y(p.v)).join(' ')}"/>${pts.map((p, i) => `<circle class="cd" cx="${x(i)}" cy="${y(p.v)}" r="3"/>${i % step === 0 || i === pts.length - 1 ? `<text class="tx" x="${x(i)}" y="${y(p.v) - 7}">${fmt(p.v, Math.abs(p.v) < 10 ? 2 : 0)}</text><text class="tx" x="${x(i)}" y="${H - 3}">${dShort(p.d)}</text>` : ''}`).join('')}</svg>`;
}

/* ---------- ИВЛ ---------- */
const ARDS_SOURCE = ['https://intensive-care.ru/index.php/acc/article/view/776', 'КР по ОРДС у взрослых, пересмотр 2025'];
function ardsBand(pf,sf) {
  const index = isN(pf) ? pf : sf;
  const [severe,moderate,mild] = isN(pf) ? [100,200,300] : [148,235,315];
  const label = !(index>0) || index>mild ? '' : index<=severe ? 'тяжёлый' : index<=moderate ? 'среднетяжёлый' : 'лёгкий';
  return {index,label,edge:index===severe};
}
function ardsEdgeNote() {
  return '<p class="mini">Для значений ровно P/F 100 или S/F 148 в таблице российских КР есть разрыв. Здесь использована включительная граница тяжёлой степени по <a href="https://academic.oup.com/ajrccm/article/209/1/37/8427597" target="_blank" rel="noopener noreferrer">глобальному определению ОРДС</a>.</p>';
}
const PEEP_TAB = [
  ['0,30', '5'], ['0,30', '8'], ['0,30', '10'],
  ['0,40', '10'], ['0,40', '12'], ['0,40', '14'], ['0,40', '16'], ['0,40', '18'],
  ['0,50', '18'], ['0,50', '20'], ['0,60–0,70', '20'],
  ['0,80', '20–22'], ['0,90', '22'], ['1,00', '22–24']
];
reg({
  id: 'mv', g: 'Шкалы', t: 'ИВЛ: расчёты и ОРДС', s: 'ДО по ИдМТ, ΔP, податливость, PEEP/FiO₂',
  sum() { const p = P(); const i = C.ibw(p.height, p.sex); const vt = n('v_vt'); return vt > 0 && i > 0 ? `ДО ${fmt(vt / i, 1)} мл/кг ИдМТ` : isN(i) ? `ДО 6–8 мл/кг = ${fmt(6 * i)}–${fmt(8 * i)} мл` : ''; },
  view() {
    return sec('Параметры ИВЛ', sel('v_mode', [['', '—'], ...VMODES.map(m => [m, m])], { l: 'Режим', w: 1 }) + grid(num('v_ps', { l: 'PS / Pinsp', u: 'см вод. ст.' }), num('v_vt', { l: 'Дыхательный объём', u: 'мл' }), num('v_rr', { l: 'ЧД аппарата / общая', u: '/мин' }), num('v_peep', { l: 'PEEP', u: 'см вод. ст.' }), num('v_ppeak', { l: 'Pпик', u: 'см вод. ст.' }), num('v_pplat', { l: 'Pплато (пауза вдоха)', u: 'см вод. ст.' }))) +
      tog('v_intubated','Инвазивная ИВЛ в момент оценки оксигенации') +
      extraPanel('mechanics','Дополнительные измерения','Pсреднее, поток вдоха, EtCO₂',grid(num('v_pmean', { l: 'Pсреднее', u: 'см вод. ст.' }), num('v_flow', { l: 'Пиковый поток вдоха', u: 'л/мин', h: 'для сопротивления (VC, прямоугольный поток)' }), num('v_etco2', { l: 'EtCO₂', u: 'мм рт. ст.' })),['v_pmean','v_flow','v_etco2']) +
      sec('Газы', grid(num('fio2'), num('pao2'), num('paco2'), num('spo2'), num('ph'))) +
      extraPanel('wean','Отлучение · спонтанное дыхание / PS','ЧД, ДО, NIF, P0,1, ΔPocc, PMI, ЖЕЛ, PEEPi и целевой PaCO₂', grid(num('v_rrs', { l: 'ЧД спонтанная', u: '/мин' }), num('v_vts', { l: 'ДО спонтанный', u: 'мл' }), num('w_nif', { l: 'NIF / MIP (отриц. инсп. сила)', u: 'см вод. ст.', h: 'со знаком минус, например −25' }), num('w_p01', { l: 'P0,1', u: 'см вод. ст.' }), num('v_pocc', { l: 'ΔPocc (окклюзия на вдохе)', u: 'см вод. ст.', h: 'перепад при окклюзии на выдохе, напр. −10' }), num('v_pplps', { l: 'Pплато на PSV (пауза вдоха)', u: 'см вод. ст.', h: 'для PMI' }), num('v_vc', { l: 'ЖЕЛ', u: 'мл' }), num('v_peepi', { l: 'Ауто-PEEP (PEEPi)', u: 'см вод. ст.' }), num('v_tgtco2', { l: 'Целевой PaCO₂', u: 'мм рт. ст.', ph: '40' })),['v_rrs','v_vts','w_nif','w_p01','v_pocc','v_pplps','v_vc','v_peepi','v_tgtco2']) +
      extraPanel('readiness','Готовность к отлучению при ОРДС','Клинические критерии и подтверждение FiO₂',weaningClinicalView(),[...WEAN_CLINICAL.map(([k])=>k),'w_pfPair']) + ventJournalView() + `<div id="out"></div>` + `<a class="start ivl" href="https://smirnoviv1.github.io/IVL/" target="_blank" rel="noopener"><b>Режимы ИВЛ →</b><span>Режимы разных аппаратов, классы, тревоги и кривые — отдельное приложение</span></a>`;
  },
  out() {
    const p = P(); const ib = C.ibw(p.height, p.sex); if (!(ib > 0)) return need(['height', 'sex']) + ventJournalOut() + weaningOut();
    const vt = n('v_vt'), rr = n('v_rr'), peep = n('v_peep'), pk = n('v_ppeak'), pl = n('v_pplat'), f = fio2f();
    let h = `<div class="bigs">${big('Идеальная (должная) масса', fmt(ib, 1), 'кг', `ДО 6 / 7 / 8 мл/кг: ${fmt(6 * ib)} / ${fmt(7 * ib)} / ${fmt(8 * ib)} мл`)}${vt > 0 ? big('Текущий ДО', fmt(vt / ib, 1), 'мл/кг ИдМТ', vt / ib > 8 ? 'выше 8 мл/кг' : vt / ib < 6 ? 'ниже 6 мл/кг' : '6–8 мл/кг', vt / ib > 8 ? 'bad' : 'ok') : ''}</div>`;
    let r = '';
    const dp = isN(pl) && isN(peep) && pl > peep && peep >= 0 ? pl - peep : null;
    if (isN(pl)) r += res('Давление плато', fmt(pl), 'см вод. ст.', pl > 30 ? 'выше 30 см вод. ст.' : '', pl > 30 ? 'warn' : '');
    if (isN(dp)) r += res('Движущее давление (ΔP)', fmt(dp), 'см вод. ст.', `Pплато − PEEP. ${nokr()}цель ≤ 15 (Amato 2015); ${dp > 18 ? 'КР: > 18 — фактор риска острого лёгочного сердца' : ''}`, dp > 15 ? 'bad' : 'ok');
    const cs = C.cstat(vt, pl, peep); if (isN(cs)) r += res('Статическая податливость', fmt(cs, 1), 'мл/см вод. ст.', 'ДО / (Pплато − PEEP); < 30 — сниженная', cs < 30 ? 'warn' : 'ok');
    const flow = n('v_flow'), co = n('paco2'), et = n('v_etco2'), mean = n('v_pmean');
    if (isN(pl) && isN(peep) && !isN(dp)) r += call('Проверьте давления. Для расчёта требуется Pплато > PEEP ≥ 0.', 'warn');
    if (isN(pk) && isN(pl) && pk < pl) r += call('Проверьте измерения. Pпик ниже Pплато.', 'warn');
    const rw = isN(pk) && pl > 0 && pk >= pl && flow > 0 ? (pk - pl) / (flow / 60) : null;
    if (isN(rw)) r += res('Сопротивление', fmt(rw, 1), 'см вод. ст./л/с', 'Оценка при постоянном потоке и пассивном вдохе');
    const mp = confirmedPower(get('v_mode'),get('v_mp_ok'),rr,vt,pk,pl,peep);
    if (isN(mp)) r += res('Механическая мощность', fmt(mp, 1), 'Дж/мин', 'Упрощённая оценка для VC-CMV при постоянном потоке без спонтанных усилий');
    else if (isN(C.mechPower(rr,vt,pk,pl,peep))) r += call('Для оценки механической мощности требуется VC-CMV. Подтвердите постоянный поток и отсутствие спонтанных усилий в журнале ИВЛ.');
    const vr = C.ventRatio(rr, vt, co, ib);
    if (isN(vr)) r += res('Ventilatory ratio', fmt(vr, 2), '', 'Отношение к расчётному ориентиру 1. Зависит в том числе от продукции CO₂.');
    const vd = co > 0 && et > 0 ? (co - et) / co : null;
    if (isN(vd)) r += res('Альвеолярное мёртвое пространство (AVDSf)', fmt(vd * 100,1), '%', vd < 0 ? 'EtCO₂ выше PaCO₂. Проверьте сопоставимость проб.' : 'Косвенная оценка по EtCO₂. Для физиологического VD/VT требуется CO₂ смешанного выдыхаемого газа.');
    const pairP = pairedOxygen('pao2'), pairS = pairedOxygen('spo2');
    const oi = C.oxIndex(mean, pairP?.fraction, n('pao2'));
    if (isN(oi)) r += res('Индекс оксигенации (OI)', fmt(oi, 1), '', 'Степень ОРДС у взрослых здесь по OI не определяется.');
    const pf = pairP?.value, sf = pairS?.value;
    if (isN(pf) || isN(sf)) {
      const {index,label,edge} = ardsBand(pf,sf);
      const ready = on('v_intubated') && peep >= 5;
      const note = !label ? 'Выше порога по оксигенации' : ready
        ? `${edge ? '' : kr('ards')}По оксигенации при инвазивной ИВЛ: ${label}. Для диагноза нужны остальные критерии ОРДС.`
        : 'Для градации подтвердите инвазивную ИВЛ и PEEP ≥ 5 на момент пробы.';
      h += `<div class="bigs">${big(isN(pf) ? 'PaO₂/FiO₂' : 'SpO₂/FiO₂', fmt(index,2), isN(pf) ? 'мм рт. ст.' : '', note, ready && label ? (label === 'тяжёлый' ? 'bad' : 'warn') : '')}</div>`;
      if (edge) h += ardsEdgeNote();
    } else if (isN(n('pao2')) || isN(n('spo2'))) h += call('Проверьте FiO₂ на момент пробы. Для S/F требуется SpO₂ ≤ 97%.', 'warn');
    h += `<div class="rs">${r}</div>`;
    h += ventIndices(ib, pairP?.fraction, pairS?.fraction);
    const tc = n('v_tgtco2') ?? 40;
    const target = rr > 0 && co > 0 && tc > 0 ? rr * co / tc : null;
    if (tc <= 0) h += call('Целевой PaCO₂ должен быть положительным.', 'warn');
    if (isN(target)) h += res(`ЧД для PaCO₂ ${fmt(tc)}`, fmt(target), '/мин', 'Оценка при неизменных ДО, доле мёртвого пространства и продукции CO₂.');
    const gasTimes = ['fio2','pao2','paco2','spo2','sao2'].filter(k=>isN(n(k))).map(k=>{
      const last = hist(k).at(-1);
      return `${lab(k)} · ${fmt(n(k),3)} · ${last && last.v === n(k) && last.t ? last.t : 'время не указано'}`;
    });
    if (gasTimes.length) h += det('Время исходных измерений', '<p class="mini">'+gasTimes.map(esc).join('<br>')+'</p><p class="mini">Для P/F и S/F используется FiO₂ на момент замера или раньше. Сверьте время газов и настройки ИВЛ. Для расчёта на определённый момент используйте журнал.</p>');
    if (isN(mp)) h += calcDetails('Механическая мощность', [
      'MP = 0,098 × ЧД × ДО (л) × (Pпик − ΔP / 2)',
      `0,098 × ${rr} × (${vt} / 1000) × (${pk} − ${fmt(dp,2)} / 2) ≈ ${fmt(mp,2)} Дж/мин`
    ], ['https://pmc.ncbi.nlm.nih.gov/articles/PMC8688297/', 'Механическая мощность при постоянном потоке']);
    if (isN(vr)) h += calcDetails('Ventilatory ratio', [
      'VR = ЧД × ДО (мл) × PaCO₂ / (ДМТ × 100 × 37,5)',
      `${rr} × ${vt} × ${co} / (${fmt(ib,2)} × 100 × 37,5) ≈ ${fmt(vr,3)}`
    ], ARDS_SOURCE);
    if ([rw,vd,oi,target].some(isN)) h += calcDetails('Сопротивление, газообмен и частота дыхания', [
      isN(rw) && `R = (Pпик − Pплато) / поток (л/с) = (${pk} − ${pl}) / (${flow} / 60) ≈ ${fmt(rw,2)} см вод. ст.·с/л`,
      isN(vd) && `AVDSf = (PaCO₂ − EtCO₂) / PaCO₂ × 100 % = (${co} − ${et}) / ${co} × 100 % ≈ ${fmt(vd*100,2)} %`,
      isN(oi) && `OI = Pсреднее × FiO₂ × 100 / PaO₂ = ${mean} × ${fmt(pairP?.fraction,4)} × 100 / ${n('pao2')} ≈ ${fmt(oi,2)}`,
      isN(target) && `ЧД × PaCO₂ / цель = ${rr} × ${co} / ${tc} ≈ ${fmt(target,2)} /мин${isN(n('v_tgtco2')) ? '' : ' (цель 40 по умолчанию)'}`
    ]);
    const base = p.sex === 'f' ? 45.5 : 50;
    h += calcDetails('Должная масса и дыхательный объём', [
      `ДМТ = ${fmt(base, 1)} + 0,91 × (${fmt(p.height, 2)} − 152,4) ≈ ${fmt(ib, 2)} кг`,
      vt > 0 ? `ДО на килограмм ДМТ = ${fmt(vt, 2)} / ${fmt(ib, 2)} ≈ ${fmt(vt / ib, 2)} мл/кг` : '',
      `Для диапазона 6–8 мл/кг: 6 × ДМТ ≈ ${fmt(6 * ib)} мл, 8 × ДМТ ≈ ${fmt(8 * ib)} мл`
    ], ARDS_SOURCE);
    if (isN(dp)) h += calcDetails('Движущее давление и статическая податливость', [
      `ΔP = Pплато − PEEP = ${fmt(pl, 2)} − ${fmt(peep, 2)} = ${fmt(dp, 2)} см вод. ст.`,
      isN(cs) ? `Cstat = ДО / ΔP = ${fmt(vt, 2)} / ${fmt(dp, 2)} ≈ ${fmt(cs, 2)} мл/см вод. ст.` : ''
    ]);
    if (isN(pf) || isN(sf)) h += calcDetails('Индексы оксигенации P/F и S/F', [
      ...(pairP ? oxygenRatioDetails('pao2',pairP) : []),
      ...(pairS ? oxygenRatioDetails('spo2',pairS) : [])
    ],ARDS_SOURCE);
    h += sec('ОРДС: что делать', steps([
      `${kr('ards')}ДО 6–8 мл/кг должной массы (${fmt(6 * ib)}–${fmt(8 * ib)} мл).`,
      `${kr('ards')}Цели: PaO₂ 90–105 мм рт. ст., SpO₂ 95–98%; PaO₂ > 150 нежелателен. PaCO₂ 30–50 (при тяжёлом ОРДС без патологии мозга допустимо до 60).`,
      `${kr('ards')}При настройке PEEP у интубированных пациентов с ОРДС оценивают ΔP и статическую податливость после пошагового изменения PEEP. Для применения таблицы FiO₂/PEEP см. условия ниже.`,
      `${kr('ards')}Прон-позиция при среднетяжёлом и тяжёлом ОРДС — не менее 16 ч в сутки; прекращать, если PaO₂/FiO₂ > 200 при PEEP < 10 держится ≥ 4 ч.`,
      `${kr('ards')}PaO₂/FiO₂ < 120 при PEEP > 5 и ДО 6–8 мл/кг — рекомендация 73 предусматривает нервно-мышечную блокаду цисатракурия безилатом в первые 48 ч после интубации.`,
      `${kr('ards')}Рекрутмент — только при высокой рекрутабельности, не дольше 60 с.`,
      `${kr('ards')}ЭКМО: PaO₂/FiO₂ < 80 не менее 6 ч при соблюдении протокола и/или pH < 7,25 при ЧД 35 и Pплато ≤ 30. На ЭКМО — ДО 3–6 мл/кг, ЧД 10–14, ΔP < 12.`,
      `${kr('ards')}Отлучение: PaO₂/FiO₂ > 300, кашель, нет бронхореи, индекс Тобина < 105. Тест спонтанного дыхания 30 мин: PS 4–8, PEEP ≤ 5; прекратить при ЧД > 35, ЧСС > 140, SpO₂ < 90%, САД < 90, участии вспомогательных мышц, ШКГ ≤ 13.`]));
    h += det('Таблица FiO₂ / PEEP · рекомендация 43', `<p class="mini">Для интубированных взрослых со среднетяжёлым или тяжёлым ОРДС, высоким потенциалом рекрутирования альвеол и без морбидного ожирения. Выбирают минимально достаточную комбинацию. PEEP указан в см вод. ст.</p>
      <div class="scroll"><table class="tb"><thead><tr><th scope="col">FiO₂, доля</th><th scope="col">PEEP, см вод. ст.</th></tr></thead><tbody>${PEEP_TAB.map(([f, p]) => `<tr><td>${f}</td><td>${p}</td></tr>`).join('')}</tbody></table></div>
      <p class="mini"><a href="${ARDS_SOURCE[0]}" target="_blank" rel="noopener noreferrer">${ARDS_SOURCE[1]} · таблица 4</a></p>`);
    h += ventJournalOut() + weaningOut();
    return h + basis([[true, 'ДО 6–8 мл/кг ДМТ, формулы ДМТ, Cstat, ΔP, ventilatory ratio, степени ОРДС, целевые газы, PEEP и таблица FiO₂/PEEP, прон-позиция, миорелаксанты, рекрутмент, ЭКМО, индекс Тобина, тест спонтанного дыхания', 'ards'], [false, 'Цель ΔP ≤ 15, механическая мощность, сопротивление, AVDSf, индекс оксигенации, расчёт ЧД по PaCO₂', 'Amato 2015; Gattinoni 2016; общепринятые формулы']]);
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
    `<div class="chips">${Object.entries(EVT).map(([k, t]) => `<button type="button" class="chip" data-a="evAdd" data-k2="${k}">+ ${t}</button>`).join('')}</div><p class="mini">События учитываются до выбранной даты. Если дата начала ИВЛ была два календарных дня назад, подтвердите превышение 48 часов вручную. С четвёртого дня без экстубации фактор учитывается автоматически.</p>`);
}
A.evAdd = x => { (P().events ||= []).push({ id: uid(), d: P().day, cat: x.dataset.k2, t: '' }); save(); render(true); };
A.evDel = x => { P().events.splice(+x.dataset.i, 1); save(); render(true); };

/* ---------- перенос между устройствами ---------- */
reg({
  id: 'sync', g: 'Катетеры и карта', t: 'Перенос и резервная копия', s: 'файл .json между устройствами',
  sum() { const t = S.set.lastBackup; return t ? 'копия ' + new Date(t).toLocaleDateString('ru-RU') : 'копий не было'; },
  view() {
    const t = S.set.lastBackup;
    return sec('Сохранить', `<p class="mini">${t ? `Последняя копия: ${new Date(t).toLocaleString('ru-RU')}.` : 'Резервная копия ещё не сохранялась.'} ${S.set.lastClipboardCopy ? 'Последнее копирование в буфер: ' + new Date(S.set.lastClipboardCopy).toLocaleString('ru-RU') + '.' : ''} Защищённый файл можно сохранить в «Файлы». Незащищённые копии содержат данные карт в открытом виде.</p><div class="row wrap"><button type="button" class="btn" data-a="backupEncrypted">Защищённая копия</button><button type="button" class="btn ghost" data-a="backup">Все пациенты без шифрования (.json)</button><button type="button" class="btn ghost" data-a="exportOne">Карта «${esc(P().name)}» без шифрования</button><button type="button" class="btn ghost" data-a="copyJson">Скопировать без шифрования</button></div>`) +
      sec('Загрузить на этом устройстве', `<label class="drop" id="drop"><input type="file" accept=".json,application/json,text/plain" id="restore"><b>Выбрать файл .json</b><span>или перетащите его сюда</span></label><details class="more"><summary>Вставить текст копии (если файл пришёл сообщением)</summary><div><label class="fld w"><span class="fi"><textarea id="pasteJson" rows="4" placeholder="Вставьте сюда текст, начинающийся с {"></textarea></span></label><button type="button" class="btn" data-a="pasteImport">Загрузить из текста</button></div></details>`) +
      sec('Черновики при конфликте вкладок', '<p class="mini">Изменения из устаревшей вкладки сохранены отдельно. Они не заменяют актуальные карты.</p><button type="button" class="btn ghost" data-a="showConflictDrafts">Открыть черновики</button>') +
      sec('Как перенести', steps(['На старом устройстве: выберите «Защищённая копия» и сохраните файл.', 'На новом: открыть приложение с экрана «Домой» → этот раздел → «Выбрать файл .json». Если копия защищена, введите пароль.', 'Совпадающих пациентов можно заменить или сохранить копией — приложение спросит.'])) + `<div id="out"></div>`;
  },
  out() { let s = ''; try { s = (JSON.stringify(S).length / 1024).toFixed(0); } catch (e) { } return `<p class="mini">Сейчас в памяти: ${Object.keys(S.pts).length} пациент(ов), ≈ ${s} КБ.${persistState ? ' Постоянное хранилище: ' + persistState + '.' : ''}</p>`; }
});
let persistState = '';
const pack = (type, data) => JSON.stringify({ app: 'icu-ref', v: APP_VER, type, date: new Date().toISOString(), ...data });
A.backup = async () => { const saved = await saveFile(new Blob([pack('backup', { pts: S.pts })], { type: 'application/json' }), `orit-kopiya-${today()}.json`); if (!saved) return; S.set.lastBackup = Date.now(); save(); if (view === 'sync' || view === 'home') render(true); };
A.exportOne = () => saveFile(new Blob([pack('patient', { patient: P() })], { type: 'application/json' }), `orit-${(P().name || 'pacient').replace(/[^\p{L}\p{N}]+/gu, '_')}-${today()}.json`);
A.copyJson = async () => { const t = pack('backup', { pts: S.pts }); try { await navigator.clipboard.writeText(t); S.set.lastClipboardCopy = Date.now(); save(); toast('Скопировано — вставьте в сообщение себе'); } catch (e) { dlg(`<p>Скопируйте текст вручную:</p><textarea class="ta" rows="8">${esc(t)}</textarea>`, [{ t: 'Закрыть' }]); } };
A.pasteImport = () => importText($('#pasteJson').value);
function readConflictDraft(key) {
  if (!key?.startsWith(DRAFT_PREFIX)) return null;
  try {
    const draft = JSON.parse(localStorage.getItem(key));
    return draft?.type === 'icu-conflict-draft' && draft.cards ? draft : null;
  } catch { return null; }
}
const exportConflictDraft = draft => saveFile(
  new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' }),
  'orit-chernovik-' + draft.at.replace(/[^0-9T]/g, '-') + '.json'
);
A.exportCurrentDraft = () => {
  const draft = makeConflictDraft();
  if (!Object.keys(draft.cards).length) return toast('В этой вкладке нет черновика карт');
  return exportConflictDraft(draft);
};
A.showConflictDrafts = () => {
  const drafts = [];
  try {
    for (let i=0; i<localStorage.length; i++) {
      const key=localStorage.key(i), draft=readConflictDraft(key);
      if (draft) drafts.push({key,draft});
    }
  } catch {
    return toast('Не удалось прочитать локальные черновики');
  }
  drafts.sort((a,b) => String(b.draft.at).localeCompare(String(a.draft.at)));
  const rows = drafts.map(({key,draft}) => `<div class="row wrap"><span>${esc(new Date(draft.at).toLocaleString('ru-RU'))} · карт: ${Object.keys(draft.cards).length}</span> <button type="button" class="btn sm" data-a="viewConflictDraft" data-id="${esc(key)}">Просмотреть</button></div>`).join('');
  dlg('<h3>Черновики из других вкладок</h3><p>Хранятся на устройстве без шифрования. Сравните с актуальной картой и перенесите нужные сведения вручную.</p>' + (rows || '<p>Черновиков пока нет.</p>'), [{ t: 'Закрыть' }]);
};
A.viewConflictDraft = b => {
  const key=b.dataset.id, draft=readConflictDraft(key);
  if (!draft) return A.showConflictDrafts();
  const names = Object.values(draft.cards).map(p=>esc(p.name || 'Карта')).join(', ');
  dlg(`<h3>Черновик, не актуальная карта</h3><p>${names}</p><textarea class="ta" rows="10" readonly aria-label="Содержимое черновика">${esc(JSON.stringify(draft.cards, null, 2))}</textarea>`, [
    {t:'К списку',f:A.showConflictDrafts},
    {t:'Скачать',f:()=>exportConflictDraft(draft)},
    {t:'Удалить черновик',cls:'danger',f:()=>dlg('<p>Удалить только этот черновик? Актуальные карты не изменятся.</p>',[
      {t:'Отмена',f:A.showConflictDrafts},
      {t:'Удалить',cls:'danger',f:()=>{
        try { localStorage.removeItem(key); } catch { toast('Не удалось удалить черновик'); }
        A.showConflictDrafts();
      }}
    ])}
  ]);
};
function importSummary(patient) {
  const days = Object.entries(patient.days);
  let measure = '', given = '';
  for (const [day,d] of days) {
    for (const points of Object.values(d.h || {})) {
      for (const point of points) {
        const stamp = day + ' ' + (point.t || '');
        if (stamp > measure) measure = stamp;
      }
    }
    if (!d.h && Object.keys(d.f || {}).some(k => TRACK.has(k) && isN(d.f[k])) && day > measure) measure = day;
    for (const records of Object.values(d.mar || {})) {
      for (const r of records) {
        if (!['g','p','x'].includes(r.st)) continue;
        const stamp = (r.actualDay || day) + ' ' + (r.at || r.t || '');
        if (stamp > given) given = stamp;
      }
    }
  }
  return `Суток: ${days.length} · Последний замер: ${esc(measure || 'нет')} · Последнее введение: ${esc(given || 'нет')}`;
}
function importText(txt) {
  let o; try { o = JSON.parse(txt.trim()); } catch (e) { toast('Это не похоже на копию справочника'); return; }
  if (!o || typeof o !== 'object') { toast('Некорректный файл'); return; }
  if (o.type === BACKUP_ENC) return openProtectedBackup(o,txt.length);
  const pts = o.pts ?? (o.patient && typeof o.patient === 'object' ? { [o.patient.id]: o.patient } : o.id && o.days ? { [o.id]: o } : null);
  if (!pts || typeof pts !== 'object' || Array.isArray(pts)) { toast('В файле нет пациентов'); return; }
  const list = Object.values(pts);
  const object = x => x && typeof x === 'object' && !Array.isArray(x);
  const dateOK = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && dAdd(v,0) === v;
  const rowsOK = v => v == null || (Array.isArray(v) && v.every(object));
  if (!list.length || new Set(list.map(p => p?.id)).size !== list.length || list.some(p => !object(p) ||
    !rowsOK(p.meds) || !rowsOK(p.events) || !rowsOK(p.lines) || (p.day != null && !dateOK(p.day)) || typeof p.id !== 'string' || !p.id || Object.hasOwn(Object.prototype,p.id) || !object(p.days) ||
    !Object.keys(p.days).every(dateOK) ||
    !Object.values(p.days).every(d => object(d) && rowsOK(d.inf) && object(d.f) && Array.isArray(d.bal?.in) && Array.isArray(d.bal?.out) &&
      Object.values(d.h || {}).every(a => Array.isArray(a) && a.every(object)) &&
      Object.values(d.mar || {}).every(a => Array.isArray(a) && a.every(object))))) {
    toast('Проверьте файл: структура карты не распознана'); return;
  }
  const names = list.map((p,i) => {
    const local = S.pts[p.id];
    const label = `<b>${esc(p.name)}</b>`;
    if (!local) return `<p>${label} · новая карта<br>${importSummary(p)}</p>`;
    return `<section class="card">${label}<p>На устройстве · ${importSummary(local)}</p><p>В файле · ${importSummary(p)}</p>
      <label>Действие <select id="importChoice${i}"><option value="copy">Сохранить отдельной копией</option><option value="keep">Оставить карту устройства</option><option value="replace">Заменить картой из файла</option></select></label></section>`;
  }).join('');
  dlg('<h3>Сравнение перед загрузкой</h3>' + names,[{t:'Отмена',cls:'ghost'},{t:'Применить',f:async()=>{
    const choices=list.map((_,i)=>$('#importChoice'+i)?.value);
    let count = 0;
    const saved=await commitState(()=>{
      const next={...S,pts:{...S.pts}};
      list.forEach((card,i)=>{
        const action=choices[i];
        if (action==='keep') return;
        const p=action==='copy' ? {...card,id:uid(),name:card.name+' (копия)'} : card;
        next.pts[p.id]=p;
        if (list.length===1) next.cur=p.id;
        count++;
      });
      return next;
    });
    if(!saved) { toast('Не удалось загрузить карты. Данные не изменены.'); return; }
    render(); toast('Загружено карт: ' + count);
  }}]);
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
function ventIndices(ib, f, saturationFio2) {
  const vt = n('v_vt'), rr = n('v_rr'), peep = n('v_peep'), pk = n('v_ppeak'), pl = n('v_pplat'), ps = n('v_ps');
  const rs = na('v_rrs'), vts = na('v_vts'), nif = n('w_nif'), p01 = n('w_p01'), pocc = n('v_pocc'), pps = n('v_pplps'), pao2 = n('pao2'), paco2 = n('paco2');
  const sao2 = n('sao2');
  let r = '';
  const mv = C.minVent(vt, rr); if (isN(mv)) r += res('Минутная вентиляция', fmt(mv, 1), 'л/мин', isN(ib) ? `${fmt(mv * 1000 / ib)} мл/кг/мин ИдМТ; норма ≈ 100` : '');
  const cd = C.cdyn(vt, pk, peep); if (isN(cd)) r += res('Динамическая податливость', fmt(cd, 1), 'мл/см вод. ст.', `${nokr()}ДО / (Pпик − PEEP)`);
  const cs = C.cstat(vt, pl, peep); if (isN(cs) && isN(n('v_flow')) && isN(pk) && pk >= pl && n('v_flow') > 0) { const rw = (pk - pl) / (n('v_flow') / 60); r += res('Постоянная времени τ', fmt(cs / 1000 * rw, 2), 'с', `${nokr()}C × R; полный выдох ≈ 3–5 τ = ${fmt(3 * cs / 1000 * rw, 1)}–${fmt(5 * cs / 1000 * rw, 1)} с`); }
  if (isN(n('v_peepi'))) r += res('PEEPi (ауто-PEEP)', fmt(n('v_peepi')), 'см вод. ст.', n('v_peepi') > 5 ? 'гиперинфляция: удлинить выдох, снизить ЧД/ДО, бронходилататоры' : '', n('v_peepi') > 5 ? 'warn' : '');
  let rsbi = null; if (rs > 0 && vts > 0) { rsbi = rs / (vts / 1000); r += res('Индекс Тобина (RSBI)', fmt(rsbi), 'дых/мин/л', `${kr('ards')}< 105 — критерий отлучения; ≤ 70 — комфортно${auto('v_rrs') && !isN(n('v_rrs')) ? ' · по параметрам аппарата (спонтанный режим)' : ''}`, rsbi >= 105 ? 'bad' : 'ok'); }
  if (isN(p01)) r += res('P0,1', fmt(p01, 1), 'см вод. ст.', `${kr('ards')}1–3 — дополнительный критерий отлучения. ${nokr()}< 1 — низкий драйв (избыточная поддержка?); > 3,5–4 — высокий драйв / нагрузка`, p01 >= 1 && p01 <= 3 ? 'ok' : 'warn');
  if (isN(nif)) r += res('NIF / MIP', fmt(nif), 'см вод. ст.', `${kr('ards')}< −20 — дополнительный критерий при ОРДС`, nif < -20 ? 'ok' : 'warn');
  if (isN(pocc)) { const pm = C.pmusOcc(pocc), dpl = C.dPLdyn(pk, peep, pocc); r += res('Pmus по ΔPocc', fmt(pm, 1), 'см вод. ст.', `${nokr()}≈ ¾ |ΔPocc| (Bertoni 2019): 5–10 — физиологично; > 15 — чрезмерное усилие; < 3–5 — избыточная поддержка`, pm > 15 ? 'bad' : pm < 3 ? 'warn' : 'ok'); if (isN(dpl)) r += res('ΔPL,dyn (транспульм. движущее)', fmt(dpl, 1), 'см вод. ст.', `${nokr()}(Pпик − PEEP) + ⅔ |ΔPocc|; > 20 — риск повреждения лёгких`, dpl > 20 ? 'bad' : 'ok'); }
  if (isN(pps) && isN(peep) && isN(ps)) { const pmi = pps - (peep + ps); r += res('PMI (индекс мышечного давления)', fmt(pmi, 1), 'см вод. ст.', `${nokr()}Pплато на PSV − (PEEP + PS); > 6 — высокое инспираторное усилие (ориентир)`, pmi > 6 ? 'warn' : 'ok'); }
  if (isN(n('v_vc')) && isN(ib)) r += res('ЖЕЛ', fmt(n('v_vc') / ib, 1), 'мл/кг ИдМТ', `${nokr()}≥ 10 мл/кг — классический критерий готовности к отлучению`, n('v_vc') / ib >= 10 ? 'ok' : 'warn');
  const estimate = f > 0 && paco2 > 0 ? C.pAO2(f, paco2) : null;
  const pa = estimate > 0 ? estimate : null;
  if (isN(pa) && pao2 > 0) r += res('Градиент A–a', fmt(pa - pao2), 'мм рт. ст.', `${nokr()}PAO₂ ${fmt(pa)} (FiO₂ × 713 − PaCO₂/0,8); PaO₂/PAO₂ = ${fmt(pao2 / pa, 2)}`);
  const cr = C.crop(cd, nif, pao2, pa, rs ?? rr); if (isN(cr)) r += res('Индекс CROP', fmt(cr, 1), 'мл/дых', `${nokr()}Cdyn × |MIP| × (PaO₂/PAO₂) / ЧД; > 13 — вероятно успешное отлучение (Yang, Tobin 1991)`, cr > 13 ? 'ok' : 'warn');
  const iw = C.iwi(cs, sao2, rsbi); if (isN(iw)) r += res('Интегративный индекс отлучения (IWI)', fmt(iw), '', `${nokr()}Cstat × SaO₂ / RSBI; ≥ 25 — вероятно успешное отлучение (Nemer 2009)`, iw >= 25 ? 'ok' : 'warn');
  const os = C.osi(n('v_pmean'), saturationFio2, n('spo2')); if (isN(os)) r += res('Индекс насыщения кислородом (OSI)', fmt(os, 1), '', `${nokr()}Pсреднее × FiO₂ × 100 / SpO₂ — замена OI без газов`);
  const flow = n('v_flow');
  const details = [
    isN(mv) && `Минутная вентиляция = ${vt} × ${rr} / 1000 ≈ ${fmt(mv,2)} л/мин`,
    isN(cd) && `Cdyn = ${vt} / (${pk} − ${peep}) ≈ ${fmt(cd,2)} мл/см вод. ст.`,
    isN(cs) && isN(pk) && pk >= pl && flow > 0 && `τ = ${fmt(cs,3)} / 1000 × (${pk} − ${pl}) / (${flow} / 60) ≈ ${fmt(cs/1000*(pk-pl)/(flow/60),3)} с`,
    isN(rsbi) && `RSBI = ${rs} / (${vts} / 1000) ≈ ${fmt(rsbi,2)} дых/мин/л`,
    isN(pocc) && `Pmus ≈ 0,75 × |${pocc}| ≈ ${fmt(C.pmusOcc(pocc),2)} см вод. ст.`,
    isN(C.dPLdyn(pk,peep,pocc)) && `ΔPL,dyn ≈ (${pk} − ${peep}) + ⅔ × |${pocc}| ≈ ${fmt(C.dPLdyn(pk,peep,pocc),2)} см вод. ст.`,
    [pps,peep,ps].every(isN) && `PMI = ${pps} − (${peep} + ${ps}) ≈ ${fmt(pps-peep-ps,2)} см вод. ст.`,
    isN(n('v_vc')) && `ЖЕЛ / ДМТ = ${n('v_vc')} / ${fmt(ib,2)} ≈ ${fmt(n('v_vc')/ib,2)} мл/кг`,
    isN(pa) && pao2 > 0 && `PAO₂ ≈ ${fmt(f,4)} × (760 − 47) − ${paco2} / 0,8 ≈ ${fmt(pa,2)} мм рт. ст. A–a ≈ ${fmt(pa,2)} − ${pao2} ≈ ${fmt(pa-pao2,2)} мм рт. ст.`,
    isN(cr) && `CROP = ${fmt(cd,2)} × |${nif}| × (${pao2} / ${fmt(pa,2)}) / ${rs ?? rr} ≈ ${fmt(cr,2)}`,
    isN(iw) && `IWI = ${fmt(cs,2)} × ${sao2} / ${fmt(rsbi,2)} ≈ ${fmt(iw,2)}. Использована артериальная SaO₂ в процентах.`,
    isN(os) && `OSI = ${n('v_pmean')} × ${fmt(saturationFio2,4)} × 100 / ${n('spo2')} ≈ ${fmt(os,2)}`
  ].filter(Boolean);
  return r ? sec('Индексы ИВЛ и отлучения', `<div class="rs">${r}</div><p class="mini">Для IWI нужна SaO₂. Индексы оценивают вместе с клинической картиной и пробой спонтанного дыхания.</p>` + (details.length ? calcDetails('Индексы ИВЛ и отлучения',details) : '')) : '';
}
