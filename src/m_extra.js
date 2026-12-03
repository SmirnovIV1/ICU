/* Почасовой диурез и ОПП, показания к ЗПТ, другие шкалы, глюкоза и инсулин, седация и анальгезия */

/* ---------- почасовой диурез ---------- */
function uohPts() {
  const p = P(); const out = [];
  for (const iso of [dAdd(p.day, -1), p.day]) { const d = p.days[iso]; if (!d || !d.uoh) continue; for (const x of d.uoh) if (isN(x.ml)) out.push({ k: iso + ' ' + (x.t || '00:00'), ml: x.ml }); }
  return out.sort((a, b) => a.k < b.k ? -1 : 1);
}
// темп диуреза по KDIGO из почасовых записей (каждая запись — 1 час)
function uoAuto() {
  const w = P().weight; const pts = uohPts(); if (!isN(w) || !pts.length || !(D().uoh || []).length) return null;
  let n05 = 0, n03 = 0, n0 = 0;
  for (let i = pts.length - 1; i >= 0; i--) { if (pts[i].ml / w < 0.5) n05++; else break; }
  for (let i = pts.length - 1; i >= 0; i--) { if (pts[i].ml / w < 0.3) n03++; else break; }
  for (let i = pts.length - 1; i >= 0; i--) { if (pts[i].ml === 0) n0++; else break; }
  const st = n03 >= 24 || n0 >= 12 ? 3 : n05 >= 12 ? 2 : n05 >= 6 ? 1 : 0;
  const last6 = pts.slice(-6); const avg6 = last6.reduce((a, x) => a + x.ml, 0) / last6.length / w;
  return { st, n05, n03, n0, avg6, txt: `${st ? 'стадия ' + st + ' по диурезу' : 'критериев ОПП по диурезу нет'}; < 0,5 мл/кг/ч подряд ${n05} ч${n0 ? `, анурия ${n0} ч` : ''}; за последние ${last6.length} ч в среднем ${fmt(avg6, 2)} мл/кг/ч` };
}
function uoCatNow() { const m = { u0: 0, u1: 1, u2: 2, u3: 3 }[get('kd_uo') || 'u0'] || 0; const a = uoAuto(); const s = Math.max(m, a ? a.st : 0); return ['u0', 'u1', 'u2', 'u3'][s]; }
function uohView() {
  const d = D(); d.uoh ||= []; const w = P().weight;
  const rows = d.uoh.map((x, i) => `<div class="brow uoh"><input type="time" data-row="uoh.${i}.t" data-t="c" value="${x.t || ''}"><span class="fi"><input type="text" inputmode="decimal" data-row="uoh.${i}.ml" data-t="n" value="${isN(x.ml) ? x.ml : ''}"><em>мл</em></span><span class="mini">${isN(x.ml) && isN(w) ? fmt(x.ml / w, 2) + ' мл/кг/ч' : ''}</span><button type="button" class="x" data-a="uohDel" data-i="${i}" aria-label="Удалить час">×</button></div>`).join('');
  const sum = d.uoh.reduce((a, x) => a + (isN(x.ml) ? x.ml : 0), 0);
  return det(`Почасовой диурез${d.uoh.length ? ` · ${d.uoh.length} ч, ${fmt(sum)} мл` : ''}`, `<p class="mini">Каждая строка — диурез за час. Сумма сама идёт в «Диурез» баланса (если нет отдельной строки «Диурез»), а темп — в ОПП по KDIGO и SOFA.</p>${rows}<div class="row wrap"><button type="button" class="btn sm" data-a="uohAdd">+ следующий час</button></div>${uoAuto() ? `<p class="mini"><b>${uoAuto().txt}</b></p>` : ''}`, d.uoh.length > 0);
}
A.uohAdd = () => { const d = D(); d.uoh ||= []; const last = d.uoh[d.uoh.length - 1]; let t; if (last && last.t) { const [h, m] = last.t.split(':').map(Number); t = String((h + 1) % 24).padStart(2, '0') + ':' + String(m).padStart(2, '0'); } else t = P().day === today() ? hhmm().slice(0, 3) + '00' : String(S.set.shiftH ?? 8).padStart(2, '0') + ':00'; d.uoh.push({ t, ml: null }); save(); render(true); setTimeout(() => { const els = document.querySelectorAll('[data-row^="uoh."][data-t="n"]'); const el = els[els.length - 1]; el && el.focus(); }, 30); };
A.uohDel = b => { D().uoh.splice(+b.dataset.i, 1); save(); render(true); };

