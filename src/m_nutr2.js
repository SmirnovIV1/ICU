/* Питание: фактически полученное (из баланса), рефидинг-синдром, фосфор */

// ПП: [название, [[объём мешка/флакона, ккал всего, аминокислоты г], …]] — по инструкциям (ГРЛС / Видаль / РЛС)
const lin = (vols, kcalL, aaL) => vols.map(v => [v, kcalL * v / 1000, aaL * v / 1000]);
const nfx = (vols, aa1250, cho1250) => vols.map(v => [v, (aa1250 * 4 + cho1250 * 4 + 475) * v / 1250, aa1250 * v / 1250]); // липиды 50 г = 475 ккал на 1250 мл
const PNDB = [
  ['Кабивен периферический', [[1440, 1000, 34], [1920, 1400, 45], [2400, 1700, 57]]],
  ['Кабивен центральный', [[1026, 900, 34], [1540, 1400, 51], [2053, 1900, 68]]],
  ['СМОФКабивен периферический', [[1206, 800, 38], [1448, 1000, 46], [1904, 1300, 60]]],
  ['СМОФКабивен центральный', [[986, 1100, 50], [1477, 1600, 75], [1970, 2200, 100]]],
  ['Нутрифлекс Липид Пери (40/80)', nfx([1250, 1875, 2500], 40, 80)],
  ['Нутрифлекс Липид Плюс (48/150)', nfx([1250, 1875, 2500], 48, 150)],
  ['Нутрифлекс Липид Спешл (70/180)', nfx([625, 1250, 1875, 2500], 71.8, 180)],
  ['Нутрифлекс 70/240 (без липидов)', [[1000, 1240, 70], [1500, 1860, 105]]],
  ['Оликлиномель N4-550E', lin([1000, 1500, 2000], 610, 22)],
  ['Оликлиномель N7-1000E', lin([1000, 1500, 2000], 1200, 40)],
  ['СМОФлипид 20%', lin([100, 250, 500], 2000, 0)],
  ['Липофундин МСТ/ЛСТ 20%', lin([100, 250, 500], 1908, 0)],
  ['Интралипид 20%', lin([100, 250, 500], 2000, 0)],
  ['Омегавен 10%', lin([50, 100], 1120, 0)],
  ['Жировая эмульсия 20% (другая)', lin([100, 250, 500], 2000, 0)],
  ['Аминоплазмаль Б. Браун Е 10', lin([250, 500, 1000], 400, 100)],
  ['Аминоплазмаль Е 15', lin([500], 600, 150)],
  ['Аминовен 10%', lin([500], 400, 100)],
  ['Аминовен 15%', lin([500], 600, 150)],
  ['Аминоплазмаль Гепа 10%', lin([500], 400, 100)],
  ['Дипептивен 20%', lin([50, 100], 800, 200)],
  ['Аминокислоты 10% (другие)', lin([250, 500], 400, 100)],
];
const PNALIAS = { 'СМОФКабивен': 'СМОФКабивен центральный', 'Аминокислоты 10%': 'Аминокислоты 10% (другие)' };
// энтеральные смеси: [название, объёмы упаковок, ккал/100 мл, белок г/100 мл] — по инструкциям производителей (Видаль / РЛС / сайты производителей)
const NUTEN = [
  ['Нутризон', [500, 1000], 100, 4.0], ['Нутризон с пищевыми волокнами', [1000], 103, 4.0], ['Нутризон Энергия', [500, 1000], 150, 6.0],
  ['Нутризон Эдванст Пептисорб', [500], 100, 4.0], ['Нутризон Протеин Эдванс (Протизон)', [500], 128, 7.5], ['Нутризон Протеин Интенс', [500], 126, 10],
  ['Нутризон Эдванст Диазон HEHP', [500], 150, 7.7],
  ['Фрезубин оригинал', [500, 1000], 100, 3.8], ['Фрезубин ВП Энергия', [500, 1000], 150, 7.5], ['Фрезубин Интенсив', [500], 122, 10], ['Фрезубин 2 ккал HP', [500], 200, 10],
  ['Пептамен АФ', [500], 152, 9.4], ['Нутриэн Стандарт', [1000], 100, 4.0],
];
const NUTPO = [
  ['Нутридринк', [200], 150, 5.9], ['Нутридринк Компакт Протеин', [125], 240, 14.4], ['Фрезубин Энергия напиток', [200], 150, 5.6],
  ['Фрезубин напиток 2 ккал', [200], 200, 10], ['Нутриэн Энергия', [200], 150, 6.0],
];
const myNut = () => S.set.myNut || [];
function pnMatch(t) { t = String(t || '').trim(); t = PNALIAS[t] || t; const m = myNut().find(x => x.c === 'pn' && x.n === t); if (m) return [m.n, [[100, m.k, m.p]]]; return PNDB.find(([nm]) => t === nm) || PNDB.find(([nm]) => t.startsWith(nm)) || null; }
function pnPer(m, ml) { const sz = m[1].reduce((a, b) => Math.abs(b[0] - ml) < Math.abs(a[0] - ml) ? b : a); return [ml * sz[1] / sz[0], ml * sz[2] / sz[0]]; }
// смесь для зонда или per os по названию: { k: ккал/мл, p: г белка/мл }
function nutProd(t) { t = String(t || '').trim(); const m = myNut().find(x => x.c !== 'pn' && x.n === t); if (m) return { k: m.k / 100, p: m.p / 100 }; const r = [...NUTEN, ...NUTPO].find(x => x[0] === t); return r ? { k: r[2] / 100, p: r[3] / 100 } : null; }
{
  const i = SOLS.findIndex(x => x[1] === 'pn'); const j = SOLS.findIndex(x => x[1] === 'en');
  if (i >= 0) SOLS[i] = ['Парентеральное', 'pn', PNDB.map(([nm, sz]) => [nm, sz.map(z => z[0])])];
  if (j >= 0) SOLS.splice(j, 1, ['Зонд', 'en', [['Смесь в зонд', [250, 500, 1000]], ...NUTEN.map(([nm, v]) => [nm, v]), ['Вода в зонд', [100, 200, 500]]]], ['Per os', 'po', [...NUTPO.map(([nm, v]) => [nm, v]), ['Вода, еда per os', [100, 200, 500]]]]);
}
{ const a0 = allSols; allSols = function () { const G = a0(); for (const g of G) { const add = myNut().filter(x => x.c === g[1] && !g[3]).map(x => [x.n, [x.ml || 100]]); if (add.length) g[2] = [...add, ...g[2]]; } return G; }; }
A.nutAdd = () => dlg(`<h3>Свой продукт питания</h3><p class="mini">Данные — с упаковки или из инструкции. Сохранится для всех пациентов и войдёт в профиль отделения.</p><div class="grid"><label class="fld w"><span class="fl">Название</span><span class="fi"><input id="nuN" type="text" placeholder="например, Ресурс 2.0"></span></label><label class="fld"><span class="fl">Куда</span><span class="fi"><select id="nuC"><option value="en">В зонд</option><option value="po">Per os</option><option value="pn">Парентерально</option></select></span></label><label class="fld"><span class="fl">Упаковка</span><span class="fi"><input id="nuV" type="text" inputmode="decimal" placeholder="500"><em>мл</em></span></label><label class="fld"><span class="fl">Энергия</span><span class="fi"><input id="nuK" type="text" inputmode="decimal" placeholder="150"><em>ккал/100 мл</em></span></label><label class="fld"><span class="fl">Белок / аминокислоты</span><span class="fi"><input id="nuP" type="text" inputmode="decimal" placeholder="6"><em>г/100 мл</em></span></label></div>`, [{ t: 'Отмена' }, { t: 'Сохранить', cls: 'pri', f: () => {
  const nm = $('#nuN').value.trim(), k = parse($('#nuK').value), pr = parse($('#nuP').value), v = parse($('#nuV').value);
  if (!nm || !isN(k)) { toast('Нужны название и энергия'); return; }
  (S.set.myNut ||= []).push({ n: nm, c: $('#nuC').value, k, p: isN(pr) ? pr : 0, ml: isN(v) ? v : 100 }); save(); render(true); toast('Сохранено: ' + nm); } }]);
