/* Учёт трансфузий: журнал из «Гидробаланса», дозы за сутки / 24 ч / всего, массивная трансфузия, кальций, биопроба */

RU.o1134 = 'Приказ Минздрава России от 20.10.2020 № 1134н (действует до 31.12.2026)';
RU.o730 = 'Приказ Минздрава России от 17.08.2026 № 730н (вступает в силу 01.01.2027)';
const TRC = {
  rbc: { t: 'Эритроцитсодержащие', n: 'Эритроцитная взвесь', re: /эритр|эр\.?\s*(взв|масс)|ЭМОЛТ|\bЭВ\b|\bЭМ\b|отмыт/i, ml: 280 },
  ffp: { t: 'СЗП', n: 'СЗП', re: /СЗП|плазм/i, ml: 280 },
  plt: { t: 'Тромбоциты', n: 'Тромбоконцентрат', re: /тромбо/i, ml: 250 },
  cryo: { t: 'Криопреципитат', n: 'Криопреципитат', re: /крио/i, ml: 40 },
  oth: { t: 'Другое', n: 'Другой компонент', re: /^$/, ml: 200 },
};
const TRX = [['', 'нет'], ['feb', 'фебрильная негемолитическая'], ['all', 'аллергическая (крапивница, зуд)'], ['ana', 'анафилактическая'], ['hem', 'гемолитическая'], ['taco', 'перегрузка объёмом (TACO)'], ['trali', 'TRALI'], ['oth', 'другая']];
const ord730 = () => today() >= '2027-01-01';
const ordB = () => `<span class="bdg ra" title="${esc(RU[ord730() ? 'o730' : 'o1134'])}">Приказ МЗ</span>`;
const trComp = x => x.cmp || Object.keys(TRC).find(k => k !== 'oth' && TRC[k].re.test(x.t || '')) || 'oth';
// все трансфузии пациента — это записи «Кровь и компоненты» в балансе
function trList() {
  const p = P(); const out = [];
  for (const iso of Object.keys(p.days).sort()) (p.days[iso].bal.in || []).forEach((x, i) => { if (x.c === 'blood' && isN(x.ml)) out.push({ ...x, iso, i, k: trComp(x), n: x.n || 1, ts: new Date(`${iso}T${x.tm || '12:00'}`).getTime() }); });
  return out;
}
function trSum(L) { const r = {}; for (const x of L) { const o = r[x.k] ||= { n: 0, ml: 0 }; o.n += x.n; o.ml += x.ml; } return r; }
const trTxt = s => Object.entries(s).map(([k, o]) => `${TRC[k].t}: ${o.n} ${o.n === 1 ? 'доза' : o.n < 5 ? 'дозы' : 'доз'}, ${fmt(o.ml)} мл`).join('; ');
function hbAround(k, iso, t1, t2) { const d = P().days[iso]; if (!d) return {}; const H = hist(k, d).filter(x => isN(x.v) && x.t); const pre = H.filter(x => !t1 || x.t <= t1).slice(-1)[0]; const post = t2 ? H.filter(x => x.t > t2).slice(-1)[0] : null; return { pre, post }; }

