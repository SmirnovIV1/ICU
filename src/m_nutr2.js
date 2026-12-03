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
  if (en > 0) r.parts.push({ t: 'Смесь в зонд', ml: en, kcal: en * den, prot: en * pd / 100, note: `${fmt(den, 2)} ккал/мл, белок ${fmt(pd, 1)} г/100 мл${enMan ? ' · объём введён вручную' : ''}`, food: 1, kind: 'en' });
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
function dayVals(k, iso) { const d = P().days[iso]; return d ? hist(k, d).map(x => x.v).filter(isN) : []; }
function preFeed(k, st) { const p = P(); const lim = st || p.day; const ks = Object.keys(p.days).filter(x => x <= lim).sort(); let v = null; for (const iso of ks) { const a = dayVals(k, iso); if (a.length) v = iso === st ? a[0] : a[a.length - 1]; if (iso === st) break; } return v; }
function preMin(k, st) { const p = P(); const lim = st || p.day; const a = Object.keys(p.days).filter(x => x <= lim).flatMap(iso => iso === st ? dayVals(k, iso).slice(0, 1) : dayVals(k, iso)); return a.length ? Math.min(...a) : null; }
const RFDRUG = /инсулин|фуросемид|торасемид|гидрохлортиазид|индапамид|спиронолактон|омепразол|эзомепразол|пантопразол|фамотидин|антацид|алмагел|фосфалюгель/i;
function refeedRisk() {
  const p = P(); const b = bmiNow(); const wl = n('n_wl'), ne = n('n_noeat'); const st = feedStart();
  const lo = { k: preMin('k', st), phos: preMin('phos', st), mg: preMin('mg', st) };
  const lowE = [['K⁺', lo.k, 3.5], ['фосфор', lo.phos, 0.8], ['Mg²⁺', lo.mg, 0.7]].filter(([, v, t]) => isN(v) && v < t);
  const drugM = sTry(() => medsActive().filter(m => RFDRUG.test(m.name || '')).map(m => m.name)) || [];
  const drug = on('fl_rfdrug') || fl('chemo') || drugM.length > 0;
  const items = [
    { t: `ИМТ < 16${isN(b) ? ` (сейчас ${fmt(b, 1)})` : ''}`, ok: isN(b) && b < 16, M: 1 },
    { t: 'Потеря массы > 15% за 3–6 мес', ok: isN(wl) && wl > 15, M: 1 },
    { t: 'Почти без питания > 10 сут', ok: isN(ne) && ne > 10, M: 1 },
    { t: 'Низкие K⁺, фосфор или Mg²⁺ до начала питания' + (lowE.length ? ` (${lowE.map(([t, v]) => t + ' ' + fmt(v, 2)).join(', ')})` : ''), ok: lowE.length > 0, M: 1 },
    { t: 'ИМТ < 18,5', ok: isN(b) && b >= 16 && b < 18.5, M: 0 },
    { t: 'Потеря массы > 10% за 3–6 мес', ok: isN(wl) && wl > 10 && wl <= 15, M: 0 },
    { t: 'Почти без питания > 5 сут', ok: isN(ne) && ne > 5 && ne <= 10, M: 0 },
    { t: 'Алкоголь или препараты: инсулин, химиотерапия, антациды, диуретики' + (drugM.length ? ` (${drugM.slice(0, 3).join(', ')})` : ''), ok: fl('alcohol') || drug, M: 0 },
  ];
  const maj = items.filter(x => x.M && x.ok).length, min = items.filter(x => !x.M && x.ok).length;
  const doc = on('fl_rfdoc') || on('n_refeed') || fl('cachexia');
  const high = maj >= 1 || min >= 2 || doc;
  const extreme = (isN(b) && b < 14) || (isN(ne) && ne > 15);
  const known = isN(b) || isN(wl) || isN(ne) || lowE.length || fl('alcohol') || drug || doc;
  return { items, maj, min, doc, high, extreme, st, known };
}
// после начала питания: снижение P, K, Mg (ASPEN 2020) и рефидинг-гипофосфатемия (Doig 2015)
function refeedDx() {
  const st = feedStart(); if (!st) return null; const out = { st, drops: [], rh: null };
  for (const [k, t] of [['phos', 'Фосфор'], ['k', 'K⁺'], ['mg', 'Mg²⁺']]) {
    const base = preFeed(k, st); if (!isN(base)) continue;
    const after = []; for (let i = 0; i <= 5; i++) { const iso = dAdd(st, i); const a = dayVals(k, iso); (i === 0 ? a.slice(1) : a).forEach(v => after.push({ v, i, iso })); }
    if (!after.length) continue;
    const mn = after.reduce((a, b) => b.v < a.v ? b : a); const pct = (base - mn.v) / base * 100;
    if (pct >= 10) out.drops.push({ k, t, base, min: mn.v, pct, iso: mn.iso, g: pct > 30 ? 'тяжёлый' : pct > 20 ? 'умеренный' : 'лёгкий' });
    if (k === 'phos') { const w72 = after.filter(x => x.i <= 3); if (w72.length) { const m2 = w72.reduce((a, b) => b.v < a.v ? b : a); if (m2.v < 0.65 && base - m2.v > 0.16) out.rh = { base, min: m2.v, iso: m2.iso }; } }
  }
  return out;
}

