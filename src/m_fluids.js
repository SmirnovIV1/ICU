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
      sec('Риск', `<div class="togs">${tog('n_refeed', 'Риск рефидинг-синдрома', 'ИМТ < 16, потеря > 15% массы, почти без питания > 10 сут, низкие K/P/Mg')}${tog('fl_cachexia', 'Истощение / кахексия')}${tog('fl_alcohol', 'Хронический алкоголизм')}</div>`) + mnutricView() + `<div id="out"></div>`;
  },
  out() {
    const r = nutrCalc(); if (!r) return mnutricResult() + need(['sex', 'age', 'height', 'weight']);
    let h = mnutricResult() + `<div class="bigs">${big('Энергия на сегодня', fmt(r.goal), 'ккал/сут', r.goalTxt, '')}${big('Белок на сегодня', r.protTxt, 'г/сут', r.protNote)}</div>`;
    if (r.cmp) h += res('Для сравнения: ' + r.cmpTxt, fmt(r.cmp), 'ккал/сут', `${nokr()}расчёт по формуле; КР ФАР рекомендует эмпирический расчёт на кг, по показаниям — непрямую калориметрию`);
    h += `<div class="rs">${r.nn ? res('Небелковые калории от лекарств', fmt(r.nn), 'ккал', 'вычтены из цели для смеси' + (n('n_prop') ? '. КР ФАР: при длительной седации пропофолом сократить жировую эмульсию' : '')) : ''}${res('Нужно от смеси', fmt(r.need), 'ккал')}${res('Объём смеси', fmt(r.vol), 'мл/сут', `${fmt(r.rate)} мл/ч за ${r.hrs} ч`)}${res('Белок из этого объёма', fmt(r.vol * r.pd / 100), 'г', r.vol * r.pd / 100 < r.protLo * 0.9 ? 'меньше цели — нужен белковый модуль или смесь с большим содержанием белка' : '')}</div>`;
    if (isN(n('n_vol'))) { const got = n('n_vol') * r.den + r.nn; h += res('Получено фактически', fmt(got), 'ккал', fmt(got / r.goal * 100) + '% цели на сегодня', got < r.goal * 0.7 ? 'warn' : 'ok'); }
    if (r.obese) h += call(`${kr('nut')}ИМТ ${fmt(r.b, 1)}: расчёт на скорректированную массу ${fmt(r.adj, 1)} кг = ИдМТ + 0,33 × (факт − ИдМТ); белок 1,3 г/кг скорректированной массы.`, 'info');
    if (on('n_refeed') || fl('cachexia') || fl('alcohol') || r.b < 16) h += call(`${kr('nut')}Риск рефидинга: наращивать энергию и белок постепенно, за 3–5 сут («start low, go slow»). ${nokr()}Тиамин 100–300 мг/сут до начала питания; ежедневно K, P, Mg (NICE).`, 'warn');
    h += sec('Порядок', steps([
      `${kr('nut')}Оценить возможность раннего энтерального питания на следующее утро после поступления; при длительной ИВЛ — через назогастральный или назоинтестинальный зонд. Постпилорический доступ — при непереносимости желудочного кормления или высоком риске аспирации.`,
      `${kr('sepsis')}При сепсисе энтеральное питание начать в течение 72 ч, в первые дни — трофическое, с малых доз (от 500 ккал/сут). Если зондовое питание невозможно 3–5 сут — парентеральное в первые 24–48 ч; аминокислоты и липиды ≤ 0,1 г/кг/ч, глюкоза ≤ 0,5 г/кг/ч.`,
      `${kr('sepsis')}Инсулин — при глюкозе ≥ 10 ммоль/л; при > 12–13 ммоль/л — внутривенно.`,
      `${nokr()}Остаточный объём > 500 мл за 6 ч — отложить кормление, прокинетик: эритромицин 100–250 мг 3 раза в/в или метоклопрамид 10 мг 3 раза (ESPEN).`]));
    return h + basis([
      [true, 'Энергия по суткам: 1-е — 10, 2-е — 15, 3-и — 20, с 4–5-х — 25–30 ккал/кг; белок: 1–2 сут < 0,8, 3–5 сут 0,8–1,2, после 5 сут 1,2–1,5 г/кг', 'nut'],
      [true, 'Белок у пациентов ОРИТ — 1,3 г/кг/сут; энергия 25–30 ккал/кг', 'nutPer'],
      [true, 'Сепсис: нестабилен — 20–25 ккал/кг и белок 1–1,2 г/кг; стабилен — 30–35 ккал/кг и 1,5–2 г/кг', 'sepsis'],
      [false, 'ESPEN (≤ 70% в первые 3 сут, 1,3 г/кг), формулы Миффлина, Харриса–Бенедикта, Penn State, остаточный объём, тиамин', 'ESPEN ICU 2019/2023; ASPEN/SCCM; NICE CG32']]);
  }
});
function nutrCalc(dn) {
  const p = P(); const w = p.weight, h = p.height; if (!(w > 0) || !(h > 0) || !(p.age > 0)) return null;
  const b = C.bmi(w, h), ibw = C.ibw(h, p.sex), adj = C.adjbw(w, ibw, 0.33), obese = b >= 30;
  const wE = obese ? adj : w; const src = get('n_src') || 'far'; const day = dn ?? n('n_day') ?? icuDay();
  const tk = n('n_kcalkg'); const tp = n('n_prot');
  if (!(day > 0) || (isN(tk) && tk <= 0) || (isN(tp) && tp <= 0)) return null;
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
  const ve = n('n_ve'), tmaxEntered = n('n_tmax'), tmax = tmaxEntered ?? worst('t','max');
  if (m === 'msj') { cmp = C.mifflin(w, h, p.age, p.sex); cmpTxt = 'Миффлин–Сан Жеор'; }
  else if (m === 'hb') { cmp = C.harris(w, h, p.age, p.sex); cmpTxt = 'Харрис–Бенедикт'; }
  else if (m === 'ps') { cmp = ve > 0 && tmax > 0 ? C.pennState(w, h, p.age, p.sex, ve, tmax) : null; cmpTxt = 'Penn State'; }
  const nn = typeof nutrGot === 'function' ? nutrGot(dn ? null : undefined).nn : 0;
  const den = n('n_den') ?? 1, pd = n('n_pd') ?? 4, hrs = n('n_hrs') ?? 24;
  const mixValid = den > 0 && pd >= 0 && hrs > 0 && hrs <= 24;
  const need = Math.max(goal - nn, 0), vol = mixValid ? need / den : null;
  const protLo = pLo * wE, protHi = pHi * wE;
  return { b, ibw, adj, obese, src, day, wE, kk, pLo, pHi, goal, goalTxt, cmp, cmpTxt, method:m, ve, tmax, tmaxManual:isN(tmaxEntered), nn, den, pd, hrs, mixValid, need, vol, rate: mixValid ? vol / hrs : null, protLo, protTxt: pLo === pHi ? fmt(protLo) : fmt(protLo) + '–' + fmt(protHi), protNote: `${protNote} × ${fmt(wE, 1)} кг${obese ? ' (скорр.)' : ''}` };
}

