/* Кровь: коагулопатия, тромбоциты, анемия */
const BLOOD_SHOCK_SOURCE = ['https://intensive-care.ru/index.php/acc/article/download/636/2795', 'ФАР · «Гиповолемический шок у взрослых», 2024'];
const BLOOD_PPH_SOURCE = ['https://base.garant.ru/412610237/', 'КР РФ «Послеродовое кровотечение», 2025'];
const BLOOD_REVERSAL_SOURCE = ['https://apicr.minzdrav.gov.ru/Files/recomend/%D0%9C%D0%A0129.PDF#page=15', 'МР «Периоперационное ведение пациентов, получающих антитромботическую терапию» · раздел 2.3'];
const PROTAMINE_LIMIT_SOURCE = ['https://files.dev.lsgeotar.ru/public/BbGjNKsE3rZesOGAxSwy8w.pdf#page=7', 'Протамина сульфат · российская инструкция, не более 50 мг за первые 10 минут'];
const bloodSource = ([url, label]) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
const PCC_KOAPLEX = ['https://medi.ru/instrukciya/koapleks_20594/','Коаплекс · российская инструкция, дозы в МЕ фактора IX'];
const PCC_OCTAPLEX = ['https://medi.ru/instrukciya/oktapleks_21905/','Октаплекс · российская инструкция'];
function pccWarfarin(inr,weight,product) {
  if (product === 'octaplex') return call('Октаплекс: доза по таблице зависит от исходного и целевого МНО, разовая не выше 3000 МЕ (120 мл). Эта таблица отличается от Коаплекса. Контролируйте МНО после каждой дозы.','info') + src(bloodSource(PCC_OCTAPLEX));
  if (product !== 'koaplex') return call('Выберите препарат КПК. Дозы разных препаратов не взаимозаменяемы.','warn');
  if (!(inr >= 2) || !(weight > 0)) return call('Для таблицы Коаплекса нужны МНО ≥ 2 и положительная масса тела. При иных значениях сверяйте схему отдельно.','warn') + src(bloodSource(PCC_KOAPLEX));
  if (inr > 3.9 && inr < 4) return call('МНО между 3,9 и 4,0: уточните применение граничного правила таблицы Коаплекса. Автоматический выбор дозы не выполняется.','warn') + src(bloodSource(PCC_KOAPLEX));
  const perKg = inr <= 3.9 ? 25 : inr <= 6 ? 35 : 50;
  const usedWeight = Math.min(weight,100), dose = perKg * usedWeight;
  return res('Коаплекс · справочная доза',fmt(dose),'МЕ фактора IX','Таблица коррекции МНО до ≤ 1,3') +
    calcDetails('Коаплекс при антагонисте витамина K',[
      'МНО '+fmt(inr,3)+' → '+perKg+' МЕ фактора IX/кг.',
      'Расчётная масса ограничена 100 кг: '+fmt(usedWeight,3)+' кг × '+perKg+' = '+fmt(dose)+' МЕ.',
      'Нужны контроль МНО и клинического эффекта. Инструкция описывает одновременное введение витамина K. Дозу витамина K определяют отдельно.'
    ],PCC_KOAPLEX);
}
function protamineLimits(dose) {
  const prior = n('cg_protPrior');
  let h = src(bloodSource(PROTAMINE_LIMIT_SOURCE));
  if (prior === null || prior < 0) return h + call('Укажите уже введённый протамин за предыдущий час, включая 0, если его не вводили. Суммарный предел пока не проверен.','warn');
  if (dose > 50 || prior + dose > 150) return h + call('Превышен предел 50 мг за первые 10 минут или 150 мг за час. Не вводите весь расчёт одним болюсом. Сверьте схему реверсии.','bad');
  return h + call('Справочная сумма с ранее введённым: '+fmt(prior+dose,2)+' мг за час. Контролируйте коагуляцию, темп введения, гипотензию и аллергические реакции.','info');
}
function pphCryoStart(fib, weight) {
  if (fib === null || fib < 0 || fib >= 2) return '';
  const doses = weight > 0 ? fmt(weight / 5, 2) : null;
  return res('Стартовый расчёт криопреципитата', doses ?? '1 доза на 5 кг', doses ? 'доз.' : '', 'Фибриноген ниже 2 г/л', 'warn') +
    calcDetails('Стартовый расчёт криопреципитата', [
      'КР приводят 1 дозу на 5 кг при фибриногене < 2 г/л даже при нормальных ПВ и АЧТВ.',
      doses ? `${fmt(weight, 3)} кг / 5 кг на дозу = ${doses} доз. Сверьте число выдаваемых доз с трансфузиологической службой.` : 'Укажите массу тела.'
    ], BLOOD_PPH_SOURCE);
}
function coagRatio(label, value, limit) {
  if (value === null) return '';
  if (!(value > 0) || !(limit > 0)) return call(`${label}: для отношения нужны положительные значения результата и верхней границы нормы.`);
  const ratio = value / limit;
  return res(label + ' / ВГН', fmt(ratio, 3), '', '', ratio > 1.5 ? 'warn' : '') +
    calcDetails(label + ' / ВГН', [`${fmt(value, 3)} с / ${fmt(limit, 3)} с ≈ ${fmt(ratio, 3)}.`], BLOOD_SHOCK_SOURCE);
}
reg({
  id: 'coag', g: 'Кровь', t: 'Коррекция гипокоагуляции', s: 'МНО, АЧТВ, фибриноген',
  sum() { const i = n('inr'), f = n('fib'); return [isN(i) ? 'МНО ' + fmt(i, 2) : '', isN(f) ? 'фибр. ' + fmt(f, 1) : ''].filter(Boolean).join(' · '); },
  view() {
    const situation = get('cg_s'), ac = get('cg_ac');
    return sec('Коагулограмма', grid(num('inr'), num('pti'), num('aptt'), num('apttN', {h:'ВГН из бланка лаборатории'}),
        num('cg_pt', {l:'Протромбиновое время',u:'с'}), num('cg_ptN', {l:'ВГН протромбинового времени',u:'с'}),
        num('fib'), num('plt'))) +
      sec('Ситуация', sel('cg_s', [['none','Без кровотечения'], ['proc','Плановое вмешательство'], ['urgent','Экстренная операция'], ['bleed','Активное кровотечение'], ['major','Массивное кровотечение']], {l:'Клиническая ситуация',def:'none',w:1}) +
        (['bleed','major'].includes(situation) ? sel('cg_context', [['','Уточните причину'], ['shock','Геморрагический шок'], ['trauma','Травматическое кровотечение с геморрагическим шоком'], ['pph','Послеродовое кровотечение']], {l:'Контекст кровотечения',w:1}) : '') +
        sel('cg_ac', [['no','Нет'], ['vka','Варфарин'], ['ufh','Нефракционированный гепарин'], ['lmwh','НМГ · эноксапарин'], ['doac','ПОАК']], {l:'Антикоагулянт',def:'no',w:1}) +
        (ac === 'ufh' ? sel('cg_ufhRoute',[['','Не уточнён'],['iv','Внутривенная инфузия'],['bolus','Внутривенный болюс'],['sc','Подкожно']],{l:'Как вводили НФГ',w:1}) : '') +
        (ac === 'vka' && situation === 'urgent' ? sel('cg_pcc',[['','Выберите препарат'],['koaplex','Коаплекс'],['octaplex','Октаплекс']],{l:'Концентрат протромбинового комплекса',w:1}) : '') +
        (['ufh','lmwh'].includes(ac) ? num('cg_protPrior',{l:'Протамин, введённый за предыдущий час',u:'мг',h:'Введите 0, если не вводился'}) : '') +
        (ac === 'lmwh' ? grid(num('cg_lm', {l:'Последняя доза эноксапарина',u:'мг'}), num('cg_lmh', {l:'Время с момента введения',u:'ч'})) : '')) + '<div id="out"></div>';
  },
  out() {
    const inr = n('inr'), aptt = n('aptt'), apttLimit = n('apttN'), pt = n('cg_pt'), ptLimit = n('cg_ptN');
    const fib = n('fib'), w = P().weight, pti = n('pti'), plt = n('plt');
    const situation = get('cg_s') || 'none', context = get('cg_context'), ac = get('cg_ac') || 'no';
    const bleeding = ['bleed','major'].includes(situation);
    const shock = bleeding && ['shock','trauma'].includes(context);
    const postpartum = bleeding && context === 'pph';
    let h = coagRatio('АЧТВ', aptt, apttLimit) + coagRatio('ПВ', pt, ptLimit);
    if (inr > 0) h += res('МНО', fmt(inr, 3), '', 'Отдельный показатель из коагулограммы');
    if (pti > 0) h += res('ПТИ', fmt(pti), '%');
    if (fib !== null && fib >= 0) h += res('Фибриноген', fmt(fib, 3), 'г/л');
    if (plt !== null && plt >= 0) h += res('Тромбоциты', fmt(plt), '×10⁹/л');
    if (situation === 'none') h += call('При отсутствии кровотечения решение о плазме зависит от причины коагулопатии и риска кровотечения.');
    if (situation === 'proc') h += call('Перед плановой процедурой оцените риск кровотечения, вид вмешательства и приём антикоагулянтов.');
    if (situation === 'major') h += call('При массивном кровотечении ориентируйтесь на локальный протокол массивной трансфузии и контроль источника кровопотери.', 'warn');
    if (shock) {
      h += call('При геморрагическом шоке ФАР рекомендует оценивать ПВ, АЧТВ, фибриноген и тромбоциты в динамике и/или по данным ТЭГ. ' + bloodSource(BLOOD_SHOCK_SOURCE));
      const prolonged = ptLimit > 0 && apttLimit > 0 && pt / ptLimit > 1.5 && aptt / apttLimit > 1.5;
      if (context === 'trauma' && prolonged) {
        const volume = w > 0 ? `${fmt(15 * w)}–${fmt(20 * w)}` : null;
        h += res('СЗП · ориентир по приложению 2', volume ?? '15–20', volume ? 'мл' : 'мл/кг', 'Оба отношения превышают 1,5') +
          calcDetails('Объём СЗП', [volume ? `15–20 мл/кг × ${fmt(w, 3)} кг = ${volume} мл.` : 'Объём (мл) = 15–20 мл/кг × масса (кг). Укажите массу тела.'], BLOOD_SHOCK_SOURCE);
      }
      if (fib !== null && fib >= 0 && fib < 1.5) h += call('Фибриноген ниже 1,5 г/л. При геморрагическом шоке ФАР рекомендует криопреципитат. ' + bloodSource(BLOOD_SHOCK_SOURCE), 'warn');
    }
    if (postpartum) {
      h += call('При массивном послеродовом кровотечении российские КР указывают целевой фибриноген > 2 г/л. ' + bloodSource(BLOOD_PPH_SOURCE));
      h += pphCryoStart(fib, w);
    }
    if (ac !== 'no') h += call('Тактику реверсии выбирают с учётом конкретного препарата, времени последней дозы, кровотечения и срочности операции. ' + bloodSource(BLOOD_REVERSAL_SOURCE));
    if ((bleeding || situation === 'urgent') && ac === 'ufh') {
      const route = get('cg_ufhRoute');
      h += call('Протамин-Ферейн: доза зависит от пути введения НФГ и времени после него. Прежний общий пересчёт суммы НФГ за 2–3 часа не применяется.','info');
      if (!route) h += call('Уточните путь введения НФГ.','warn');
      else if (route === 'iv') h += call('По инструкции при в/в капельном НФГ сначала прекращают его инфузию. Приведённая в инструкции схема протамина — 25–30 мг, с врачебным и лабораторным контролем.','info') + protamineLimits(30);
      else if (route === 'bolus') h += det('Протамин-Ферейн · таблица после болюса НФГ',
        '<p>На 100 МЕ гепарина: через 15–30 минут — 1,2–1,3 мг протамина, через 30–60 минут — 0,5–0,75 мг, спустя более 2 часов — 0,25–0,375 мг. Общие границы и пропущенные интервалы инструкции не интерполируются приложением. Дозу и фактическое время уточняют отдельно.</p>') + src(bloodSource(PROTAMINE_LIMIT_SOURCE));
      else if (route === 'sc') h += call('При п/к НФГ инструкция описывает дробное и длительное введение протамина из-за продолжающегося всасывания. Сверьте полную схему, дозу НФГ и лабораторный контроль.','warn') + src(bloodSource(PROTAMINE_LIMIT_SOURCE));
    }
    if (situation === 'urgent' && ac === 'vka') h += pccWarfarin(inr,w,get('cg_pcc'));
    if ((bleeding || situation === 'urgent') && ac === 'lmwh') {
      const dose = n('cg_lm'), hours = n('cg_lmh');
      const source = ['https://medi.ru/instrukciya/kleksan_8654/', 'Клексан · российская инструкция, передозировка'];
      if (!(dose > 0) || hours === null || hours < 0) h += call('Укажите дозу эноксапарина и время после введения.');
      else if (hours >= 12) h += call('Через 12 ч и более протамин может не потребоваться. ' + bloodSource(source));
      else {
        const factor = hours <= 8 ? 1 : 0.5;
        const calculated = dose * factor;
        h += protamineLimits(calculated);
        h += calculated > 50 ?
          call('Расчёт превышает 50 мг за 10 минут. Сверьте лекарственные инструкции и согласуйте схему реверсии. ' + bloodSource(PROTAMINE_LIMIT_SOURCE), 'warn') :
          calcDetails('Протамин при эноксапарине', [`${fmt(hours, 2)} ч после введения. ${fmt(dose, 2)} мг × ${fmt(factor, 1)} = ${fmt(calculated, 2)} мг. Протамин частично нейтрализует анти-Xa активность.`], source);
      }
    }
    return h || '<p class="mini">Введите результаты коагулограммы.</p>';
  }
});