A.nutDel = b => { S.set.myNut.splice(+b.dataset.i, 1); save(); render(true); };
// фильтр и кнопка «свой продукт» во вкладках питания «Гидробаланса»
{
  const v0 = MI.bal.view;
  MI.bal.view = function () {
    let h = v0(); const G = allSols(); const g = G[Math.min(S.set.balG || 0, G.length - 1)];
    if (g && ['en', 'po', 'pn'].includes(g[1]) && !g[3]) {
      h = h.replace('<div class="sols">', `<div class="sols">${g[2].length > 6 ? `<input type="search" id="solF" class="solf" placeholder="Найти: ${g[1] === 'pn' ? 'Кабивен, Нутрифлекс, Липофундин' : g[1] === 'po' ? 'Нутридринк' : 'Нутризон, Фрезубин'}…" aria-label="Фильтр продуктов">` : ''}`);
      const i0 = h.indexOf('</div></div></div>', h.indexOf('<div class="sols">')); const i = i0 > 0 ? i0 + 6 : -1;
      if (i > 0) h = h.slice(0, i) + `<button type="button" class="chip" data-a="nutAdd">+ свой продукт питания</button><p class="mini">Калории и белок посчитаются в «Питании» сами${g[1] === 'en' ? '. «Смесь в зонд» — по ккал/мл, указанным в «Питании»' : g[1] === 'po' ? '. Простое «Per os» (вода, еда) в калории не входит' : ''}.</p>` + h.slice(i);
    }
    return h;
  };
  const r0 = render; render = function (...a) { const x = r0.apply(this, a); const t = document.querySelector('.ptabs [aria-selected="true"]'); if (t) { const pr = t.parentElement; if (t.offsetLeft < pr.scrollLeft || t.offsetLeft + t.offsetWidth > pr.scrollLeft + pr.clientWidth) pr.scrollLeft = t.offsetLeft - 12; } return x; };
  document.addEventListener('input', e => { if (e.target.id !== 'solF') return; const q = e.target.value.trim().toLowerCase(); document.querySelectorAll('.sols .solr').forEach(r => r.hidden = !!q && !r.textContent.toLowerCase().includes(q)); });
}

// настройки питания переходят на следующие сутки, пока их не изменят
const STICKY = new Set(['n_src', 'n_stab', 'n_kcalkg', 'n_prot', 'n_den', 'n_pd', 'n_hrs', 'n_m']);
const emptyV = v => v === undefined || v === null || v === '';
function stickyAt(k, iso) { const p = P(); const d = p.days[iso]; if (d && !emptyV(d.f[k])) return d.f[k]; const ks = Object.keys(p.days).filter(x => x < iso).sort().reverse(); for (const x of ks) { const v = p.days[x].f[k]; if (!emptyV(v)) return v; } return null; }
{ const g0 = get; get = function (k) { const v = g0(k); return emptyV(v) && STICKY.has(k) ? stickyAt(k, P().day) ?? v : v; }; }

Object.assign(F, {
  phos: { l: 'Фосфор неорганический', u: 'ммоль/л' },
  n_wl: { l: 'Потеря массы за 3–6 мес', u: '%', p: 1 },
  n_noeat: { l: 'Почти без питания до начала', u: 'сут', p: 1 },
});
TRACK.add('phos');
QR.phos = [0.05, 6];
SYN.phos = 'фосфор фосфат p';
{ const g = QG.find(x => x[0] === 'Биохимия'); if (g && !g[1].includes('phos')) g[1].splice(g[1].indexOf('mg') + 1, 0, 'phos'); }
{ const g = OBS_G.find(x => x[0] === 'Биохимия'); if (g && !g[1].includes('phos')) g[1].splice(g[1].indexOf('mg') + 1, 0, 'phos'); }
if (!LABK.includes('phos')) LABK.splice(LABK.indexOf('mg') + 1, 0, 'phos');

const dayNumOf = iso => dDiff(P().admit || P().day, iso) + 1;
const propKcalMl = 1.1; // пропофол 1% и 2% — в 10% жировой эмульсии: ≈ 1,1 ккал/мл