/* ---------- показания к ЗПТ (КР «ОПП») ---------- */
function rrtBlock(stage) {
  const k = n('k'), ph = n('ph'), urea = n('urea'), mg = n('mg'), na = n('na');
  const abs = [], rel = [];
  if (isN(k) && k > 6 && on('k_ecg')) abs.push(`K⁺ ${fmt(k, 1)} > 6 с изменениями ЭКГ`); else if (isN(k) && k > 6.5) abs.push(`K⁺ ${fmt(k, 1)} > 6,5 ммоль/л`); else if (isN(k) && k > 6) rel.push(`K⁺ ${fmt(k, 1)} > 6 ммоль/л`);
  if (isN(ph) && ph < 7.15) abs.push(`pH ${fmt(ph, 2)} < 7,15`); else if (isN(ph) && ph < 7.35) rel.push(`ацидоз, pH ${fmt(ph, 2)} > 7,15`);
  if (isN(urea) && urea > 35.7) abs.push(`мочевина ${fmt(urea, 1)} > 35,7`); else if (isN(urea) && urea > 27) rel.push(`мочевина ${fmt(urea, 1)} > 27`);
  if (isN(mg) && mg > 4 && on('kd_mgx')) abs.push(`Mg ${fmt(mg, 2)} > 4 с анурией и арефлексией`);
  if (on('kd_ovr')) abs.push('гипергидратация, не отвечающая на диуретики'); if (on('kd_ovr2')) rel.push('гипергидратация, отвечающая на диуретики');
  if (on('kd_met')) abs.push('лактат-ацидоз на фоне метформина');
  if (isN(na) && (na < 125 || na > 155)) rel.push(`дизнатриемия (Na ${fmt(na)})`);
  if (stage >= 2) rel.push(`олигурия / ОПП стадия ${stage}`);
  if (!abs.length && !rel.length) return '';
  return sec('Показания к ЗПТ', `${abs.length ? call(`${kr('aki')}<b>Абсолютные:</b> ${abs.join('; ')}. Начать ЗПТ не позднее 1 ч.`, 'bad') : ''}${rel.length ? call(`${kr('aki')}<b>Относительные:</b> ${rel.join('; ')}.`, 'warn') : ''}<p class="mini">${kr('aki')}Фуросемид для контроля гиперволемии: инфузия с 5 мг/ч, максимум 20 мг/ч; больше 400 мг/сут не оправдано — тогда решать в пользу ЗПТ. Для профилактики ОПП диуретики не применяют.</p><p class="mini">${kr('aki')}При прогрессирующем ОПП ЗПТ начинают до угрожающих жизни осложнений, если есть хотя бы одно: диурез < 200 мл за 12 ч, мочевина > 30 ммоль/л, нарастающий ацидоз с pH < 7,25, прибавка массы > 10% за счёт жидкости, угроза отёка лёгких, новые внепочечные органные дисфункции. Решение — по динамике, а не по одному анализу. Параметры процедуры — <a href="#crrt">Продлённая ЗПТ</a>.</p>`);
}