A.trAdd = b => {
  const k = b.dataset.k; const T = TRC[k]; const now = new Date().toTimeString().slice(0, 5);
  dlg(`<h3>${T.n}</h3><div class="grid"><label class="fld"><span class="fl">Время начала</span><span class="fi"><input id="trT" type="time" value="${now}"></span></label><label class="fld"><span class="fl">Доз (единиц)</span><span class="fi"><input id="trN" type="text" inputmode="decimal" value="1"></span></label><label class="fld"><span class="fl">Объём всего</span><span class="fi"><input id="trV" type="text" inputmode="decimal" placeholder="${T.ml}"><em>мл</em></span></label><label class="fld"><span class="fl">№ контейнера</span><span class="fi"><input id="trB" type="text" placeholder="по желанию"></span></label>${k === 'oth' ? `<label class="fld w"><span class="fl">Название</span><span class="fi"><input id="trNm" type="text"></span></label>` : ''}</div>` +
    `<div class="togs">${k === 'rbc' ? `<label class="tog"><input id="trC" type="checkbox"><span class="tg"></span><span class="tl"><span>Контрольная проверка AB0 и резуса реципиента и донора, проба на совместимость на плоскости</span></span></label>` : ''}${k !== 'cryo' || ord730() ? `<label class="tog"><input id="trP" type="checkbox"><span class="tg"></span><span class="tl"><span>Биологическая проба: 2 мл/мин первые 15 мин, наблюдение</span></span></label>` : ''}</div>` +
    `<label class="fld w"><span class="fl">Реакция / осложнение</span><span class="fi"><select id="trR">${TRX.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></span></label>`,
    [{ t: 'Отмена' }, { t: 'Записать', cls: 'pri', f: () => {
      const n = parse($('#trN').value) || 1; const ml = parse($('#trV').value) ?? T.ml * n; const nm = k === 'oth' ? ($('#trNm').value.trim() || T.n) : T.n;
      const x = { c: 'blood', t: nm, ml, cmp: k, n, tm: $('#trT').value || now, bag: $('#trB').value.trim(), chk: $('#trC') ? $('#trC').checked : null, bio: $('#trP') ? $('#trP').checked : null, rx: $('#trR').value };
      D().bal.in.push(x); (P().events ||= []).push({ id: uid(), d: P().day, cat: 'transf', t: `${nm} ${n > 1 ? n + ' доз, ' : ''}${fmt(ml)} мл в ${x.tm}${x.rx ? ' — реакция: ' + TRX.find(z => z[0] === x.rx)[1] : ''}` });
      save(); render(true); toast(`Записано: ${nm} ${fmt(ml)} мл (и в баланс)`);
    } }]);
};
A.trRx = b => { const [iso, i] = b.dataset.r.split('|'); const x = P().days[iso].bal.in[+i]; dlg(`<h3>Реакция на трансфузию</h3><label class="fld w"><span class="fl">${esc(x.t)} ${fmt(x.ml)} мл</span><span class="fi"><select id="trR2">${TRX.map(([v, t]) => `<option value="${v}" ${x.rx === v ? 'selected' : ''}>${t}</option>`).join('')}</select></span></label>`, [{ t: 'Отмена' }, { t: 'Сохранить', cls: 'pri', f: () => { x.rx = $('#trR2').value; save(); render(true); } }]); };