// что фактически получено за сутки — по записям баланса
function nutrGot(iso = P().day) {
  const d = P().days[iso]; const r = { kcal: 0, prot: 0, feed: 0, nn: 0, parts: [], unk: [] };
  if (!d) return r;
  const den = stickyAt('n_den', iso) ?? 1, pd = stickyAt('n_pd', iso) ?? 4;
  let en = 0, propMl = 0; const prod = {}; // по продуктам: { name: {ml, kcal, prot, kind} }
  const addP = (nm, kind, ml, kc, pr) => { const o = prod[nm] ||= { ml: 0, kcal: 0, prot: 0, kind }; o.ml += ml; o.kcal += kc; o.prot += pr; };
  for (const x of d.bal.in) {
    if (!isN(x.ml)) continue;
    if (x.c === 'en' || x.c === 'po') { const np = nutProd(x.t); if (np) addP(x.t, x.c, x.ml, x.ml * np.k, x.ml * np.p); else if (x.c === 'en' && !/вод/i.test(x.t || '')) en += x.ml; }
    else if (x.c === 'pn') { const m = pnMatch(x.t); if (m) { const [kc, aa] = pnPer(m, x.ml); addP(m[0], 'pn', x.ml, kc, aa); } else r.unk.push(x.t || 'без названия'); }
    else if (/пропофол/i.test(x.t || '')) propMl += x.ml;
  }
  const vMan = d.f.n_vol; const enMan = isN(vMan); if (enMan) en = vMan;
  if (en > 0 && (!(den > 0) || pd < 0)) r.unk.push('Смесь в зонд: уточните энергетическую плотность и количество белка');
  if (en > 0 && den > 0 && pd >= 0) r.parts.push({ t: 'Смесь в зонд', ml: en, kcal: en * den, prot: en * pd / 100, note: `${fmt(den, 2)} ккал/мл, белок ${fmt(pd, 1)} г/100 мл${enMan ? ' · объём введён вручную' : ''}`, food: 1, kind: 'en' });
  for (const [nm, o] of Object.entries(prod)) r.parts.push({ t: nm, ml: o.ml, kcal: o.kcal, prot: o.prot, note: { en: 'в зонд', po: 'per os', pn: 'парентерально' }[o.kind] + (myNut().some(x => x.n === nm) ? ' · свой продукт' : ' · состав по инструкции'), food: 1, kind: o.kind });
  const po = d.f.n_po_kcal; if (isN(po) && po > 0) r.parts.push({ t: 'Per os (еда)', kcal: po, prot: d.f.n_po_prot || 0, note: 'оценка вручную', food: 1, kind: 'po' });
  const legacy = (d.f.n_g5 || 0) * 0.05 + (d.f.n_g10 || 0) * 0.1 + (d.f.n_g40 || 0) * 0.4;
  const glu = ionsIn(d).glu + (isN(d.f.n_gman) ? d.f.n_gman : 0) + legacy;
  if (glu > 0) r.parts.push({ t: 'Глюкоза в растворах', kcal: glu * 3.4, prot: 0, note: `${fmt(glu)} г × 3,4 ккал`, nn: 1 });
  let pk = 0, pnote = '';
  if (propMl > 0) { pk = propMl * propKcalMl; pnote = `${fmt(propMl)} мл по балансу`; }
  else if (isN(d.f.n_prop)) { pk = d.f.n_prop * 24 * propKcalMl; pnote = `${fmt(d.f.n_prop, 1)} мл/ч × 24 ч`; }
  else if (String(d.f.sd_d || 'prop1').startsWith('prop') && isN(d.f.sd_rate)) { pk = d.f.sd_rate * 24 * propKcalMl; pnote = `${fmt(d.f.sd_rate, 1)} мл/ч из «Седации» × 24 ч`; }
  if (pk > 0) r.parts.push({ t: 'Пропофол (жировая эмульсия)', kcal: pk, prot: 0, note: pnote + ' · 1,1 ккал/мл', nn: 1 });
  // feed — нутритивная поддержка (смесь, ПП, per os); nn — калории лекарств и глюкозы
  r.nn = 0; for (const x of r.parts) { r.kcal += x.kcal; r.prot += x.prot; if (x.food) r.feed += x.kcal; else r.nn += x.kcal; }
  return r;
}
function feedStart() { const p = P(); const from = p.admit || Object.keys(p.days).sort()[0]; for (const iso of Object.keys(p.days).filter(x => !from || x >= from).sort()) if (nutrGot(iso).feed > 0) return iso; return null; }

/* ---------- рефидинг: риск по NICE CG32, признаки по ASPEN 2020 и Doig 2015 ---------- */
const RF_NICE = ['https://www.nice.org.uk/guidance/cg32/chapter/recommendations#what-to-give-in-hospital-and-the-community', 'NICE CG32 · критерии высокого риска'];
const RF_ASPEN = ['https://pubmed.ncbi.nlm.nih.gov/32115791/', 'ASPEN, 2020 · изменения электролитов в первые 5 суток'];
const RF_DOIG = ['https://pubmed.ncbi.nlm.nih.gov/26597128/', 'Doig и соавт. · исследование в ОРИТ, 2015'];
const RF_DRUG = /инсулин|фуросемид|торасемид|гидрохлортиазид|индапамид|спиронолактон|антацид|алмагел|фосфалюгель/i;
const RF_ELECTROLYTES = [['phos','Фосфор'], ['k','K⁺'], ['mg','Mg²⁺']];
function refeedRisk() {
  const bmi = bmiNow(), b = bmi > 0 ? bmi : null, wl = n('n_wl'), days = n('n_noeat');
  const low = binaryAssessment('rf_low');
  const historyFound = fl('alcohol') || on('fl_rfdrug') || fl('chemo') ||
    !!sTry(() => medsActive().some(m => RF_DRUG.test(m.name || '')));
  const history = historyFound ? true : binaryAssessment('rf_history');
  const criterion = (value, check) => isN(value) && value >= 0 ? check(value) : null;
  const items = [
    {t:'ИМТ < 16', ok:criterion(b,x => x < 16), M:1},
    {t:'Потеря массы > 15% за 3–6 месяцев', ok:criterion(wl,x => x > 15), M:1},
    {t:'Почти без питания > 10 суток', ok:criterion(days,x => x > 10), M:1},
    {t:'Низкие K⁺, фосфор или Mg²⁺ до начала питания', ok:low, M:1},
    {t:'ИМТ < 18,5', ok:criterion(b,x => x < 18.5), M:0},
    {t:'Потеря массы > 10% за 3–6 месяцев', ok:criterion(wl,x => x > 10), M:0},
    {t:'Почти без питания > 5 суток', ok:criterion(days,x => x > 5), M:0},
    {t:'Алкоголь или инсулин, химиотерапия, антациды, диуретики', ok:history, M:0}
  ];
  const maj = items.filter(x => x.M && x.ok === true).length, min = items.filter(x => !x.M && x.ok === true).length;
  const doc = on('fl_rfdoc') || on('n_refeed') || fl('cachexia');
  const high = maj >= 1 || min >= 2 || doc;
  const extreme = (isN(b) && b > 0 && b < 14) || (isN(days) && days > 15);
  return {items, maj, min, doc, high, extreme, st:feedStart(), known:items.every(x => x.ok !== null)};
}

