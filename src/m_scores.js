/* Шкалы: ШКГ, RASS, SOFA, SOFA-2, qSOFA, APACHE II */
const GCS_E = [[4, '4 — спонтанно'], [3, '3 — на речь'], [2, '2 — на боль'], [1, '1 — нет']];
const GCS_V = [[5, '5 — ориентирован'], [4, '4 — спутанная речь'], [3, '3 — отдельные слова'], [2, '2 — нечленораздельные звуки'], [1, '1 — нет'], ['T', 'T — интубирован (не оценить)']];
const GCS_M = [[6, '6 — выполняет команды'], [5, '5 — локализует боль'], [4, '4 — отдёргивает'], [3, '3 — патологическое сгибание'], [2, '2 — разгибание'], [1, '1 — нет']];
const RASS_LEVELS = [
  [4, 'Агрессивен', 'Поведение непосредственно угрожает окружающим.'],
  [3, 'Сильно возбуждён', 'Тянет или удаляет трубки и катетеры либо ведёт себя агрессивно.'],
  [2, 'Возбуждён', 'Частые нецеленаправленные движения или десинхронизация с ИВЛ.'],
  [1, 'Беспокоен', 'Тревожен, движения без агрессии.'],
  [0, 'Спокоен и бодрствует', 'Сохраняет бодрствование без стимуляции.'],
  [-1, 'Сонлив', 'На голос открывает глаза и удерживает зрительный контакт более 10 секунд.'],
  [-2, 'Лёгкая седация', 'На голос открывает глаза и лишь кратко удерживает зрительный контакт.'],
  [-3, 'Умеренная седация', 'Двигается в ответ на голос, без зрительного контакта.'],
  [-4, 'Глубокая седация', 'Реагирует движением только на физическую стимуляцию.'],
  [-5, 'Не пробуждается', 'Реакции на голос и физическую стимуляцию отсутствуют.']
];
const RASS_SOURCE = ['https://www.mediasphera.ru/issues/anesteziologiya-i-reanimatologiya/2023/5/1020175632023051006', 'МР ФАР «Седация пациентов в ОРИТ», 2023 · приложение 3'];
const rassText = value => value > 0 ? '+' + value : String(value).replace('-', '−');
const RASS = RASS_LEVELS.map(([value, name]) => [value, `${rassText(value)} ${name}`]);
function rassLevel(key = 'rass') {
  const score = parse(get(key));
  const level = RASS_LEVELS.find(([value]) => value === score);
  return level ? {score, name:level[1], sign:level[2]} : null;
}
function rassGoal() {
  const level = rassLevel();
  const prescribed = rassLevel('sd_target');
  const individualized = on('sd_deep') || on('sd_icp');
  const target = prescribed ? `назначенная цель ${rassText(prescribed.score)}` :
    individualized ? 'укажите индивидуальную цель' : 'ориентир ФАР −2…0';
  const reached = !level || (!prescribed && individualized) ? null :
    prescribed ? level.score === prescribed.score : level.score >= -2 && level.score <= 0;
  return {level, target, reached};
}
function rassResult() {
  const {level, target, reached} = rassGoal();
  const status = reached === null ? '' : reached ? ' · в цели' : ' · вне цели';
  return big('RASS', level ? rassText(level.score) : '—', '', level ? level.name : 'Оцените реакцию пациента') +
    res('Цель седации', target + status, '', '', reached === false ? 'warn' : reached ? 'ok' : '') +
    calcDetails('RASS', [
      'Сначала наблюдают за пациентом. Если он не бодрствует, оценивают ответ на голос, затем при его отсутствии — ответ на физическую стимуляцию.',
      level ? `${rassText(level.score)} — ${level.sign}` : '',
      'При индивидуально назначенной цели сравнение выполняется с её значением. Без индивидуальной цели и показаний к глубокой седации используется ориентир −2…0 из приложения 3 МР ФАР.'
    ], RASS_SOURCE) + det('Критерии всех уровней RASS', `<div class="scroll"><table class="tb"><thead><tr><th>Балл</th><th>Признак</th></tr></thead><tbody>${RASS_LEVELS.map(([score, name, sign]) =>
      `<tr><th scope="row">${rassText(score)}</th><td><b>${name}</b><br>${sign}</td></tr>`).join('')}</tbody></table></div>`);
}

function gcsAssessment() {
  const component = (key, options) => options.find(([value]) => value === parse(get(key)))?.[0] ?? null;
  const e = component('gE', GCS_E), m = component('gM', GCS_M);
  const v = get('gV') === 'T' ? 'T' : component('gV', GCS_V);
  const complete = [e, v, m].every(isN);
  const entered = n('gcsMan');
  const manual = !complete && Number.isInteger(entered) && entered >= 3 && entered <= 15;
  return {e, v, m, complete, manual, total: complete ? e + v + m : manual ? entered : null};
}
function gcsVal() { return gcsAssessment().total; }
const vd = k => { const m = n('sf_' + k); if (m !== null) return m; const a = (on('s_last') ? infDoses() : infDoses('max'))[k]; return a || null; };
function pairedOxygen(key, worstOfDay=false) {
  const values=hist(key);
  if (!values.length) return null;
  if (!worstOfDay) return oxygenRatioAt(key,values.at(-1).t || '');
  return values.map(x=>oxygenRatioAt(key,x.t || '')).filter(Boolean).reduce((a,b)=>a && a.value<=b.value?a:b,null);
}
function pfNow() { return pairedOxygen('pao2')?.value ?? null; }
function sfNow() { return pairedOxygen('spo2')?.value ?? null; }