const PLT_AABB = ['https://pubmed.ncbi.nlm.nih.gov/40440268/', 'AABB/ICTMG, 2025'];
const PLT_T = {
  stable: {label:'Гипопролиферативная тромбоцитопения без кровотечения · химиотерапия или алло-ТГСК', limit:10, source:PLT_AABB},
  consumption: {label:'Тромбоцитопения потребления без значимого кровотечения', limit:10, source:PLT_AABB, note:'Условная рекомендация для взрослых; при денге без значимого кровотечения действует отдельная рекомендация.'},
  cvc: {label:'Установка ЦВК в анатомически сжимаемом месте', limit:10, source:PLT_AABB},
  lp: {label:'Люмбальная пункция', limit:20, source:PLT_AABB},
  radiologyLow: {label:'Интервенционная радиология · низкий риск кровотечения', limit:20, source:PLT_AABB},
  radiologyHigh: {label:'Интервенционная радиология · высокий риск кровотечения', limit:50, source:PLT_AABB},
  majorSurgery: {label:'Большая ненейроаксиальная операция', limit:50, source:PLT_AABB},
  shock: {label:'Геморрагический шок', limit:50, target:true, source:BLOOD_SHOCK_SOURCE},
  shockTbi: {label:'Геморрагический шок с продолжающимся кровотечением и ЧМТ', limit:100, target:true, source:BLOOD_SHOCK_SOURCE},
  pph: {label:'Массивное послеродовое кровотечение', limit:50, target:true, source:BLOOD_PPH_SOURCE},
  ich: {label:'Внутричерепное кровоизлияние без операции', limit:100, source:PLT_AABB, upper:true},
  nax: {label:'Нейроаксиальная анестезия или удаление эпидурального катетера'},
  stab: {label:'Стабильный пациент без кровотечения · уточните причину'},
  sep: {label:'Лихорадка, сепсис или коагулопатия · уточните причину и риск'},
  irl: {label:'Интервенция низкого риска · уточните тип'},
  irh: {label:'Интервенция высокого риска · уточните тип'},
  surg: {label:'Операция или вмешательство · уточните тип'},
  bleed: {label:'Активное кровотечение · уточните клиническую ситуацию'},
  cns: {label:'Кровотечение в ЦНС или нейрохирургия · уточните клиническую ситуацию'}
};
function pltTransfusion() {
  const count = n('plt'), key = get('pl_s'), rule = PLT_T[key];
  if (on('pl_heparin')) return call('При подозрении на ГИТ нужна отдельная оценка. ASH предлагает воздерживаться от рутинной трансфузии при острой ГИТ и обычном риске кровотечения. При активном кровотечении или высоком риске её можно рассмотреть. ' +
    bloodSource(['https://pmc.ncbi.nlm.nih.gov/articles/PMC6258919/', 'ASH · рекомендация 3.6']), 'warn');
  if (!(count >= 0) || count === null) return call('Для сравнения введите текущее количество тромбоцитов.');
  if (!rule) return call('Выберите клиническую ситуацию для сравнения с порогом.');
  if (!rule.source) return call('Для выбранной ситуации единого порога в карточке нет. Уточните причину тромбоцитопении, риск кровотечения и вид вмешательства.');
  const measured = fmt(count, 3), limit = rule.limit;
  const comparator = rule.target || rule.upper ? '>' : '<';
  let note, warning = false;
  if (rule.upper) {
    note = count > limit ? 'AABB/ICTMG рекомендуют воздержаться от трансфузии, в том числе у получающих антиагреганты.' :
      'При значении 100 или ниже эта рекомендация не даёт основания для автоматического решения.';
  } else if (rule.target) {
    warning = count <= limit;
    note = warning ? 'До целевого уровня' : 'Целевой уровень достигнут';
  } else {
    warning = count < limit;
    note = warning ? 'Количество тромбоцитов ниже порога из источника' : 'Количество тромбоцитов на уровне порога или выше';
  }
  let html = res(rule.target ? 'Целевой уровень' : rule.upper ? 'Условие рекомендации' : 'Порог из рекомендаций',
    comparator + ' ' + limit, '×10⁹/л', `Тромбоциты ${measured}. ${note}`, warning ? 'warn' : '') +
    calcDetails('Порог тромбоцитов', [
      rule.label + '.', `Сравниваем ${measured} ×10⁹/л с условием ${comparator} ${limit} ×10⁹/л. ${note}`, rule.note
    ], rule.source);
  if (key === 'lp') html += call('Для пациентов с лимфомой маргинальной зоны российское приложение А3.6 приводит порог < 50 ×10⁹/л перед люмбальной пункцией. ' +
    bloodSource(['https://base.garant.ru/408286429/7530f8efc34b3c827e83548bd7d7d8ec/', 'КР РФ · приложение А3.6']));
  return html;
}
const HIT_ITEMS = {
  t4_t: 'Снижение тромбоцитов',
  t4_ti: 'Сроки снижения',
  t4_th: 'Тромбоз и другие осложнения',
  t4_o: 'Другие причины снижения'
};
const HIT_OPTIONS = {
  t4_t: ['Снижение > 50% и минимум ≥ 20', 'Снижение 30–50% или минимум от 10 до < 20', 'Снижение < 30% или минимум < 10'],
  t4_ti: ['Явное начало на 5–10-е сутки или в течение суток при гепарине в предыдущие 30 дней', 'Вероятно на 5–10-е сутки, начало после 10-х суток или в течение суток при гепарине 31–100 дней назад', 'Раньше 4-х суток без недавнего гепарина'],
  t4_th: ['Новый подтверждённый тромбоз, некроз кожи или острая реакция на в/в болюс гепарина', 'Прогрессирующий или повторный тромбоз, подозрение на тромбоз или кожные поражения без некроза', 'Осложнений нет'],
  t4_o: ['Очевидных причин нет', 'Возможны другие причины', 'Есть определённая другая причина']
};
function hitAssessment(peak, nadir) {
  const points = {}, inputs = {};
  for (const [key, options] of Object.entries(HIT_OPTIONS)) {
    const value = parse(get(key));
    points[key] = [0, 1, 2].includes(value) ? value : null;
    if (points[key] !== null) inputs[key] = options[2 - value];
  }
  const invalid = (isN(peak) && peak <= 0) || (isN(nadir) && (nadir < 0 || (isN(peak) && nadir > peak)));
  let decline = null;
  if (invalid) {
    points.t4_t = null;
    delete inputs.t4_t;
  } else if (isN(peak) && isN(nadir)) {
    // Убираем погрешность двоичного представления на границах 30% и 50%.
    decline = Number(((peak - nadir) / peak * 100).toFixed(10));
    points.t4_t = decline < 30 || nadir < 10 ? 0 : decline > 50 && nadir >= 20 ? 2 : 1;
    let percent = fmt(decline, 2);
    const roundedBoundary = [30, 50].find(boundary => percent === String(boundary) && decline !== boundary);
    if (roundedBoundary) percent = `${decline < roundedBoundary ? '<' : '>'} ${roundedBoundary}`;
    inputs.t4_t = `100 × (${peak} − ${nadir}) / ${peak} → ${percent}% · минимум ${nadir} ×10⁹/л`;
  } else if (points.t4_t !== null) {
    inputs.t4_t += ' (введено вручную)';
  }
  return {points, inputs, invalid};
}
function hitResult() {
  const {points, inputs, invalid} = hitAssessment(n('plt0'), n('t4_nadir'));
  const {count, total, sum} = scoreCoverage(points, HIT_ITEMS);
  let result = scoreResult('4Ts', points, HIT_ITEMS, {
    inputs,
    notes: ['Снижение (%) = 100 × (пик после начала гепарина − последующий минимум) / пик. При наличии обоих чисел они имеют приоритет над ручным выбором.',
      '0 баллов при снижении < 30% или минимуме < 10; 2 балла при снижении > 50% и минимуме ≥ 20; в остальных случаях 1 балл. Минимум в ×10⁹/л.'],
    source: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC11665626/#T1', 'May и Cuker, 2024 · критерии 4Ts']
  });
  if (invalid) result += call('Проверьте значения. Пик должен быть больше нуля. Минимум должен быть от нуля до значения пика.', 'warn');
  if (count < total) {
    result += call('Уточните недостающие данные. Если история введения гепарина или динамика тромбоцитов неполная, пересмотрите оценку после уточнения анамнеза.');
  } else {
    const category = sum >= 6 ? 'Высокая (6–8 баллов)' : sum >= 4 ? 'Промежуточная (4–5 баллов)' : 'Низкая (0–3 балла)';
    result += res('Дотестовая вероятность иммунной ГИТ', category, '', '', sum >= 4 ? 'warn' : 'ok');
    if (sum >= 4) result += call(`${kr('vte')}При ТГВ и подозрении на ГИТ КР рекомендуют прекратить введение гепаринов, выполнить иммуноанализ на антитела к PF4/гепарину и при положительном результате провести функциональный тест, если он доступен. До верификации КР рекомендуют альтернативный антикоагулянт. Интенсивность антикоагуляции выбирают с учётом риска кровотечения и других показаний к лечебной дозе (<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6258919/" target="_blank" rel="noopener noreferrer">ASH</a>).`, 'warn');
    else result += call('При надёжно оценённых критериях тестирование на ГИТ обычно не требуется. Повторите оценку при изменении клинической картины.');
  }
  return sec('4Ts · оценка вероятности ГИТ', result + src('<a target="_blank" rel="noopener noreferrer" href="https://bazanpa.ru/minzdrav-rossii-klinicheskie-rekomendatsii-ot01012025-h6914704/">КР «Тромбоз глубоких вен конечностей», 2025 · раздел 3.7.3</a>'));
}
reg({
  id: 'plt', g: 'Кровь', t: 'Тромбоцитопения', s: 'пороги трансфузии, 4Ts',
  sum() { const v = n('plt'); return isN(v) ? `Тр ${fmt(v)}` : ''; },
  view() {
    return sec('Данные', grid(num('plt'))) +
      sec('Ситуация', sel('pl_s', [['', 'Выберите ситуацию'], ...Object.entries(PLT_T).map(([key, rule]) => [key, rule.label])],
        {l:'Клиническая ситуация', w:1}) + `<div class="togs">${tog('pl_heparin', 'Подозрение на гепарин-индуцированную тромбоцитопению')}</div>`) +
      (on('pl_heparin') ? sec('Шкала 4Ts',
        grid(num('plt0', {l: 'Пик тромбоцитов после начала гепарина', u: '×10⁹/л'}),
          num('t4_nadir', {l: 'Последующий минимум тромбоцитов', u: '×10⁹/л'})) +
        Object.entries(HIT_OPTIONS).map(([key, options]) => sel(key, [['', 'Не оценено'], ...options.map((label, index) => [String(2 - index), `${2 - index} · ${label}`])],
          {l: HIT_ITEMS[key], w: 1, h: key === 't4_t' ? 'Ручной выбор, если нет пика или минимума' : ''})).join('')
      ) : '') + `<div id="out"></div>`;
  },
  out() {
    return (on('pl_heparin') ? hitResult() : '') + sec('Трансфузионный ориентир', pltTransfusion());
  }
});

