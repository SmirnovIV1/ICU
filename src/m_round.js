/* Ежедневный обход: чек-лист ABCDEF + профилактика, катетеры, питание, пролежни (Ватерлоу) */

const BPS = [
  ['Выражение лица', [[1, 'расслаблено'], [2, 'частично напряжено (нахмурены брови)'], [3, 'полностью напряжено (зажмурены глаза)'], [4, 'гримаса']]],
  ['Верхние конечности', [[1, 'нет движений'], [2, 'частично согнуты'], [3, 'полностью согнуты, пальцы сжаты'], [4, 'постоянно приведены']]],
  ['Синхронность с ИВЛ', [[1, 'переносит'], [2, 'кашляет, но большую часть времени переносит'], [3, 'борется с респиратором'], [4, 'вентиляция невозможна']]],
];
const BPS_NI = ['Вокализация', [[1, 'нет звуков боли'], [2, 'стоны редкие (≤ 3/мин) и короткие (≤ 3 с)'], [3, 'стоны частые (> 3/мин) или долгие (> 3 с)'], [4, 'вой, жалобы («ой», «больно»), задержка дыхания']]];
const CPOT = [
  ['Выражение лица', [[0, 'расслаблено, нейтрально'], [1, 'напряжено: нахмурены брови, сжаты веки'], [2, 'гримаса, веки плотно сжаты']]],
  ['Движения тела', [[0, 'нет движений или обычное положение'], [1, 'защитные: медленные, осторожные, касается больного места'], [2, 'беспокойство: тянет трубку, пытается сесть, не выполняет команды']]],
  ['Мышечное напряжение (пассивное сгибание рук)', [[0, 'нет сопротивления'], [1, 'напряжение, ригидность'], [2, 'сильное напряжение, не разогнуть']]],
  ['Синхронность с ИВЛ', [[0, 'переносит, тревоги не срабатывают'], [1, 'кашляет, тревоги срабатывают и прекращаются'], [2, 'борется с респиратором']]],
];
const CPOT_NI = ['Вокализация (без трубки)', [[0, 'говорит обычным тоном или молчит'], [1, 'вздыхает, стонет'], [2, 'кричит, рыдает']]];
const IMS = ['Лежит в постели, только пассивная активность', 'Упражнения или активные движения в постели',
  'Пассивно пересажен в кресло', 'Сидит на краю кровати', 'Стоит',
  'Активно пересаживается с кровати в кресло', 'Шагает на месте у кровати',
  'Ходит с помощью двух или более человек', 'Ходит с помощью одного человека',
  'Ходит самостоятельно со вспомогательным средством', 'Ходит самостоятельно без вспомогательных средств'];