reg({
  id: 'gcs', g: 'Шкалы', t: 'ШКГ и RASS', s: 'шкала комы Глазго, седация',
  sum() {
    const {total, v, manual} = gcsAssessment();
    const level = rassLevel();
    return [total != null ? 'ШКГ ' + total + (manual ? ' (вручную)' : '') : v === 'T' ? 'ШКГ · V не оценён' : '', level ? 'RASS ' + rassText(level.score) : ''].filter(Boolean).join(' · ');
  },
  view() {
    return sec('Шкала комы Глазго', grid(sel('gE', [['', '—'], ...GCS_E], { l: 'Открывание глаз' }), sel('gV', [['', '—'], ...GCS_V], { l: 'Речевой ответ' }), sel('gM', [['', '—'], ...GCS_M], { l: 'Двигательный ответ' }), num('gcsMan', { l: 'Ранее измеренная сумма ШКГ', u: 'баллов', h: '3–15, если текущая оценка неполная' }))) +
      sec('RASS — шкала возбуждения-седации Ричмонда', sel('rass', [['', '—'], ...RASS], { l: 'Уровень', w: 1 })) + `<div id="out"></div>`;
  },
  out() {
    const {e, v, m, total, complete, manual} = gcsAssessment();
    const components = `E ${e ?? '—'} · V ${v === 'T' ? 'не оценён' : v ?? '—'} · M ${m ?? '—'}`;
    let h = big('ШКГ', complete ? total : '—', complete ? 'баллов' : '', components);
    if (manual) h += big('Ранее измеренная ШКГ', total, 'баллов', 'Введено вручную');
    h += calcDetails('ШКГ', [
      'E — открывание глаз, V — речевой ответ, M — двигательный ответ.',
      complete ? `E + V + M = ${e} + ${v} + ${m} = ${total} балл.` : 'Для суммы текущей оценки нужны все три компонента.',
      v === 'T' ? 'При интубации V отмечается как «не оценён». Для текущего осмотра документируются отдельные компоненты.' : '',
      manual ? 'Связанные шкалы могут использовать ранее измеренную сумму, введённую вручную.' : ''
    ], ['https://base.garant.ru/411222865/07750df110e09cd16e18aacbe0c2307e/', 'КР «Сепсис (у взрослых)» · приложение Г.3']) +
      (v === 'T' ? '<p class="mini"><a href="https://www.glasgowcomascale.org/faq/" target="_blank" rel="noopener noreferrer">Оценка при интубации · руководство разработчиков ШКГ</a></p>' : '');
    const level = rassLevel();
    h += sec('RASS · интерпретация', rassResult() + (level ?
      call(level.score >= -3 ? 'При этом уровне можно перейти к <a href="#sc2">CAM-ICU</a>.' : 'При RASS −4 или −5 оценку CAM-ICU откладывают.') : ''));
    return h + basis([[true, 'ШКГ — входит в SOFA, ежедневный расчёт которой рекомендован', 'sepsis'], [true, 'Уровни и ориентир RASS', 'sed']]);
  }
});