/* ---------- другие шкалы ---------- */
const krDel = () => `<span class="bdg ru" title="${esc(RU.del)}">КР РФ (проект)</span>`;
const SC2 = [['cam', 'CAM-ICU'], ['news', 'NEWS2'], ['saps', 'SAPS II'], ['child', 'Чайлд–Пью'], ['meld', 'MELD'], ['nrs', 'NRS-2002']];
reg({
  id: 'sc2', g: 'Шкалы', t: 'Другие шкалы', s: 'CAM-ICU, NEWS2, SAPS II, Чайлд–Пью, MELD, NRS-2002',
  view() {
    const t = get('sc2_t') || 'cam';
    let h = seg('sc2_t', SC2, { def: 'cam', w: 1 });
    if (t === 'cam') h += sec('CAM-ICU — делирий', `<p class="mini">RASS сейчас: <b>${get('rass') ?? '—'}</b> (раздел «ШКГ и RASS»). При RASS −4 и −5 оценка невозможна.</p><div class="togs">${tog('cam1', '1. Острое изменение или колебания психического статуса за последние 24 ч')}</div>` + grid(num('cam2', { l: '2. Ошибки при тесте внимания (буквы, из 10)', u: 'ошибок', h: '> 2 ошибок — признак есть' }), num('cam4', { l: '4. Ошибки на вопросы и команду (из 5)', u: 'ошибок', h: '> 1 ошибки — признак есть' })) + `<p class="mini">3. Изменённый уровень сознания — автоматически, если RASS ≠ 0.</p>`);
    if (t === 'news') h += sec('NEWS2', grid(num('rr'), num('spo2'), num('sbp'), num('hr'), num('t')) + `<div class="togs">${tog('nw_o2', 'Получает кислород')}${tog('nw_s2', 'Шкала SpO₂ 2 — гиперкапническая ДН, цель 88–92%')}${tog('nw_cvpu', 'Новая спутанность / реакция только на голос, боль или нет реакции')}</div>`);
    if (t === 'saps') h += sec('SAPS II — худшие значения первых 24 ч', `<p class="mini">Берутся из замеров суток: ЧСС, АД сист., температура, газы, диурез, мочевина, лейкоциты, K, Na, HCO₃, билирубин, ШКГ.</p>` + grid(num('hr'), num('sbp'), num('t'), num('urea'), num('wbc'), num('k'), num('na'), num('hco3'), num('bili'), num('uo24')) + `<div class="togs">${tog('sp_mv', 'ИВЛ или CPAP (учитывается PaO₂/FiO₂)')}${tog('sp_met', 'Метастатический рак')}${tog('sp_hem', 'Гемобластоз')}${tog('sp_aids', 'СПИД')}</div>` + seg('a_adm', [['nonop', 'Нехирургический'], ['emerg', 'Экстренная операция'], ['elective', 'Плановая операция']], { l: 'Тип поступления', def: 'nonop', w: 1 }));
    if (t === 'child') h += sec('Чайлд–Пью', grid(num('bili'), num('alb'), num('inr')) + seg('cp_asc', [['1', 'Асцита нет'], ['2', 'Небольшой'], ['3', 'Умеренный / напряжённый']], { l: 'Асцит', def: '1', w: 1 }) + seg('cp_enc', [['1', 'Нет'], ['2', 'I–II ст.'], ['3', 'III–IV ст.']], { l: 'Печёночная энцефалопатия', def: '1', w: 1 }));
    if (t === 'meld') h += sec('MELD и MELD-Na', grid(num('bili'), num('inr'), num('cr'), num('na')) + `<div class="togs">${tog('fl_dial', 'Диализ ≥ 2 раз в неделю (или ЗПТ)')}</div>`);
    if (t === 'nrs') h += sec('NRS-2002', seg('nr_st', [['0', 'Норма'], ['1', 'Потеря > 5% за 3 мес или питание 50–75% нормы'], ['2', 'Потеря > 5% за 2 мес, ИМТ 18,5–20,5 или питание 25–50%'], ['3', 'Потеря > 5% за 1 мес, ИМТ < 18,5 или питание 0–25%']], { l: 'Нарушение питания', def: '0', w: 1 }) + seg('nr_sev', [['0', 'Нет'], ['1', 'Лёгкая: хронические болезни, перелом бедра, ХОБЛ, диализ, СД, онкология'], ['2', 'Средняя: большая абдоминальная операция, инсульт, тяжёлая пневмония'], ['3', 'Тяжёлая: ЧМТ, трансплантация КМ, ОРИТ с APACHE II > 10']], { l: 'Тяжесть заболевания', def: '3', w: 1 }));
    return h + `<div id="out"></div>`;
  },
  out() {
    const t = get('sc2_t') || 'cam'; const p = P();
    if (t === 'cam') {
      const r = parse(get('rass')); if (isN(r) && r <= -4) return call('RASS −4/−5: CAM-ICU не оценивается — повторить после уменьшения седации.', 'info');
      const f1 = on('cam1'), f2 = isN(n('cam2')) ? n('cam2') > 2 : null, f3 = isN(r) ? r !== 0 : null, f4 = isN(n('cam4')) ? n('cam4') > 1 : null;
      const pos = f1 && f2 && (f3 || f4); const neg = !f1 || f2 === false;
      return `<div class="bigs">${big('CAM-ICU', pos ? 'делирий есть' : neg ? 'делирия нет' : 'не завершено', '', 'делирий = 1 + 2 + (3 или 4)', pos ? 'bad' : neg ? 'ok' : '')}</div>` + (pos ? steps(['Найти и устранить причину: боль, гипоксия, инфекция, электролиты, отмена алкоголя / седативных, задержка мочи.', `${kr('sed')}При возбуждении и высоком риске делирия — дексмедетомидин; бензодиазепины ограничить.`, 'Немедикаментозно: ориентация, очки / слуховой аппарат, сон ночью, ранняя мобилизация.', `${krDel()}У пожилых при возбуждении с угрозой безопасности, если нельзя атипичный нейролептик, — галоперидол в минимальных дозах: начальная 0,5–1 мг, 0,5–5 мг/сут; не для профилактики, не при болезни Паркинсона и деменции с тельцами Леви (там — кветиапин).`]) : '') + `<p class="mini">${krDel()}Скрининг делирия у пожилых — шкала CAM (прил. Г1: те же 4 этапа с RASS, что и CAM-ICU) или 4AT; при факторах риска (деменция, полипрагмазия, сенсорный дефицит) — ежедневно.</p>` + basis([['d', 'CAM (4 этапа с RASS) для скрининга делирия у пожилых, ежедневно при факторах риска; галоперидол 0,5–5 мг/сут', 'del'], [false, 'CAM-ICU у пациентов ОРИТ любого возраста; в МР ФАР по седации диагностика делирия не рассматривается', 'Ely 2001; PADIS 2018']]);
    }
    if (t === 'news') {
      const rr = n('rr'), sp = n('spo2'), sb = n('sbp'), hr = n('hr'), tt = n('t'), o2 = on('nw_o2'), s2 = on('nw_s2');
      const P2 = []; const add = (nm, v, s) => isN(v) && P2.push([nm, s]);
      add('ЧД', rr, rr <= 8 ? 3 : rr <= 11 ? 1 : rr <= 20 ? 0 : rr <= 24 ? 2 : 3);
      if (isN(sp)) add('SpO₂', sp, !s2 ? (sp <= 91 ? 3 : sp <= 93 ? 2 : sp <= 95 ? 1 : 0) : (sp <= 83 ? 3 : sp <= 85 ? 2 : sp <= 87 ? 1 : sp <= 92 || !o2 ? 0 : sp <= 94 ? 1 : sp <= 96 ? 2 : 3));
      P2.push(['Кислород', o2 ? 2 : 0]);
      add('АД сист.', sb, sb <= 90 ? 3 : sb <= 100 ? 2 : sb <= 110 ? 1 : sb <= 219 ? 0 : 3);
      add('ЧСС', hr, hr <= 40 ? 3 : hr <= 50 ? 1 : hr <= 90 ? 0 : hr <= 110 ? 1 : hr <= 130 ? 2 : 3);
      P2.push(['Сознание', on('nw_cvpu') ? 3 : 0]);
      add('Температура', tt, tt <= 35 ? 3 : tt <= 36 ? 1 : tt <= 38 ? 0 : tt <= 39 ? 1 : 2);
      const s = P2.reduce((a, [, v]) => a + v, 0); const any3 = P2.some(([, v]) => v === 3);
      return `<div class="bigs">${big('NEWS2', s, 'баллов', s >= 7 ? 'высокий риск — экстренная оценка, перевод в ОРИТ' : s >= 5 ? 'средний риск — срочная оценка врачом' : any3 ? 'один параметр = 3 — срочная оценка' : 'низкий риск', s >= 7 ? 'bad' : s >= 5 || any3 ? 'warn' : 'ok')}</div><div class="pts">${P2.map(([nm, v]) => `<div class="pt s${v}"><span>${nm}</span><b>${v}</b></div>`).join('')}</div>` + (vasoNow() ? `<p class="mini">АД — ${vasoNow()}; NEWS2 для пациентов на вазопрессорах не предназначена.</p>` : '') + basis([[false, 'NEWS2 — шкала для палат, не для ОРИТ', 'Royal College of Physicians, 2017']]);
    }
    if (t === 'saps') {
      const pts = {}; const mxp = (k, vals, f) => { for (const v of vals) if (isN(v)) { const q = f(v); if (!isN(pts[k]) || q > pts[k]) pts[k] = q; } };
      const hv = k => hist(k).map(x => x.v); const age = p.age;
      if (isN(age)) pts.age = age < 40 ? 0 : age < 60 ? 7 : age < 70 ? 12 : age < 75 ? 15 : age < 80 ? 16 : 18;
      mxp('hr', hv('hr'), v => v < 40 ? 11 : v < 70 ? 2 : v < 120 ? 0 : v < 160 ? 4 : 7);
      mxp('sbp', hv('sbp'), v => v < 70 ? 13 : v < 100 ? 5 : v < 200 ? 0 : 2);
      mxp('t', hv('t'), v => v >= 39 ? 3 : 0);
      if (on('sp_mv')) mxp('pf', dayTimes().map(tt => derivedAt(tt).pf), v => v < 100 ? 11 : v < 200 ? 9 : 6);
      const uo = uo24(); if (isN(uo)) pts.uo = uo < 500 ? 11 : uo < 1000 ? 4 : 0;
      mxp('urea', hv('urea'), v => v < 10 ? 0 : v < 30 ? 6 : 10);
      mxp('wbc', hv('wbc'), v => v < 1 ? 12 : v < 20 ? 0 : 3);
      mxp('k', hv('k'), v => v < 3 ? 3 : v < 5 ? 0 : 3);
      mxp('na', hv('na'), v => v < 125 ? 5 : v < 145 ? 0 : 1);
      mxp('hco3', hv('hco3'), v => v < 15 ? 6 : v < 20 ? 3 : 0);
      mxp('bili', hv('bili'), v => v < 68.4 ? 0 : v < 102.6 ? 4 : 9);
      const g = gcsVal(); if (isN(g)) pts.gcs = g < 6 ? 26 : g <= 8 ? 13 : g <= 10 ? 7 : g <= 13 ? 5 : 0;
      pts.chr = on('sp_aids') ? 17 : on('sp_hem') ? 10 : on('sp_met') ? 9 : 0;
      const adm = get('a_adm') || 'nonop'; pts.adm = adm === 'elective' ? 0 : adm === 'emerg' ? 8 : 6;
      const s = Object.values(pts).reduce((a, v) => a + v, 0); const m = C.sapsMort(s);
      const nm = { age: 'Возраст', hr: 'ЧСС', sbp: 'АДс', t: 'Темп.', pf: 'P/F', uo: 'Диурез', urea: 'Мочевина', wbc: 'Лейк.', k: 'K', na: 'Na', hco3: 'HCO₃', bili: 'Билир.', gcs: 'ШКГ', chr: 'Хрон.', adm: 'Поступл.' };
      return `<div class="bigs">${big('SAPS II', s, 'баллов', `прогнозируемая летальность ${fmt(m * 100)}%; заполнено ${Object.keys(pts).length} из 15`, m > 0.4 ? 'bad' : m > 0.15 ? 'warn' : 'ok')}</div><div class="pts">${Object.entries(nm).map(([k, t2]) => `<div class="pt${isN(pts[k]) ? (pts[k] >= 9 ? ' s3' : pts[k] ? ' s1' : ' s0') : ''}"><span>${t2}</span><b>${isN(pts[k]) ? pts[k] : '—'}</b></div>`).join('')}</div>` + (vasoNow() ? `<p class="mini">АД сист. — ${vasoNow()}.</p>` : '') + basis([[false, 'SAPS II и уравнение летальности', 'Le Gall и др., JAMA 1993']]);
    }
    if (t === 'child') {
      const b = n('bili'), a = n('alb'), i = n('inr'); if (![b, a, i].every(isN)) return need(['bili', 'alb', 'inr']);
      const s = (b < 34 ? 1 : b <= 50 ? 2 : 3) + (a > 35 ? 1 : a >= 28 ? 2 : 3) + (i < 1.7 ? 1 : i <= 2.3 ? 2 : 3) + (+(get('cp_asc') || 1)) + (+(get('cp_enc') || 1));
      const cl = s <= 6 ? 'A' : s <= 9 ? 'B' : 'C';
      return `<div class="bigs">${big('Чайлд–Пью', s + ' · класс ' + cl, '', cl === 'A' ? 'компенсированный цирроз' : cl === 'B' ? 'субкомпенсированный' : 'декомпенсированный', cl === 'C' ? 'bad' : cl === 'B' ? 'warn' : 'ok')}</div>` + basis([[false, 'Шкала Чайлд–Пью (билирубин в мкмоль/л, альбумин в г/л)', 'Pugh 1973']]);
    }
    if (t === 'meld') {
      const m = C.meld(n('bili'), n('inr'), n('cr'), fl('dial') || on('rrt')); if (!isN(m)) return need(['bili', 'inr', 'cr']);
      const mn = C.meldNa(m, n('na'));
      return `<div class="bigs">${big('MELD', m, '', '3-месячная летальность: < 10 — ≈ 2%, 10–19 — ≈ 6%, 20–29 — ≈ 20%, 30–39 — ≈ 53%, ≥ 40 — ≈ 71%', m >= 30 ? 'bad' : m >= 20 ? 'warn' : 'ok')}${big('MELD-Na', mn, '', isN(n('na')) ? `Na ${fmt(n('na'))} (учёт при MELD > 11)` : 'нужен натрий')}</div>` + basis([[false, 'MELD (UNOS) и MELD-Na', 'Kamath 2001; Kim 2008']]);
    }
    if (t === 'nrs') {
      const s = +(get('nr_st') || 0) + +(get('nr_sev') || 3) + (isN(p.age) && p.age >= 70 ? 1 : 0);
      return `<div class="bigs">${big('NRS-2002', s, 'баллов', s >= 3 ? 'нутритивный риск — нужен план питания' : 'риска нет, повторить через неделю', s >= 3 ? 'warn' : 'ok')}</div>` + basis([[false, 'NRS-2002', 'Kondrup и др., ESPEN 2003']]);
    }
    return '';
  }
});

