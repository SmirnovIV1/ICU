/* Питание, план инфузии, болюс, гидробаланс */
function icuDay() { const p = P(); return dDiff(p.admit || p.day, p.day) + 1; }

reg({
  id: 'nutr', g: 'Питание', t: 'Питание: калории и белок', s: 'по КР ФАР и КР «Сепсис»',
  sum() { const r = nutrCalc(); return r ? `${fmt(r.goal)} ккал · белок ${r.protTxt} г` : ''; },
  view() {
    const dn = icuDay(); const src = get('n_src') || 'far';
    return sec('Чем руководствоваться', seg('n_src', [['far', 'КР ФАР: длительная ИВЛ'], ['sep', 'КР «Сепсис»'], ['espen', 'ESPEN (нет в КР РФ)']], { def: 'far', w: 1 }) +
      (src === 'sep' ? seg('n_stab', [['u', 'Нестабилен'], ['s', 'Стабилен']], { l: 'Состояние', def: 'u', w: 1 }) : '') +
      grid(num('n_day', { l: 'Сутки в ОРИТ', u: 'сут', ph: String(dn), h: 'по дате поступления: ' + dn }), num('n_kcalkg', { l: 'Цель после наращивания', u: 'ккал/кг', ph: src === 'sep' ? '' : '25', h: src === 'far' ? 'КР ФАР: 25–30' : src === 'espen' ? 'ESPEN: 20–25' : 'по КР «Сепсис»' }), num('n_prot', { l: 'Цель по белку', u: 'г/кг', ph: '1,3', h: src === 'far' ? 'КР ФАР: 1,2–1,5; МР ФАР 2026: 1,3' : '' }))) +
      sec('Небелковые калории от лекарств', grid(num('n_prop', { l: 'Пропофол 1%', u: 'мл/ч', h: '≈ 1,1 ккал/мл' }), num('n_g5', { l: 'Глюкоза 5%', u: 'мл/сут', h: '0,17 ккал/мл' }), num('n_g10', { l: 'Глюкоза 10%', u: 'мл/сут', h: '0,34 ккал/мл' }), num('n_g40', { l: 'Глюкоза 40%', u: 'мл/сут', h: '1,36 ккал/мл' }))) +
      sec('Энтеральная смесь', grid(num('n_den', { l: 'Энергия смеси', u: 'ккал/мл', ph: '1,0' }), num('n_pd', { l: 'Белок смеси', u: 'г/100 мл', ph: '4' }), num('n_hrs', { l: 'Часов кормления', u: 'ч/сут', ph: '24' }), num('n_vol', { l: 'Фактически введено', u: 'мл/сут' }))) +
      sec('Для сравнения: расчёт по формулам', seg('n_m', [['none', 'Не нужно'], ['msj', 'Миффлин–Сан Жеор'], ['hb', 'Харрис–Бенедикт'], ['ps', 'Penn State']], { def: 'none', w: 1 }) + (get('n_m') === 'ps' ? grid(num('n_ve', { l: 'МОД', u: 'л/мин' }), num('n_tmax', { l: 'Tmax', u: '°C' })) : '')) +
      sec('Риск', `<div class="togs">${tog('n_refeed', 'Риск рефидинг-синдрома', 'ИМТ < 16, потеря > 15% массы, почти без питания > 10 сут, низкие K/P/Mg')}${tog('fl_cachexia', 'Истощение / кахексия')}${tog('fl_alcohol', 'Хронический алкоголизм')}${tog('n_pre', 'В стационаре ≥ 1 сут до ОРИТ', 'для mNUTRIC')}</div>`) + `<div id="out"></div>`;
  },
  out() {
    const r = nutrCalc(); if (!r) return need(['sex', 'age', 'height', 'weight']);
    const p = P();
    let h = `<div class="bigs">${big('Энергия на сегодня', fmt(r.goal), 'ккал/сут', r.goalTxt, '')}${big('Белок на сегодня', r.protTxt, 'г/сут', r.protNote)}</div>`;
    if (r.cmp) h += res('Для сравнения: ' + r.cmpTxt, fmt(r.cmp), 'ккал/сут', `${nokr()}расчёт по формуле; КР ФАР рекомендует эмпирический расчёт на кг, по показаниям — непрямую калориметрию`);
    h += `<div class="rs">${r.nn ? res('Небелковые калории от лекарств', fmt(r.nn), 'ккал', 'вычтены из цели для смеси' + (n('n_prop') ? '. КР ФАР: при длительной седации пропофолом сократить жировую эмульсию' : '')) : ''}${res('Нужно от смеси', fmt(r.need), 'ккал')}${res('Объём смеси', fmt(r.vol), 'мл/сут', `${fmt(r.rate)} мл/ч за ${r.hrs} ч`)}${res('Белок из этого объёма', fmt(r.vol * r.pd / 100), 'г', r.vol * r.pd / 100 < r.protLo * 0.9 ? 'меньше цели — нужен белковый модуль или смесь с большим содержанием белка' : '')}</div>`;
    if (isN(n('n_vol'))) { const got = n('n_vol') * r.den + r.nn; h += res('Получено фактически', fmt(got), 'ккал', fmt(got / r.goal * 100) + '% цели на сегодня', got < r.goal * 0.7 ? 'warn' : 'ok'); }
    if (r.obese) h += call(`${kr('nut')}ИМТ ${fmt(r.b, 1)}: расчёт на скорректированную массу ${fmt(r.adj, 1)} кг = ИдМТ + 0,33 × (факт − ИдМТ); белок 1,3 г/кг скорректированной массы.`, 'info');
    if (on('n_refeed') || fl('cachexia') || fl('alcohol') || r.b < 16) h += call(`${kr('nut')}Риск рефидинга: наращивать энергию и белок постепенно, за 3–5 сут («start low, go slow»). ${nokr()}Тиамин 100–300 мг/сут до начала питания; ежедневно K, P, Mg (NICE).`, 'warn');
    const ap = C.sumPts(ap2Pts());
    const mn = C.mnutric({ age: p.age, apache: ap, sofa: C.sumPts(C.sofa2(sofa2In())), comorb: chronicCount() >= 2, daysPre: on('n_pre') });
    if (isN(mn)) h += res('mNUTRIC', mn, 'из 9', `${nokr()}${mn >= 5 ? 'высокий нутритивный риск' : 'низкий риск'}; APACHE II ${ap}, сопутствующих ${chronicCount()}`, mn >= 5 ? 'warn' : 'ok');
    h += sec('Порядок', steps([
      `${kr('nut')}Оценить возможность раннего энтерального питания на следующее утро после поступления; при длительной ИВЛ — через назогастральный или назоинтестинальный зонд. Постпилорический доступ — при непереносимости желудочного кормления или высоком риске аспирации.`,
      `${kr('sepsis')}При сепсисе энтеральное питание начать в течение 72 ч, в первые дни — трофическое, с малых доз (от 500 ккал/сут). Если зондовое питание невозможно 3–5 сут — парентеральное в первые 24–48 ч; аминокислоты и липиды ≤ 0,1 г/кг/ч, глюкоза ≤ 0,5 г/кг/ч.`,
      `${kr('sepsis')}Инсулин — при глюкозе ≥ 10 ммоль/л; при > 12–13 ммоль/л — внутривенно.`,
      `${nokr()}Остаточный объём > 500 мл за 6 ч — отложить кормление, прокинетик: эритромицин 100–250 мг 3 раза в/в или метоклопрамид 10 мг 3 раза (ESPEN).`]));
    return h + basis([
      [true, 'Энергия по суткам: 1-е — 10, 2-е — 15, 3-и — 20, с 4–5-х — 25–30 ккал/кг; белок: 1–2 сут < 0,8, 3–5 сут 0,8–1,2, после 5 сут 1,2–1,5 г/кг', 'nut'],
      [true, 'Белок у пациентов ОРИТ — 1,3 г/кг/сут; энергия 25–30 ккал/кг', 'nutPer'],
      [true, 'Сепсис: нестабилен — 20–25 ккал/кг и белок 1–1,2 г/кг; стабилен — 30–35 ккал/кг и 1,5–2 г/кг', 'sepsis'],
      [false, 'ESPEN (≤ 70% в первые 3 сут, 1,3 г/кг), формулы Миффлина, Харриса–Бенедикта, Penn State, mNUTRIC, остаточный объём, тиамин', 'ESPEN ICU 2019/2023; ASPEN/SCCM; NICE CG32']]);
  }
});
function nutrCalc(dn) {
  const p = P(); const w = p.weight, h = p.height; if (![w, h, p.age].every(isN)) return null;
  const b = C.bmi(w, h), ibw = C.ibw(h, p.sex), adj = C.adjbw(w, ibw, 0.33), obese = b >= 30;
  const wE = obese ? adj : w; const src = get('n_src') || 'far'; const day = dn ?? n('n_day') ?? icuDay();
  const tk = n('n_kcalkg'); const tp = n('n_prot');
  let kk, goalTxt, pLo, pHi, protNote;
  if (src === 'far') {
    const target = tk ?? 25; kk = day <= 1 ? 10 : day === 2 ? 15 : day === 3 ? 20 : target;
    goalTxt = `сутки ${day}: ${fmt(kk)} ккал/кг × ${fmt(wE, 1)} кг${obese ? ' (скорр.)' : ''}${day < 4 ? ` · цель с 4–5 сут ${fmt(target * wE)} ккал` : ''}`;
    if (day <= 2) { pLo = 0.5; pHi = 0.8; protNote = 'сутки 1–2: менее 0,8 г/кг'; } else if (day <= 5) { pLo = 0.8; pHi = 1.2; protNote = 'сутки 3–5: 0,8–1,2 г/кг'; } else { pLo = tp ?? 1.2; pHi = tp ?? 1.5; protNote = tp ? `${fmt(tp, 1)} г/кг` : 'после 5 сут: 1,2–1,5 г/кг'; }
  } else if (src === 'sep') {
    const st = get('n_stab') === 's'; kk = tk ?? (st ? 30 : 20); const kk2 = tk ?? (st ? 35 : 25);
    goalTxt = `${st ? 'стабилен' : 'нестабилен'}: ${st ? '30–35' : '20–25'} ккал/кг × ${fmt(wE, 1)} кг (верхняя граница ${fmt(kk2 * wE)})`;
    pLo = tp ?? (st ? 1.5 : 1); pHi = tp ?? (st ? 2 : 1.2); protNote = `${st ? '1,5–2' : '1–1,2'} г/кг`;
  } else {
    const k = tk ?? 25; const early = day <= 3; kk = k * (early ? 0.7 : 1);
    goalTxt = `${early ? 'сутки 1–3: ≤ 70% от ' : ''}${fmt(k)} ккал/кг × ${fmt(wE, 1)} кг`;
    pLo = pHi = tp ?? 1.3; protNote = `${fmt(pLo, 1)} г/кг (ESPEN)`;
  }
  const goal = kk * wE;
  let cmp = null, cmpTxt = '';
  const m = get('n_m') || 'none';
  if (m === 'msj') { cmp = C.mifflin(w, h, p.age, p.sex); cmpTxt = 'Миффлин–Сан Жеор'; }
  else if (m === 'hb') { cmp = C.harris(w, h, p.age, p.sex); cmpTxt = 'Харрис–Бенедикт'; }
  else if (m === 'ps') { cmp = C.pennState(w, h, p.age, p.sex, n('n_ve'), n('n_tmax') ?? n('t')); cmpTxt = 'Penn State'; }
  const nn = typeof nutrGot === 'function' ? nutrGot(dn ? null : undefined).nn : 0;
  const den = n('n_den') ?? 1, pd = n('n_pd') ?? 4, hrs = n('n_hrs') ?? 24;
  const need = Math.max(goal - nn, 0), vol = need / den;
  const protLo = pLo * wE, protHi = pHi * wE;
  return { b, ibw, adj, obese, goal, goalTxt, cmp, cmpTxt, nn, den, pd, hrs, need, vol, rate: vol / hrs, protLo, protTxt: pLo === pHi ? fmt(protLo) : fmt(protLo) + '–' + fmt(protHi), protNote: `${protNote} × ${fmt(wE, 1)} кг${obese ? ' (скорр.)' : ''}` };
}