const SOFA_SYSTEMS = {cns:'ЦНС',resp:'Дыхание',cv:'Кровообращение',liver:'Печень',renal:'Почки',coag:'Коагуляция'};
const SOFA2_SYSTEMS = {brain:'Мозг',resp:'Дыхание',cv:'Кровообращение',liver:'Печень',kidney:'Почки',hemo:'Гемостаз'};
const QSOFA_ITEMS = {q_rr:'ЧД ≥ 22/мин',q_sbp:'Систолическое АД ≤ 100 мм рт. ст.',q_mind:'Изменённое сознание (ШКГ < 15)'};
function binaryAssessment(key) {
  const status = String(get(key));
  return status === 'true' ? true : status === 'no' ? false : null;
}
function qsofaPoints() {
  return Object.fromEntries(Object.keys(QSOFA_ITEMS).map(key => {
    const status = binaryAssessment(key);
    return [key, status == null ? null : Number(status)];
  }));
}
const APACHE_ITEMS = {t:'Температура',map:'Среднее АД',hr:'ЧСС',rr:'ЧД',ox:'Оксигенация',ph:'pH/HCO₃',na:'Na',k:'K',cr:'Креатинин',hct:'Гематокрит',wbc:'Лейкоциты',gcs:'15 − ШКГ',age:'Возраст',chr:'Хроническая патология'};
function scoreCoverage(points, names) {
  const values = Object.keys(names).filter(k=>isN(points[k]));
  return {count:values.length,total:Object.keys(names).length,sum:C.sumPts(points)};
}
function scoreSummary(points,names) {
  const r = scoreCoverage(points,names);
  return r.count ? `${r.count < r.total ? 'частично · ' : ''}${r.sum} балл. (${r.count}/${r.total})` : 'нет данных';
}
function scoreResult(label, points, names, {inputs = {}, notes = [], source} = {}) {
  const r = scoreCoverage(points,names);
  const title = r.count === 0 ? 'Недостаточно данных' : r.count < r.total ? 'Частичная сумма' : 'Итог';
  const display = r.count ? String(r.sum) : '—';
  const scored = Object.keys(names).filter(k => isN(points[k]));
  const missing = Object.keys(names).filter(k => !isN(points[k]));
  return big(label,display,r.count ? 'балл.' : '',`${title} · заполнено ${r.count} из ${r.total}`) +
    calcDetails(label, [
      ...notes,
      ...scored.map(k => `${names[k]} · ${points[k]} балл.${inputs[k] ? ` Использовано: ${inputs[k]}.` : ''}`),
      scored.length ? `${title}: ${scored.map(k => points[k]).join(' + ')} = ${r.sum} балл.` : '',
      missing.length ? `Для полной оценки нужны данные: ${missing.map(k => names[k]).join(', ')}.` : ''
    ], source);
}
function sofaInterpretation(label, points, names) {
  const {count,total,sum} = scoreCoverage(points, names);
  if (!count) return '<p class="mini">' + label + ' · для интерпретации нужны данные по органам.</p>';
  const entries = Object.keys(names).filter(key => isN(points[key]));
  const peak = Math.max(...entries.map(key => points[key]));
  const organs = entries.filter(key => points[key] === peak).map(key => names[key]).join(', ');
  const measured = peak ? `Наибольший вклад среди оценённых систем — ${peak} из 4 баллов (${organs}).` :
    'Во всех оценённых системах по 0 баллов.';
  const totalText = count === total ? `Общая сумма ${sum} из 24. Более высокий балл отражает более выраженную органную дисфункцию.` :
    'Оценка органной дисфункции пока частичная.';
  return sec('Интерпретация · ' + label, '<p class="mini">' + totalText + ' ' + measured + '</p>');
}

const APACHE_MORTALITY = [
  [4,'0–4',4,1], [9,'5–9',8,3], [14,'10–14',15,7], [19,'15–19',25,12],
  [24,'20–24',40,30], [29,'25–29',55,35], [34,'30–34',73,73], [71,'≥ 35',85,88]
];
function apacheAdmission(window) {
  const p = P();
  const admission = window ? (p.apAdm ?? p.days[p.admit]?.f?.a_adm) : get('a_adm');
  return ['nonop','emerg','elective'].includes(admission) ? admission : null;
}
function apacheInterpretation(points, window, now = Date.now(), admission = apacheAdmission(window)) {
  const {count,total,sum} = scoreCoverage(points, APACHE_ITEMS);
  const band = window && window.end <= now && count === total && sum >= 0 ?
    APACHE_MORTALITY.find(([max]) => sum <= max) : null;
  const note = band ? `Ваш результат попадает в диапазон ${band[1]} балл.` :
    'Диапазон для пациента появится после заполнения всех пунктов и завершения первых 24 ч в ОРИТ.';
  const estimate = !band ? '' : admission === 'nonop' ?
    big('Историческая госпитальная летальность', '≈ ' + band[2] + '%', '', `${band[1]} балл. · без операции`) :
    admission ? big('Историческая госпитальная летальность', '≈ ' + band[3] + '%', '', `${band[1]} балл. · после операции`) :
    `<p class="mini">В диапазоне ${band[1]} балл. наблюдалось около ${band[2]}% без операции и ${band[3]}% после операции. Укажите тип поступления, чтобы выделить группу.</p>`;
  return sec('Интерпретация · APACHE II', estimate + '<p class="mini">' + note + ' Это данные исторических групп. Индивидуальная оценка зависит в том числе от диагноза при поступлении.</p>' +
    det('Таблица госпитальной летальности · APACHE II',
      '<table class="tb"><thead><tr><th>APACHE II</th><th>Без операции</th><th>После операции</th></tr></thead><tbody>' +
      APACHE_MORTALITY.map(row => `<tr${row === band ? ' class="cur"' : ''}><td>${row[1]}</td><td>≈ ${row[2]}%</td><td>≈ ${row[3]}%</td></tr>`).join('') +
      '</tbody></table><p class="mini"><a href="https://pubmed.ncbi.nlm.nih.gov/3928249/" target="_blank" rel="noopener noreferrer">Knaus и соавт. · исходное исследование</a> · <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10113718/#Tab2" target="_blank" rel="noopener noreferrer">Таблица 2 · историческая и современная когорты</a></p>'));
}