const PAIN_REFERENCES = {
  nrs:['https://pubmed.ncbi.nlm.nih.gov/16625136/', 'Chanques и соавт. · применение ЦРШ и BPS в ОРИТ'],
  bps:['https://pubmed.ncbi.nlm.nih.gov/16625136/', 'Chanques и соавт. · применение ЦРШ и BPS в ОРИТ'],
  cpot:['https://sudact.ru/law/klinicheskie-rekomendatsii-ostraia-ishemiia-konechnostei-odobreny-minzdravom/prilozhenie-g1-gn/prilozhenie-g3/', 'КР РФ «Острая ишемия конечностей» · приложение Г3 (CPOT)']
};
const WL_FIELDS = [
  ['wl_build','Телосложение',[[0,'Среднее'],[1,'Выше среднего'],[2,'Ожирение'],[3,'Ниже среднего']]],
  ['wl_c','Недержание',[[0,'Полный контроль или катетер'],[1,'Эпизодическое недержание'],[2,'Катетер и недержание кала'],[3,'Недержание мочи и кала']]],
  ['wl_m','Подвижность',[[0,'Полная'],[1,'Беспокойный'],[2,'Апатичный'],[3,'Ограниченная'],[4,'Инертный'],[5,'Неподвижность']]],
  ['wl_a','Аппетит / питание',[[0,'Обычный'],[1,'Плохой'],[2,'Зондовое питание / только жидкости'],[3,'Отказ от пищи']]],
  ['wl_n','Неврологические расстройства',[[0,'Отсутствуют'],[4,'Диабетическая невропатия или другой дефицит — 4'],[5,'Дефицит — 5'],[6,'Дефицит — 6']]]
];
const WL_FACTORS = [
  ['Кожа',[['wl_s1',1,'Тонкая кожа'],['wl_s2',1,'Сухая кожа'],['wl_s3',1,'Отёчная кожа'],
    ['wl_s4',1,'Липкая кожа / холодный пот'],['wl_s5',2,'Изменение цвета кожи'],['wl_s6',3,'Повреждённая или болезненная кожа']]],
  ['Особые факторы риска',[['wl_t1',8,'Нарушение питания кожи (например, терминальная кахексия)'],
    ['wl_t2',5,'Сердечная недостаточность'],['wl_t3',5,'Болезни периферических сосудов'],['wl_t4',2,'Анемия'],['wl_t5',1,'Курение']]],
  ['Операция / травма',[['wl_o1',5,'Ортопедическая операция ниже пояса или на позвоночнике'],
    ['wl_o2',5,'Оперативное вмешательство более 2 часов']]],
  ['Лекарственная терапия',[['wl_d',4,'Цитостатики, высокие дозы стероидов или противовоспалительные препараты']]]
];
function isMV() {
  if ((P().lines || []).some(l => !l.out && (l.ty === 'ett' || l.ty === 'trach'))) return true;
  const m = get('v_mode') || sTry(() => { const L = vjSorted().filter(e => e.d === P().day); const l = L[L.length - 1]; return l && l.mode; }) || '';
  return !!m && !/НИВЛ|Высоко|кислород/i.test(m);
}
function painModel() {
  const ventilated = isMV();
  const saved = get('rd_pm');
  const mode = ['nrs','bps','cpot'].includes(saved) ? saved : ventilated ? 'bps' : 'nrs';
  if (mode === 'nrs') return {mode,label:'ЦРШ',max:10,threshold:4,
    domains:[['rd_nrs','Самооценка боли',null]], rule:'0 — пациент сообщает об отсутствии боли. 10 — наибольшая вообразимая боль. При 4–10 баллах повторно оцените боль и адекватность обезболивания.'};
  const bps = mode === 'bps', base = bps ? BPS : CPOT;
  const scale = ventilated ? base : [...base.slice(0,-1), bps ? BPS_NI : CPOT_NI];
  return {mode,label:bps ? (ventilated ? 'BPS' : 'BPS-NI') : 'CPOT',max:bps ? 12 : 8,threshold:bps ? 6 : 3,
    domains:scale.map(([label,choices], i) => ['rd_' + (bps ? 'b' : 'c') + (i + 1),label,choices]),
    rule:bps ? 'Сумма трёх наблюдаемых признаков от 3 до 12. При результате выше 5 проверьте возможную боль.' :
      'Сумма четырёх наблюдаемых признаков от 0 до 8. При результате выше 2 проверьте возможную боль.'};
}
function painRes(model = painModel()) {
  const points = {}, labels = {}, inputs = {};
  for (const [key,label,options] of model.domains) {
    labels[key] = label;
    const value = model.mode === 'nrs' ? n(key) : parse(get(key));
    const choice = options?.find(([score]) => score === value);
    points[key] = (options ? !!choice : Number.isInteger(value) && value >= 0 && value <= 10) ? value : null;
    if (choice) inputs[key] = choice[1];
  }
  const cover = scoreCoverage(points,labels);
  const v = cover.count === cover.total ? cover.sum : null;
  const bad = v != null && v >= model.threshold;
  const meaning = v == null ? 'оценка не завершена' : bad ? (model.mode === 'nrs' ? 'оцените адекватность обезболивания' : 'поведенческие признаки возможной боли') :
    model.mode === 'nrs' ? (v === 0 ? 'пациент сообщает об отсутствии боли' : 'боль отмечена, балл ниже порога 4') : 'балл ниже порога для этой шкалы';
  return {model, points, labels, inputs, v, bad, meaning, t:v == null ? '' : `${model.label} ${v}/${model.max}`};
}
function waterlow() {
  const p = P(), bmi = bmiNow(), points = {}, labels = {}, inputs = {};
  for (const [key,label,options] of WL_FIELDS) {
    labels[key] = label;
    const choice = options.find(([value]) => value === parse(get(key)));
    points[key] = choice?.[0] ?? null;
    if (choice) inputs[key] = choice[1];
  }
  if (isN(bmi) && isN(points.wl_build)) inputs.wl_build += `, ИМТ в карте ${fmt(bmi,1)} кг/м²`;
  labels.sex = 'Пол'; labels.age = 'Возраст';
  points.sex = p.sex === 'f' ? 2 : p.sex === 'm' ? 1 : null;
  points.age = Number.isInteger(p.age) && p.age >= 18 ? (p.age < 50 ? 1 : p.age < 65 ? 2 : p.age < 75 ? 3 : p.age <= 81 ? 4 : 5) : null;
  if (points.sex != null) inputs.sex = p.sex === 'f' ? 'женский' : 'мужской';
  if (points.age != null) inputs.age = `${p.age} лет`;
  let knownExtra = 0;
  const reviewed = on('wl_review');
  for (const [index,[label,items]] of WL_FACTORS.entries()) {
    const key = 'f' + index;
    const selected = items.filter(([id]) => on(id) || (id === 'wl_t2' && fl('chf')));
    const score = selected.reduce((sum,[,value]) => sum + value,0);
    knownExtra += score;
    labels[key] = label;
    points[key] = reviewed ? score : null;
    if (selected.length) inputs[key] = selected.map(([,value,name])=>`${name} (+${value})`).join(', ');
  }
  const coverage = scoreCoverage(points,labels);
  const score = coverage.sum + (reviewed ? 0 : knownExtra);
  const complete = coverage.count === coverage.total;
  const category = score >= 20 ? 'очень высокий риск' : score >= 15 ? 'высокий риск' : score >= 10 ? 'есть риск' : 'ниже порога 10 баллов';
  return {score, category, complete, points, labels, inputs, knownExtra, reviewed};
}
function mobilityLevel() {
  const score = parse(get('rd_ims'));
  return Number.isInteger(score) && score >= 0 && score < IMS.length ? {score, label:IMS[score]} : null;
}
const absDay = m => m.start ? dDiff(m.start, P().day) + 1 : null;