reg({
  id: 'plan', g: 'Инфузия и баланс', t: 'План инфузии на смену', s: 'по балансу прошлой смены',
  sum() { const r = planCalc(); return r && isN(r.inf) ? `≈ ${fmt(r.inf)} мл на смену` : ''; },
  view() {
    const pd = prevDay(); const ps = balSum(pd); const yd = dAdd(P().day, -1);
    const ph = v => pd ? fmt(v) + ' · баланс' : '';
    const r = planCalc(); const sug = r ? r.sug : 'zero';
    return sec(`1. Баланс прошлой смены (${dShort(yd)})`, grid(num('pl_yin', { l: 'Введено всего', u: 'мл', ph: ph(ps.in), h: 'инфузия, препараты, кровь, питание в зонд и per os' }), num('pl_yuo', { l: 'Диурез', u: 'мл', ph: ph(ps.uo) }), num('pl_yloss', { l: 'Прочие потери', u: 'мл', ph: ph(ps.out - ps.uo), h: 'дренажи, зонд, стул, рвота, УФ, кровопотеря' + (ps.insens ? ', неощутимые' : '') })) + `<p class="mini">Пустые поля берутся из раздела «Гидробаланс» за ${dRu(yd)}.</p>`) +
      sec('2. Задача на эту смену', seg('pl_goal', [['fill', 'Восполнять'], ['zero', 'Держать ноль'], ['out', 'Выводить']], { def: sug, w: 1, h: 'по умолчанию подсказано по балансу прошлой смены и кумулятивному' }) +
        (get('pl_goal') === 'fill' || (!get('pl_goal') && sug === 'fill') ? grid(num('pl_fill', { l: 'Восполнить из дефицита', u: '%', ph: '100' })) : '') +
        (get('pl_goal') === 'out' || (!get('pl_goal') && sug === 'out') ? grid(num('pl_outml', { l: 'Целевой отрицательный баланс', u: 'мл', ph: '500', h: 'сколько вывести за смену' })) : '')) +
      sec('3. Что ожидается на этой смене', grid(num('pl_expout', { l: 'Ожидаемые потери (диурез + прочие)', u: 'мл', ph: r && isN(r.yout) ? fmt(r.yout) + ' · как вчера' : '' }), num('pl_en', { l: 'Энтерально в зонд', u: 'мл', h: 'питание и вода в зонд' }), num('pl_po', { l: 'Per os', u: 'мл' }), num('pl_mlkg', { l: 'Физиологическая потребность', u: 'мл/кг/сут', ph: '30', h: 'для сравнения' }))) + `<div id="out"></div>`;
  },
  out() {
    const r = planCalc(); if (!r) return need(['weight']);
    const c = cumBal(); const w = P().weight;
    let h = '';
    if (isN(r.ybal)) h += `<div class="bigs">${big('Баланс прошлой смены', sgn(r.ybal), 'мл', r.ybal < 0 ? 'потери больше введённого' : r.ybal > 0 ? 'введено больше потерь' : 'ноль', r.ybal < -500 ? 'warn' : r.ybal > 1000 ? 'warn' : '')}${big('Кумулятивный', sgn(c.cum), 'мл', isN(w) ? `${sgn(c.cum / w / 10, 1)}% массы` : '', isN(w) && c.cum / w / 10 > 10 ? 'bad' : isN(w) && c.cum / w / 10 > 5 ? 'warn' : '')}</div>`;
    else h += call('Нет баланса за прошлую смену — внесите его в «Гидробаланс» за вчерашние сутки или в поля выше.', 'info');
    const parts = [`${fmt(r.eout)} ожидаемые потери`]; if (r.target > 0) parts.push(`+ ${fmt(r.target)} восполнение`); if (r.target < 0) parts.push(`− ${fmt(-r.target)} вывести`); if (r.ent) parts.push(`− ${fmt(r.ent)} энтерально / per os`);
    if (isN(r.inf)) h += `<div class="bigs">${big('Инфузия на эту смену', fmt(Math.max(r.inf, 0)), 'мл', parts.join(' '), r.inf < 0 ? 'bad' : '')}</div>` +
      `<div class="rs">${res('Целевой баланс смены', sgn(r.target), 'мл', r.goal === 'fill' ? 'восполнение вчерашнего дефицита' : r.goal === 'out' ? 'отрицательный — выведение' : 'нулевой')}${res('Темп при равномерном введении', fmt(Math.max(r.inf, 0) / 24), 'мл/ч')}${res('Для сравнения: физиологическая потребность', fmt(r.phys), 'мл/сут', `${fmt(n('pl_mlkg') ?? 30)} мл/кг${r.fever ? ` + ${fmt(r.fever)} на лихорадку` : ''}, включая энтеральное`)}</div>`;
    if (isN(r.inf) && r.inf < 0) h += call('Энтеральное поступление уже больше нужного: инфузию не назначать, для выведения — диуретики / УФ по показаниям.', 'bad');
    if (r.goal === 'out' && !(n('pl_expout') ?? r.yout)) h += call('Укажите ожидаемые потери.', 'info');
    if (fl('chf') || fl('dial') || fl('ckd')) h += call(`Отмечено: ${[fl('chf') ? 'ХСН' : '', fl('dial') ? 'диализ' : '', fl('ckd') ? 'ХБП' : ''].filter(Boolean).join(', ')} — риск перегрузки объёмом.`, 'warn');
    h += steps([`Решение «восполнять или выводить» — по гемодинамике, перфузии, признакам застоя и кумулятивному балансу; при сомнении — тест на ответ на объём (раздел «Нужен ли болюс?»).`, `${kr('inf')}${kr('sepsis')}Основа инфузии — сбалансированные кристаллоиды; 0,9% NaCl в больших объёмах ведёт к гиперхлоремическому ацидозу.`, `${kr('sepsis')}ГЭК при сепсисе не применяются; желатина и декстранов избегать; альбумин — при больших объёмах и альбумине < 25 г/л с капиллярной утечкой.`, 'Лекарства в разведении — тоже вода: «скрытая» инфузия часто 1–1,5 л/сут; поддерживающую воду лучше давать в зонд, если ЖКТ работает.']);
    return h + basis([[true, 'Выбор растворов: сбалансированные кристаллоиды, отказ от ГЭК, ограничения для желатина и альбумина', 'sepsis'], [true, 'Сбалансированные кристаллоиды как основа периоперационной инфузии', 'inf'], [false, 'Расчёт объёма на смену по балансу прошлой смены (ожидаемые потери ± целевой баланс − энтеральное), физиологическая потребность 30 мл/кг', 'практика отделения; числовой нормы суточной инфузии в КР РФ не найдено'], [false, 'Порог перегрузки жидкостью 5–10% массы', 'Malbrain и др., Ann Intensive Care 2018']]);
  }
});
function planCalc() {
  const w = P().weight; if (!isN(w)) return null;
  const pd = prevDay(); const ps = balSum(pd);
  const yin = n('pl_yin') ?? (pd && (ps.in || ps.out) ? ps.in : null), yuo = n('pl_yuo') ?? (pd && (ps.in || ps.out) ? ps.uo : null), yl = n('pl_yloss') ?? (pd && (ps.in || ps.out) ? ps.out - ps.uo : null);
  const yout = [yuo, yl].every(isN) ? yuo + yl : null;
  const ybal = isN(yin) && isN(yout) ? yin - yout : null;
  const c = cumBal(); const fo = c.cum / w / 10;
  const sug = isN(ybal) && ybal < -300 && fo < 5 ? 'fill' : (fo > 5 || (isN(ybal) && ybal > 1000)) ? 'out' : 'zero';
  const goal = get('pl_goal') || sug;
  const target = goal === 'fill' ? (isN(ybal) && ybal < 0 ? -ybal * (n('pl_fill') ?? 100) / 100 : 0) : goal === 'out' ? -(n('pl_outml') ?? 500) : 0;
  const eout = n('pl_expout') ?? yout;
  const ent = (n('pl_en') || 0) + (n('pl_po') || 0);
  const inf = isN(eout) ? eout + target - ent : null;
  const t = n('t'); const fever = isN(t) && t > 37 ? (t - 37) * 2.5 * w : 0;
  return { yin, yout, ybal, sug, goal, target, eout: eout || 0, ent, inf, phys: (n('pl_mlkg') ?? 30) * w + fever, fever };
}