function sofa1Input(x) {
  return {pf:x.pf,vent:x.advResp,plt:x.plt,bili:x.bili,map:x.map,ne:x.ne,epi:x.epi,dopa:vd('dopa'),dobu:vd('dobu'),gcs:x.gcs,cr:x.cr,uo24:uo24()};
}
function sofa1Points(x = sofa2In()) {
  return C.sofa1(sofa1Input(x));
}
function sofaDetails(x, legacy, needsRrt) {
  const value = (name, n, unit = '') => isN(n) ? `${name} ${fmt(n, 3)}${unit ? ' ' + unit : ''}` : '';
  const list = (...items) => items.filter(Boolean).join(', ');
  const vaso = (name, dose) => dose > 0 ? value(name, dose, 'мкг/кг/мин') : '';
  const brain = value(n('gcsSed') != null ? 'ШКГ до седации' : 'ШКГ', x.gcs, 'балл.');
  const flow = list(value('Среднее АД', x.map, 'мм рт. ст.'), vaso('норадреналин', x.ne), vaso('адреналин', x.epi));
  const creatinine = value('креатинин', x.cr, 'мкмоль/л');
  const platelets = value('тромбоциты', x.plt, '×10⁹/л');
  const liver = value('билирубин', x.bili, 'мкмоль/л');
  const pf = value('PaO₂/FiO₂', x.pf, 'мм рт. ст.');
  return [
    {cns:brain, resp:list(pf, x.advResp && 'указана респираторная поддержка'),
      cv:list(flow, vaso('дофамин', legacy.dopa), vaso('добутамин', legacy.dobu)), liver,
      renal:list(creatinine, value('суточный диурез', legacy.uo24, 'мл')), coag:platelets},
    {brain:list(brain, x.delir && 'отмечено лечение делирия'),
      resp:list(pf || value('SpO₂/FiO₂', x.sf), x.advResp && 'указана респираторная поддержка', x.ecmoResp && 'указана ЭКМО', x.ceilResp && 'отмечено ограничение поддержки'),
      cv:list(flow, vaso('дофамин', legacy.dopa), x.otherVaso && 'указана другая вазоактивная поддержка', x.mcs && 'указана механическая поддержка', x.ceilCV && 'отмечено ограничение поддержки'), liver,
      kidney:list(creatinine, {u1:'олигурия 6–12 ч',u2:'олигурия ≥ 12 ч',u3:'выраженная олигурия или анурия'}[x.uoCat], x.rrt && 'указана ЗПТ', needsRrt && 'сработал критерий ЗПТ'), hemo:platelets}
  ];
}