reg({
  id: 'trf', g: 'Кровь и гемостаз', t: 'Трансфузии: учёт', s: 'журнал, дозы за сутки и всего, массивная трансфузия, кальций',
  sum() { const L = trList().filter(x => x.iso === P().day); if (!L.length) { const A2 = trList(); return A2.length ? `всего доз: ${A2.reduce((a, x) => a + x.n, 0)}` : ''; } const s = trSum(L); return Object.entries(s).map(([k, o]) => `${TRC[k].t.split(' ')[0].replace('Эритроцитсодержащие', 'ЭСК')} ${o.n}`).join(' · '); },
  view() {
    return sec('Записать трансфузию', `<div class="cprbtns">${Object.entries(TRC).map(([k, T]) => `<button type="button" class="btn${k === 'rbc' ? ' pri' : ''}" data-a="trAdd" data-k="${k}">+ ${T.n}</button>`).join('')}</div><p class="mini">Запись сразу попадает в «Гидробаланс» (введено → кровь и компоненты). Добавленное во вкладке «Кровь» баланса тоже считается здесь.</p>`) + `<div id="out"></div>`;
  },
  out() {
    const p = P(); const L = trList(); const w = p.weight; const now = Date.now();
    const td = L.filter(x => x.iso === p.day); const d24 = L.filter(x => x.tm && now - x.ts <= 24 * 3600e3 && x.ts <= now);
    const sD = trSum(td), s24 = trSum(d24), sA = trSum(L); let h = '';
    if (!L.length) return `<p class="lead">Трансфузий пока нет. Нажмите кнопку выше — время, объём, биопроба и реакция сохранятся, объём уйдёт в баланс.</p>` + trBasis();
    const rbc24 = (s24.rbc || { n: 0 }).n; const h1 = L.filter(x => x.k === 'rbc' && x.tm && now - x.ts <= 3600e3 && x.ts <= now).reduce((a, x) => a + x.n, 0);
    const massive = rbc24 >= 10 || h1 >= 4;
    h += `<div class="bigs">${big('За сутки ' + dShort(p.day), td.reduce((a, x) => a + x.n, 0), 'доз', trTxt(sD) || '—', '')}${big('За всё время', L.reduce((a, x) => a + x.n, 0), 'доз', trTxt(sA))}</div>`;
    if (massive) {
      const cai = n('cai');
      h += call(`${nokr()}<b>Массивная трансфузия</b>: ${rbc24 >= 10 ? `≥ 10 доз эритроцитов за 24 ч (${rbc24})` : `≥ 4 дозы за 1 ч (${h1})`}. ${kr('hyp')}Гипокальциемия, гипотермия и ацидоз ухудшают гемостаз. ${kr('pph')}Ca²⁺ ${isN(cai) ? `<b>${fmt(cai, 2)}</b> ммоль/л${cai < 0.9 ? ' — < 0,9: кальция хлорид' : ''}` : 'не измерен — проверить'}. <a href="#ca">Кальций</a> · <a href="#coag">гемостаз</a>`, 'bad');
    }
    if (isN(w) && sD.ffp) h += res('СЗП за сутки', fmt(sD.ffp.ml / w, 1), 'мл/кг', `${kr('hyp')}лечебная доза 15–20 мл/кг (${fmt(15 * w)}–${fmt(20 * w)} мл)`, sD.ffp.ml / w < 12 ? 'warn' : 'ok');
    if (s24.rbc && s24.ffp) h += res('Эритроциты : СЗП за 24 ч (дозы)', `${fmt(s24.rbc.n / s24.ffp.n, 1)} : 1`, '', `${kr('pph')}при массивном кровотечении без тромбоцитов и криопреципитата — 1 : 1 или 4 : 6`);
    // Hb / тромбоциты до и после
    const r1 = td.filter(x => x.k === 'rbc' && x.tm).sort((a, b) => a.tm < b.tm ? -1 : 1);
    if (r1.length) { const a = hbAround('hb', p.day, r1[0].tm, r1[r1.length - 1].tm); if (a.pre || a.post) h += res('Hb до → после эритроцитов', `${a.pre ? fmt(a.pre.v) : '?'} → ${a.post ? fmt(a.post.v) : '?'}`, 'г/л', a.pre && a.post ? `прирост ${sgn(a.post.v - a.pre.v)} г/л на ${(sD.rbc || {}).n} доз; ${nokr()}ожидаемо ≈ 10 г/л на дозу без продолжающейся кровопотери` : 'внесите Hb после трансфузии', ''); }
    const p1 = td.filter(x => x.k === 'plt' && x.tm).sort((a, b) => a.tm < b.tm ? -1 : 1);
    if (p1.length) { const a = hbAround('plt', p.day, p1[0].tm, p1[p1.length - 1].tm); if (a.pre || a.post) h += res('Тромбоциты до → после', `${a.pre ? fmt(a.pre.v) : '?'} → ${a.post ? fmt(a.post.v) : '?'}`, '×10⁹/л', `${ordB()}индивидуальный подбор — после 2 и более неэффективных трансфузий подряд (кроме сепсиса, кровотечения, спленомегалии)`); }
    const rx = L.filter(x => x.rx);
    if (rx.length) h += call(`<b>Реакции:</b> ${rx.map(x => `${dShort(x.iso)} ${x.tm || ''} ${esc(x.t)} — ${TRX.find(z => z[0] === x.rx)[1]}`).join('; ')}. Трансфузию немедленно прекратить; при гемолитической — образцы крови до и после трансфузии, остаток компонента (≥ 5 мл) — в лабораторию, хранить 48 ч.`, 'bad');
    // журнал
    const byDay = {}; for (const x of L) (byDay[x.iso] ||= []).push(x);
    h += sec('Журнал', Object.keys(byDay).sort().reverse().map(iso => `<h4>${dRu(iso)}</h4><div class="rs">${byDay[iso].sort((a, b) => (a.tm || '') < (b.tm || '') ? -1 : 1).map(x => `<div class="res${x.rx ? ' bad' : ''}"><span class="rl">${x.tm ? `<b>${x.tm}</b> ` : ''}${esc(x.t)}${x.n > 1 ? ` × ${x.n}` : ''}<small>${[x.bag ? '№ ' + esc(x.bag) : '', x.k === 'rbc' ? (x.chk ? 'пробы на совместимость ✓' : x.chk === false ? 'пробы не отмечены' : '') : '', x.bio ? 'биопроба ✓' : x.bio === false ? 'биопроба не отмечена' : '', x.rx ? 'реакция: ' + TRX.find(z => z[0] === x.rx)[1] : ''].filter(Boolean).join(' · ') || 'из баланса'}</small></span><span class="rv">${fmt(x.ml)} мл <button type="button" class="chip" data-a="trRx" data-r="${x.iso}|${x.i}" aria-label="Реакция">реакция</button></span></div>`).join('')}</div>`).join('') + `<p class="mini">Изменить объём или удалить — в «Гидробалансе» за эти сутки.</p>`);
    h += sec('Порядок', steps([
      `${ordB()}Биологическая проба: первые 15 мин — 2 мл/мин с наблюдением${ord730() ? ' (масса < 30 кг — 10% объёма каждой единицы за 15 мин)' : '; перед каждой новой единицей, в том числе при экстренной трансфузии; не проводится для криопреципитата'}.`,
      `${ordB()}Эритроцитсодержащие: контрольная проверка AB0 и резуса реципиента и донора + проба на совместимость на плоскости; плазма, криопреципитат, тромбоциты — только группа AB0 реципиента, проба на плоскости не проводится.`,
      `${ordB()}Прекратить сразу при ознобе, боли в пояснице, жаре и стеснении в груди, головной боли, тошноте, рвоте; под наркозом — кровоточивость раны, падение АД, тахикардия, изменение цвета мочи.`,
      ord730() ? `${ordB()}Сроки наблюдения после трансфузии приказ не задаёт — по протоколу организации.` : `${ordB()}После трансфузии дважды за 2 ч: температура, АД, пульс, диурез, цвет мочи.`,
      'Пороги трансфузии — в разделах <a href="#anem">«Анемия»</a>, <a href="#coag">«Гемостаз»</a>, <a href="#plt">«Тромбоцитопения»</a>.']));
    return h + trBasis();
  }
});
function trBasis() { return basis([
  ['p', 'Биологическая проба, пробы на совместимость, признаки реакции, наблюдение, индивидуальный подбор тромбоцитов', ord730() ? 'o730' : 'o1134'],
  [true, 'СЗП 15–20 мл/кг; гипокальциемия, гипотермия и ацидоз ухудшают гемостаз', 'hyp'],
  [true, 'Ca²⁺ < 0,9 при массивной трансфузии — кальция хлорид; эритроциты : СЗП 1 : 1 или 4 : 6', 'pph'],
  [false, 'Определение массивной трансфузии (≥ 10 доз за 24 ч или ≥ 4 за 1 ч); прирост Hb ≈ 10 г/л на дозу', 'общепринятые определения']]); }