reg({
  id: 'bolus', g: 'Инфузия и баланс', t: 'Нужен ли болюс жидкости?', s: 'тесты на ответ на объём',
  view() {
    const v = get('b_vent') || 'mv';
    const tests = [num('b_plr', { l: 'Пассивный подъём ног: прирост СВ / VTI', u: '%' }), num('b_plrpp', { l: 'или прирост пульсового давления при подъёме ног', u: '%', h: 'КР «Сепсис»: > 15% за 60–90 с' })];
    if (v === 'mv') tests.push(num('b_ppv', { l: 'PPV (вариабельность пульсового давления)', u: '%' }), num('b_svv', { l: 'SVV (вариабельность ударного объёма)', u: '%' }), num('b_eeo', { l: 'Окклюзия в конце выдоха 15 с: прирост СВ', u: '%' }), num('b_vtc', { l: 'Тест с повышением ДО 6→8 мл/кг: прирост PPV', u: 'п.п.' }), num('b_ivcmax', { l: 'НПВ макс. (на вдохе аппарата)', u: 'мм' }), num('b_ivcmin', { l: 'НПВ мин.', u: 'мм' }));
    if (v === 'mva') tests.push(num('b_eeo', { l: 'Окклюзия в конце выдоха 15 с: прирост СВ', u: '%', h: 'выполним, если пациент выдерживает паузу' }));
    tests.push(num('b_mini', { l: 'Мини-болюс 1 мл/кг (≈ 100 мл): прирост VTI', u: '%' }));
    if (v === 'sp') tests.push(num('b_ivcmax', { l: 'НПВ макс. (на выдохе)', u: 'мм' }), num('b_ivcmin', { l: 'НПВ мин. (на вдохе)', u: 'мм' }));
    return sec('1. Есть ли гипоперфузия?', `<div class="togs">${tog('b_map', 'САД < 65 мм рт. ст. / гипотензия', vasoNow() || 'без вазопрессоров')}${tog('b_lac', 'Лактат > 2 ммоль/л')}${tog('b_crt', 'Время наполнения капилляров > 3 с, мраморность')}${tog('b_uo', 'Олигурия < 0,5 мл/кг/ч')}${tog('b_cns', 'Нарушение сознания')}</div>`) +
      sec('2. Как дышит пациент?', seg('b_vent', [['mv', 'ИВЛ, без собственных попыток'], ['mva', 'ИВЛ с попытками / вспомогательный режим'], ['sp', 'Самостоятельное дыхание']], { def: 'mv', w: 1, h: 'От этого зависит, какие тесты применимы: PPV, SVV и растяжимость НПВ работают только на контролируемой ИВЛ без попыток пациента.' })) +
      sec('3. Тесты на ответ на объём', grid(...tests) + (v === 'mv' ? `<div class="togs">${tog('b_ppvok', 'Условия для PPV / SVV соблюдены', 'ДО ≥ 8 мл/кг ИдМТ, синусовый ритм, закрытая грудная клетка, нет высокого внутрибрюшного давления')}</div>` : '')) +
      sec('4. Есть ли признаки непереносимости объёма?', `<div class="togs">${tog('b_bl', 'B-линии на УЗИ / отёк лёгких, падение SpO₂')}${tog('b_cvp', 'Высокое или растущее ЦВД, полнокровная НПВ без коллабирования')}${tog('b_vexus', 'Венозный застой: VExUS 2–3, пульсирующий кровоток в воротной вене')}${tog('b_fo', 'Кумулятивный баланс > +10% массы')}${tog('b_rv', 'Дисфункция ПЖ')}${tog('fl_chf', 'Хроническая сердечная недостаточность')}</div>`) + `<div id="out"></div>`;
  },
  out() {
    const w = P().weight; const v = get('b_vent') || 'mv';
    const hypo = ['b_map', 'b_lac', 'b_crt', 'b_uo', 'b_cns'].filter(on).length;
    const tol = ['b_bl', 'b_cvp', 'b_vexus', 'b_fo', 'b_rv'].filter(on).length;
    const pos = [], neg = [];
    const t = (k, thr, name, u = '%') => { const x = n(k); if (!isN(x)) return; (x >= thr ? pos : neg).push(`${name} ${fmt(x, 1)}${u} (порог ${thr}${u})`); };
    t('b_plr', 10, 'PLR: СВ/VTI'); t('b_plrpp', 15, 'PLR: пульсовое давление'); t('b_mini', 10, 'мини-болюс');
    if (v !== 'sp') t('b_eeo', 5, 'окклюзия в конце выдоха');
    if (v === 'mv') {
      if (on('b_ppvok')) { t('b_ppv', 12, 'PPV'); t('b_svv', 12, 'SVV'); }
      else if (isN(n('b_ppv')) || isN(n('b_svv'))) neg.push('PPV/SVV без соблюдения условий не интерпретируются');
      t('b_vtc', 3.5, 'тест с ДО: ΔPPV', ' п.п.');
    }
    const mx = n('b_ivcmax'), mn = n('b_ivcmin');
    if (isN(mx) && isN(mn) && mx > 0 && v !== 'mva') {
      if (v === 'sp') { const ci = (mx - mn) / mx * 100; const tx = `коллабирование НПВ ${fmt(ci)}%`; (ci > 40 ? pos : neg).push(tx + ' (> 40% — слабый признак)'); }
      else { const di = (mx - mn) / mn * 100; const tx = `растяжимость НПВ ${fmt(di)}%`; (di > 18 ? pos : neg).push(tx + ' (порог 18%)'); }
    }
    let vv, tone;
    if (!hypo) { vv = 'Болюс не показан'; tone = 'ok'; }
    else if (tol || fl('chf')) { vv = tol ? 'Осторожно: есть признаки непереносимости' : 'Осторожно: ХСН'; tone = 'bad'; }
    else if (pos.length && pos.length >= neg.length) { vv = 'Вероятно, ответит на объём'; tone = 'warn'; }
    else if (neg.length && !pos.length) { vv = 'Вероятно, не ответит на объём'; tone = 'bad'; }
    else { vv = 'Недостаточно данных'; tone = ''; }
    let h = `<div class="bigs">${big('Итог', vv, '', `признаков гипоперфузии: ${hypo}; непереносимости: ${tol}`, tone)}</div>`;
    if (pos.length) h += `<p class="mini">За ответ: ${pos.join('; ')}</p>`;
    if (neg.length) h += `<p class="mini">Против: ${neg.join('; ')}</p>`;
    if (hypo && pos.length && !tol) h += sec('Как дать болюс', steps([`${kr('hyp')}Стандартная нагрузка — кристаллоид 4 мл/кг${isN(w) ? ` = <b>${fmt(4 * w)} мл</b>` : ''} (мини-нагрузка — 1 мл/кг), лучше сбалансированный.`, 'Оценить ответ: СВ / VTI, САД, ЧСС, лактат, время наполнения капилляров.', `${kr('hyp')}Нагрузка жидкостью «вслепую», без теста, для решения об инфузии не рекомендуется — отвечает лишь около половины пациентов.`, isN(w) ? `${kr('sepsis')}При сепсис-индуцированной гипоперфузии — не более 30 мл/кг (${fmt(30 * w)} мл) за первые 3 ч; сверх этого — по ударному объёму / СВ.` : '', 'Нет ответа или появились B-линии / рост ЦВД — прекратить болюсы, перейти к вазопрессорам / инотропам.']));
    if (!hypo) h += call('Без признаков гипоперфузии болюс не нужен, даже если пациент «отвечает» на объём: ответ на объём — физиологическое состояние, а не показание.', 'info');
    return h + basis([
      [true, 'Динамическая оценка ответа на инфузию (УУР A); PLR: прирост пульсового давления > 15% за 60–90 с; ≤ 30 мл/кг за первые 3 ч; лактат и время наполнения капилляров', 'sepsis'],
      [true, 'Функциональные тесты: PLR, повышение ДО / ПДКВ, окклюзия в конце выдоха, нагрузка 4 мл/кг и мини-нагрузка 1 мл/кг; изолированное ЦВД не использовать; PPV / SVV при отсутствии ответа на стартовую терапию', 'hyp'],
      [false, 'Числовые пороги тестов: PLR и мини-болюс ≥ 10%, EEO ≥ 5%, PPV / SVV ≥ 12%, ΔPPV ≥ 3,5 п.п., растяжимость НПВ > 18%, коллабирование > 40%', 'Monnet и др., Ann Intensive Care 2016; Barbier 2004; Myatra 2017 — в КР РФ порогов нет']]);
  }
});