const BLOOD_SEPSIS_SOURCE = ['https://cr.minzdrav.gov.ru/view-cr/898_1', 'КР РФ «Сепсис (у взрослых)» · раздел 3.3'];
const BLOOD_AABB_SOURCE = ['https://pubmed.ncbi.nlm.nih.gov/37824153/', 'AABB, 2023 · стабильные госпитализированные взрослые'];
const BLOOD_MABL_SOURCE = ['https://www.openanesthesia.org/keywords/maximum-allowable-blood-loss/', 'OpenAnesthesia · Maximum Allowable Blood Loss'];

function allowableBloodLoss() {
  const initial = n('an_ht0'), minimum = n('an_htmin');
  const {weight, sex} = P();
  const validHt = value => value > 0 && value <= 100;
  if (!(weight > 0) || !validHt(initial) || !validHt(minimum) || !['m','f'].includes(sex)) {
    return call('Для расчётной допустимой кровопотери укажите пол и массу в карте, исходный и минимальный гематокрит в процентах.');
  }
  const volume = C.ebv(weight, sex);
  const factor = sex === 'f' ? 65 : 70;
  const loss = C.mabl(volume, initial, minimum) ?? 0;
  const detail = initial > minimum ?
    `${fmt(volume)} мл × (${fmt(initial, 3)} − ${fmt(minimum, 3)}) / ${fmt(initial, 3)} ≈ ${fmt(loss)} мл.` :
    'Исходный гематокрит уже на заданной границе или ниже. Расчётный резерв равен нулю.';
  return res('Расчётная допустимая кровопотеря', fmt(loss), 'мл', 'Предоперационная оценка') +
    calcDetails('Допустимая кровопотеря', [
      'ОЦК (мл) = масса (кг) × удельный объём крови (мл/кг).',
      `${fmt(weight, 3)} кг × ${factor} мл/кг = ${fmt(volume)} мл.`,
      'Расчётная допустимая кровопотеря = ОЦК × (исходный Ht − минимальный Ht) / исходный Ht.',
      detail
    ], BLOOD_MABL_SOURCE);
}