function refeedDx() {
  const st = get('rf_startDate'), tm = get('rf_startTime');
  const start = st && tm ? tAt(st, tm) : null;
  if (start === null || st > P().day) return null;
  const out = {st, tm, drops:[], series:[], rh:null};
  const days = Object.keys(P().days).filter(iso => iso <= P().day).sort();
  for (const [k,t] of RF_ELECTROLYTES) {
    const points = days.flatMap(iso => hist(k, P().days[iso]).filter(x => x.t && x.v > 0)
      .map(x => ({v:x.v, iso, tm:x.t, time:tAt(iso,x.t)}))).filter(x => x.time !== null).sort((a,b) => a.time - b.time);
    const before = points.findLast(x => x.time < start);
    const after = points.filter(x => x.time > start && x.time <= start + 120 * 3600000);
    const min = after.reduce((a,b) => !a || b.v < a.v ? b : a, null);
    if (!before || !min) { out.series.push({t,before,min}); continue; }
    const pct = Number(((before.v - min.v) / before.v * 100).toFixed(9));
    const item = {k,t,before,after:min,base:before.v,min:min.v,pct,iso:min.iso,
      g:pct > 30 ? 'снижение > 30%' : pct > 20 ? 'снижение > 20–30%' : 'снижение 10–20%'};
    out.series.push(item);
    if (pct >= 10) out.drops.push(item);
    if (k === 'phos') {
      const match = after.find(x => x.time <= start + 72 * 3600000 && x.v < 0.65 && Number((before.v - x.v).toFixed(9)) > 0.16);
      if (match) out.rh = {base:before.v,min:match.v,iso:match.iso,tm:match.tm};
    }
  }
  return out;
}
function refeedDynamics(dx) {
  if (!dx) return call('Укажите дату и время начала или возобновления питания для сравнения анализов до начала и в первые 120 ч.');
  const render = x => {
    if (!isN(x.pct)) return res(x.t,'—','',!x.before ? 'Нужен замер с временем до начала' : 'Нужен замер в первые 120 ч');
    const before = `${fmt(x.base, 3)} ммоль/л (${dRu(x.before.iso)} ${x.before.tm})`;
    const after = `${fmt(x.min, 3)} ммоль/л (${dRu(x.after.iso)} ${x.after.tm})`;
    return res(x.t,sgn(x.pct, 2),'%',x.pct >= 10 ? x.g : 'Изменение от исходного уровня', x.pct >= 10 ? 'warn' : '') +
      calcDetails(x.t + ' · изменение', [
        `${before} → ${after}. Положительный процент означает снижение.`,
        `100 × (${fmt(x.base, 3)} − ${fmt(x.min, 3)}) / ${fmt(x.base, 3)} ≈ ${sgn(x.pct, 2)}%.`,
        'Возрастает риск и при органной дисфункции или дефиците тиамина. Интерпретация категории требует клинической оценки.'
      ],RF_ASPEN);
  };
  return sec('Электролиты после начала питания',
    res('Начало питания',dRu(dx.st) + ' ' + dx.tm) + dx.series.map(render).join('') +
    (dx.rh ? call(`Фосфор снизился с ${fmt(dx.rh.base, 3)} до ${fmt(dx.rh.min, 3)} ммоль/л в первые 72 ч. Сопоставьте с возможным рефидингом. ${bloodSource(RF_DOIG)}`,'warn') : ''));
}

const MNUTRIC_ITEMS = {age:'Возраст',apache:'Исходный APACHE II',sofa:'Исходная SOFA (1996)',comorb:'Сопутствующие заболевания',daysPre:'Время в стационаре до ОРИТ'};
const MNUTRIC_STATES = [['', 'Не оценено'], ['no','Нет'], ['true','Да']];

function nutritionRiskSource() {
  return '<p class="mini"><a href="https://www.mediasphera.ru/issues/anesteziologiya-i-reanimatologiya/2026/4/1020175632026041006" target="_blank" rel="noopener noreferrer">ФАР · периоперационная нутритивная поддержка, 2026, рекомендация 3</a></p>';
}
function mnutricLegacyPre() {
  return get('mnPre') == null && P().days[P().admit]?.f?.n_pre === true;
}
function mnutricView() {
  return sec('Нутритивный риск · mNUTRIC', '<p class="mini">Введите полные исходные баллы при поступлении в ОРИТ из <a href="#apache">APACHE II</a> и <a href="#sofa">SOFA (1996)</a>. В mNUTRIC используется исходная SOFA.</p>' +
    grid(num('age'), num('mnApache', {l:'Исходный APACHE II',u:'балл.'}), num('mnSofa', {l:'Исходная SOFA (1996)',u:'балл.'}),
      sel('mnComorb', MNUTRIC_STATES, {l:'Два или более сопутствующих заболевания'}),
      sel('mnPre', MNUTRIC_STATES, {l:'В стационаре ≥ 1 суток до ОРИТ',def:mnutricLegacyPre() ? 'true' : ''})) +
    '<p class="mini"><a href="#sc2">NRS-2002 · вкладка в «Других шкалах»</a></p>');
}
function mnutricResult() {
  const age = n('age'), apache = n('mnApache'), sofa = n('mnSofa');
  const comorb = binaryAssessment('mnComorb'), daysPre = mnutricLegacyPre() ? true : binaryAssessment('mnPre');
  const points = C.mnutricPoints({age,apache,sofa,comorb,daysPre});
  const {count,total,sum} = scoreCoverage(points, MNUTRIC_ITEMS);
  return sec('Результат mNUTRIC', scoreResult('mNUTRIC', points, MNUTRIC_ITEMS, {
    inputs:{age:`${age} лет`, apache:`${apache} балл.`, sofa:`${sofa} балл.`,
      comorb:comorb ? '2 или более' : '0–1', daysPre:daysPre ? 'не менее суток' : 'менее суток'},
    notes:['Возраст < 50 / 50–74 / ≥ 75 лет: 0 / 1 / 2 балла.',
      'APACHE II < 15 / 15–19 / 20–27 / ≥ 28: 0 / 1 / 2 / 3 балла.',
      'SOFA < 6 / 6–9 / ≥ 10: 0 / 1 / 2 балла. Ещё по 1 баллу за ≥ 2 сопутствующих заболевания и ≥ 1 суток в стационаре до ОРИТ.',
      mnutricLegacyPre() ? 'Время до ОРИТ взято из отметки в карте за день поступления.' : ''],
    source:['https://pubmed.ncbi.nlm.nih.gov/25698099/', 'Rahman и соавт. · валидация mNUTRIC']
  }) + (count === total ? call(sum >= 5 ? 'Высокий нутритивный риск по mNUTRIC (5–9 баллов).' :
    'Низкий нутритивный риск по mNUTRIC (0–4 балла).', sum >= 5 ? 'warn' : 'info') : '') + nutritionRiskSource());
}

/* ---------- раздел «Питание»: что получено ---------- */
const NUTR_SOURCES = {
  far: ['https://www.mediasphera.ru/issues/anesteziologiya-i-reanimatologiya/2022/5/1020175632022051006', 'ФАР · нутритивная поддержка при длительной ИВЛ, 2022'],
  sep: ['https://cr.minzdrav.gov.ru/view-cr/898_1', 'Минздрав России · Сепсис у взрослых, раздел о нутритивной поддержке']
};

const NUTR_ESTIMATES = ['https://pmc.ncbi.nlm.nih.gov/articles/PMC7520823/', 'Methods for Estimating Energy Expenditure in Critically Ill Adults · таблица расчётных формул'];
function nutritionComparisonDetails(r, p) {
  const {weight, height, age, sex} = p;
  const vals = [fmt(weight, 2),fmt(height, 2),fmt(age, 2)];
  const female = sex === 'f';
  const msj = `10 × ${vals[0]} + 6,25 × ${vals[1]} − 5 × ${vals[2]} ${female ? '− 161' : '+ 5'}`;
  const harris = female ? `655,1 + 9,563 × ${vals[0]} + 1,85 × ${vals[1]} − 4,676 × ${vals[2]}` :
    `66,47 + 13,75 × ${vals[0]} + 5,003 × ${vals[1]} − 6,755 × ${vals[2]}`;
  if (!isN(r.cmp)) return calcDetails(r.cmpTxt,['Для расчёта нужны все исходные данные выбранной формулы.'],NUTR_ESTIMATES);
  const base = `Масса ${vals[0]} кг, рост ${vals[1]} см, возраст ${vals[2]} лет.`;
  const value = fmt(r.cmp, 2);
  if (r.method === 'msj' || r.method === 'hb') return calcDetails(r.cmpTxt,[base,
    `${r.method === 'msj' ? msj : harris} ≈ ${value} ккал/сут.`
  ],NUTR_ESTIMATES);
  const olderObese = age >= 60 && r.b >= 30;
  const resting = fmt(C.mifflin(weight,height,age,sex), 3);
  const ve = fmt(r.ve, 2), temp = fmt(r.tmax, 2);
  return calcDetails(r.cmpTxt,[base,
    `МОД ${ve} л/мин. Tmax ${temp} °C (${r.tmaxManual ? 'указана вручную' : 'взята из температурных замеров за сутки'}).`,
    `Миффлин–Сан Жеор = ${msj} ≈ ${resting} ккал/сут.`,
    olderObese ? 'Вариант 2010. Возраст ≥ 60 лет и ИМТ ≥ 30 кг/м².' : 'Вариант 2003b.',
    `${olderObese ? `0,71 × ${resting} + 64 × ${ve} + 85 × ${temp} − 3085` :
      `0,96 × ${resting} + 31 × ${ve} + 167 × ${temp} − 6212`} ≈ ${value} ккал/сут.`
  ],NUTR_ESTIMATES);
}