const FLUID_PLAN_SOURCE = ['https://www.mediasphera.ru/issues/anesteziologiya-i-reanimatologiya/2021/4/1020175632021041017', 'ФАР · периоперационная инфузионная терапия у взрослых, 2021'];
function planCalc() {
  const prior = prevDay(), summary = balSum(prior);
  const recorded = entry => isN(entry.ml) && entry.ml >= 0;
  const fromBalance = on('pl_prevOk') && !!prior &&
    (prior.bal.in.some(recorded) || prior.bal.out.some(recorded) || !!summary.uoSource || summary.insens > 0);
  const previous = (key, value) => {
    const manual = n(key);
    if (manual !== null) return {value:manual >= 0 ? manual : null, source:'вручную'};
    return {value:fromBalance && value >= 0 ? value : null, source:'по гидробалансу'};
  };
  const intake = previous('pl_yin', summary.in);
  const urine = previous('pl_yuo', summary.uo);
  const lost = previous('pl_yloss', summary.out - summary.uo);
  const previousLoss = [urine.value, lost.value].every(isN) ? urine.value + lost.value : null;
  const previousBalance = isN(intake.value) && isN(previousLoss) ? intake.value - previousLoss : null;
  const rawHours = n('pl_hours') ?? 24;
  const hours = rawHours > 0 && rawHours <= 24 ? rawHours : null;
  const manualLoss = n('pl_expout');
  const usePrevious = manualLoss === null && on('pl_fromPrev') && isN(previousLoss) && isN(hours);
  const expectedLoss = manualLoss !== null ? (manualLoss >= 0 ? manualLoss : null) :
    usePrevious ? previousLoss * hours / 24 : null;
  const goal = get('pl_goal');
  const percent = n('pl_fill'), removal = n('pl_outml');
  const target = goal === 'zero' ? 0 : goal === 'out' && removal > 0 ? -removal :
    goal === 'fill' && previousBalance < 0 && percent > 0 ? -previousBalance * percent / 100 : null;
  const incoming = [
    {label:'В зонд', value:n('pl_en')},
    {label:'Per os', value:n('pl_po')},
    {label:'Прочие поступления', value:n('pl_other')}
  ];
  const validIntake = incoming.every(item => item.value === null || item.value >= 0);
  const accounted = incoming.reduce((sum,item) => sum + (item.value ?? 0), 0);
  const remaining = isN(expectedLoss) && isN(target) && validIntake && isN(hours) ? expectedLoss + target - accounted : null;
  return {intake, urine, lost, previousLoss, previousBalance, hours, goal, percent, target, expectedLoss, usePrevious, incoming, accounted, remaining, validIntake};
}