reg({
  id: 'sofa', g: 'Шкалы', t: 'SOFA-2, SOFA, qSOFA', s: 'органная дисфункция',
  sum() { return 'SOFA-2 ' + scoreSummary(C.sofa2(sofa2In()), SOFA2_SYSTEMS); },
  view() {
    const auto = infDoses();
    const ph = k => auto[k] ? fmt(auto[k], 3) + ' — авто' : '';
    return sec('Дыхание', grid(num('pao2'), num('fio2', { h: '21–100 %' }), num('spo2', { h: 'если нет газов и SpO₂ < 98%' })) + `<div class="togs">${tog('s_adv', 'Респираторная поддержка', 'ИВЛ, НИВЛ, CPAP/BiPAP, высокопоточная оксигенация')}${tog('s_ecmoR', 'ЭКМО по дыхательным показаниям')}${tog('s_ceilR', 'Поддержка недоступна / ограничена решением', 'тогда тяжесть — только по индексу')}</div>`) +
      sec('Кровообращение', grid(num('map', { h: 'если не задано — из АДс/АДд' }), num('sf_ne', { l: 'Норадреналин (основание)', u: 'мкг/кг/мин', ph: ph('ne') }), num('sf_epi', { l: 'Адреналин', u: 'мкг/кг/мин', ph: ph('epi') }), num('sf_dopa', { l: 'Дофамин', u: 'мкг/кг/мин', ph: ph('dopa') }), num('sf_dobu', { l: 'Добутамин', u: 'мкг/кг/мин', ph: ph('dobu') })) +
        `<div class="togs">${tog('s_oth', 'Другой вазопрессор / инотроп', 'вазопрессин, фенилэфрин, левосимендан, милринон, добутамин…')}${tog('s_mcs', 'Механическая поддержка кровообращения', 'ВА-ЭКМО, ВАБК, LVAD, Impella')}${tog('s_ceilC', 'Вазопрессоры недоступны / ограничены решением')}</div><p class="mini">Учитываются инфузии длительностью ≥ 1 ч. Дозы норадреналина — в пересчёте на основание (2 мг тартрата моногидрата = 1 мг основания).</p>`) +
      sec('ЦНС', `<p class="mini">ШКГ берётся из раздела «ШКГ и RASS» (сейчас: <b>${gcsVal() ?? '—'}</b>). У пациента в седации — последняя ШКГ до седации.</p>` + grid(num('gcsSed', { l: 'ШКГ до седации', u: 'баллов', h: 'если пациент в седации' })) + `<div class="togs">${tog('s_del', 'Получает препараты для лечения делирия', 'SOFA-2: +1 балл даже при ШКГ 15')}</div>`) +
      sec('Печень, почки, гемостаз', grid(num('bili'), num('cr'), num('plt'), num('uo24'), num('k'), num('ph'), num('hco3')) +
        seg('kd_uo', [['u0', 'Диурез норма'], ['u1', '< 0,5 мл/кг/ч 6–12 ч'], ['u2', '< 0,5 ≥ 12 ч'], ['u3', '< 0,3 ≥ 24 ч / анурия ≥ 12 ч']], { def: 'u0', w: 1, l: 'Темп диуреза' }) +
        `<div class="togs">${tog('rrt', 'ЗПТ (в т. ч. хроническая; не для удаления токсинов)')}${tog('s_uo6', 'Диурез < 0,3 мл/кг/ч > 6 ч', 'для критерия «показания к ЗПТ» SOFA-2')}</div>`) +
      sec('Какие значения брать', `<div class="togs">${tog('s_last', 'Последние значения вместо худших за сутки', 'по умолчанию SOFA считается по худшим значениям из всех замеров суток')}</div>`) +
      sec('qSOFA', grid(...Object.entries(QSOFA_ITEMS).map(([key, label]) =>
        sel(key, [['', 'Не оценено'], ['true', 'Да'], ['no', 'Нет']], {l:label})))) +
      `<div id="out"></div>`;
  },
  out() {
    const x = sofa2In();
    const legacy = sofa1Input(x);
    const p2 = C.sofa2(x), p1 = C.sofa1(legacy);
    const [inputs1, inputs2] = sofaDetails(x, legacy, p2._meetsRRT);
    const notes = [on('s_last') ? 'Режим: последние значения выбранных суток.' : 'Режим: худшие значения из замеров выбранных суток. Отметки поддержки берутся из карты за эти сутки.'];
    let h = scoreResult('SOFA-2', p2, SOFA2_SYSTEMS, {inputs:inputs2, notes, source:['https://jamanetwork.com/journals/jama/fullarticle/2840822', 'SOFA-2 · JAMA, 2025']}) +
      sofaInterpretation('SOFA-2', p2, SOFA2_SYSTEMS) +
      scoreResult('SOFA (1996)', p1, SOFA_SYSTEMS, {inputs:inputs1, notes, source:['https://www.consultant.ru/document/cons_doc_LAW_495762/23a57d9563eee8376132b791e72808648eb13981/', 'КР «Сепсис (у взрослых)» · приложение Г.1']}) +
      sofaInterpretation('SOFA (1996)', p1, SOFA_SYSTEMS);
    const ratioKey = isN(x.pf) ? 'pao2' : 'spo2';
    const ratio = pairedOxygen(ratioKey,!on('s_last'));
    if (ratio) h += calcDetails('Оксигенация для SOFA',oxygenRatioDetails(ratioKey,ratio));
    else if (isN(n('pao2')) || isN(n('spo2'))) h += call('Для индекса нужна FiO₂ на момент замера или раньше в эти сутки. Для S/F требуется SpO₂ ≤ 97%.', 'warn');
    if (!x.pairedAcidosis && isN(x.ph) && x.ph<=7.2 && isN(x.hco3) && x.hco3<=12) h += call('pH и бикарбонат получены в разное время. Для оценки ацидоза SOFA-2 проверьте одну пробу.', 'warn');
    if (p2._meetsRRT && !x.rrt) h += call('Выполнено расчётное условие SOFA-2 (креатинин > 110 или олигурия плюс K⁺ ≥ 6 или pH ≤ 7,20 с HCO₃⁻ ≤ 12): по SOFA-2 почки — 4 балла.', 'warn');
    if (isN(x.map)) h += `<p class="mini">Среднее АД для SOFA: <b>${fmt(x.map)}</b> мм рт. ст.${on('s_last') ? '' : ' (минимальное за сутки)'} — ${vasoNow() || 'без вазопрессоров'}.</p>`;
    const pf = x.pf, sf = x.sf;
    if (pf) h += `<p class="mini">PaO₂/FiO₂${on('s_last') ? '' : ' (худшее за сутки)'} = <b>${fmt(pf)}</b> мм рт. ст. (${fmt(pf / 7.5, 1)} кПа)</p>`; else if (sf) h += `<p class="mini">SpO₂/FiO₂ = <b>${fmt(sf)}</b> (используется вместо PaO₂/FiO₂)</p>`;
    h += call(`${kr('sepsis')}При подозрении на инфекцию прирост SOFA (1996) на ≥ 2 балла от исходной оценки указывает на острую органную дисфункцию. КР рекомендуют оценивать SOFA ежедневно по худшим значениям суток.`, 'info');
    const q = qsofaPoints();
    const qCoverage = scoreCoverage(q, QSOFA_ITEMS);
    h += sec('qSOFA', scoreResult('qSOFA', q, QSOFA_ITEMS, {
      notes:['Скрининг риска органной дисфункции при подозрении на сепсис вне ОРИТ. За каждый выполненный критерий — 1 балл.'],
      source:['https://www.consultant.ru/document/cons_doc_LAW_495762/c0bbea99d9c789b55ccbfc7c7f1b55227fbdc5b5/', 'КР «Сепсис (у взрослых)» · приложение Г.2']
    }) + (qCoverage.sum >= 2 ? call('Порог скрининга достигнут (≥ 2 баллов). При наличии очага инфекции продолжите обследование на сепсис по клиническим рекомендациям.', 'warn') :
      qCoverage.count === qCoverage.total ? call('0–1 балл по qSOFA ниже порога скрининга. При клиническом подозрении на сепсис обследование продолжают.', 'info') : ''));
    return h + basis([[true, 'SOFA (1996) — диагностика сепсиса, ежедневная оценка', 'sepsis'], [true, 'Септический шок: вазопрессоры для среднего АД ≥ 65 и лактат > 2 ммоль/л при адекватной инфузии', 'sepsis'], [false, 'SOFA-2 — новая шкала 2025 г., в КР РФ пока не включена', 'Ranzani и др., JAMA 2025'], [false, 'qSOFA — скрининг вне ОРИТ', 'Seymour и др., JAMA 2016 (Сепсис-3)']]);
  }
});
function sofa2In() {
  const g = n('gcsSed') ?? gcsVal(); const W = !on('s_last');
  const wv = (k, dir) => W ? worst(k, dir) : n(k);
  const mapW = W ? (() => { const a = [...hist('map').map(x => x.v), ...dayTimes().map(t => derivedAt(t).mapc)].filter(isN); return a.length ? Math.min(...a) : mapNow(); })() : mapNow();
  const pfW = pairedOxygen('pao2',W)?.value ?? null;
  const sfW = pfW == null ? pairedOxygen('spo2',W)?.value ?? null : null;
  const pairedAcidosis = hist('ph').some(x=>isN(x.v) && x.v<=7.2 && hist('hco3').some(y=>isN(y.v) && y.v<=12 && (x.t||'')===(y.t||'') && (W || (x.v === n('ph') && y.v === n('hco3')))));
  return {
    gcs: g, delir: on('s_del'), pf: pfW, sf:sfW,pairedAcidosis, advResp: on('s_adv'), ceilResp: on('s_ceilR'), ecmoResp: on('s_ecmoR'),
    ne: vd('ne') || 0, epi: vd('epi') || 0, dopaOnly: (vd('ne') || vd('epi')) ? 0 : (vd('dopa') || 0),
    otherVaso: on('s_oth') || !!vd('dobu') || !!infDoses().other || (!!vd('dopa') && !!(vd('ne') || vd('epi'))), mcs: on('s_mcs'), ceilCV: on('s_ceilC'), map: mapW,
    bili: wv('bili', 'max'), cr: wv('cr', 'max'), uoCat: uoCatNow(), uo03_6h: on('s_uo6') || (uoAuto() && uoAuto().n03 >= 6), rrt: on('rrt'), k: wv('k', 'max'), ph: wv('ph', 'min'), hco3: wv('hco3', 'min'), plt: wv('plt', 'min')
  };
}