{
  const m = MI.nutr;
  m.t = 'Питание: цель и получено'; m.s = 'калории и белок — цель и факт по балансу';
  m.sum = function () { const r = nutrCalc(); if (!r) return ''; const g = nutrGot(); return g.kcal > 0 ? `получено ${fmt(g.kcal)} из ${fmt(r.goal)} ккал (${fmt(g.kcal / r.goal * 100)}%)` : `${fmt(r.goal)} ккал · белок ${r.protTxt} г`; };
  m.view = function () {
    const dn = icuDay(); const src = get('n_src') || 'far'; const pr = String(get('sd_d') || 'prop1').startsWith('prop') && isN(n('sd_rate')) ? n('sd_rate') : null;
    const legacy = ['n_g5', 'n_g10', 'n_g40'].filter(k => isN(n(k)));
    return sec('Цель', seg('n_src', [['far', 'КР ФАР: длительная ИВЛ'], ['sep', 'КР «Сепсис»'], ['espen', 'ESPEN (нет в КР РФ)']], { def: 'far', w: 1 }) +
      (src === 'sep' ? seg('n_stab', [['u', 'Нестабилен'], ['s', 'Стабилен']], { l: 'Состояние', def: 'u', w: 1 }) : '') +
      grid(num('n_day', { l: 'Сутки в ОРИТ', u: 'сут', ph: String(dn), h: 'по дате поступления: ' + dn }), num('n_kcalkg', { l: 'Цель после наращивания', u: 'ккал/кг', ph: src === 'sep' ? '' : '25', h: src === 'far' ? 'КР ФАР: 25–30' : src === 'espen' ? 'ESPEN: 20–25' : 'по КР «Сепсис»' }), num('n_prot', { l: 'Цель по белку', u: 'г/кг', ph: '1,3', h: src === 'far' ? 'КР ФАР: 1,2–1,5; МР ФАР 2026: 1,3' : '' })) +
      `<p class="mini">Настройки цели и смеси переходят на следующие сутки сами.</p>`) +
      sec('Что получает пациент', `<p class="mini">Смесь, парентеральное питание, глюкоза и пропофол считаются по записям <a href="#bal">«Гидробаланса»</a> за эти сутки — отдельно вводить не нужно.</p>` +
        grid(num('n_den', { l: 'Смесь: энергия', u: 'ккал/мл', ph: '1,0' }), num('n_pd', { l: 'Смесь: белок', u: 'г/100 мл', ph: '4' }), num('n_hrs', { l: 'Часов кормления', u: 'ч/сут', ph: '24' }), num('n_vol', { l: 'Смесь вручную', u: 'мл/сут', h: 'если не вносили в баланс' })) +
        extraPanel('otherIntake','Per os, пропофол, другие источники','Калории, белок и глюкоза вне баланса', grid(num('n_po_kcal', { l: 'Per os, оценка', u: 'ккал' }), num('n_po_prot', { l: 'Per os, белок', u: 'г' }), num('n_prop', { l: 'Пропофол', u: 'мл/ч', ph: isN(pr) ? fmt(pr, 1) : '', h: isN(pr) ? 'авто — из «Седации»' : '≈ 1,1 ккал/мл' }), num('n_gman', { l: 'Глюкоза вне баланса', u: 'г/сут' }), ...legacy.map(k => num(k, { l: { n_g5: 'Глюкоза 5% (старое поле)', n_g10: 'Глюкоза 10% (старое поле)', n_g40: 'Глюкоза 40% (старое поле)' }[k], u: 'мл/сут' }))),['n_po_kcal','n_po_prot','n_prop','n_gman',...legacy],isN(pr))) +
      extraPanel('myFoods','Свои продукты питания','Добавить или удалить продукт', (myNut().length ? `<div class="rs">${myNut().map((x, i) => `<div class="res"><span class="rl">${esc(x.n)}<small> · ${{ en: 'в зонд', po: 'per os', pn: 'парентерально' }[x.c]}</small></span><span class="rv">${fmt(x.k)} ккал · ${fmt(x.p, 1)} г / 100 мл <button type="button" class="chip del" data-a="nutDel" data-i="${i}" aria-label="Удалить ${esc(x.n)}">×</button></span></div>`).join('')}</div>` : `<p class="mini">В списках «Гидробаланса» уже есть основные смеси и препараты ПП (Нутризон, Фрезубин, Пептамен, Нутриэн, Нутридринк, Кабивен, СМОФКабивен, Нутрифлекс, Оликлиномель, Липофундин, СМОФлипид, Аминоплазмаль, Аминовен…). Если вашего нет — добавьте.</p>`) + `<button type="button" class="chip" data-a="nutAdd">+ свой продукт питания</button>`,[]) +
      extraPanel('nutrCompare','Для сравнения: расчёт по формулам','Миффлин–Сан Жеор, Харрис–Бенедикт, Penn State', seg('n_m', [['none', 'Не нужно'], ['msj', 'Миффлин–Сан Жеор'], ['hb', 'Харрис–Бенедикт'], ['ps', 'Penn State']], { def: 'none', w: 1 }) + (get('n_m') === 'ps' ? grid(num('n_ve', { l: 'МОД', u: 'л/мин' }), num('n_tmax', { l: 'Tmax', u: '°C' })) : ''),[],!!get('n_m') && get('n_m')!=='none') +
      mnutricView() + `<div id="out"></div>`;
  };
  m.out = function () {
    const r = nutrCalc(); if (!r) return mnutricResult() + call('Для расчёта цели проверьте возраст, рост, массу, сутки ОРИТ и введённые цели на килограмм.');
    const p = P(); const g = nutrGot();
    let h = mnutricResult() + `<div class="bigs">${big('Цель по энергии', fmt(r.goal), 'ккал/сут', r.goalTxt, '')}${big('Цель по белку', r.protTxt, 'г/сут', r.protNote)}</div>`;
    // рефидинг
    const rf = refeedRisk(), dx = refeedDx();
    if (dx && dx.rh) h += call(`${nokr()}<b>Рефидинг-гипофосфатемия:</b> фосфор ${fmt(dx.rh.base, 2)} → ${fmt(dx.rh.min, 2)} ммоль/л в первые 72 ч питания. Ограничить энергию на 48 ч, затем наращивать постепенно (ESPEN). <a href="#refeed">Подробно</a> · <a href="#phos">Фосфор</a>`, 'bad');
    else if (rf.high) h += call(`${kr('nut')}Высокий риск рефидинг-синдрома: наращивать энергию и белок постепенно, за 3–5 сут. ${nokr()}Старт не более ${rf.extreme ? 5 : 10} ккал/кг/сут, тиамин до начала питания, ежедневно K, P, Mg (NICE). <a href="#refeed">Подробно</a>`, 'warn');
    else if (!rf.known) h += `<p class="mini">Риск рефидинг-синдрома не оценён — <a href="#refeed">оценить</a>.</p>`;
    // получено
    if (g.parts.length) {
      const pk = g.kcal / r.goal * 100, pp = g.prot / r.protLo * 100;
      h += sec('Получено за сутки', `<div class="bigs">${big('Энергия', fmt(g.kcal), 'ккал', `${fmt(pk)}% цели${g.nn ? ` · из них лекарства и глюкоза ${fmt(g.nn)}` : ''}`, pk < 70 ? 'warn' : pk > 110 ? 'warn' : 'ok')}${big('Белок', fmt(g.prot), 'г', `${fmt(pp)}% нижней границы цели (${fmt(r.protLo)} г)`, pp < 80 ? 'warn' : 'ok')}</div>` +
        `<div class="rs">${g.parts.map(x => res(x.t, fmt(x.kcal), 'ккал', `${isN(x.ml) ? fmt(x.ml) + ' мл · ' : ''}${x.prot ? 'белок ' + fmt(x.prot) + ' г · ' : ''}${x.note}`)).join('')}</div>` +
        (g.unk.length ? call(`Состав неизвестен, не учтено: ${g.unk.map(esc).join(', ')}. Выберите препарат из списка «Парентеральное» в балансе или добавьте его как свой продукт.`, 'warn') : '') +
        (pk > 110 ? call(`${nokr()}Получено больше цели — проверьте все источники, включая пропофол и глюкозу; перекорм в острой фазе нежелателен (ESPEN).`, 'warn') : ''));
    } else h += sec('Получено за сутки', `<p class="mini">В балансе за ${dRu(p.day)} нет питания. Добавьте смесь или ПП в <a href="#bal">«Гидробалансе»</a> (вкладки «Энтерально» и «Парентеральное») — здесь посчитается само.</p>`);
    if (g.unk.length && !g.parts.length) h += call('Состав части поступлений неизвестен: ' + g.unk.map(esc).join(', ') + '.', 'warn');
    // расчёт объёма смеси на сутки
    const pnK = g.parts.filter(x => x.kind === 'pn').reduce((a, x) => a + x.kcal, 0), pnP = g.parts.filter(x => x.kind === 'pn').reduce((a, x) => a + x.prot, 0);
    const needK = Math.max(r.goal - g.nn - pnK, 0);
    const vol = r.mixValid ? needK / r.den : null, protV = r.mixValid ? vol * r.pd / 100 : null;
    if (r.mixValid) h += sec('Расчёт объёма смеси на сутки', `<div class="rs">${g.nn ? res('Калории лекарств и глюкозы', fmt(g.nn), 'ккал', 'вычтены из цели' + (g.parts.some(x => /Пропофол/.test(x.t)) ? '. КР ФАР: при длительной седации пропофолом сократить жировую эмульсию' : '')) : ''}${pnK ? res('Уже даёт парентеральное питание', fmt(pnK), 'ккал', `белок ${fmt(pnP)} г; если ПП отменяют — пересчитайте без него`) : ''}${res('Нужно от смеси', fmt(needK), 'ккал', needK === 0 ? 'цель уже покрыта' : '')}${res('Объём смеси', fmt(vol), 'мл/сут', `${fmt(vol / r.hrs)} мл/ч за ${r.hrs} ч · смесь ${fmt(r.den, 2)} ккал/мл`)}${needK > 0 ? res('Белок из этого объёма', fmt(protV), 'г', protV + pnP < r.protLo * 0.9 ? 'меньше цели — нужен белковый модуль или смесь с большим содержанием белка' : '') : ''}</div>`);
    else h += call('Для расчёта смеси укажите энергетическую плотность больше нуля, белок от нуля и продолжительность кормления больше 0 и до 24 ч.');
    h += calcDetails('Цель по энергии и белку', [
      `Сутки ОРИТ: ${r.day}. ${n('n_day') === null ? 'По дате поступления.' : 'Указаны вручную.'}`,
      r.obese ? `Расчётная масса = ${fmt(r.ibw, 2)} + 0,33 × (${fmt(p.weight, 2)} − ${fmt(r.ibw, 2)}) ≈ ${fmt(r.wE, 2)} кг` : `Расчётная масса из карты: ${fmt(r.wE, 2)} кг.`,
      `Энергия = ${fmt(r.kk, 2)} ккал/кг/сут × ${fmt(r.wE, 2)} кг ≈ ${fmt(r.goal, 2)} ккал/сут`,
      `Белок = ${fmt(r.pLo, 2)}${r.pLo === r.pHi ? '' : '–' + fmt(r.pHi, 2)} г/кг/сут × ${fmt(r.wE, 2)} кг ≈ ${r.protTxt} г/сут`
    ], NUTR_SOURCES[r.src]);
    if (r.mixValid) h += calcDetails('Объём, скорость и белок из смеси', [
      ...g.parts.filter(part => part.nn).map(part => `${part.t}: ${part.note} → ${fmt(part.kcal, 2)} ккал`),
      'Расчёт на полные сутки. Из цели вычитаются калории из лекарств и глюкозы, а также учтённое парентеральное питание.',
      `Энергия из смеси = максимум(0, ${fmt(r.goal, 2)} − ${fmt(g.nn, 2)} − ${fmt(pnK, 2)}) ≈ ${fmt(needK, 2)} ккал/сут`,
      `Объём = ${fmt(needK, 2)} ккал / ${fmt(r.den, 2)} ккал/мл ≈ ${fmt(vol, 2)} мл/сут`,
      `Скорость = ${fmt(vol, 2)} мл / ${fmt(r.hrs, 2)} ч ≈ ${fmt(vol / r.hrs, 2)} мл/ч`,
      `Белок из смеси = ${fmt(vol, 2)} мл × ${fmt(r.pd, 2)} г / 100 мл ≈ ${fmt(protV, 2)} г/сут`
    ]);
    if (r.method !== 'none') h += res('Для сравнения: ' + r.cmpTxt,fmt(r.cmp),'ккал/сут',
      isN(r.cmp) ? 'Расчётная оценка энергозатрат' : 'Проверьте МОД и максимальную температуру') + nutritionComparisonDetails(r,p);
    if (g.parts.length) h += calcDetails('Доля полученного за сутки',[
      `Энергия: ${fmt(g.kcal, 2)} ккал / ${fmt(r.goal, 2)} ккал × 100 ≈ ${fmt(g.kcal / r.goal * 100, 2)}%.`,
      `Белок: ${fmt(g.prot, 2)} г / ${fmt(r.protLo, 2)} г (нижняя граница цели) × 100 ≈ ${fmt(g.prot / r.protLo * 100, 2)}%.`
    ]);
    // по суткам
    const from = p.admit || Object.keys(p.days).sort()[0];
    const rows = Object.keys(p.days).filter(x => (!from || x >= from) && x <= p.day).sort().map(iso => { const gg = nutrGot(iso); if (!gg.kcal && !gg.prot) return null; const rr = nutrCalc(dayNumOf(iso)); return rr ? { iso, dn: dayNumOf(iso), k: gg.kcal, pr: gg.prot, goal: rr.goal, pg: rr.protLo } : null; }).filter(Boolean);
    if (rows.length >= 2 || (rows.length === 1 && rows[0].iso !== p.day)) {
      const def = rows.reduce((a, x) => a + x.k - x.goal, 0);
      h += sec('По суткам', `<div class="scroll"><table class="tb"><thead><tr><th>Дата</th><th>Сут.</th><th>Ккал</th><th>% цели</th><th>Белок, г</th></tr></thead><tbody>${rows.slice(-7).reverse().map(x => `<tr${x.iso === p.day ? ' class="cur"' : ''}><td>${dShort(x.iso)}</td><td>${x.dn}</td><td>${fmt(x.k)}</td><td>${fmt(x.k / x.goal * 100)}%</td><td>${fmt(x.pr)}</td></tr>`).join('')}</tbody></table></div>` +
        res('Энергетический баланс за сутки с записями', sgn(def), 'ккал', `${rows.length} сут; цель каждого дня — по суткам в ОРИТ при текущей массе. ${nokr()}Накопленный дефицит связан с осложнениями (ESPEN)`, def < -5000 ? 'warn' : ''));
    }
    if (r.obese) h += call(`${kr('nut')}ИМТ ${fmt(r.b, 1)}: расчёт на скорректированную массу ${fmt(r.adj, 1)} кг = ИдМТ + 0,33 × (факт − ИдМТ); белок 1,3 г/кг скорректированной массы.`, 'info');
    h += sec('Порядок', steps([
      `${kr('nut')}Оценить возможность раннего энтерального питания на следующее утро после поступления; при длительной ИВЛ — через назогастральный или назоинтестинальный зонд. Постпилорический доступ — при непереносимости желудочного кормления или высоком риске аспирации.`,
      `${kr('sepsis')}При сепсисе энтеральное питание начать в течение 72 ч, в первые дни — трофическое, с малых доз (от 500 ккал/сут). Если зондовое питание невозможно 3–5 сут — парентеральное в первые 24–48 ч; аминокислоты и липиды ≤ 0,1 г/кг/ч, глюкоза ≤ 0,5 г/кг/ч.`,
      `${kr('sepsis')}Инсулин — при глюкозе ≥ 10 ммоль/л; при > 12–13 ммоль/л — внутривенно.`,
      `${nokr()}Остаточный объём > 500 мл за 6 ч — отложить кормление, прокинетик: эритромицин 100–250 мг 3 раза в/в или метоклопрамид 10 мг 3 раза (ESPEN).`]));
    return h + basis([
      [true, 'Энергия по суткам: 1-е — 10, 2-е — 15, 3-и — 20, с 4–5-х — 25–30 ккал/кг; белок: 1–2 сут < 0,8, 3–5 сут 0,8–1,2, после 5 сут 1,2–1,5 г/кг; учёт калорий пропофола; постепенное наращивание при риске рефидинга', 'nut'],
      [true, 'Белок у пациентов ОРИТ — 1,3 г/кг/сут; энергия 25–30 ккал/кг', 'nutPer'],
      [true, 'Сепсис: нестабилен — 20–25 ккал/кг и белок 1–1,2 г/кг; стабилен — 30–35 ккал/кг и 1,5–2 г/кг', 'sepsis'],
      [false, 'Состав продуктов (ккал и белок / аминокислоты на 100 мл или на мешок)', 'инструкции по применению (ГРЛС, Видаль, РЛС) и данные производителей; Нутрифлекс Липид — липиды 50 г ≈ 475 ккал на 1250 мл'],
      [false, 'Пропофол ≈ 1,1 ккал/мл; глюкоза 3,4 ккал/г; накопленный дефицит энергии; ESPEN (≤ 70% в первые 3 сут, 1,3 г/кг); формулы; остаточный объём', 'ESPEN ICU 2019/2023; ASPEN/SCCM 2016']]);
  };
}

