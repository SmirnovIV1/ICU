/* Подсказки диагнозов по официальным критериям: показываем, что выполнено и чего не хватает; ставит диагноз врач */

function sepsisChange() {
  const {sum,count,total} = scoreCoverage(sofa1Points(), SOFA_SYSTEMS);
  const initial = n('dx_sofa0');
  const baseline = Number.isInteger(initial) && initial>=0 && initial<=24 ? initial : null;
  const change = baseline !== null && count ? sum-baseline : null;
  const status = change === null ? null : change>=2 ? true : count===total ? false : null;
  const parts = [count ? `SOFA (1996) ${count<total?'не менее ':''}${sum} (${count}/${total})` : 'SOFA пока не оценена',
    baseline===null ? 'укажите исходную SOFA от 0 до 24' : 'исходно '+baseline,
    change===null ? '' : `изменение ${count<total?'не менее ':''}${change>0?'+':''}${change}`];
  return {status,text:parts.filter(Boolean).join(', ')};
}
const mrDic = () => `<span class="bdg ra" title="${esc(RU.dic)}">МР РФ</span>`;
const yn = v => v === true ? 'y' : v === false ? 'n' : 'q';
function dxPeep() { const v = n('v_peep'); if (isN(v)) return v; const L = sTry(() => vjSorted(), []).filter(e => e.d === P().day); const l = L[L.length - 1]; return l && isN(l.peep) ? l.peep : null; }