// Excel, дневник
{
  const x0 = extraSheets;
  extraSheets = function () { const r = x0(); const L = trList(); if (L.length) { const s = [{ c: ['Дата', 'Время', 'Компонент', 'Доз', 'Объём, мл', '№ контейнера', 'Пробы на совместимость', 'Биопроба', 'Реакция'], s: 1 }]; for (const x of L) s.push({ c: [dRu(x.iso), x.tm || '', x.t, x.n, x.ml, x.bag || '', x.chk ? 'да' : x.chk === false ? 'нет' : '', x.bio ? 'да' : x.bio === false ? 'нет' : '', x.rx ? TRX.find(z => z[0] === x.rx)[1] : ''] }); r.push(['Трансфузии', s, [12, 8, 22, 6, 10, 16, 14, 10, 22]]); } return r; };
  const d0 = diaryText;
  diaryText = function (...a) { let t = d0(...a); const L = trList().filter(x => x.iso === P().day); if (L.length) { const w = P().weight; const s = trSum(L); t += `\nТрансфузии: ${trTxt(s)}${s.ffp && isN(w) ? ` (СЗП ${fmt(s.ffp.ml / w, 1)} мл/кг)` : ''}${L.some(x => x.rx) ? '; реакции: ' + L.filter(x => x.rx).map(x => TRX.find(z => z[0] === x.rx)[1]).join(', ') : '; без реакций'}.`; } return t; };
}