reg({
  id: 'apache', g: 'Шкалы', t: 'APACHE II', s: 'худшие значения первых 24 ч',
  sum() { return 'APACHE II ' + scoreSummary(ap2VisiblePoints(),APACHE_ITEMS) + (apacheWindow() ? ' · первые 24 ч' : ' · выбранные сутки, ориентир'); },
  view() {
    const window = apacheWindow();
    const label = window ? `Окно оценки: ${apacheDateTime(window.start)} → ${apacheDateTime(window.end)}.` :
      'Время поступления не указано. Показана ориентировочная оценка по выбранным суткам.';
    return '<p class="lead">'+label+'</p>' + sec('Поступление в ОРИТ',grid(txt('admit'),txt('admitTime')) +
      (window ? '<p class="mini">В расчёт входят замеры с указанным временем внутри окна. Для ввода с датой и временем откройте «Новый замер».</p>' : tog('a_last','Последние значения выбранных суток'))) +
      sec('Физиология', grid(num('t', { l: 'Температура (ректальная)' }), num('map'), num('hr'), num('rr'), num('fio2'), num('pao2'), num('paco2'), num('ph'), num('hco3', { h: 'если нет газов артерии' }), num('na'), num('k'), num('cr'), num('hct'), num('wbc'))) +
      sec('Прочее', (window ? grid(num('apGcs24',{l:'Наименьшая ШКГ в первые 24 ч',u:'балл.'})) : `<p class="mini">ШКГ: <b>${gcsVal() ?? '—'}</b> (раздел «ШКГ и RASS»)</p>`) + `<div class="togs">${tog(window ? 'apChronicReviewed' : 'a_chrReviewed', 'Критерии хронической патологии до поступления проверены')}${tog(window ? 'apArf' : 'a_arf', 'Острая почечная недостаточность', 'баллы за креатинин удваиваются')}${tog(window ? 'apChronic' : 'a_chr', 'Тяжёлая хроническая органная недостаточность или иммунодефицит', 'цирроз с порт. гипертензией, NYHA IV, тяжёлая ХОБЛ, диализ, иммуносупрессия')}</div>` +
        seg(window ? 'apAdm' : 'a_adm', [['', 'Не указан'], ['nonop', 'Нехирургический'], ['emerg', 'После экстренной операции'], ['elective', 'После плановой операции']], {l:'Тип поступления', def:apacheAdmission(window) ?? '', w:1})) + `<div id="out"></div>`;
  },
  out() {
    const p = ap2VisiblePoints();
    const window = apacheWindow();
    const physiology = Object.keys(APACHE_ITEMS).filter(k => k !== 'age' && k !== 'chr' && isN(p[k]));
    const inputs = Object.fromEntries(Object.entries(p._measurements || {}).map(([key,{stamp,label,value}]) =>
      [key, `${label} ${fmt(value,3)}, ${apacheDateTime(stamp)}`]));
    if (isN(p.age)) inputs.age = `${P().age} лет`;
    if (isN(p.gcs)) inputs.gcs = `15 − ${window ? P().apGcs24 : gcsVal()}`;
    const notes = [
      window ? `Первые 24 ч в ОРИТ: ${apacheDateTime(window.start)} — ${apacheDateTime(window.end)}. Для каждого физиологического параметра взят замер с наибольшим баллом.` :
        `Время поступления не указано. Ориентировочная оценка по выбранным суткам, режим: ${on('a_last') ? 'последние значения' : 'значения с наибольшим баллом'}.`,
      physiology.length ? `Физиология: ${physiology.reduce((sum,k) => sum + p[k], 0)} балл. по ${physiology.length} из 12 параметров. Возраст и хроническая патология учитываются отдельно.` : '',
      !isN(p.chr) ? 'Проверьте хроническую патологию и укажите тип поступления, если она есть.' : '',
      !isN(p.ox) ? 'Для оценки оксигенации нужны PaO₂ и FiO₂. При FiO₂ ≥ 50% также нужен PaCO₂ для расчёта A–aDO₂.' : ''
    ];
    let h = scoreResult('APACHE II', p, APACHE_ITEMS, {inputs, notes, source:['https://pubmed.ncbi.nlm.nih.gov/3928249/', 'APACHE II · Knaus и соавт.']});
    h += apacheInterpretation(p, window);
    if (p._measurements) h += calcDetails('Замеры APACHE II',Object.entries(p._measurements).map(([key,{stamp,label,value}])=>
      APACHE_ITEMS[key]+' · '+label+' '+fmt(value,3)+' · '+apacheDateTime(stamp)+' · '+p[key]+' балл.'));
    h += '<p class="mini"><a href="https://www.merckmanuals.com/professional/multimedia/table/acute-physiologic-assessment-and-chronic-health-evaluation-apache-ii-scoring-system" target="_blank" rel="noopener noreferrer">Таблица APACHE II по Knaus и соавт.</a></p>';
    if (isN(p.cr)) {
      const value = p._measurements?.cr?.value ?? (!window && on('a_last') ? n('cr') : null);
      const doubled = window ? (P().apArf ?? P().days[P().admit]?.f?.a_arf) : on('a_arf');
      h += calcDetails('Креатинин · APACHE II', [
        isN(value) ? `${value} мкмоль/л / 88,4 ≈ ${fmt(value/88.4,4)} мг/дл. Для баллов используется неокруглённое значение.` : 'Выбран наибольший балл за сутки.',
        'В мг/дл — менее 0,6 даёт 2 балла, от 0,6 до < 1,5 даёт 0, от 1,5 до < 2 даёт 2, от 2 до < 3,5 даёт 3, от 3,5 даёт 4.',
        doubled ? `Острая почечная недостаточность отмечена. ${p.cr/2} × 2 = ${p.cr} балл.` : `Острая почечная недостаточность не отмечена. Без удвоения — ${p.cr} балл.`
      ], ['https://www.msdmanuals.com/professional/multimedia/table/acute-physiologic-assessment-and-chronic-health-evaluation-apache-ii-scoring-system','APACHE II · таблица MSD, пункт 9']);
    }
    if (isN(p._aa)) h += `<p class="mini">A–aDO₂ = ${fmt(p._aa)} мм рт. ст. (FiO₂ ≥ 50% — оценивается градиент)</p>`;
    const ar = apChrAuto(); if (ar.length) h += `<p class="mini">Из карты — ${ar.join(', ')}. Подтвердите критерии до поступления вручную. Эти отметки сами по себе не прибавляют баллы.</p>`;

    return h + basis([[false, 'APACHE II · расчёт по исходной методике', 'Knaus и др., Crit Care Med 1985']]);
  }
});
function ap2In() {
  const p = P();
  return { t: n('t'), map: mapNow(), hr: n('hr'), rr: n('rr'), fio2: fio2f(), pao2: n('pao2'), paco2: n('paco2'), ph: n('ph'), hco3: n('hco3'), na: n('na'), k: n('k'), cr: n('cr'), arf: on('a_arf'), hct: n('hct'), wbc: n('wbc'), gcs: gcsVal(), age: p.age, chronic: on('a_chr'), adm: get('a_adm') || 'nonop' };
}