const DIC_FAR = ['https://www.mediasphera.ru/issues/anesteziologiya-i-reanimatologiya/2022/2/1020175632022021005', 'МР ФАР 2022 · таблица 5'];
const DIC_ISTH = ['https://www.sciencedirect.com/science/article/pii/S153878362500220X', 'ISTH SSC 2025 · таблица 1'];
const DIC_EREZ = ['https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0093240', 'Erez и соавт. 2014 · таблица 3'];
const SIC_ORGANS = {resp:'Дыхание',cv:'Кровообращение',liver:'Печень',renal:'Почки'};
const SIC_ITEMS = {plt:'Тромбоциты',inr:'МНО',sofa:'SOFA четырёх органов'};
const DIC_ITEMS = {plt:'Тромбоциты',fibrin:'Фибриновые маркеры',pt:'Удлинение ПВ',fib:'Фибриноген'};
const EREZ_ITEMS = {plt:'Тромбоциты',pt:'Разница ПВ с лабораторным контролем',fib:'Фибриноген'};
const FDP_BANDS = [[0,'Без повышения'],[2,'Умеренное повышение'],[3,'Значительное повышение']];
function dicVersion() {
  const saved = get('dx_dicVersion');
  return saved === 'far' || saved === 'isth' ? saved :
    FDP_BANDS.some(([score]) => score === parse(get('dx_fdp'))) ? 'far' : 'isth';
}
function sicAssessment(sofa = sofa1Points()) {
  const pl = n('plt'), inr = n('inr');
  const organs = Object.entries(SIC_ORGANS);
  const known = organs.filter(([key]) => isN(sofa[key]));
  const subtotal = known.reduce((sum,[key]) => sum + sofa[key],0);
  const points = {
    plt:isN(pl) && pl >= 0 ? (pl < 100 ? 2 : pl < 150 ? 1 : 0) : null,
    inr:isN(inr) && inr > 0 ? (inr > 1.4 ? 2 : inr > 1.2 ? 1 : 0) : null,
    sofa:subtotal >= 2 ? 2 : known.length === organs.length ? subtotal : null
  };
  const coag = isN(points.plt) && isN(points.inr) ? points.plt + points.inr : null;
  const inputs = {plt:`${fmt(pl,3)} × 10⁹/л`,inr:fmt(inr,3),
    sofa:known.map(([key,label])=>`${label} ${sofa[key]}`).join(', ')};
  const notes = [
    'Для положительной оценки при сепсисе нужны ≥ 4 баллов суммарно и > 2 баллов за тромбоциты и МНО вместе.',
    'Тромбоциты < 100 дают 2 балла, от 100 до < 150 — 1. МНО > 1,4 даёт 2 балла, > 1,2 до 1,4 включительно — 1.',
    'Сумма SOFA (1996) по дыханию, кровообращению, печени и почкам даёт максимум 2 балла SIC.',
    ...organs.map(([key,label])=>`SOFA · ${label}: ${isN(sofa[key]) ? sofa[key] + ' балл.' : 'не оценено'}.`),
    coag == null ? 'Для проверки отдельного порога нужны и тромбоциты, и МНО.' : `Тромбоциты + МНО = ${points.plt} + ${points.inr} = ${coag} балл.`
  ];
  return {points,inputs,notes,coag};
}
function dicAssessment(version = dicVersion()) {
  const pl = n('plt'), fibrinogen = n('fib'), pt = n('dx_pt');
  const dd = n('dx_dd'), uln = n('dx_ddLimit');
  const ratio = isN(dd) && dd >= 0 && uln > 0 ? Number((dd / uln).toPrecision(12)) : null;
  const far = version === 'far';
  const fdp = FDP_BANDS.find(([score]) => score === parse(get('dx_fdp')));
  const points = {
    plt:isN(pl) && pl >= 0 ? (pl < 50 ? 2 : (far ? pl <= 100 : pl < 100) ? 1 : 0) : null,
    fibrin:far ? fdp?.[0] ?? null : ratio == null ? null : ratio > 7 ? 3 : ratio > 3 ? 2 : 0,
    pt:isN(pt) ? ((far ? pt > 6 : pt >= 6) ? 2 : pt >= 3 ? 1 : 0) : null,
    fib:isN(fibrinogen) && fibrinogen >= 0 ? (fibrinogen < 1 ? 1 : 0) : null
  };
  const inputs = {plt:`${fmt(pl,3)} × 10⁹/л`,
    fibrin:far ? fdp?.[1] : ratio == null ? '' : `D-димер / ВГН = ${fmt(dd,4)} / ${fmt(uln,4)} ≈ ${fmt(ratio,4)}`,
    pt:`${fmt(pt,3)} с`,fib:`${fmt(fibrinogen,3)} г/л`};
  const cutoff = far ? 6 : 5;
  const notes = [
    far ? 'Таблица МР ФАР 2022 для геморрагического фенотипа при массивной кровопотере в акушерстве. Порог указан как > 5 баллов.' :
      'В ISTH 2025 порог явного ДВС — ≥ 5 баллов. Шкала применяется при наличии основного состояния, способного вызвать ДВС.',
    far ? 'Фибриновые маркеры оцениваются по градации местной лаборатории.' :
      'D-димер > 3 × ВГН даёт 2 балла, > 7 × ВГН — 3 балла. D-димер и ВГН вводятся в одинаковых единицах.',
    far ? 'Тромбоциты < 50 дают 2 балла, 50–100 — 1. Удлинение ПВ > 6 с даёт 2 балла.' :
      'Тромбоциты < 50 дают 2 балла, от 50 до < 100 — 1. Удлинение ПВ ≥ 6 с даёт 2 балла.',
    'Фибриноген < 1 г/л даёт 1 балл.'
  ];
  return {points,inputs,notes,cutoff,far};
}
function erezAssessment() {
  const pl = n('plt'), fibrinogen = n('fib'), pt = n('dx_ptOb');
  const points = {
    plt:isN(pl) && pl >= 0 ? (pl < 50 ? 1 : pl < 100 ? 2 : pl <= 185 ? 1 : 0) : null,
    pt:isN(pt) ? (pt > 1.5 ? 25 : pt > 1 ? 12 : pt >= 0.5 ? 5 : 0) : null,
    fib:isN(fibrinogen) && fibrinogen >= 0 ? (fibrinogen < 3 ? 25 : fibrinogen <= 4 ? 6 : fibrinogen <= 4.5 ? 1 : 0) : null
  };
  const inputs = {plt:`${fmt(pl,3)} × 10⁹/л`,pt:`${fmt(pt,3)} с`,fib:`${fmt(fibrinogen,3)} г/л`};
  const notes = [
    'В оригинальной акушерской шкале порог составляет ≥ 26 баллов, в таблице МР ФАР 2022 он обозначен как > 26.',
    'Для Erez используется ПВ пациентки минус ПВ лабораторного контроля в секундах.',
    'При фибриногене < 3 г/л начисляется 25 баллов, от 3 до 4 включительно — 6, выше 4 до 4,5 включительно — 1.',
    'На общих границах интервалов 100 × 10⁹/л тромбоцитов даёт 1 балл, разница ПВ ровно 1 с — 5 баллов.'
  ];
  return {points,inputs,notes};
}
function coagulationCards(inf) {
  const sic = sicAssessment(), dic = dicAssessment();
  const sicCover = scoreCoverage(sic.points,SIC_ITEMS), dicCover = scoreCoverage(dic.points,DIC_ITEMS);
  const sicResult = sicCover.count === sicCover.total ? sicCover.sum >= 4 : null;
  const dicResult = dicCover.count === dicCover.total ? dicCover.sum >= dic.cutoff : null;
  const dicContext = dic.far ? 'dicFarContext' : 'dicContext';
  const sicContext = on('dx_sicContext') ? true : inf === false ? false : null;
  const cards = [
    {id:'sic', t:'Сепсис-индуцированная коагулопатия', src:DIC_ISTH[1], items:[
      [sicContext,'Подтверждён клинический контекст сепсиса','sicContext'],
      [sicResult,'Общая сумма SIC ≥ 4 баллов'],
      [sic.coag == null ? null : sic.coag > 2,'Баллы за тромбоциты и МНО вместе > 2']
    ], details:scoreResult('SIC',sic.points,SIC_ITEMS,{inputs:sic.inputs,notes:sic.notes,source:DIC_ISTH})},
    {id:'dic', t:'ДВС-синдром (явный, ISTH)', src:dic.far ? mrDic() : DIC_ISTH[1], items:[
      [on('dx_' + dicContext) ? true : null, dic.far ? 'Массивная кровопотеря в акушерстве и клиническое подозрение на ДВС' : 'Есть основное состояние, способное вызвать ДВС',dicContext],
      [dicResult,dic.far ? 'Порог МР ФАР 2022 > 5 баллов' : 'Порог ISTH 2025 ≥ 5 баллов']
    ], details:scoreResult(dic.far ? 'ISTH · МР ФАР 2022' : 'ISTH 2025',dic.points,DIC_ITEMS,
      {inputs:dic.inputs,notes:dic.notes,source:dic.far ? DIC_FAR : DIC_ISTH})}
  ];
  if (fl('preg')) {
    const erez = erezAssessment(), coverage = scoreCoverage(erez.points,EREZ_ITEMS);
    cards.push({id:'dicob',t:'ДВС-синдром в акушерстве (Erez)',src:mrDic(),items:[
      [on('dx_erezContext') ? true : null,'Клиническое подозрение на ДВС в акушерском контексте','erezContext'],
      [coverage.count === coverage.total ? coverage.sum >= 26 : null,'Порог оригинальной шкалы Erez ≥ 26 баллов']
    ], details:scoreResult('Erez',erez.points,EREZ_ITEMS,{inputs:erez.inputs,notes:erez.notes,source:DIC_EREZ})});
  }
  return cards;
}