reg({
  id:'plan', g:'Инфузия и баланс', t:'План инфузии на смену', s:'целевой баланс, потери и остаток объёма',
  sum() {
    const {remaining} = planCalc();
    return isN(remaining) && remaining >= 0 ? `Остаток плана ${fmt(remaining, 1)} мл` : '';
  },
  view() {
    const yd = dAdd(P().day, -1), goal = get('pl_goal');
    return sec('Цель на смену', sel('pl_goal',[['','Выберите цель'],['fill','Положительный баланс · доля вчерашнего дефицита'],
        ['zero','Нулевой баланс'],['out','Отрицательный баланс']],{l:'Целевой баланс',w:1}) +
        grid(num('pl_hours',{l:'Длительность смены',u:'ч',ph:'24',h:'Если поле пустое, расчёт на 24 ч'}),
          ...(goal === 'fill' ? [num('pl_fill',{l:'Доля дефицита предыдущих суток',u:'%'})] : []),
          ...(goal === 'out' ? [num('pl_outml',{l:'На сколько потери должны превысить поступление',u:'мл'})] : []))) +
      sec('Предыдущие сутки · ' + dRu(yd),
      tog('pl_prevOk','Гидробаланс за предыдущие сутки сверён','Использовать его для пустых полей в этом блоке') +
      grid(num('pl_yin',{l:'Поступило за сутки',u:'мл'}),num('pl_yuo',{l:'Диурез за сутки',u:'мл'}),
        num('pl_yloss',{l:'Прочие потери за сутки',u:'мл'}))) +
      sec('Ожидаемые потери и запланированные поступления',
        grid(num('pl_expout',{l:'Ожидаемые потери за смену',u:'мл'}),
          num('pl_en',{l:'Питание и вода в зонд',u:'мл'}),num('pl_po',{l:'Через рот',u:'мл'}),
          num('pl_other',{l:'Уже запланировано внутривенно и прочими путями',u:'мл',h:'Включите разведения лекарств, компоненты крови и парентеральное питание'})) +
        tog('pl_fromPrev','Оценить потери по предыдущим суткам, если поле пустое','Пересчёт по длительности смены при допущении равномерных потерь.')) +
      '<div id="out"></div>';
  },
  out() {
    const r = planCalc(), weight = P().weight;
    let h = '';
    if (isN(r.previousBalance)) {
      h += res('Баланс предыдущих суток',sgn(r.previousBalance, 2),'мл') +
        calcDetails('Баланс предыдущих суток', [
          `Поступило ${fmt(r.intake.value, 2)} мл (${r.intake.source}); диурез ${fmt(r.urine.value, 2)} мл (${r.urine.source}); прочие потери ${fmt(r.lost.value, 2)} мл (${r.lost.source}).`,
          `Баланс = ${fmt(r.intake.value, 2)} − (${fmt(r.urine.value, 2)} + ${fmt(r.lost.value, 2)}) = ${sgn(r.previousBalance, 2)} мл.`
        ]);
    } else h += call('Для предыдущих суток нужны все три объёма или сверенный гидробаланс.');
    if (isN(r.target)) h += res('Выбранный целевой баланс',sgn(r.target, 2),'мл','На всю смену');
    if (!isN(r.remaining)) h += call(
      !isN(r.hours) ? 'Укажите длительность смены больше 0 и не больше 24 ч.' :
      !isN(r.target) ? 'Выберите цель и внесите данные для её расчёта.' :
      !isN(r.expectedLoss) ? 'Укажите ожидаемые потери или подтвердите их оценку по предыдущим суткам.' :
      'Внесите неотрицательные объёмы поступлений.');
    else {
      const rate = r.remaining / r.hours;
      if (r.incoming.some(item => item.value === null)) h += call('Пустые поля запланированных поступлений учтены как 0 мл.');
      h += res('Остаток объёма для плана',sgn(r.remaining, 2),'мл',r.remaining < 0 ? 'Поступления превышают объём, совместимый с выбранной целью' : '') +
        (r.remaining >= 0 ? res('Средний темп при равномерном распределении',fmt(rate, 2),'мл/ч',`За ${fmt(r.hours, 2)} ч`) : '') +
        calcDetails('Инфузия на смену', [
          r.usePrevious ? `Ожидаемые потери ≈ ${fmt(r.previousLoss, 2)} мл × ${fmt(r.hours, 2)}/24 = ${fmt(r.expectedLoss, 2)} мл.` :
            `Ожидаемые потери введены вручную: ${fmt(r.expectedLoss, 2)} мл.`,
          r.goal === 'fill' ? `Цель = ${fmt(-r.previousBalance, 2)} мл × ${fmt(r.percent, 2)} / 100 = ${fmt(r.target, 2)} мл.` : '',
          r.incoming.map(x => `${x.label}: ${x.value === null ? 'поле пустое, учтено 0 мл' : fmt(x.value, 2) + ' мл'}`).join(' · ') + '.',
          `Остаток = ожидаемые потери + целевой баланс − учтённые поступления = ${fmt(r.expectedLoss, 2)} + (${sgn(r.target, 2)}) − ${fmt(r.accounted, 2)} = ${sgn(r.remaining, 2)} мл.`,
          r.remaining >= 0 ? `${fmt(r.remaining, 2)} мл / ${fmt(r.hours, 2)} ч ≈ ${fmt(rate, 2)} мл/ч.` : ''
        ]);
    }
    const custom = n('pl_mlkg');
    if (weight > 0) h += det('Справочно · потребность в воде', res('Ориентир в периоперационном контексте',
      `${fmt(30 * weight)}–${fmt(40 * weight)}`,'мл/сут',`30–40 мл/кг/сут × ${fmt(weight, 2)} кг`) +
      (custom > 0 ? res('Ранее введённый ориентир', fmt(custom * weight, 2),'мл/сут',`${fmt(custom, 2)} мл/кг/сут × ${fmt(weight, 2)} кг`) : '') + src(bloodSource(FLUID_PLAN_SOURCE)));
    return h + '<p class="mini">Цель баланса определяют по клинической оценке. <a href="#bal">Гидробаланс</a> · <a href="#bolus">Тесты на ответ на объём</a></p>';
  }
});