function apChrAuto() { const r = []; if (fl('liver') && fl('portal')) r.push('цирроз с портальной гипертензией'); if (fl('nyha4')) r.push('ХСН IV ФК'); if (fl('copd_sev')) r.push('тяжёлая ХОБЛ'); if (fl('dial')) r.push('диализ'); if (fl('immuno') || fl('chemo')) r.push('иммуносупрессия или противоопухолевая терапия'); if (fl('hiv')) r.push('ВИЧ-инфекция'); return r; }

const apacheDateTime = stamp => new Date(stamp).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'});
function apacheWindow() {
  const {admit,admitTime} = P();
  const start = admitTime && Date.parse(admit+'T'+admitTime);
  return Number.isFinite(start) ? {start,end:start+24*3600000} : null;
}
function icuWindowMeasurements(key, window) {
  return Object.entries(P().days).flatMap(([day,d]) => hist(key,d).filter(x=>x.t).map(x=>({
    stamp:Date.parse(day+'T'+x.t),value:x.v
  }))).filter(x=>x.stamp>=window.start && x.stamp<window.end && isN(x.value)).sort((a,b)=>a.stamp-b.stamp);
}
function apacheWindowPoints(window) {
  const p = P();
  const admission = p.days[p.admit] || {f:{}};
  const chronic = !!(p.apChronic ?? admission.f.a_chr);
  const gcs = p.apGcs24 >= 3 && p.apGcs24 <= 15 && Number.isInteger(p.apGcs24) ? p.apGcs24 : null;
  const arf = !!(p.apArf ?? admission.f.a_arf);
  const adm = apacheAdmission(window);
  const points = C.ap2({age:p.age,gcs,chronic,adm:adm || 'nonop'});
  const measurements = {};
  const taken = key => icuWindowMeasurements(key, window);
  const include = (key, input, entry, label) => {
    const scored = C.ap2(input);
    if (!isN(scored[key]) || (isN(points[key]) && scored[key]<=points[key])) return;
    points[key]=scored[key];
    measurements[key]={...entry,label};
    if (key==='ox') points._aa = scored._aa;
  };
  for (const key of ['t','map','hr','rr','na','k','cr','hct','wbc']) {
    for (const entry of taken(key)) include(key,{[key]:entry.value,arf},entry,lab(key));
  }
  const dbp = new Map(taken('dbp').map(x=>[x.stamp,x.value]));
  const explicitMaps = new Set(taken('map').map(x=>x.stamp));
  for (const entry of taken('sbp')) {
    if (explicitMaps.has(entry.stamp) || !dbp.has(entry.stamp)) continue;
    const value = C.mapCalc(entry.value,dbp.get(entry.stamp));
    include('map',{map:value},{stamp:entry.stamp,value},'Среднее АД по АДс/АДд');
  }
  const acidKey = taken('ph').length ? 'ph' : 'hco3';
  for (const entry of taken(acidKey)) include('ph',{[acidKey]:entry.value},entry,lab(acidKey));
  const oxygen = taken('fio2'), co2 = new Map(taken('paco2').map(x=>[x.stamp,x.value]));
  for (const entry of taken('pao2')) {
    const fraction = fio2f(oxygen.findLast(x=>x.stamp<=entry.stamp)?.value ?? null);
    const paco2 = co2.get(entry.stamp);
    if (fraction === null || (fraction >= 0.5 && !isN(paco2))) continue;
    include('ox',{fio2:fraction,pao2:entry.value,paco2},entry,'PaO₂ при FiO₂ '+fmt(fraction*100,2)+'%');
  }
  points._measurements = measurements;
  if (chronic ? adm == null : !(p.apChronicReviewed ?? admission.f.a_chrReviewed)) delete points.chr;
  return points;
}