/* ---------- гидробаланс ---------- */
reg({
  id: 'bal', g: 'Инфузия и баланс', t: 'Гидробаланс', s: 'суточный и кумулятивный',
  sum() { const b = balSum(D()); const c = cumBal(); return (b.in || b.out) ? `сутки ${sgn(b.bal)} мл (${balWord(b.bal, 1)}) · всего ${sgn(c.cum)} мл` : ''; },
  view() {
    const d = D();
    const row = (side, x, i) => `<div class="brow"><select data-row="bal.${side}.${i}.c" data-t="c">${(side === 'in' ? BAL_IN : BAL_OUT).map(([v, t]) => `<option value="${v}" ${x.c === v ? 'selected' : ''}>${t}</option>`).join('')}</select><input type="text" data-row="bal.${side}.${i}.t" value="${esc(x.t || '')}" placeholder="уточнение (раствор, время)"><span class="fi"><input type="text" inputmode="decimal" data-row="bal.${side}.${i}.ml" data-t="n" value="${isN(x.ml) ? x.ml : ''}" placeholder="0"><em>мл</em></span><button type="button" class="x" data-a="balDel" data-side="${side}" data-i="${i}" aria-label="Удалить строку">×</button></div>`;
    const quick = (side) => `<div class="chips">${(side === 'in' ? BAL_IN : BAL_OUT).map(([v, t]) => `<button type="button" class="chip" data-a="balAdd" data-side="${side}" data-c="${v}">+ ${t}</button>`).join('')}</div>`;
    const G = allSols(); const g = Math.min(S.set.balG || 0, G.length - 1);
    const presets = `<div class="pres"><div class="ptabs" role="tablist">${G.map((x, i) => `<button type="button" role="tab" aria-selected="${i === g}" data-a="balG" data-i="${i}">${x[0]}</button>`).join('')}</div><div class="sols">${G[g][2].map(([nm, vols, key, my]) => `<div class="solr"><span>${esc(nm)}${key && SOLDB[key] && SOLDB[key].osm ? `<small class="osm">${fmt(SOLDB[key].osm)} мОсм/л</small>` : ''}</span><span class="vols">${vols.map(v => ` <button type="button" class="chip sol" data-a="solAdd" data-c="${SOLS[g] && SOLS[g][2].find(z => z[0] === nm) && SOLS[g][2].find(z => z[0] === nm)[4] || G[g][1]}" data-n="${esc(nm)}" data-key="${key || ''}" data-ml="${v}" aria-label="Добавить ${esc(nm)} ${v} мл">${v}</button>`).join('')}${my !== undefined ? `<button type="button" class="chip del" data-a="myDel" data-i="${my}" aria-label="Удалить шаблон ${esc(nm)}">×</button>` : ''}</span></div>`).join('')}${G[g][3] ? `<a class="chip" href="#sol">+ собрать раствор с добавками</a><button type="button" class="chip" data-a="myAdd">+ свой раствор</button>` : ''}</div></div>`;
    const sh = S.set.shiftH ?? 8; const hh = String(sh).padStart(2, '0') + ':00';
    return `<div class="daynav"><button type="button" class="btn sm" data-a="dayPrev">← ${dShort(dAdd(P().day, -1))}</button><b>${dRu(P().day)}</b><button type="button" class="btn sm" data-a="dayNext">${dShort(dAdd(P().day, 1))} →</button></div>` +
      `<p class="mini shift">Смена: ${hh} ${dShort(P().day)} → ${hh} ${dShort(dAdd(P().day, 1))}. Начало смены: <select data-a2="shiftH" aria-label="Час начала смены">${[6, 7, 8, 9, 10].map(x => `<option value="${x}" ${x === sh ? 'selected' : ''}>${String(x).padStart(2, '0')}:00</option>`).join('')}</select></p>` +
      sec('Введено', `<h4>Добавить одной кнопкой</h4>${presets}<h4>Записи за сутки</h4>` + (d.bal.in.map((x, i) => row('in', x, i)).join('') || '<p class="mini">Пока пусто.</p>') + `<h4>Добавить строку вручную</h4>` + quick('in')) +
      sec('Потери', (d.bal.out.map((x, i) => row('out', x, i)).join('') || '<p class="mini">Пока пусто.</p>') + quick('out') + uohView() +
        `<div class="togs">${tog('insOn', 'Учитывать неощутимые потери', '≈ 12 мл/кг/сут + 2,5 мл/кг на каждый °C выше 37 (температура — в «Плане инфузии» или APACHE)')}</div>` + (on('insOn') ? grid(num('insMl', { l: 'Неощутимые потери вручную', u: 'мл', ph: fmt(insens(d)) })) : '')) +
      `<div id="out"></div>`;
  },
  out() {
    const b = balSum(D()); const c = cumBal(); const w = P().weight;
    let h = `<div class="bigs">${big(`Баланс за сутки — ${balWord(b.bal)}`, sgn(b.bal), 'мл', `введено ${fmt(b.in)} − потери ${fmt(b.out)}${b.insens ? ` (в т. ч. неощутимые ${fmt(b.insens)})` : ''}`, Math.abs(b.bal) > 1500 ? 'warn' : '')}${big(`Кумулятивный — ${balWord(c.cum)}`, sgn(c.cum), 'мл', `с ${dRu(c.from)}${c.start ? ` (исходно ${sgn(c.start)} мл на дату передачи)` : ''} · ${c.n} сут с данными${isN(w) ? ` · ${sgn(c.cum / w / 10, 1)}% массы` : ''}`, isN(w) && c.cum / w / 10 > 10 ? 'bad' : isN(w) && c.cum / w / 10 > 5 ? 'warn' : '')}</div>`;
    if (b.uoh) h += `<p class="mini">Диурез ${fmt(b.uoh)} мл посчитан по почасовым записям.</p>`;
    if (isN(w) && b.uo) h += res('Темп диуреза', fmt(b.uo / w / 24, 2), 'мл/кг/ч', fmt(b.uo) + ' мл за сутки', b.uo / w / 24 < 0.5 ? 'warn' : 'ok');
    const bySol = {}; for (const x of D().bal.in) { if (!isN(x.ml) || !x.t) continue; bySol[x.t] = (bySol[x.t] || 0) + x.ml; }
    const bs = Object.entries(bySol).sort((a, b) => b[1] - a[1]);
    if (bs.length) h += sec('Введено по растворам', `<div class="rs">${bs.map(([t, v]) => res(esc(t), fmt(v), 'мл')).join('')}</div>`);
    const io = ionsIn(D());
    if (io.ml) h += sec('Поступило с инфузией за сутки', `<div class="rs">${[['Na', 'Na⁺', 'ммоль'], ['K', 'K⁺', 'ммоль'], ['Cl', 'Cl⁻', 'ммоль'], ['Ca', 'Ca²⁺', 'ммоль'], ['Mg', 'Mg²⁺', 'ммоль'], ['glu', 'Глюкоза', 'г']].filter(([k]) => io[k] > 0).map(([k, t, u]) => res(t, fmt(io[k], k === 'glu' ? 0 : 0), u, k === 'Na' && isN(w) ? fmt(io[k] / w, 1) + ' ммоль/кг' : k === 'glu' ? fmt(io[k] * 3.4) + ' ккал' : '')).join('')}</div><p class="mini">Посчитано по ${fmt(io.ml)} мл записей с известным составом (растворы из списка и собранные). Строки, добавленные вручную, не учитываются.</p>`);
    h += sec('По суткам', balChart(c.rows) + `<div class="scroll"><table class="tb"><thead><tr><th>Дата</th><th>Введ.</th><th>Потери</th><th>Диурез</th><th>Баланс</th><th>Кумул.</th></tr></thead><tbody>${c.rows.slice().reverse().map(r => `<tr${r.d === P().day ? ' class="cur"' : ''}><td>${dShort(r.d)}</td><td>${fmt(r.in)}</td><td>${fmt(r.out)}</td><td>${fmt(r.uo)}</td><td>${sgn(r.bal)}</td><td><b>${sgn(r.cum)}</b></td></tr>`).join('')}</tbody></table></div>` +
      `<p class="mini">Кумулятивный баланс складывается по всем суткам этой карты, начиная с ${P().hand && P().hand.d ? `даты передачи пациента (${dRu(P().hand.d)}) плюс исходный баланс на эту дату` : `даты поступления (${dRu(P().admit)})`}. Сутки без записей пропускаются. «+» — положительный баланс (введено больше, чем потеряно), «−» — отрицательный. Перегрузка жидкостью: (кумулятивный баланс, л / масса при поступлении, кг) × 100%; > 10% связана с худшим исходом.</p>`);
    return h;
  }
});
function balWord(x, sh) { return !isN(x) || Math.abs(x) < 1 ? 'нулевой' : x > 0 ? (sh ? 'положит.' : 'положительный') : (sh ? 'отрицат.' : 'отрицательный'); }
const SOLS = [
  ['Кристаллоиды', 'inf', [['NaCl 0,9%', [100, 250, 500, 1000], 'nacl09'], ['Рингер', [500], 'ringer'], ['Рингера лактат', [500], 'rl'], ['Стерофундин изотонический', [500, 1000], 'stero'], ['Плазма-Лит 148', [500, 1000], 'plyte'], ['Йоностерил', [500], 'iono'], ['Глюкоза 5%', [250, 500], 'glu5'], ['Глюкоза 10%', [250, 500], 'glu10'], ['Натрия гидрокарбонат 4%', [100, 200], 'hco3_4']]],
  ['Коллоиды и другие', 'inf', [['Гелофузин', [500], 'gelo'], ['Альбумин 10%', [100, 200], 'alb10'], ['Альбумин 20%', [50, 100], 'alb20'], ['Реамберин', [250, 400], 'ream'], ['Ремаксол', [400], 'remax'], ['Маннитол 15%', [200, 400], 'mann15']]],
  ['Кровь', 'blood', [['Эритроцитная взвесь', [250, 300]], ['СЗП', [250, 300]], ['Тромбоконцентрат', [200]], ['Криопреципитат', [20]]]],
  ['Парентеральное', 'pn', [['Кабивен периферический', [1440, 1920, 2400]], ['Кабивен центральный', [1026, 1540, 2053]], ['СМОФКабивен', [986, 1477, 1970]], ['Оликлиномель N4-550E', [1000, 1500, 2000]]]],
  ['Энтерально', 'en', [['Смесь в зонд', [250, 500, 1000]], ['Вода в зонд', [100, 200, 500]], ['Per os', [100, 200, 500], null, undefined, 'po']]],
];
function allSols() { const my = (S.set.my || []).map((x, i) => [x.n, [x.ml], null, i]); return [...SOLS, ['Мои', 'inf', my, true]]; }
A.balG = b => { S.set.balG = +b.dataset.i; save(); render(true); };
A.solAdd = b => { const my = (S.set.my || []).find(x => x.n === b.dataset.n); const key = b.dataset.key; const comp = my ? my.comp : (key && SOLDB[key] ? solComp(SOLDB[key]) : null); D().bal.in.push({ c: my ? my.c : b.dataset.c, t: b.dataset.n, ml: +b.dataset.ml, comp }); save(); render(true); toast(`Добавлено: ${b.dataset.n} ${b.dataset.ml} мл`); };
A.myAdd = () => dlg(`<h3>Свой раствор</h3><div class="grid"><label class="fld w"><span class="fl">Название</span><span class="fi"><input id="myN" type="text" placeholder="например, Ионостерил"></span></label><label class="fld"><span class="fl">Объём</span><span class="fi"><input id="myV" type="text" inputmode="decimal" placeholder="500"><em>мл</em></span></label><label class="fld"><span class="fl">Куда относить</span><span class="fi"><select id="myC">${BAL_IN.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></span></label></div>`, [{ t: 'Отмена', cls: 'ghost' }, { t: 'Сохранить', f: () => { const nm = $('#myN').value.trim(), ml = parse($('#myV').value); if (!nm || !isN(ml)) { toast('Укажите название и объём'); return; } (S.set.my ||= []).push({ n: nm, ml, c: $('#myC').value }); S.set.balG = SOLS.length; save(); render(true); } }]);
A.myDel = b => { S.set.my.splice(+b.dataset.i, 1); save(); render(true); };
A.balAdd = b => { const d = D(); d.bal[b.dataset.side].push({ c: b.dataset.c, t: '', ml: null }); save(); render(true); setTimeout(() => { const els = document.querySelectorAll(`[data-row^="bal.${b.dataset.side}."][data-t="n"]`); const el = els[els.length - 1]; el && el.focus(); }, 30); };
A.balDel = b => { const d = D(); d.bal[b.dataset.side].splice(+b.dataset.i, 1); save(); render(true); };
function cumBal() {
  const p = P(); const hd = p.hand && p.hand.d; const from = hd || p.admit || Object.keys(p.days).sort()[0] || p.day;
  const ks = Object.keys(p.days).filter(k => k >= from).sort();
  const start = hd && isN(p.hand.bal0) ? p.hand.bal0 : 0;
  let cum = start; const rows = [];
  for (const k of ks) { const s = balSum(p.days[k]); if (!s.in && !s.out) continue; cum += s.bal; rows.push({ d: k, in: s.in, out: s.out, uo: s.uo, bal: s.bal, cum }); }
  const upTo = rows.filter(r => r.d <= p.day);
  return { rows, cum: upTo.length ? upTo[upTo.length - 1].cum : start, n: upTo.length, from, start };
}
function balChart(rows) {
  if (rows.length < 2) return '';
  const W = 360, H = 150, pad = 22; const mx = Math.max(...rows.map(r => Math.max(Math.abs(r.bal), Math.abs(r.cum))), 500);
  const x = i => pad + i * (W - pad * 2) / Math.max(rows.length - 1, 1), y = v => H / 2 - v / mx * (H / 2 - 16);
  const bw = Math.min(22, (W - pad * 2) / rows.length * 0.6);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Баланс по суткам"><line x1="${pad - 6}" x2="${W - pad + 6}" y1="${y(0)}" y2="${y(0)}" class="ax"/>${rows.map((r, i) => `<rect x="${x(i) - bw / 2}" y="${Math.min(y(0), y(r.bal))}" width="${bw}" height="${Math.abs(y(r.bal) - y(0))}" class="${r.bal >= 0 ? 'bp' : 'bn'}"/><text x="${x(i)}" y="${H - 2}" class="tx">${dShort(r.d)}</text>`).join('')}<polyline points="${rows.map((r, i) => x(i) + ',' + y(r.cum)).join(' ')}" class="cl"/>${rows.map((r, i) => `<circle cx="${x(i)}" cy="${y(r.cum)}" r="3.5" class="cd"/>`).join('')}<text x="${pad - 4}" y="12" class="tx l">столбцы — сутки, линия — кумулятивный</text></svg>`;
}

document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.a2 === 'shiftH') { S.set.shiftH = +e.target.value; save(); render(true); } });