/* ---------- рефидинг-синдром ---------- */
reg({
  id: 'refeed', g: 'Питание', t: 'Рефидинг-синдром', s: 'риск, профилактика, электролиты после начала питания',
  sum() {
    const dx = refeedDx(), r = refeedRisk();
    return dx?.rh ? 'снижение фосфора после начала питания' : r.high ? 'высокий риск' : r.known ? 'критерии высокого риска не набраны' : '';
  },
  view() {
    return sec('Данные до начала питания', grid(num('weight'), num('height'), num('n_wl'), num('n_noeat'), num('k'), num('phos'), num('mg')) +
      grid(sel('rf_low', MNUTRIC_STATES, {l:'Были низкие K⁺, фосфор или Mg²⁺ до начала питания'}),
        sel('rf_history', MNUTRIC_STATES, {l:'Есть алкоголь или препараты из перечня NICE'})) +
      `<div class="togs">${tog('fl_alcohol','Алкоголь в анамнезе')}${tog('fl_rfdrug','Инсулин, химиотерапия, антациды или диуретики')}${tog('fl_rfdoc','Врач считает риск высоким по другим причинам')}</div>`) +
      sec('Начало питания', grid(txt('rf_startDate',{l:'Дата начала или возобновления'}),txt('rf_startTime',{l:'Время начала или возобновления'}))) + '<div id="out"></div>';
  },
  out() {
    const r = refeedRisk(), dx = refeedDx(), w = P().weight;
    const label = r.high ? 'Высокий' : r.known ? 'Критерии высокого риска не набраны' : 'Оценка неполная';
    let h = big('Риск рефидинг-синдрома',label,'',r.doc ? 'Высокий риск отмечен по клинической оценке' : '',r.high ? 'warn' : '') +
      calcDetails('Риск рефидинга', [
        `Подтверждено больших критериев: ${r.maj}; малых: ${r.min}. Для высокого риска достаточно одного большого или двух малых.`,
        ...r.items.map(x => `${x.t} · ${x.ok === null ? 'не оценено' : x.ok ? 'есть' : 'нет'}.`)
      ],RF_NICE) + refeedDynamics(dx);
    if (r.high) {
      const k1 = w > 0 ? (r.extreme ? 5 : 10) * w : null;
      if (k1 !== null) h += calcDetails('Стартовая энергия', [`${r.extreme ? 5 : 10} ккал/кг/сут × ${fmt(w, 3)} кг = ${fmt(k1, 2)} ккал/сут. Ориентир верхней границы по NICE.`], RF_NICE);
      h += sec('Профилактика', steps([
        `${kr('nut')}Наращивать энергию и белок постепенно, за 3–5 сут.`,
        `${nokr()}Старт — не более <b>${r.extreme ? 5 : 10} ккал/кг/сут</b>${isN(k1) ? ` (${fmt(k1)} ккал)` : ''}${r.extreme ? ' (ИМТ < 14 или почти без питания > 15 сут)' : ''}; полная потребность — к 4–7-м сут (NICE).`,
        `${nokr()}Тиамин 200–300 мг/сут до начала питания и первые 10 сут + витамины группы B (NICE).`,
        `${nokr()}Если исходно не повышены: K⁺ 2–4 ммоль/кг/сут${isN(w) ? ` (${fmt(2 * w)}–${fmt(4 * w)} ммоль)` : ''}, фосфат 0,3–0,6 ммоль/кг/сут${isN(w) ? ` (${fmt(0.3 * w)}–${fmt(0.6 * w)} ммоль)` : ''}, Mg²⁺ 0,2 ммоль/кг/сут в/в${isN(w) ? ` (${fmt(0.2 * w, 1)} ммоль ≈ ${fmt(0.2 * w * 0.246, 1)} г магния сульфата)` : ''} (NICE).`,
        `${nokr()}Фосфор, K⁺, Mg²⁺ — не реже 1 раза в сутки первую неделю; следить за балансом жидкости и Na⁺ (ESPEN, NICE).`]));
    }
    return h + basis([
      [true, 'Постепенное наращивание энергии и белка за 3–5 сут при риске рефидинга', 'nut'],
      [false, 'Критерии риска (1 большой или 2 малых), старт 10 / 5 ккал/кг, тиамин, K, фосфат, Mg', 'NICE CG32, 2006 (обновл. 2017)'],
      [false, 'Определение и тяжесть рефидинг-синдрома (снижение на 10–20 / 20–30 / > 30%)', 'ASPEN consensus, da Silva и др., Nutr Clin Pract 2020'],
      [false, 'Рефидинг-гипофосфатемия (< 0,65 и снижение > 0,16 ммоль/л за 72 ч), ограничение энергии 48 ч', 'Doig и др., Lancet Respir Med 2015; ESPEN ICU 2019']]);
  }
});