/* ---------- раздел «Питание»: что получено ---------- */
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
        det('Per os, пропофол, другие источники', grid(num('n_po_kcal', { l: 'Per os, оценка', u: 'ккал' }), num('n_po_prot', { l: 'Per os, белок', u: 'г' }), num('n_prop', { l: 'Пропофол', u: 'мл/ч', ph: isN(pr) ? fmt(pr, 1) : '', h: isN(pr) ? 'авто — из «Седации»' : '≈ 1,1 ккал/мл' }), num('n_gman', { l: 'Глюкоза вне баланса', u: 'г/сут' }), ...legacy.map(k => num(k, { l: { n_g5: 'Глюкоза 5% (старое поле)', n_g10: 'Глюкоза 10% (старое поле)', n_g40: 'Глюкоза 40% (старое поле)' }[k], u: 'мл/сут' }))))) +
      sec('Свои продукты питания', (myNut().length ? `<div class="rs">${myNut().map((x, i) => `<div class="res"><span class="rl">${esc(x.n)}<small> · ${{ en: 'в зонд', po: 'per os', pn: 'парентерально' }[x.c]}</small></span><span class="rv">${fmt(x.k)} ккал · ${fmt(x.p, 1)} г / 100 мл <button type="button" class="chip del" data-a="nutDel" data-i="${i}" aria-label="Удалить ${esc(x.n)}">×</button></span></div>`).join('')}</div>` : `<p class="mini">В списках «Гидробаланса» уже есть основные смеси и препараты ПП (Нутризон, Фрезубин, Пептамен, Нутриэн, Нутридринк, Кабивен, СМОФКабивен, Нутрифлекс, Оликлиномель, Липофундин, СМОФлипид, Аминоплазмаль, Аминовен…). Если вашего нет — добавьте.</p>`) + `<button type="button" class="chip" data-a="nutAdd">+ свой продукт питания</button>`) +
      sec('Для сравнения: расчёт по формулам', seg('n_m', [['none', 'Не нужно'], ['msj', 'Миффлин–Сан Жеор'], ['hb', 'Харрис–Бенедикт'], ['ps', 'Penn State']], { def: 'none', w: 1 }) + (get('n_m') === 'ps' ? grid(num('n_ve', { l: 'МОД', u: 'л/мин' }), num('n_tmax', { l: 'Tmax', u: '°C' })) : '')) +
      sec('Для mNUTRIC', `<div class="togs">${tog('n_pre', 'В стационаре ≥ 1 сут до ОРИТ')}</div>`) + `<div id="out"></div>`;
  };
  m.out = function () {
    const r = nutrCalc(); if (!r) return need(['sex', 'age', 'height', 'weight']);
    const p = P(); const g = nutrGot();
    let h = `<div class="bigs">${big('Цель по энергии', fmt(r.goal), 'ккал/сут', r.goalTxt, '')}${big('Цель по белку', r.protTxt, 'г/сут', r.protNote)}</div>`;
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
    // сколько назначить
    const pnK = g.parts.filter(x => x.kind === 'pn').reduce((a, x) => a + x.kcal, 0), pnP = g.parts.filter(x => x.kind === 'pn').reduce((a, x) => a + x.prot, 0);
    const needK = Math.max(r.goal - g.nn - pnK, 0), vol = needK / r.den, protV = vol * r.pd / 100;
    h += sec('Сколько назначить смеси', `<div class="rs">${g.nn ? res('Калории лекарств и глюкозы', fmt(g.nn), 'ккал', 'вычтены из цели' + (g.parts.some(x => /Пропофол/.test(x.t)) ? '. КР ФАР: при длительной седации пропофолом сократить жировую эмульсию' : '')) : ''}${pnK ? res('Уже даёт парентеральное питание', fmt(pnK), 'ккал', `белок ${fmt(pnP)} г; если ПП отменяют — пересчитайте без него`) : ''}${res('Нужно от смеси', fmt(needK), 'ккал', needK === 0 ? 'цель уже покрыта' : '')}${res('Объём смеси', fmt(vol), 'мл/сут', `${fmt(vol / r.hrs)} мл/ч за ${r.hrs} ч · смесь ${fmt(r.den, 2)} ккал/мл`)}${needK > 0 ? res('Белок из этого объёма', fmt(protV), 'г', protV + pnP < r.protLo * 0.9 ? 'меньше цели — нужен белковый модуль или смесь с большим содержанием белка' : '') : ''}</div>`);
    if (r.cmp) h += res('Для сравнения: ' + r.cmpTxt, fmt(r.cmp), 'ккал/сут', `${nokr()}расчёт по формуле; КР ФАР рекомендует эмпирический расчёт на кг, по показаниям — непрямую калориметрию`);
    // по суткам
    const from = p.admit || Object.keys(p.days).sort()[0];
    const rows = Object.keys(p.days).filter(x => (!from || x >= from) && x <= p.day).sort().map(iso => { const gg = nutrGot(iso); if (!gg.kcal && !gg.prot) return null; const rr = nutrCalc(dayNumOf(iso)); return rr ? { iso, dn: dayNumOf(iso), k: gg.kcal, pr: gg.prot, goal: rr.goal, pg: rr.protLo } : null; }).filter(Boolean);
    if (rows.length >= 2 || (rows.length === 1 && rows[0].iso !== p.day)) {
      const def = rows.reduce((a, x) => a + x.k - x.goal, 0);
      h += sec('По суткам', `<div class="scroll"><table class="tb"><thead><tr><th>Дата</th><th>Сут.</th><th>Ккал</th><th>% цели</th><th>Белок, г</th></tr></thead><tbody>${rows.slice(-7).reverse().map(x => `<tr${x.iso === p.day ? ' class="cur"' : ''}><td>${dShort(x.iso)}</td><td>${x.dn}</td><td>${fmt(x.k)}</td><td>${fmt(x.k / x.goal * 100)}%</td><td>${fmt(x.pr)}</td></tr>`).join('')}</tbody></table></div>` +
        res('Энергетический баланс за сутки с записями', sgn(def), 'ккал', `${rows.length} сут; цель каждого дня — по суткам в ОРИТ при текущей массе. ${nokr()}Накопленный дефицит связан с осложнениями (ESPEN)`, def < -5000 ? 'warn' : ''));
    }
    if (r.obese) h += call(`${kr('nut')}ИМТ ${fmt(r.b, 1)}: расчёт на скорректированную массу ${fmt(r.adj, 1)} кг = ИдМТ + 0,33 × (факт − ИдМТ); белок 1,3 г/кг скорректированной массы.`, 'info');
    const ap = C.sumPts(ap2Pts());
    const mn = C.mnutric({ age: p.age, apache: ap, sofa: C.sumPts(C.sofa2(sofa2In())), comorb: chronicCount() >= 2, daysPre: on('n_pre') });
    if (isN(mn)) h += res('mNUTRIC', mn, 'из 9', `${nokr()}${mn >= 5 ? 'высокий нутритивный риск' : 'низкий риск'}; APACHE II ${ap}, сопутствующих ${chronicCount()}`, mn >= 5 ? 'warn' : 'ok');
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
      [false, 'Пропофол ≈ 1,1 ккал/мл; глюкоза 3,4 ккал/г; накопленный дефицит энергии; ESPEN (≤ 70% в первые 3 сут, 1,3 г/кг); формулы; mNUTRIC; остаточный объём', 'ESPEN ICU 2019/2023; ASPEN/SCCM 2016']]);
  };
}