// каждый диагноз: { id, t, src (бейдж), items: [[статус, текст, manualKey?]], met, note }
function dxList() {
  const R = []; const add = o => { o.met = o.any ? o.items.some(x => x[0] === true) : o.items.every(x => x[0] === true); o.miss = o.items.filter(x => x[0] === null).length; o.no = o.items.filter(x => x[0] === false).length; R.push(o); };
  // инфекция
  const abx = sTry(() => medsActive('abx'), []); const cult = (P().cult || []).filter(c => (!c.d || c.d<=P().day) && c.org && !/рост(а)? нет|отриц/i.test(c.org));
  const infAuto = abx.length || cult.length; const inf = on('dx_inf') ? true : on('dx_noinf') ? false : null;
  const delta = sepsisChange();
  const sep = inf===false || delta.status===false ? false : inf===true && delta.status===true ? true : null;
  add({ id: 'sepsis', t: 'Сепсис', src: kr('sepsis')+' <a href="https://cr.minzdrav.gov.ru/view-cr/898_1" target="_blank" rel="noopener noreferrer">КР № 898_1 (2024)</a> ', items: [
    [inf, `Подтверждённая или предполагаемая инфекция${inf === null && infAuto ? ` — <i>есть ${abx.length ? 'антибиотики' : ''}${abx.length && cult.length ? ' и ' : ''}${cult.length ? 'положительные посевы' : ''}: отметьте, если инфекция</i>` : ''}`, 'inf'],
    [delta.status, 'Рост SOFA на ≥ 2 балла от исходного · '+delta.text]] });
  // септический шок
  const support = infDoses();
  const pressors = ['ne','epi','dopa','phe','vasoUmin'];
  const pressorNames = {ne:'норадреналин',epi:'адреналин',dopa:'дофамин',phe:'фенилэфрин',vasoUmin:'вазопрессин'};
  const activePressors = pressors.filter(id=>support[id] > 0 || support.pending.includes(id === 'vasoUmin' ? 'vaso' : id));
  const vp = activePressors.length && on('dx_pressorGoal') ? true : null;
  const lac = n('lac');
  add({ id: 'sshock', t: 'Септический шок', src: kr('sepsis')+' <a href="https://cr.minzdrav.gov.ru/view-cr/898_1" target="_blank" rel="noopener noreferrer">КР № 898_1 (2024)</a> ', items: [
    [sep, 'Сепсис (см. выше)'],
    [vp, 'Потребность в вазопрессорах для поддержания среднего АД ≥ 65 мм рт. ст.' + (activePressors.length ? ' · '+activePressors.map(id=>pressorNames[id]).join(', ') : ''), 'pressorGoal'],
    [isN(lac) ? lac > 2 : null, `Лактат > 2 ммоль/л${isN(lac) ? ` (${fmt(lac, 1)})` : ''}`],
    [on('dx_fluid') ? true : null, 'Несмотря на адекватную инфузионную терапию', 'fluid']] });
  // ОРДС
  const pf = pfNow(), sf = sfNow(), peep = dxPeep();
  const oxBand = ardsBand(pf,sf);
  const oxy = isN(pf) ? pf <= 300 : isN(sf) ? sf <= 315 : null;
  add({ id: 'ards', t: 'ОРДС', src: kr('ards'), items: [
    [on('dx_a1') ? true : null, 'Начало в течение 1 недели после известного фактора или нарастание респираторных симптомов', 'a1'],
    [on('dx_a2') ? true : null, 'Двусторонние затемнения (рентген, КТ или УЗИ), не объяснимые выпотом, ателектазом, узлами', 'a2'],
    [on('dx_a3') ? true : null, 'Не объясняется полностью сердечной недостаточностью или перегрузкой жидкостью', 'a3'],
    [oxy, `Гипоксемия: PaO₂/FiO₂ ≤ 300 или SpO₂/FiO₂ ≤ 315 (SpO₂ ≤ 97%)${isN(pf) ? ` — P/F ${fmt(pf)}` : isN(sf) ? ` — S/F ${fmt(sf)}` : ''}`],
    [on('dx_hfno') ? true : isN(peep) ? peep >= 5 : null, `PEEP ≥ 5 см вод. ст.${isN(peep) ? ` (${fmt(peep)})` : ''} или ВПО ≥ 30 л/мин`, 'hfno']],
    note: !on('dx_hfno') && on('v_intubated') && peep>=5 ? oxBand.label : '',
    details:(on('dx_hfno') ? '' : tog('v_intubated','Инвазивная ИВЛ в момент оценки оксигенации')) + (oxBand.edge ? ardsEdgeNote() : '') });
  // ОПП
  const aki = akiNow();
  add({ id:'aki', t:`ОПП${aki.st ? ', стадия ' + aki.st : ''}`, src:kr('aki'), any:1, items:[
    [isN(aki.rise48) ? aki.rise48 >= 26.5 : null, 'Рост креатинина ≥ 26,5 мкмоль/л за 48 ч'],
    [isN(aki.ratio) ? aki.ratio >= 1.5 : null, 'Креатинин ≥ 1,5 × исходного за 7 сут'],
    [aki.uoCat !== 'u0' ? true : null, 'Выполнен критерий по диурезу'],
    [aki.rrt, 'ЗПТ начата из-за текущего ОПП']
  ]});
  // ДКА / ГГС
  const dk = sTry(() => dkaDx(), {});
  if (dk?.dkaCriteria && (isN(dk.g) || isN(dk.ph) || isN(dk.kt))) {
    add({id:'dka', t:'Диабетический кетоацидоз', src:bloodSource(DM_CRISIS), items:dk.dkaCriteria});
    add({id:'hhs', t:'Гиперосмолярное гипергликемическое состояние', src:bloodSource(DM_CRISIS), items:dk.hhsCriteria});
  }
  // кардиогенный шок (SCAI C и выше)
  const cs = sTry(() => csStage());
  add({ id: 'cshock', t: `Кардиогенный шок${cs && 'CDE'.includes(cs) ? ', SCAI ' + cs : ''}`, src: kr('cs'), items: [
    [on('dx_card') ? true : null, 'Причина — поражение сердца (ОКС, кардиомиопатия, аритмия, клапан, тампонада…)', 'card'],
    [cs ? 'CDE'.includes(cs) : null, `Гипотензия / вазопрессоры + признаки гипоперфузии (стадия SCAI C–E)${cs ? ` — сейчас ${cs}` : ''}`]] });
  // делирий
  const cam = sTry(() => camRes());
  if (cam) add({ id: 'delir', t: 'Делирий', src: nokr(), items: [[cam === 'pos' ? true : cam === 'neg' ? false : null, `CAM-ICU положительный${cam === 'coma' ? ' — RASS −4/−5, оценка невозможна' : ''}`]] });
  for (const card of coagulationCards(inf)) add(card);
  // внутричерепная гипертензия
  const icp = n('icp'); if (isN(icp)) add({ id: 'ich', t: 'Внутричерепная гипертензия', src: kr('tbi'), items: [[icp > 20, `ВЧД > 20 мм рт. ст. дольше 10 мин (${fmt(icp)})`]] });
  // рефидинг
  const rf = sTry(() => refeedDx()); if (rf && (rf.drops.length || rf.rh)) add({ id: 'refeed', t: 'Признаки после возобновления питания', src: nokr(), items: [[true, `Снижение ${rf.drops.map(x => x.t + ' на ' + fmt(x.pct) + '%').join(', ') || 'фосфора'} в первые 5 сут питания (${rf.drops.length ? rf.drops.reduce((a, x) => x.pct > a.pct ? x : a).g : 'гипофосфатемия'})`]] });
  for (const o of R) if (o.any) { o.met = o.items.some(x => x[0] === true); o.miss = o.met ? 0 : o.items.filter(x => x[0] === null).length; }
  return R;
}
const inDx = t => { const d = (P().dx || '').toLowerCase(); const k = t.split(',')[0].toLowerCase(); return d.includes(k) || (k === 'сепсис' && d.includes('септический шок')); };
A.dxAdd = b => { const p = P(); const t = b.dataset.t; p.dx = p.dx ? p.dx.replace(/[.;\s]+$/, '') + '; ' + t : t; (p.events ||= []).push({ id: uid(), d: p.day, cat: 'other', t: 'Диагноз: ' + t + ' (критерии проверены)' }); save(); render(true); toast('Внесено в диагноз: ' + t); };
const DXK = {
  sicContext:['dx_sicContext','Сепсис подтверждён клинически'],
  dicContext:['dx_dicContext','Есть основное состояние, способное вызвать ДВС'],
  dicFarContext:['dx_dicFarContext','Подтверждена массивная акушерская кровопотеря с подозрением на ДВС'],
  erezContext:['dx_erezContext','Клинический контекст для оценки Erez проверен'],
  pressorGoal: ['dx_pressorGoal','Подтверждена потребность в вазопрессоре для поддержания среднего АД ≥ 65 мм рт. ст.'], inf: ['dx_inf', 'Инфекция есть'], fluid: ['dx_fluid', 'Адекватная инфузия проведена'], a1: ['dx_a1', 'Начало ≤ 1 нед'], a2: ['dx_a2', 'Двусторонние затемнения'], a3: ['dx_a3', 'Не сердечная причина'], hfno: ['dx_hfno', 'ВПО ≥ 30 л/мин'], card: ['dx_card', 'Причина кардиальная'] };