reg({
  id: 'anem', g: 'Кровь', t: 'Анемия: нужна ли трансфузия', s: 'пороги Hb и расчётная кровопотеря',
  sum() { const v = n('hb'); return v > 0 ? `Hb ${fmt(v)}` : ''; },
  view() {
    return sec('Текущие данные', grid(num('hb'), num('hct'), num('scvo2'), num('lac'))) +
      sec('Состояния', `<div class="togs">${tog('an_bleed', 'Активное кровотечение или геморрагический шок')}${tog('an_shock', 'Геморрагический шок на фоне кровотечения')}${tog('an_sepsis', 'Сепсис')}${tog('fl_acs', 'Острый коронарный синдром')}${tog('fl_neuro', 'Острое повреждение мозга')}${tog('fl_cad', 'Стабильная сердечно-сосудистая патология')}${tog('fl_card_s', 'Кардиохирургия')}${tog('an_ortho', 'Ортопедическая операция')}${tog('fl_chran', 'Хроническая анемия')}${tog('an_sym', 'Признаки недостаточной доставки O₂')}</div>`) +
      sec('Расчётная допустимая кровопотеря', grid(num('an_ht0', {l:'Исходный предоперационный Ht', u:'%', ph:'40'}),
        num('an_htmin', {l:'Выбранный минимальный Ht', u:'%', ph:'25'}))) + '<div id="out"></div>';
  },
  out() {
    const hb = n('hb'), ht = n('hct'), scvo2 = n('scvo2'), lactate = n('lac');
    let h = hb > 0 ? res('Текущий Hb', fmt(hb, 2), 'г/л') : call('Укажите текущий Hb для сравнения с порогами.');
    const hemorrhagicShock = on('an_shock');
    if (on('an_bleed') || hemorrhagicShock) {
      h += call('При продолжающемся кровотечении оценка опирается на кровопотерю, гемодинамику и перфузию. Hb оценивают в динамике.', 'warn');
      if (hemorrhagicShock) h += call('При геморрагическом шоке с продолжающимся кровотечением ФАР указывает целевой Hb 70–90 г/л. При сердечно-сосудистой патологии и в пожилом и старческом возрасте ФАР приводит отдельную цель ≥ 100 г/л. ' + bloodSource(BLOOD_SHOCK_SOURCE));
      return h;
    }
    const acs = on('fl_acs'), sepsis = on('an_sepsis'), neuro = on('fl_neuro');
    if (acs) {
      h += call('Российские КР предлагают рассмотреть трансфузию при Hb < 70 г/л и/или Ht < 25% у пациентов с ОКС и анемией при стабильной гемодинамике и без продолжающегося кровотечения. ' +
        bloodSource(['https://base.garant.ru/410995878/', 'КР РФ · ИМпST']) + ' · ' + bloodSource(['https://base.garant.ru/410589598/', 'КР РФ · ОКСбпST']));
      h += call('Для госпитализированных с подтверждённым острым инфарктом AABB (2025) условно предлагает либеральную стратегию при Hb < 100 г/л. Определённость доказательств низкая. ' +
        bloodSource(['https://pubmed.ncbi.nlm.nih.gov/40825204/', 'AABB · острый инфаркт миокарда']));
    }
    if (sepsis) {
      h += call('При сепсисе российские КР приводят ориентиры Hb ниже 70–80 г/л и Ht < 25% при циркуляторных нарушениях. Решение индивидуализируют по тканевой перфузии. ' + bloodSource(BLOOD_SEPSIS_SOURCE));
      if (ht > 0 && ht <= 100) h += res('Ht', fmt(ht, 2), '%');
      if (scvo2 > 0 && scvo2 <= 100) h += res('ScvO₂', fmt(scvo2, 2), '%');
      if (lactate > 0) h += res('Лактат', fmt(lactate, 2), 'ммоль/л');
    }
    if (neuro) h += call('В TRAIN сравнили пороги Hb < 90 и < 70 г/л при ЧМТ, аневризматическом САК и внутримозговом кровоизлиянии. При пороге 90 г/л неблагоприятный неврологический исход к 180 суткам встречался реже. ' +
      bloodSource(['https://pubmed.ncbi.nlm.nih.gov/39382241/', 'TRAIN, 2024']));
    if (!acs && !sepsis && !neuro) {
      const cardiac = on('fl_card_s'), other = on('fl_cad') || on('an_ortho');
      const reference = cardiac && other ? null : cardiac ? 75 : other ? 80 : 70;
      if (reference) {
        const comparison = hb > 0 ? (hb < reference ? 'Текущий Hb ниже выбранного ориентира' : 'Текущий Hb на уровне ориентира или выше') : '';
        h += res('Ориентир AABB при стабильной гемодинамике', '< ' + reference, 'г/л', comparison, hb > 0 && hb < reference ? 'warn' : '') +
          calcDetails('Ориентир Hb', ['Для большинства стабильных взрослых — < 70 г/л. В кардиохирургии можно выбрать < 75 г/л. В ортопедии или при предшествующей сердечно-сосудистой патологии можно выбрать < 80 г/л.'], BLOOD_AABB_SOURCE);
      } else h += call('Отмечены несколько контекстов AABB с порогами 75 и 80 г/л. Уточните применимый клинический контекст. ' + bloodSource(BLOOD_AABB_SOURCE));
    }
    if (on('an_sym')) h += call('При признаках недостаточной доставки кислорода учитывайте клиническую картину и причину нарушенной перфузии.', 'warn');
    if (on('fl_chran')) h += call('При хронической анемии учитывайте её причину, симптомы и динамику Hb.');
    return h + sec('Предоперационная оценка', allowableBloodLoss());
  }
});