/* ---------- седация и анальгезия ---------- */
const SEDS = {
  prop1: { t: 'Пропофол 1%', mg: 500, ml: 50, u: 'mgkgh', r: [0.3, 4], mx: 4, kr: 1, n: '0,3–4 мг/кг/ч, не более 4; липиды крови — через 3 сут; длительность не более 7 сут; синдром инфузии пропофола (≈ 1%) — ацидоз, гипертриглицеридемия, аритмии. ≈ 1,1 ккал/мл.' },
  prop2: { t: 'Пропофол 2%', mg: 1000, ml: 50, u: 'mgkgh', r: [0.3, 4], mx: 4, kr: 1, n: 'Те же дозы, что у 1%; вдвое меньше объём и липидов.' },
  dex: { t: 'Дексмедетомидин', mg: 0.4, ml: 50, u: 'mcgkgh', r: [0.2, 1.4], mx: 1.4, kr: 1, n: 'Старт 0,7, коррекция 0,2–1,4 мкг/кг/ч; нагрузочную дозу вводить не рекомендуют; не при нестабильной гемодинамике; глубина RASS 0…−3; брадикардия. Опыт > 14 сут ограничен.' },
  mid: { t: 'Мидазолам', mg: 50, ml: 50, u: 'mgkgh', r: [0.02, 0.1], mx: 0.2, kr: 1, n: 'Поддерживающая 0,02–0,1 мг/кг/ч; разовая 0,01–0,05 мг/кг. Бензодиазепины ограничивать — кумуляция, делирий.' },
  fent: { t: 'Фентанил', mg: 0.5, ml: 50, u: 'mcgkgh', r: [0.7, 3], mx: 10, kr: 0, n: 'PADIS 2018: 0,7–10 мкг/кг/ч; кумуляция при длительной инфузии; ригидность грудной клетки при болюсе.' },
  morph: { t: 'Морфин', mg: 20, ml: 50, u: 'mgh', r: [2, 10], mx: 30, kr: 0, n: 'PADIS 2018: 2–30 мг/ч; накопление метаболитов при ОПП.' },
  ket: { t: 'Кетамин', mg: 500, ml: 50, u: 'mgkgh', r: [0.1, 0.5], mx: 2, kr: 0, n: 'Анальгезия 0,1–0,5 мг/кг/ч (опиоид-сберегающая); седация — до 1–2 мг/кг/ч.' },
};
const sdU = id => ({ mgkgh: 'мг/кг/ч', mcgkgh: 'мкг/кг/ч', mgh: 'мг/ч' }[SEDS[id].u]);
const sdConc = (mg, ml) => mg / ml; // мг/мл
function sdRate(id, dose, c, w) { const u = SEDS[id].u; return u === 'mgh' ? dose / c : u === 'mgkgh' ? dose * w / c : dose * w / (c * 1000); }
function sdDose(id, rate, c, w) { const u = SEDS[id].u; return u === 'mgh' ? rate * c : u === 'mgkgh' ? rate * c / w : rate * c * 1000 / w; }
reg({
  id: 'sed', g: 'Шкалы', t: 'Седация и обезболивание', s: 'дозы ⇄ мл/ч, цель RASS',
  sum() { const r = parse(get('rass')); return isN(r) ? `RASS ${r > 0 ? '+' : ''}${r}` : ''; },
  view() {
    const id = get('sd_d') || 'prop1'; const g = SEDS[id];
    return sec('Калькулятор', sel('sd_d', Object.entries(SEDS).map(([k, v]) => [k, v.t]), { l: 'Препарат', def: 'prop1', w: 1 }) + grid(num('sd_mg', { l: 'В шприце', u: 'мг', ph: String(g.mg).replace('.', ',') }), num('sd_ml', { l: 'Объём', u: 'мл', ph: String(g.ml) }), num('weight'), num('sd_dose', { l: 'Доза', u: sdU(id), h: '→ скорость' }), num('sd_rate', { l: 'или скорость', u: 'мл/ч', h: '→ доза' }))) +
      sec('Цель седации', sel('rass', [['', '—'], ...RASS], { l: 'RASS сейчас', w: 1 }) + `<div class="togs">${tog('sd_deep', 'Есть показания к глубокой седации', 'постгипоксическая энцефалопатия, рефрактерный эпистатус, рефрактерная внутричерепная гипертензия, миоплегия')}${tog('sd_icp', 'Внутричерепная гипертензия / острый период постгипоксической энцефалопатии')}</div>`) + `<div id="out"></div>`;
  },
  out() {
    const id = get('sd_d') || 'prop1'; const g = SEDS[id]; const w = P().weight;
    const mg = n('sd_mg') ?? g.mg, ml = n('sd_ml') ?? g.ml; const c = sdConc(mg, ml);
    let h = '';
    if (g.u !== 'mgh' && !isN(w)) h += need(['weight']);
    else {
      const ds = n('sd_dose'), rt = n('sd_rate');
      h += `<div class="bigs">${isN(ds) ? big('Скорость', fmt(sdRate(id, ds, c, w), 1), 'мл/ч', `для ${fmt(ds, 2)} ${sdU(id)}`, ds > g.mx ? 'bad' : '') : ''}${isN(rt) ? (() => { const d = sdDose(id, rt, c, w); return big('Доза', fmt(d, 2), sdU(id), `при ${fmt(rt, 1)} мл/ч`, d > g.mx ? 'bad' : d > g.r[1] ? 'warn' : 'ok'); })() : ''}</div>`;
      h += res('Концентрация', fmt(g.u === 'mcgkgh' ? c * 1000 : c, 2), g.u === 'mcgkgh' ? 'мкг/мл' : 'мг/мл', `${fmt(mg, 2)} мг в ${fmt(ml)} мл`);
      const st = [g.r[0], (g.r[0] + g.r[1]) / 2, g.r[1]];
      h += `<div class="scroll"><table class="tb"><thead><tr><th>Доза, ${sdU(id)}</th>${st.map(d => `<th>${fmt(d, 2)}</th>`).join('')}</tr></thead><tbody><tr><td>мл/ч</td>${st.map(d => `<td><b>${fmt(sdRate(id, d, c, w), 1)}</b></td>`).join('')}</tr></tbody></table></div>`;
      h += call(`${g.kr ? kr('sed') : nokr()}<b>${g.t}:</b> ${g.n}`, 'info');
      if (id.startsWith('prop') && isN(rt)) h += res('Калории пропофола', fmt(rt * 24 * 1.1), 'ккал/сут', '≈ 1,1 ккал/мл (10% жировая эмульсия) — учитывается в «Питании» само');
    }
    const r = parse(get('rass'));
    const tgt = on('sd_deep') ? 'глубокая седация по показаниям (RASS −4…−5)' : 'лёгкая седация: RASS от −2 до 0';
    h += sec('Седация', `${isN(r) ? `<div class="bigs">${big('RASS', (r > 0 ? '+' : '') + r, '', 'цель — ' + tgt, on('sd_deep') ? '' : r <= -3 || r >= 2 ? 'warn' : 'ok')}</div>` : ''}` + steps([`${kr('sed')}Регулярно оценивать уровень седации по RASS; лёгкая седация, если нет показаний к глубокой.`, on('sd_icp') ? `${kr('sed')}При внутричерепной гипертензии и в остром периоде постгипоксической энцефалопатии седацию не прерывать.` : `${kr('sed')}Ежедневно прерывать седацию; включать перерывы в протокол отлучения от ИВЛ.`, `${kr('sed')}Пропофол или дексмедетомидин вместо бензодиазепинов; при возбуждении и риске делирия — дексмедетомидин.`, `${kr('sed')}Рутинный мониторинг ЭЭГ / BIS для седации не рекомендуется.`, `${nokr()}Сначала обезболивание (аналгоседация): оценка боли по BPS / CPOT у пациентов на ИВЛ.`]));
    return h + basis([[true, 'Цель RASS −2…0, ежедневное прерывание, выбор препаратов, дозы пропофола, дексмедетомидина и мидазолама', 'sed'], [false, 'Дозы опиоидов и кетамина, оценка боли BPS / CPOT', 'PADIS (SCCM) 2018']]);
  }
});