// список пунктов обхода: [группа, название, статус ok|warn|bad|todo|na, подробно, ссылка]
function roundItems() {
  const I = []; const add = (g, t, st, d, a, id, k) => I.push({ g, t, st, d, a, id, k });
  const mv = isMV(); const pr = painRes();
  const {level, target, reached} = rassGoal();
  add('A', 'Боль оценена', isN(pr.v) ? (pr.bad ? 'bad' : 'ok') : 'todo', isN(pr.v) ? `${pr.t} · ${pr.meaning}` : 'оцените по ЦРШ, BPS или CPOT', '');
  const sedOn = isN(n('sd_rate'));
  add('B', 'Седация: RASS', reached === null ? 'todo' : reached ? 'ok' : 'warn',
    level ? `RASS ${rassText(level.score)} · ${target}` : 'введите RASS', 'sed');
  if (sedOn || mv) {
    const icp = n('icp'), hi = isN(icp) && icp > 20;
    const blocked = hi || on('sd_icp') || on('rd_satno');
    const done = on('rd_sat');
    const note = hi ? `не проводится при ВЧД ${fmt(icp)} мм рт. ст.` :
      blocked ? 'не проводится по отмеченным клиническим условиям' : done ? 'проведено' :
      on('sd_deep') ? 'проверьте показания к глубокой седации перед пробой' : 'отметьте, когда проведено';
    add('B', 'Ежедневное прерывание седации', blocked ? 'na' : done ? 'ok' : 'todo', note, 'sed', null, blocked ? null : 'rd_sat');
  }
  if (mv) { const ready = sTry(() => weaningAssessment().ready, false); const sbt = get('rd_sbt'); add('B', 'Тест спонтанного дыхания', sbt === 'ok' ? 'ok' : sbt === 'fail' ? 'warn' : sbt === 'no' ? 'na' : ready ? 'todo' : 'na', sbt === 'ok' ? 'пройден' : sbt === 'fail' ? 'не пройден — найти причину, повторить завтра' : sbt === 'no' ? 'не показан сегодня' : ready ? 'критерии готовности выполнены — проведите тест' : 'критерии готовности пока не выполнены', 'mv'); }
  const cam = camRes(); add('C', 'Делирий (CAM-ICU)', cam === 'pos' ? 'bad' : cam === 'neg' ? 'ok' : cam === 'coma' ? 'na' : 'todo', cam === 'pos' ? 'положительный скрининг: оценить пациента и возможные причины' : cam === 'neg' ? 'отрицательный скрининг' : cam === 'coma' ? 'RASS −4/−5 — оценка невозможна' : 'оцените в «Других шкалах» — результат подтянется сюда', 'sc2');
  const ims = mobilityLevel();
  add('E', 'Мобилизация', ims ? 'ok' : 'todo', ims ? `IMS ${ims.score}/10 · ${ims.label}` : 'отметьте достигнутый уровень по шкале IMS', '');
  add('E', 'Сон', on('rd_sleep') ? 'ok' : 'todo', on('rd_sleep') ? 'ночной покой обеспечен' : 'приглушить свет и шум, без ночных процедур', '', null, 'rd_sleep');
  add('F', 'Родственники информированы', on('rd_fam') ? 'ok' : 'todo', on('rd_fam') ? 'да' : 'состояние, план, вопросы семьи', '', null, 'rd_fam');
  if (mv) add('B', 'Головной конец 30–45°', on('rd_hob') ? 'ok' : 'todo', on('rd_hob') ? 'да' : 'профилактика ИВЛ-ассоциированной пневмонии', '', null, 'rd_hob');
  const ac = sTry(() => medsActive('ac'), []); add('П', 'Профилактика ВТЭО', ac.length ? 'ok' : on('rd_vtem') ? 'ok' : on('rd_vteno') ? 'na' : 'warn', ac.length ? ac.map(m => m.name).join(', ') : on('rd_vtem') ? 'механическая' : on('rd_vteno') ? 'не показана / противопоказана' : 'не назначена — проверьте показания', 'vte');
  const sup = sTry(() => supEval(), {}); const ppi = sTry(() => medsActive('ppi'), []);
  add('П', 'Профилактика стресс-язв', sup.ind ? (ppi.length ? 'ok' : 'warn') : (ppi.length || sup.review ? 'warn' : 'todo'), sup.ind ? (ppi.length ? ppi.map(m => m.name).join(', ') : 'показана, но не назначена') : sup.review ? 'уточнить факторы риска' : ppi.length ? 'проверить показания к ИПП' : 'критерии не выявлены', 'sup');
  const w = waterlow();
  add('П', 'Риск пролежней (Ватерлоу)', !w.complete ? (w.score >= 10 ? 'warn' : 'todo') : w.score >= 15 ? 'bad' : w.score >= 10 ? 'warn' : 'ok',
    w.complete ? `${w.score} балл. · ${w.category}` : w.score >= 10 ?
      `Частичная сумма ${w.score} балл. уже достигла порога риска. Завершите оценку.` : 'Оценка не завершена', '');
  for (const l of (P().lines || []).filter(l => !l.out)) { const T = LINES[l.ty] || {}; const d = l.dt ? dDiff(l.dt, today()) + 1 : null; const lw = lineWarn(l); add('К', `${T.t || 'Устройство'}${l.site ? ' (' + l.site + ')' : ''}`, l.chk >= today() ? (lw.length ? 'warn' : 'ok') : 'todo', `${isN(d) ? d + '-е сут' : ''}${l.chk >= today() ? ' · проверен, нужен' : ' · нужен ли ещё?'}${lw.filter(x => !/Сегодня не проверен/.test(x)).length ? ' · ' + lw.filter(x => !/Сегодня не проверен/.test(x)).join(' ') : ''}`, 'lines', l.id); }
  const g = sTry(() => nutrGot()), nc = sTry(() => nutrCalc()); if (g && nc) { const pc = g.kcal / nc.goal * 100; add('Н', 'Питание', g.kcal ? (pc >= 70 ? 'ok' : 'warn') : 'todo', g.kcal ? `${fmt(g.kcal)} ккал (${fmt(pc)}% цели), белок ${fmt(g.prot)} г` : 'за сутки не внесено', 'nutr'); }
  const gl = n('glu'); add('Н', 'Глюкоза', isN(gl) ? (gl >= 10 ? 'warn' : gl < 4 ? 'bad' : 'ok') : 'todo', isN(gl) ? `${fmt(gl, 1)} ммоль/л${gl >= 10 ? ' — ≥ 10: инсулин' : gl < 4 ? ' — гипогликемия' : ''}` : 'нет замера', 'gluc');
  const bw = get('rd_bwl'); add('Н', 'Стул', bw === 'y' ? 'ok' : bw === 'n3' ? 'warn' : 'todo', bw === 'y' ? 'был за сутки' : bw === 'n3' ? 'нет ≥ 3 сут — слабительные, исключить парез' : 'не отмечено', '');
  const ab = sTry(() => medsActive('abx'), []); if (ab.length) add('И', 'Антибиотики пересмотрены', on('rd_abx') ? 'ok' : 'todo', ab.map(m => `${m.name}${absDay(m) ? ' — ' + absDay(m) + '-е сут' : ''}`).join(', ') + (on('rd_abx') ? ' · пересмотрено' : ' · деэскалация, длительность, посевы'), 'abx_cult', null, 'rd_abx');
  return I;
}