/* ---------- фосфор ---------- */
const PHOS_CLARK = ['https://pubmed.ncbi.nlm.nih.gov/7664552/', 'Clark и соавт. · исследование фосфата при нутритивной поддержке, 1995'];
const PHOS_GLYCO = ['https://registrasiobat.pom.go.id/files/assesment-reports/01762418886.pdf', 'Глицофос · зарубежная инструкция'];
function phosphateConversion(amount, strength, sodium) {
  if (!(amount > 0) || !(strength > 0) || (sodium !== null && sodium < 0)) return null;
  const volume = amount / strength;
  return {volume, sodium:sodium === null ? null : volume * sodium};
}
reg({
  id:'phos', g:'Электролиты и КОС', t:'Фосфор', s:'лабораторный референс и пересчёт назначенного фосфата',
  sum() { const v = n('phos'); return v > 0 ? `P ${fmt(v, 2)}` : ''; },
  view() {
    return sec('Измерение и референс', grid(num('phos'),num('ph_lo',{l:'Нижняя граница лаборатории',u:'ммоль/л'}),
      num('ph_hi',{l:'Верхняя граница лаборатории',u:'ммоль/л'}),num('cr'),num('cai'))) +
      extraPanel('phosphateDose','Пересчёт по маркировке препарата','Назначенный фосфат и содержание натрия', grid(num('ph_dose',{l:'Назначено фосфата',u:'ммоль'}),
        num('ph_conc',{l:'Фосфат по маркировке',u:'ммоль/мл'}),
        num('ph_sodium',{l:'Натрий по маркировке, если указан',u:'ммоль/мл'})) +
        '<p class="mini">Введите дозу, уже определённую врачом. Результат показывает объём концентрата и количество Na⁺, если указан его состав.</p>', ['ph_dose','ph_conc','ph_sodium']) +
      '<div id="out"></div>';
  },
  out() {
    const value = n('phos'), lo = n('ph_lo'), hi = n('ph_hi');
    const dose = n('ph_dose'), concentration = n('ph_conc'), sodium = n('ph_sodium');
    const hasReference = lo > 0 && hi > lo;
    let h = value > 0 ? res('Измеренный фосфор',fmt(value, 3),'ммоль/л',observationSource('phos')) : '';
    if (value > 0 && hasReference) {
      const status = value < lo ? 'Ниже референса' : value > hi ? 'Выше референса' : 'В пределах референса';
      h += res('Сравнение с диапазоном лаборатории',status,'',`${fmt(lo, 3)}–${fmt(hi, 3)} ммоль/л`);
    } else h += call('Для сравнения укажите результат и обе границы референса лаборатории.');
    const converted = phosphateConversion(dose, concentration, sodium);
    if (converted) {
      const {volume, sodium:totalNa} = converted;
      h += res('Объём концентрата',fmt(volume, 3),'мл');
      if (totalNa !== null) h += res('Натрий в рассчитанном объёме',fmt(totalNa, 3),'ммоль');
      h += calcDetails('Пересчёт фосфата', [
        `${fmt(dose, 3)} ммоль / ${fmt(concentration, 4)} ммоль/мл ≈ ${fmt(volume, 3)} мл концентрата.`,
        totalNa !== null ? `${fmt(volume, 3)} мл × ${fmt(sodium, 4)} ммоль/мл ≈ ${fmt(totalNa, 3)} ммоль Na⁺.` : '',
        'Конечное разведение и скорость инфузии определяются по инструкции формы и клинической ситуации.'
      ]);
    } else if ([dose, concentration, sodium].some(x => x !== null)) h += call('Укажите положительные дозу и концентрацию фосфата. Поле натрия можно оставить пустым.');
    const dx = refeedDx();
    if (dx?.rh) h += call('Есть снижение фосфора в первые 72 ч после начала питания. <a href="#refeed">Сравнение замеров</a>.','warn');
    return h + det('О препаратах и дозах', [
      infusionSource([PHOS_GLYCO[1], 'Для этой формы в инструкции указаны 1 ммоль фосфата и 2 ммоль натрия на мл. Инструкция относится к добавлению в парентеральное питание и содержит противопоказания, включая тяжёлую почечную недостаточность и шок.', PHOS_GLYCO[0]]),
      src(bloodSource(PHOS_CLARK)) + '<p>Градуированная схема исследовалась у взрослых на специализированной нутритивной поддержке. Пациенты с почечной недостаточностью, ожирением и нарушениями обмена кальция исключались.</p>'
    ].join(''));
  }
});