reg({
  id: 'dx', g: 'Пациент', t: 'Диагнозы: подсказки по критериям', s: 'сепсис, шок, ОРДС, ОПП, ДКА, ГГС…',
  sum() { const L = dxList().filter(x => x.met && !inDx(x.t)); return L.length ? 'выполнены критерии: ' + L.map(x => x.t.split(',')[0]).join(', ') : ''; },
  view() {
    const far = dicVersion() === 'far';
    const hemostasis = grid(num('plt'),num('inr'),num('fib'),
      num('dx_pt',{l:'Удлинение ПВ для ISTH',u:'с',h:'Разница с лабораторной нормой в секундах'})) +
      seg('dx_dicVersion',[['isth','ISTH SSC 2025'],['far','ISTH по МР ФАР 2022']],{def:dicVersion(),w:1,l:'Версия ISTH'}) +
      (far ? seg('dx_fdp',[['','Не оценено'],...FDP_BANDS],{l:'Повышение D-димера / продуктов деградации фибрина',w:1}) :
        grid(num('dx_dd',{l:'D-димер'}),num('dx_ddLimit',{l:'Верхняя граница нормы D-димера',h:'В тех же единицах, что и результат'}))) +
      tog('fl_preg','Беременность / роды · добавить шкалу Erez') +
      (fl('preg') ? grid(num('dx_ptOb',{l:'ПВ пациентки минус ПВ лабораторного контроля',u:'с',h:'Отдельный исходный показатель для Erez'})) : '');
    return '<p class="lead">Приложение сверяет введённые данные с критериями и показывает, что выполнено и чего не хватает. Диагноз ставит врач.</p>' +
      sec('Исходные данные',grid(num('dx_sofa0',{l:'SOFA до болезни',u:'балл.',h:'Введите 0, если до инфекции не было известно об органной дисфункции. Пустое поле оставляет прирост неопределённым.'}))) +
      det('Гемостаз · SIC и ДВС-синдром',hemostasis) + '<div id="out"></div>';
  },
  out() {
    const L = dxList(); const ic = v => v === true ? '✓' : v === false ? '✗' : '?';
    const card = o => {
      const st = o.met ? (inDx(o.t) ? ['в диагнозе', 'ok'] : ['критерии выполнены', 'bad']) : o.no && !o.any ? ['не выполнены', ''] : ['не хватает данных', 'warn'];
      const tg = o.items.filter(x => x[2] && DXK[x[2]]).map(x => DXK[x[2]]);
      return `<section class="card dxc ${o.met ? (inDx(o.t) ? 'done' : 'met') : ''}"><div class="dxh"><h3>${o.t}${o.note ? ` <small>${o.note}${o.id === 'ards' ? ' по оксигенации' : ''}</small>` : ''}</h3><span class="wf ${st[1]}">${st[0]}</span></div>` +
        `<div class="dxi">${o.items.map(([v, t]) => `<div class="${yn(v)}"><span>${ic(v)}</span><span>${t}</span></div>`).join('')}</div>` +
        (o.details || '') + (tg.length ? `<div class="togs">${tg.map(([k, l]) => tog(k, l)).join('')}</div>` : '') +
        `<div class="dxf"><span class="mini">${o.src}${o.any ? 'достаточно одного критерия' : 'нужны все критерии'}</span>${o.met && !inDx(o.t) ? `<button type="button" class="btn pri" data-a="dxAdd" data-t="${esc(o.t)}">Внести в диагноз</button>` : ''}</div></section>`;
    };
    const scores = L.filter(x => x.details);
    const met = L.filter(x => !x.details && x.met), part = L.filter(x => !x.details && !x.met && x.miss && (!x.no || x.any));
    const rest = L.filter(x => !x.details && !x.met && !part.includes(x));
    let h = met.length ? `<h4>Критерии выполнены</h4>` + met.map(card).join('') : `<p class="mini">Ни один набор критериев сейчас не выполнен полностью.</p>`;
    if (part.length) h += `<h4>Не хватает данных — отметьте или введите</h4>` + part.map(card).join('');
    h += '<h4>Коагулопатия и ДВС-синдром</h4>' + scores.map(card).join('');
    if (rest.length) h += det(`Критерии не выполнены (${rest.length})`, rest.map(card).join(''));
    if (P().dx) h += `<p class="mini">Диагноз в карте: <b>${esc(P().dx)}</b> — редактируется в разделе <a href="#pt">«Пациент»</a>.</p>`;
    return h + basis([
      [true, 'Сепсис: инфекция + рост SOFA ≥ 2; септический шок: вазопрессоры для среднего АД ≥ 65 и лактат > 2 ммоль/л при адекватной инфузии (СРБ и ПКТ критериями не являются)', 'sepsis'],
      [true, 'ОРДС: сроки, двусторонние затемнения, не кардиогенный, PaO₂/FiO₂ ≤ 300 при PEEP ≥ 5 или SpO₂/FiO₂ ≤ 315', 'ards'],
      [true, 'ОПП по KDIGO: креатинин + 26,5 за 48 ч, × 1,5 за 7 сут, диурез < 0,5 мл/кг/ч 6 ч', 'aki'],
      ['a', 'ДКА: гликемия > 11,1 или СД, кетоны ≥ 3 / кетонурия ≥ ++, pH < 7,3 или HCO₃⁻ < 18; ГГС: гликемия > 30, осмолярность > 320, нет выраженного кетоацидоза', 'dm'],
      [true, 'Кардиогенный шок — стадии SCAI', 'cs'], [true, 'Внутричерепная гипертензия — ВЧД > 20 дольше 10 мин', 'tbi'],
      [false, 'Делирий — CAM-ICU; рефидинг-синдром — ASPEN 2020', 'PADIS 2018; ASPEN 2020'],
      ['m', 'Акушерская интерпретация ДВС и таблица МР ФАР 2022', 'dic'],
      [false, 'ISTH 2025 и SIC, пороги и лабораторные критерии', 'ISTH Scientific and Standardization Committee, 2025']]);
  }
});