reg({
  id: 'round', g: 'Пациент', t: 'Обход: чек-лист', s: 'боль, седация, делирий, SBT, мобилизация, профилактика, катетеры',
  sum() { const I = roundItems().filter(x => x.st !== 'na'); const dn = I.filter(x => x.st !== 'todo').length; return dn ? `${dn} из ${I.length}` : ''; },
  view() {
    const mv = isMV(), model = painModel();
    const pain = seg('rd_pm', [['nrs', 'Самооценка · ЦРШ 0–10'], ['bps', 'BPS / BPS-NI'], ['cpot', 'CPOT']], {def:model.mode,w:1}) +
      grid(...model.domains.map(([key,label,choices]) => choices ? sel(key,[['','Не оценено'], ...choices.map(([value,name])=>[value,`${value} — ${name}`])],{l:label,w:1}) :
        num(key,{l:label,u:'0–10'})));
    const icp = n('icp');
    return sec('A — боль', pain + '<p class="mini">Если пациент может сообщить о боли, используйте его самооценку. BPS и CPOT применяют, когда самооценка недоступна.</p>') +
      sec('B — седация и дыхание', grid(sel('rass', [['', '—'], ...RASS], { l: 'RASS сейчас', w: 1 })) + `<div class="togs">${tog('rd_satno', 'Прерывание не проводится', isN(icp) && icp > 20 ? `ВЧД ${fmt(icp)} — прерывать не рекомендуется` : 'внутричерепная гипертензия, постгипоксическая энцефалопатия')}</div>` +
        (mv ? seg('rd_sbt', [['', 'Тест SBT —'], ['ok', 'пройден'], ['fail', 'не пройден'], ['no', 'не показан']], { l: 'Тест спонтанного дыхания', w: 1 }) : '')) +
      sec('E — мобилизация', grid(sel('rd_ims', [['', '—'], ...IMS.map((label,score)=>[score,`${score} — ${label}`])], { l: 'Уровень мобилизации (ICU Mobility Scale)', w: 1 }))) +
      sec('Профилактика ВТЭО', sTry(() => medsActive('ac'), []).length ? `<p class="mini">Лекарственная профилактика есть в <a href="#meds">«Назначениях»</a>.</p>` : `<div class="togs">${tog('rd_vtem', 'Механическая профилактика ВТЭО')}${tog('rd_vteno', 'Профилактика ВТЭО не показана / противопоказана')}</div><p class="mini">Лекарственная профилактика ВТЭО и стресс-язв берётся из <a href="#meds">«Назначений»</a>.</p>`) +
      sec('Пролежни — шкала Ватерлоу', '<p class="mini">Возраст и пол берутся из карты. Телосложение, аппетит и неврологический дефицит оцениваются при осмотре.</p>' +
        grid(...WL_FIELDS.map(([key,label,options])=>sel(key,[['','Не оценено'], ...options.map(([value,name])=>[value,`${name} (+${value})`])],{l:label,w:1}))) +
        det('Кожа и особые факторы риска', WL_FACTORS.map(([label,items])=>`<h4>${label}</h4><div class="togs">${items.map(([id,value,name])=>tog(id,`${name} (+${value})`,id === 'wl_t2' && fl('chf') ? 'отмечена в карте' : '')).join('')}</div>`).join('')) +
        tog('wl_review','Кожа и дополнительные факторы проверены')) +
      sec('Кишечник', seg('rd_bwl', [['', '—'], ['y', 'Стул был за сутки'], ['n3', 'Нет ≥ 3 сут']], { l: 'Стул', w: 1 })) +
      `<div id="out"></div>`;
  },
  out() {
    const I = roundItems(); const act = I.filter(x => x.st !== 'na'); const dn = act.filter(x => x.st !== 'todo').length;
    const pr = act.filter(x => x.st === 'bad' || x.st === 'warn');
    const ic = { ok: '✓', warn: '!', bad: '!', todo: '○', na: '—' };
    const GN = { A: 'Боль', B: 'Седация и дыхание', C: 'Делирий', E: 'Мобилизация и сон', F: 'Семья', П: 'Профилактика', К: 'Катетеры и устройства', Н: 'Питание и метаболизм', И: 'Инфекция' };
    let h = `<div class="bigs">${big('Обход', `${dn} из ${act.length}`, 'пунктов', `${pr.length ? 'требуют внимания: ' + pr.length : 'проблем не найдено'} · сутки ${dRu(P().day)}`, dn === act.length && !pr.length ? 'ok' : pr.some(x => x.st === 'bad') ? 'bad' : '')}</div>`;
    const grp = [...new Set(I.map(x => x.g))];
    h += grp.map(g => sec(GN[g] || g, `<div class="rnd">${I.filter(x => x.g === g).map(x => `<div class="ri ${x.st}"><span class="rc" aria-hidden="true">${ic[x.st]}</span><span class="rt"><b>${esc(x.t)}</b><small>${x.d}</small></span>${x.k ? `<label class="tog rsw" aria-label="${esc(x.t)}"><input type="checkbox" data-k="${x.k}" data-t="b" ${on(x.k) ? 'checked' : ''}><span class="tg"></span></label>` : x.a === 'lines' && x.st === 'todo' ? `<button type="button" class="chip" data-a="rdLine" data-id="${x.id || ''}">нужен, проверен</button>` : x.a ? `<a class="chip" href="#${x.a}" aria-label="Открыть: ${esc(x.t)}">›</a>` : ''}</div>`).join('')}</div>`)).join('');
    const pain = painRes();
    h += sec('Интерпретация боли', scoreResult(pain.model.label,pain.points,pain.labels,
      {inputs:pain.inputs,notes:[pain.model.rule],source:PAIN_REFERENCES[pain.model.mode]}) +
      (pain.v != null ? call(pain.meaning + '.',pain.bad ? 'warn' : 'info') : ''));
    const w = waterlow();
    const waterlowSource = ['https://protect.gost.ru/gost/details/c830399c-7f52-4804-ad23-f8cb756d1aad','ГОСТ Р 56819-2015 · таблица Б.1'];
    h += sec('Интерпретация · Ватерлоу', scoreResult('Ватерлоу',w.points,w.labels,{inputs:w.inputs,notes:[
      'Менее 10 баллов — ниже порога шкалы. 10–14 — есть риск. 15–19 — высокий риск. 20 и выше — очень высокий риск.',
      w.reviewed || !w.knownExtra ? '' : `Уже отмеченные дополнительные факторы дают ${w.knownExtra} балл. Они войдут в итог после проверки группы.`,
      ...(!w.reviewed ? Object.entries(w.inputs).filter(([key])=>key.startsWith('f')).map(([,label])=>label) : [])
    ],source:waterlowSource}) +
      (w.complete ? call(`${w.score} балл. · ${w.category}.`,w.score >= 10 ? 'warn' : 'info') :
        w.score >= 10 ? call('Даже неполная оценка достигла порога 10 баллов. Завершите осмотр и проверьте меры профилактики.', 'warn') : '') +
      '<p class="mini">У неподвижных пациентов риск оценивают ежедневно.</p>');
    const ims = mobilityLevel();
    h += calcDetails('ICU Mobility Scale', [
      ims ? `Достигнутый уровень ${ims.score}/10 · ${ims.label}.` : 'Достигнутый уровень не указан.',
      'Отметьте наивысший достигнутый уровень активности. Баллы описывают фактическую мобильность.',
      ...IMS.map((label,score)=>`${score} — ${label}.`)
    ],['https://pubmed.ncbi.nlm.nih.gov/24373338/','Hodgson и соавт. · шкала IMS']);
    return h + basis([
      [true, 'Сначала анальгезия, затем седация; лёгкая седация RASS −2…0; ежедневное прерывание седации (не при внутричерепной гипертензии и в остром периоде постгипоксической энцефалопатии), включение в протокол отлучения; стратегия ABCDEF; ранняя активизация на ИВЛ; профилактика нарушений сна; дексмедетомидин при возбуждении и риске делирия', 'sed'],
      [true, 'Критерии готовности к отлучению и тест спонтанного дыхания', 'ards'],
      [true, 'Деэскалация антибиотиков ежедневно; инсулин при глюкозе ≥ 10 ммоль/л', 'sepsis'],
      [true, 'Профилактика стресс-язв — по показаниям', 'sup'],
      [true, 'Ежедневная оценка необходимости катетера', 'cvc'],
      ['g', 'Шкала Ватерлоу (10–14 — риск, 15–19 — высокий, ≥ 20 — очень высокий), ежедневная оценка у неподвижных, меры профилактики', RU.gost],
      [false, 'Самооценка боли, BPS, BPS-NI и CPOT при невозможности самооценки', 'PADIS, SCCM 2018; Chanques 2006/2009'],
      [false, 'ICU Mobility Scale; головной конец 30–45° на ИВЛ', 'Hodgson 2014; SHEA/IDSA 2022']]);
  }
});
RU.gost = 'ГОСТ Р 56819-2015 «Надлежащая медицинская практика. Инфологическая модель. Профилактика пролежней»';
A.rdLine = b => { const l = (P().lines || []).find(x => x.id === b.dataset.id); if (l) { l.chk = today(); save(); render(true); toast('Отмечено: катетер нужен, проверен'); } };

// в дневник — строка обхода
{
  const d0 = diaryText;
  diaryText = function (...a) {
    let t = d0(...a); const pr = painRes(); const cam = camRes(); const w = waterlow(); const ims = mobilityLevel();
    const parts = [isN(pr.v) ? pr.t : '', cam === 'pos' ? 'CAM-ICU положительный' : cam === 'neg' ? 'CAM-ICU отрицательный' : '', on('rd_sat') ? 'седация прерывалась' : '', get('rd_sbt') === 'ok' ? 'SBT пройден' : get('rd_sbt') === 'fail' ? 'SBT не пройден' : '', ims ? `IMS ${ims.score}/10 · ${ims.label}` : '', w.complete ? `Ватерлоу ${w.score} (${w.category})` : (w.score >= 10 ? `Ватерлоу: предварительно ${w.score} балл., осмотр не завершён` : '')].filter(Boolean);
    if (parts.length) t += `\nОбход: ${parts.join('; ')}.`;
    return t;
  };
}