const BOLUS_PLR_SOURCE = ['https://link.springer.com/article/10.1186/s13613-016-0216-7', 'Monnet и соавт. · динамические тесты, 2016'];
const BOLUS_SEPSIS_SOURCE = ['https://cr.minzdrav.gov.ru/view-cr/898_1','КР Минздрава России · Сепсис у взрослых, 2024, № 898_1, раздел 2.4'];
const BOLUS_RF_SOURCE = ['https://intensive-care.ru/index.php/acc/article/view/636', 'ФАР · Гиповолемический шок у взрослых, 2024, рекомендация 8'];
const BOLUS_TESTS = [
  ['b_plr','PLR · сердечный выброс',10,'%',BOLUS_PLR_SOURCE],
  ['b_plrpp','PLR · пульсовое давление',null,'%'],
  ['b_mini','Мини-нагрузка · прирост VTI',null,'%'],
  ['b_eeo','Окклюзия в конце выдоха · прирост СВ',5,'%',BOLUS_PLR_SOURCE],
  ['b_ppv','PPV',null,'%'],
  ['b_svv','SVV',null,'%'],
  ['b_vtc','Тест с дыхательным объёмом · ΔPPV',null,'п.п.']
];
function relativeChange(before, after) {
  return before > 0 && after > 0 ? (after - before) / before * 100 : null;
}
function bolusPLR() {
  const before = n('b_plrBefore'), after = n('b_plrAfter');
  return isN(before) || isN(after) ? relativeChange(before, after) : n('b_plr');
}
reg({
  id:'bolus', g:'Инфузия и баланс', t:'Нужен ли болюс жидкости?', s:'ответ на объём и переносимость',
  view() {
    const v = get('b_vent');
    const tests = [num('b_plr',{l:'PLR · готовый прирост СВ или VTI',u:'%'}),
      num('b_plrpp',{l:'PLR · прирост пульсового давления',u:'%'}),
      num('b_mini',{l:'Мини-нагрузка · прирост VTI',u:'%'})];
    if (v === 'mv' || v === 'mva') tests.push(num('b_eeo',{l:'Окклюзия в конце выдоха · прирост СВ',u:'%'}));
    if (v === 'mv') tests.push(num('b_ppv',{l:'PPV',u:'%'}), num('b_svv',{l:'SVV',u:'%'}),
      num('b_vtc',{l:'Тест с дыхательным объёмом · ΔPPV',u:'п.п.'}));
    if (v === 'mv' || v === 'sp') tests.push(num('b_ivcmax',{l:'НПВ · максимальный диаметр',u:'мм'}),
      num('b_ivcmin',{l:'НПВ · минимальный диаметр',u:'мм'}));
    return sec('Признаки гипоперфузии', '<div class="togs">' + tog('b_map','Среднее АД < 65 мм рт. ст. / гипотензия') +
      tog('b_lac','Лактат > 2 ммоль/л') + tog('b_crt','Замедленное капиллярное наполнение / мраморность') +
      tog('b_uo','Олигурия') + tog('b_cns','Нарушение сознания') + '</div>') +
      sec('Условия тестирования', sel('b_vent',[['','Выберите режим дыхания'],['mv','Контролируемая ИВЛ без собственных попыток'],
        ['mva','ИВЛ с собственными попытками'],['sp','Самостоятельное дыхание']],{l:'Режим дыхания',w:1}) +
        (v === 'mv' ? tog('b_ppvok','Условия PPV и SVV проверены',
          'Без самостоятельных вдохов и аритмии. Учитывайте дыхательный объём, комплаенс, состояние ПЖ, грудной клетки и внутрибрюшное давление.') : '') +
        (v === 'mv' || v === 'mva' ? tog('b_eeoOk','Окклюзия на выдохе 15 с выполнена без дыхательных попыток во время паузы') : '')) +
      sec('Пассивный подъём ног (PLR)', sel('b_plrMethod',[['','Укажите показатель'],['co','Сердечный выброс'],['vti','VTI']],
        {l:'Что измеряли',w:1}) + grid(num('b_plrBefore',{l:'До PLR',h:'л/мин для СВ или см для VTI'}),
          num('b_plrAfter',{l:'Во время PLR',h:'Те же единицы и метод'})) +
        '<p class="mini">Для расчёта введите оба значения. Готовый процент используется, когда оба поля пусты.</p>') +
      sec('Результаты тестов',grid(...tests) + tog('b_ppSepsis','Сепсис: СВ и ударный объём недоступны, пульсовое давление оценено за 60–90 с PLR')) +
      sec('Переносимость объёма', '<div class="togs">' +
        tog('b_bl','Признаки отёка лёгких / падение SpO₂') + tog('b_cvp','Рост ЦВД или признаки венозного полнокровия') +
        tog('b_vexus','Признаки венозного застоя по VExUS') + tog('b_fo','Значительный положительный баланс') +
        tog('b_rv','Дисфункция правого желудочка') + tog('fl_chf','Хроническая сердечная недостаточность') + '</div>') +
      '<div id="out"></div>';
  },
  out() {
    const v = get('b_vent'), method = get('b_plrMethod');
    const before = n('b_plrBefore'), after = n('b_plrAfter');
    const beforeAfter = isN(before) || isN(after);
    const checked = dict => Object.entries(dict).filter(([k])=>on(k)).map(([,label])=>label);
    const signs = checked({b_map:'гипотензия', b_lac:'лактат > 2', b_crt:'капиллярное наполнение / мраморность', b_uo:'олигурия', b_cns:'нарушение сознания'});
    const risks = checked({b_bl:'отёк лёгких / падение SpO₂', b_cvp:'рост ЦВД / полнокровие', b_vexus:'застой по VExUS', b_fo:'положительный баланс', b_rv:'дисфункция ПЖ'});
    if (fl('chf')) risks.push('ХСН');
    const hypoperfusion = signs.length > 0, tolerance = risks.length > 0;
    let h = res('Признаки гипоперфузии',hypoperfusion ? 'Отмечены' : 'Данных в карточке нет') +
      res('Факторы риска непереносимости',tolerance ? 'Отмечены' : 'Данных в карточке нет');
    h += calcDetails('Отмеченные признаки и факторы риска', [
      'Гипоперфузия — ' + (signs.join(', ') || 'нет отметок'),
      'Непереносимость объёма — ' + (risks.join(', ') || 'нет отметок'),
      'Каждая группа отражает наличие хотя бы одной отметки. Баллы не суммируются. Отсутствие отметок не исключает риск.'
    ]);
    for (const [key,label,threshold,unit,source] of BOLUS_TESTS) {
      const value = key === 'b_plr' ? bolusPLR() : n(key);
      if (!isN(value)) continue;
      if (key === 'b_eeo' && v !== 'mv' && v !== 'mva') continue;
      if (['b_ppv','b_svv','b_vtc'].includes(key) && v !== 'mv') continue;
      const applicable = key === 'b_plr' ? method === 'co' : key === 'b_eeo' && on('b_eeoOk');
      const ppSepsis = key === 'b_plrpp' && on('b_ppSepsis');
      const context = ppSepsis ? (value > 15 ? 'Выше порога КР для условий ограниченных ресурсов' : 'Порог > 15% по КР не достигнут') :
        (key === 'b_ppv' || key === 'b_svv') && !on('b_ppvok') ? 'Подтвердите условия тестирования' :
        key === 'b_plr' && method === 'vti' ? 'Измерение VTI. Сопоставьте с порогом методики отделения' :
        key === 'b_plr' && !method ? 'Укажите, какой показатель измеряли' :
        key === 'b_eeo' && !applicable ? 'Требуется подтверждение условий окклюзии' :
        applicable && isN(threshold) ? (value >= threshold ? 'Достигнут порог ответа' : 'Ниже порога ответа') :
        'Оцените по условиям и порогу использованной методики';
      h += res(key === 'b_plr' && method !== 'co' ? 'PLR · прирост' : label,fmt(value, 2),unit,context);
      if (ppSepsis) h += calcDetails('Прирост пульсового давления при PLR',[
        `Введено ${fmt(value, 2)} %; критерий КР строго > 15 % за 60–90 с при недоступности измерения СВ или ударного объёма.`
      ],BOLUS_SEPSIS_SOURCE);
      if ((key === 'b_plr' && beforeAfter) || (applicable && isN(threshold))) {
        h += calcDetails(label, [
          key === 'b_plr' && beforeAfter ? `(${fmt(after, 3)} − ${fmt(before, 3)}) / ${fmt(before, 3)} × 100 ≈ ${fmt(value, 2)} %.` : '',
          applicable && isN(threshold) ? `Порог для этого теста с измерением СВ ≥ ${threshold} %.` : ''
        ], applicable ? source : null);
      }
    }
    if (beforeAfter && bolusPLR() === null) h += call('Для PLR нужны два положительных значения, в одинаковых единицах.');
    const mx = n('b_ivcmax'), mn = n('b_ivcmin');
    const variation = v === 'mv' || v === 'sp' ? ivcVariation(mx,mn,v === 'mv') : null;
    if (isN(variation)) h += res(v === 'mv' ? 'Растяжимость НПВ' : 'Коллабирование НПВ',fmt(variation, 2),'%',
      'Сопоставьте с другими данными и условиями измерения') +
      calcDetails('Изменение диаметра НПВ',[
        `(${fmt(mx, 2)} − ${fmt(mn, 2)}) / ${fmt(v === 'mv' ? mn : mx, 2)} × 100 ≈ ${fmt(variation, 2)} %.`
      ]);
    return h + det('Рекомендации и ограничения',call('Ответ на объём, гипоперфузию и переносимость оценивают отдельно. При расхождении тестов проверьте условия и качество измерений.') +
      src(bloodSource(BOLUS_RF_SOURCE)) + src(bloodSource(BOLUS_SEPSIS_SOURCE)));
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
      '<div class="balanceJumps"><button data-a="balanceJump" data-place="balanceEntries">Записи</button><button data-a="balanceJump" data-place="balanceLoss">Потери</button><button data-a="balanceJump" data-place="hourly">Диурез</button></div>' +
      sec('Введено', `<h4>Добавить одной кнопкой</h4>${presets}<h4 id="balanceEntries">Записи за сутки</h4>` + (d.bal.in.map((x, i) => row('in', x, i)).join('') || '<p class="mini">Пока пусто.</p>') + `<h4>Добавить строку вручную</h4>` + quick('in')) +
      sec('<span id="balanceLoss">Потери</span>', (d.bal.out.map((x, i) => row('out', x, i)).join('') || '<p class="mini">Пока пусто.</p>') + quick('out') + uohView() +
        `<div class="togs">${tog('insOn', 'Учитывать неощутимые потери', '≈ 12 мл/кг/сут + 2,5 мл/кг на каждый °C выше 37 (температура — в «Плане инфузии» или APACHE)')}</div>` + (on('insOn') ? grid(num('insWeight',{l:'Масса для потерь за смену',u:'кг',ph:fmt(P().weight)}),num('insMl', { l: 'Неощутимые потери вручную', u: 'мл', ph: fmt(insens(d)) })) : '')) +
      `<div id="out"></div>`;
  },
  out() {
    const b = balSum(D()); const c = cumBal(); const w = P().weight;
    let h = `<div class="bigs">${big(`Баланс за сутки — ${balWord(b.bal)}`, sgn(b.bal), 'мл', `введено ${fmt(b.in)} − потери ${fmt(b.out)}${b.insens ? ` (в т. ч. неощутимые ${fmt(b.insens)})` : ''}`, Math.abs(b.bal) > 1500 ? 'warn' : '')}${big(`Кумулятивный — ${balWord(c.cum)}`, sgn(c.cum), 'мл', `с ${dRu(c.from)}${c.start ? ` (исходно ${sgn(c.start)} мл на дату передачи)` : ''} · ${c.n} сут с данными${isN(w) ? ` · ${sgn(c.cum / w / 10, 1)}% массы` : ''}`, isN(w) && c.cum / w / 10 > 10 ? 'bad' : isN(w) && c.cum / w / 10 > 5 ? 'warn' : '')}</div>`;
    h += calcDetails('Баланс',[
      `За смену: ${fmt(b.in,3)} мл введено − ${fmt(b.out,3)} мл потерь = ${sgn(b.bal,3)} мл`,
      b.insens ? `В потери включено ${fmt(b.insens,3)} мл неощутимых потерь.` : '',
      `Кумулятивный с ${dRu(c.from)}: ${sgn(c.start,3)} мл на старте + (${sgn(c.cum-c.start,3)} мл по записям) = ${sgn(c.cum,3)} мл`,
      b.uoSource ? `Источник диуреза: ${urineReport(D())}.` : ''
    ]);
    if (b.uoSource) h += res('Диурез за смену', urineReport(D()));
    if (b.uoDuplicates) h += call('Повторяющиеся часы учтены по последней заполненной строке. Проверьте записи в почасовом диурезе.','warn');
    if (b.uoManual !== null && b.uoHourly !== null) h += sec('Источник диуреза для баланса',
      seg('uoSource',[['manual','Вручную · '+fmt(b.uoManual)+' мл'],['hourly','Почасовой · '+fmt(b.uoHourly)+' мл']],{def:'manual',w:1}));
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

A.balanceJump=b=>{
  const id=b.dataset.place;
  const target=id==='hourly' ? $('#main [data-a="uohAdd"]')?.closest('details') : document.getElementById(id);
  if(!target)return;
  if(id==='hourly')target.open=true;
  const anchor=id==='hourly'?target.querySelector('summary'):target;
  anchor.tabIndex=-1;
  anchor.focus({preventScroll:true});
  anchor.scrollIntoView({block:'start'});
};