/* ---------- рефидинг-синдром ---------- */
reg({
  id: 'refeed', g: 'Питание', t: 'Рефидинг-синдром', s: 'риск, профилактика, признаки после начала питания',
  sum() { const dx = refeedDx(); if (dx && dx.rh) return 'рефидинг-гипофосфатемия'; const r = refeedRisk(); return r.high ? 'высокий риск' : r.known ? 'нет высокого риска' : ''; },
  view() {
    return sec('Данные до начала питания', grid(num('weight'), num('height'), num('n_wl'), num('n_noeat'), num('k'), num('phos'), num('mg')) +
      `<p class="mini">K⁺, фосфор и Mg²⁺ берутся из анализов до первого дня питания (по балансу) или из текущих, если питания ещё не было.</p>` +
      `<div class="togs">${tog('fl_alcohol', 'Хронический алкоголизм')}${tog('fl_rfdrug', 'Инсулин, химиотерапия, антациды или диуретики', 'определяется и по «Назначениям»')}${tog('fl_cachexia', 'Истощение / кахексия')}${tog('fl_rfdoc', 'Врач считает риск высоким по другим причинам')}</div>`) + `<div id="out"></div>`;
  },
  out() {
    const r = refeedRisk(), dx = refeedDx(); const w = P().weight; let h = '';
    const ck = x => `<div class="res ${x.ok ? 'warn' : ''}"><span class="rl">${x.t}</span><span class="rv">${x.ok ? '✓' : '—'}</span></div>`;
    h += `<div class="bigs">${big('Риск рефидинг-синдрома', r.high ? 'высокий' : r.known ? 'нет критериев' : 'не оценён', '', r.high ? (r.maj ? `больших критериев: ${r.maj}` : r.min >= 2 ? `малых критериев: ${r.min}` : 'по решению врача / кахексия') : 'нужен 1 большой или 2 малых критерия', r.high ? 'bad' : r.known ? 'ok' : '')}${r.st ? big('Питание начато', dShort(r.st), '', `сутки в ОРИТ: ${dayNumOf(r.st)}`) : ''}</div>`;
    let dh = '';
    if (dx) {
      if (dx.rh) dh += call(`${nokr()}<b>Рефидинг-гипофосфатемия</b> (Doig 2015): фосфор ${fmt(dx.rh.base, 2)} → ${fmt(dx.rh.min, 2)} ммоль/л (${dShort(dx.rh.iso)}) — снижение > 0,16 до < 0,65 в первые 72 ч питания.`, 'bad') +
        sec('Что делать', steps([`${nokr()}Ограничить энергию на 48 ч, затем постепенно увеличивать (ESPEN ICU 2019). В исследовании Doig — около 20 ккал/ч (≈ 500 ккал/сут) 2 сут, затем возврат к цели за 2–3 сут.`, 'Восполнить фосфор — <a href="#phos">расчёт дозы</a>; K⁺ и Mg²⁺ — по уровню (<a href="#k">Калий</a>, <a href="#mg">Магний</a>).', `${nokr()}Тиамин, если ещё не назначен.`]));
      if (dx.drops.length) dh += sec('Снижение после начала питания (ASPEN 2020)', `<div class="rs">${dx.drops.map(x => res(x.t, `−${fmt(x.pct)}%`, '', `${fmt(x.base, 2)} → ${fmt(x.min, 2)} ммоль/л (${dShort(x.iso)}) · ${x.g}`, x.pct > 30 ? 'bad' : 'warn')).join('')}</div><p class="mini">${nokr()}Рефидинг-синдром по ASPEN: снижение фосфора, K⁺ или Mg²⁺ на 10–20% — лёгкий, 20–30% — умеренный, > 30% или органная дисфункция — тяжёлый; в первые 5 сут после начала или увеличения питания.</p>`);
      else if (!dx.rh) dh += `<p class="mini">После начала питания (${dRu(dx.st)}) значимого снижения фосфора, K⁺ и Mg²⁺ нет${['phos', 'k', 'mg'].some(k => isN(preFeed(k, dx.st))) ? '' : ' — или нет анализов до начала питания'}.</p>`;
    } else dh += `<p class="mini">Питание по балансу ещё не начато — признаки рефидинга оценятся сами после начала.</p>`;
    h += dh;
    h += sec('Большие критерии (достаточно одного)', `<div class="rs">${r.items.filter(x => x.M).map(ck).join('')}</div>`) + sec('Малые критерии (нужно два)', `<div class="rs">${r.items.filter(x => !x.M).map(ck).join('')}</div>`);
    if (r.high) {
      const k1 = isN(w) ? (r.extreme ? 5 : 10) * w : null;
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
reg({
  id: 'phos', g: 'Электролиты и КОС', t: 'Фосфор', s: 'гипофосфатемия, доза фосфата',
  sum() { const v = n('phos'); return isN(v) ? `P ${fmt(v, 2)}` : ''; },
  view() { return sec('Данные', grid(num('phos'), num('weight'), num('cr'), num('cai'))) + `<div class="togs">${tog('ph_sym', 'Есть проявления', 'слабость дыхательных мышц, трудное отлучение от ИВЛ, рабдомиолиз, гемолиз, аритмия, снижение сократимости')}${tog('rrt', 'Пациент на ЗПТ')}</div><div id="out"></div>`; },
  out() {
    const v = n('phos'); if (!isN(v)) return need(['phos']);
    const p = P(); let h = '';
    if (v > 1.45) return `<div class="bigs">${big('Гиперфосфатемия', fmt(v, 2), 'ммоль/л', 'норма 0,81–1,45', v > 2 ? 'bad' : 'warn')}</div>` + steps(['Остановить введение фосфата (в т. ч. в составе ПП).', 'Частые причины: ОПП / ХБП, рабдомиолиз, синдром лизиса опухоли, ДКА в начале лечения.', 'Выраженная с гипокальциемией и олиго-/анурией — показание к ЗПТ обсуждается в разделе «Почки».']) + basis([[false, 'Граница нормы 1,45 ммоль/л', 'референсы лабораторий различаются']]);
    if (v >= 0.81) { h += `<div class="bigs">${big('Фосфор', 'норма', '', `${fmt(v, 2)} ммоль/л (0,81–1,45)`, 'ok')}</div>`; if (v < 0.97) h += `<p class="mini">${nokr()}У пациентов на нутритивной поддержке при 0,74–0,96 в исследовании Clark вводили 0,16 ммоль/кг.</p>`; }
    const grade = v < 0.32 ? ['тяжёлая', 'bad'] : v < 0.65 ? ['умеренная', 'warn'] : v < 0.81 ? ['лёгкая', 'warn'] : null;
    if (grade || v < 0.97) {
      const ob = isN(p.weight) && isN(p.height) && C.bmi(p.weight, p.height) >= 30; const ibw = C.ibw(p.height, p.sex);
      const w = ob ? C.adjbw(p.weight, ibw, 0.25) : p.weight;
      const kg = v < 0.52 ? 0.64 : v < 0.74 ? 0.32 : 0.16;
      if (grade) h += `<div class="bigs">${big('Гипофосфатемия', grade[0], '', `${fmt(v, 2)} ммоль/л · лёгкая 0,65–0,80, умеренная 0,32–0,64, тяжёлая < 0,32`, grade[1])}</div>`;
      if (!isN(w)) h += need(['weight']);
      else {
        const mm = kg * w; const ren = (isN(crcl()) && crcl() < 30) || on('rrt') || fl('dial');
        h += sec('Доза фосфата в/в', `<div class="bigs">${big('Фосфат', fmt(mm, 0), 'ммоль', `${fmt(kg, 2)} ммоль/кг × ${fmt(w, 1)} кг${ob ? ' (скорр. масса: ИдМТ + 0,25 × избыток)' : ''}`, '')}${big('Натрия глицерофосфат', fmt(mm, 0), 'мл', `1 мл = 1 ммоль фосфата + 2 ммоль Na⁺ → Na⁺ ${fmt(2 * mm)} ммоль`)}</div>` +
          steps([`${nokr()}Не вводить неразведённым. По инструкции Глицофоса инфузия — не менее 8 ч; в исследованиях у пациентов ОРИТ болюс вводили со скоростью до 7,5 ммоль/ч (≥ ${fmt(mm / 7.5, 1)} ч).`, 'Контроль фосфора на следующее утро (при тяжёлой — через 6–12 ч), повторить дозу по уровню.', 'K⁺ и Mg²⁺ проверить одновременно — дефицит обычно сочетанный.', on('ph_sym') || grade && grade[0] === 'тяжёлая' ? '<b>Есть проявления / тяжёлая</b> — в/в восполнение обязательно, пересмотреть калорийность питания (возможен рефидинг).' : '']) +
          (ren ? call(`${nokr()}КК < 30 мл/мин или ЗПТ: в исследованиях пациенты с почечной недостаточностью не участвовали; инструкция Глицофоса запрещает его при тяжёлой почечной недостаточности. На продлённой ЗПТ фосфор теряется с эффлюентом — восполняют по уровню с ежедневным контролем.`, 'warn') : '') +
          (isN(n('na')) && n('na') > 150 ? call('Гипернатриемия — натрия глицерофосфат по инструкции противопоказан (дополнительный Na⁺).', 'bad') : '') +
          (vasoNow() ? call('Пациент на вазопрессорах: по инструкции Глицофос противопоказан при шоке — решение за врачом с учётом тяжести гипофосфатемии.', 'warn') : '') +
          ((isN(n('cai')) && n('cai') > 1.35) || (isN(n('ca')) && n('ca') > 2.6) ? call('Гиперкальциемия — риск преципитации фосфата кальция; не вводить вместе с кальцием в одной линии.', 'warn') : ''));
      }
      const dx = refeedDx(); if (dx && dx.rh) h += call(`Снижение фосфора в первые 72 ч питания — рефидинг-гипофосфатемия. <a href="#refeed">Что делать с питанием</a>`, 'bad');
    }
    return h + basis([
      [false, 'Степени гипофосфатемии: лёгкая 0,65–0,80, умеренная 0,32–0,64, тяжёлая < 0,32 ммоль/л', 'общепринятая классификация; КР РФ для ОРИТ не найдено'],
      [false, 'Доза 0,16 / 0,32 / 0,64 ммоль/кг при 0,74–0,96 / 0,52–0,73 / < 0,52 ммоль/л', 'Clark и др., Crit Care Med 1995; более высокие дозы при травме — Brown и др., JPEN 2006 (скорость 7,5 ммоль/ч)'],
      [false, 'Натрия глицерофосфат: 1 мл = 1 ммоль фосфата + 2 ммоль Na⁺; инфузия ≥ 8 ч; противопоказания — дегидратация, гипернатриемия, гиперфосфатемия, тяжёлая почечная недостаточность, шок', 'инструкция Глицофос (Fresenius Kabi)']]);
  }
});