// APACHE II по худшим значениям суток: для каждого параметра — максимальный балл среди всех замеров
function ap2Pts() {
  const window = apacheWindow();
  if (window) return apacheWindowPoints(window);
  const pts = C.ap2(ap2In()); if (on('a_last')) return pts;
  const mx = (pk, vals, mk) => { for (const v of vals) { if (!isN(v)) continue; const p = C.ap2(mk(v))[pk]; if (isN(p) && (!isN(pts[pk]) || p > pts[pk])) pts[pk] = p; } };
  const hv = k => hist(k).map(x => x.v);
  mx('t', hv('t'), v => ({ t: v })); mx('hr', hv('hr'), v => ({ hr: v })); mx('rr', hv('rr'), v => ({ rr: v }));
  mx('map', [...hv('map'), ...dayTimes().map(t => derivedAt(t).mapc)], v => ({ map: v }));
  mx('na', hv('na'), v => ({ na: v })); mx('k', hv('k'), v => ({ k: v })); mx('cr', hv('cr'), v => ({ cr: v, arf: on('a_arf') }));
  mx('hct', hv('hct'), v => ({ hct: v })); mx('wbc', hv('wbc'), v => ({ wbc: v }));
  if (hist('ph').length) mx('ph', hv('ph'), v => ({ ph: v })); else mx('ph', hv('hco3'), v => ({ hco3: v }));
  for (const t of dayTimes()) { if (!hist('pao2').some(x => (x.t || '') === t)) continue; const g = k => { const x = valAt(k, t); return x ? x.v : null; }; const f = g('fio2'); const o = C.ap2({ fio2: fio2f(f), pao2: g('pao2'), paco2: g('paco2') }); if (isN(o.ox) && (!isN(pts.ox) || o.ox > pts.ox)) { pts.ox = o.ox; pts._aa = o._aa; } }
  return pts;
}

function ap2VisiblePoints() {
  const points = ap2Pts();
  if (!apacheWindow()) {
    const chronic = on('a_chr');
    if (chronic ? apacheAdmission(null) == null : !on('a_chrReviewed')) delete points.chr;
  }
  return points;
}
