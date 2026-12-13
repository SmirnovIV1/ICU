/* Почасовой диурез и ОПП, показания к ЗПТ, другие шкалы, глюкоза и инсулин, седация и анальгезия */

/* ---------- почасовой диурез ---------- */
const HOUR_MS = 3600000;
function urineHour(day, time, shiftHour) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time || '')) return NaN;
  const date = Number(time.slice(0, 2)) < shiftHour ? dAdd(day, 1) : day;
  return new Date(date + 'T' + time).getTime();
}
function urineHours(d) {
  const values = new Map();
  let duplicates = 0;
  for (const x of d.uoh || []) {
    if (!isN(x.ml) || x.ml < 0 || !/^([01]\d|2[0-3]):[0-5]\d$/.test(x.t || '')) continue;
    if (values.has(x.t)) duplicates++;
    values.set(x.t, x.ml);
  }
  return {values, duplicates, total:[...values.values()].reduce((a,b)=>a+b,0)};
}
function urinePoints(day = P().day) {
  const points = new Map();
  for (const date of [dAdd(day,-1),day]) {
    const d = P().days[date];
    if (!d) continue;
    for (const [time,ml] of urineHours(d).values) {
      const start = urineHour(date,time,d.f.uoShiftHour ?? S.set.shiftH ?? 8);
      points.set(start,{start,end:start+HOUR_MS,ml,date});
    }
  }
  return [...points.values()].sort((a,b)=>a.start-b.start);
}
function uoAuto() {
  const w = D().f.uoWeight ?? P().weight;
  if (!(w > 0) || !urineHours(D()).values.size) return null;
  let run = [], longest = 0;
  let st = 0, n03 = 0, n0 = 0, n05 = 0;
  for (const point of urinePoints()) {
    if (run.at(-1)?.end !== point.start) run = [];
    run.push(point);
    if (run.length > 24) run.shift();
    if (point.date !== P().day) continue;
    longest = Math.max(longest, run.length);
    const rate = hours => run.length >= hours ? run.slice(-hours).reduce((sum,x)=>sum+x.ml,0)/hours/w : Infinity;
    if (rate(6) < 0.5) n05 = Math.max(n05,6);
    if (rate(12) < 0.5) n05 = 12;
    if (rate(6) < 0.3) n03 = Math.max(n03,6);
    if (rate(24) < 0.3) n03 = 24;
    if (run.length >= 12 && run.slice(-12).every(x=>x.ml===0)) n0 = 12;
    st = n03 >= 24 || n0 >= 12 ? 3 : n05 >= 12 ? 2 : n05 >= 6 ? 1 : 0;
  }
  const txt = (st ? 'стадия ' + st + ' по диурезу' : longest < 6 ? 'недостаточно непрерывных данных для оценки ОПП' : 'в доступных непрерывных окнах критерий не выявлен') + ' · непрерывно до ' + longest + ' ч';
  return {st,n03,n05,n0,txt};
}
function urineReport(d) {
  const b = balSum(d);
  if (!b.uoSource) return '';
  const hours = b.uoSource === 'hourly' ? b.uoHours : 0;
  const w = d.f.uoWeight ?? P().weight;
  const rate = hours && w > 0 ? ' (' + fmt(b.uo / w / hours,2) + ' мл/кг/ч за учтённые часы)' : '';
  return fmt(b.uo) + ' мл' + (hours ? ' за ' + hours + ' ч' + rate : ' вручную') +
    (hours && hours < 24 ? ' · неполные сутки' : '');
}
function uoCatNow() { const m = { u0: 0, u1: 1, u2: 2, u3: 3 }[get('kd_uo') || 'u0'] || 0; const a = uoAuto(); const s = Math.max(m, a ? a.st : 0); return ['u0', 'u1', 'u2', 'u3'][s]; }
function uohView() {
  const d = D(); d.uoh ||= []; const w = P().weight;
  const rows = d.uoh.map((x, i) => `<div class="brow uoh"><input type="time" data-row="uoh.${i}.t" data-t="c" value="${x.t || ''}"><span class="fi"><input type="text" inputmode="decimal" data-row="uoh.${i}.ml" data-t="n" value="${isN(x.ml) ? x.ml : ''}"><em>мл</em></span><span class="mini">${isN(x.ml) && isN(w) ? fmt(x.ml / w, 2) + ' мл/кг/ч' : ''}</span><button type="button" class="x" data-a="uohDel" data-i="${i}" aria-label="Удалить час">×</button></div>`).join('');
  const hour = d.f.uoShiftHour ?? S.set.shiftH ?? 8;
  const data = urineHours(d);
  return det(`Почасовой диурез · ${data.values.size} ч, ${fmt(data.total)} мл`,
    `<p class="mini">Время в строке — начало часового интервала. Время раньше ${String(hour).padStart(2,'0')}:00 относится к следующей календарной дате смены. Пропущенные часы не считаются нулём.</p>${rows}
    <div class="row wrap"><button type="button" class="btn sm" data-a="uohAdd">+ следующий час</button></div>
    ${grid(num('uoWeight',{l:'Масса для диуреза за смену',u:'кг',ph:fmt(w)}))}
    ${uoAuto() ? `<p class="mini"><b>${uoAuto().txt}</b></p>` : ''}`,d.uoh.length > 0);
}
function captureUrineContext(d) {
  d.f.uoShiftHour ??= S.set.shiftH ?? 8;
  if (!isN(d.f.uoWeight) && P().weight > 0) d.f.uoWeight = P().weight;
}
A.uohAdd = () => {
  const d = D();
  captureUrineContext(d);
  const rows = (d.uoh ||= []);
  const hour = d.f.uoShiftHour;
  const start = String(hour).padStart(2,'0') + ':00';
  const times = rows.map(x=>urineHour(P().day,x.t,hour)).filter(isN);
  const next = times.length ? hhmm(new Date(Math.max(...times)+HOUR_MS)) : start;
  if (rows.some(x=>x.t===next)) return toast('Такой час уже есть. Исправьте существующую строку.');
  rows.push({t:next,ml:null}); save(); render(true);
  setTimeout(()=>[...document.querySelectorAll('[data-row^="uoh."][data-t="n"]')].at(-1)?.focus(),30);
};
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
const SC2 = [['cam', 'CAM-ICU'], ['news', 'NEWS2'], ['saps', 'SAPS II'], ['child', 'Чайлд–Пью'], ['meld', 'MELD'], ['nrs', 'NRS-2002']];
const CAM_ITEMS = ['Острое изменение или колебания психического статуса', 'Нарушение внимания', 'Изменённый уровень сознания', 'Дезорганизованное мышление'];
const NEWS_ITEMS = {rr:'ЧД',spo2:'SpO₂',o2:'Кислород',sbp:'Систолическое АД',hr:'ЧСС',cvpu:'Сознание (ACVPU)',t:'Температура'};

function camAssessment() {
  const r = rassLevel()?.score ?? null;
  const attention = n('cam2'), thinking = n('cam4');
  const errors = (value, max, threshold) => Number.isInteger(value) && value >= 0 && value <= max ? value > threshold : null;
  const f1 = binaryAssessment('cam1'), f2 = errors(attention, 10, 2);
  const f3 = r == null ? null : r !== 0, f4 = errors(thinking, 5, 1);
  const assessment = {r, attention, thinking, features:[f1, f2, f3, f4]};
  if (r == null) return {...assessment, result:null, needed:'RASS'};
  if (r <= -4) return {...assessment, result:'coma'};
  if (f1 == null) return {...assessment, result:null, needed:CAM_ITEMS[0]};
  if (!f1) return {...assessment, result:'neg'};
  if (f2 == null) return {...assessment, result:null, needed:CAM_ITEMS[1]};
  if (!f2) return {...assessment, result:'neg'};
  if (f3 || f4) return {...assessment, result:'pos'};
  if (f4 === false) return {...assessment, result:'neg'};
  return {...assessment, result:null, needed:CAM_ITEMS[3]};
}
function camRes() { return camAssessment().result; }

function newsAssessment() {
  const rr = n('rr'), sp = n('spo2'), sb = n('sbp'), hr = n('hr'), t = n('t');
  const o2 = binaryAssessment('nw_o2'), cvpu = binaryAssessment('nw_cvpu'), scale2 = on('nw_s2');
  const spValid = isN(sp) && sp >= 0 && sp <= 100;
  const saturation = !spValid ? null : !scale2 ? (sp <= 91 ? 3 : sp <= 93 ? 2 : sp <= 95 ? 1 : 0)
    : sp <= 83 ? 3 : sp <= 85 ? 2 : sp <= 87 ? 1 : sp <= 92 || o2 === false ? 0
    : o2 == null ? null : sp <= 94 ? 1 : sp <= 96 ? 2 : 3;
  const points = {
    rr:isN(rr) && rr >= 0 ? (rr <= 8 ? 3 : rr <= 11 ? 1 : rr <= 20 ? 0 : rr <= 24 ? 2 : 3) : null,
    spo2:saturation,
    o2:o2 == null ? null : o2 ? 2 : 0,
    sbp:isN(sb) && sb >= 0 ? (sb <= 90 ? 3 : sb <= 100 ? 2 : sb <= 110 ? 1 : sb <= 219 ? 0 : 3) : null,
    hr:isN(hr) && hr >= 0 ? (hr <= 40 ? 3 : hr <= 50 ? 1 : hr <= 90 ? 0 : hr <= 110 ? 1 : hr <= 130 ? 2 : 3) : null,
    cvpu:cvpu == null ? null : cvpu ? 3 : 0,
    t:isN(t) ? (t <= 35 ? 3 : t <= 36 ? 1 : t <= 38 ? 0 : t <= 39 ? 1 : 2) : null
  };
  const measure = (value, unit) => isN(value) ? fmt(value, 2) + ' ' + unit : '';
  const gas = o2 == null ? '' : o2 ? 'дополнительный кислород' : 'воздух';
  const inputs = {
    rr:measure(rr, '/мин'), spo2:[measure(sp, '%'), 'шкала ' + (scale2 ? 2 : 1), gas].filter(Boolean).join(', '),
    o2:gas, sbp:measure(sb, 'мм рт. ст.'), hr:measure(hr, '/мин'),
    cvpu:cvpu == null ? '' : cvpu ? 'C, V, P или U' : 'A — в сознании, без новой спутанности',
    t:measure(t, '°C')
  };
  return {points, inputs};
}
const LIVER_GUIDELINE = 'https://cr.minzdrav.gov.ru/view-cr/715_2/';
const MELD_POLICY = 'https://www.hrsa.gov/sites/default/files/hrsa/optn/liver_policynotice_20171221.pdf#page=3';
const SAPS_ADMISSION = {nonop:['Без операции',6],emerg:['Незапланированная операция',8],elective:['Запланированная операция',0]};
const SAPS_CHRONIC = {none:['Ни одного из перечисленных',0],met:['Метастатический рак',9],hem:['Гематологическое злокачественное заболевание',10],aids:['СПИД',17]};
const SAPS_RULES = {
  hr:['ЧСС','уд/мин', v => v < 40 ? 11 : v < 70 ? 2 : v < 120 ? 0 : v < 160 ? 4 : 7],
  sbp:['Систолическое АД','мм рт. ст.', v => v < 70 ? 13 : v < 100 ? 5 : v < 200 ? 0 : 2],
  t:['Температура','°C', v => v >= 39 ? 3 : 0],
  urea:['Мочевина','ммоль/л', v => v < 10 ? 0 : v < 30 ? 6 : 10],
  wbc:['Лейкоциты','×10⁹/л', v => v < 1 ? 12 : v < 20 ? 0 : 3],
  k:['Калий','ммоль/л', v => v < 3 || v >= 5 ? 3 : 0],
  na:['Натрий','ммоль/л', v => v < 125 ? 5 : v < 145 ? 0 : 1],
  hco3:['HCO₃⁻','ммоль/л', v => v < 15 ? 6 : v < 20 ? 3 : 0],
  bili:['Общий билирубин','мкмоль/л', v => v < 68.4 ? 0 : v < 102.6 ? 4 : 9]
};
const SAPS_ITEMS = {age:'Возраст', ...Object.fromEntries(Object.entries(SAPS_RULES).map(([key,[label]]) => [key,label])),
  pf:'Оксигенация / респираторная поддержка',uo:'Диурез за 24 ч',gcs:'ШКГ',chr:'Сопутствующие заболевания',adm:'Тип поступления'};
function sapsAssessment(window = apacheWindow()) {
  const points = {}, inputs = {};
  const add = (key, value, unit, score, stamp) => {
    if (!isN(value)) return;
    const earned = score(value);
    if (isN(points[key]) && earned <= points[key]) return;
    points[key] = earned;
    inputs[key] = [fmt(value, 3) + (unit ? ' ' + unit : ''), stamp == null ? '' : apacheDateTime(stamp)].filter(Boolean).join(', ');
  };
  if (Number.isInteger(P().age) && P().age >= 18) add('age', P().age, 'лет', v => v < 40 ? 0 : v < 60 ? 7 : v < 70 ? 12 : v < 75 ? 15 : v < 80 ? 16 : 18);
  for (const [key,[,unit,score]] of Object.entries(SAPS_RULES)) {
    const samples = window ? icuWindowMeasurements(key, window) : hist(key).map(sample => ({value:sample.v}));
    for (const {value,stamp} of samples) add(key, value, unit, score, stamp);
  }
  const mv = binaryAssessment(window ? 'spMv24' : 'sp_mv');
  if (mv === false) { points.pf = 0; inputs.pf = 'Поддержки в указанном периоде не было'; }
  if (mv === true) {
    const ratios = window ? [n('spPf24')] : dayTimes().map(time => derivedAt(time).pf);
    for (const value of ratios) if (value > 0) add('pf', value, 'мм рт. ст.', v => v < 100 ? 11 : v < 200 ? 9 : 6);
  }
  const urine = window ? n('spUo24') : uo24();
  if (isN(urine) && urine >= 0) add('uo', urine, 'мл', v => v < 500 ? 11 : v < 1000 ? 4 : 0);
  const gcs = window ? n('apGcs24') : n('gcsSed') ?? gcsVal();
  if (Number.isInteger(gcs) && gcs >= 3 && gcs <= 15) add('gcs', gcs, 'балл.', v => v < 6 ? 26 : v <= 8 ? 13 : v <= 10 ? 7 : v <= 13 ? 5 : 0);

  const legacyChronic = !window && (on('sp_aids') ? 'aids' : on('sp_hem') ? 'hem' : on('sp_met') ? 'met' : '');
  const chronic = get('spChr24') ?? legacyChronic;
  const admission = window ? P().apAdm ?? P().days[P().admit]?.f?.a_adm : get('a_adm');
  if (Object.hasOwn(SAPS_CHRONIC, chronic)) [inputs.chr, points.chr] = SAPS_CHRONIC[chronic];
  if (Object.hasOwn(SAPS_ADMISSION, admission)) [inputs.adm, points.adm] = SAPS_ADMISSION[admission];
  return {points, inputs};
}

const CHILD_ASC = [['1','Нет'],['2','Небольшой'],['3','Умеренный или большой']];
const CHILD_ENC = [['1','Нет'],['2','I–II стадия'],['3','III–IV стадия']];
function childAssessment() {
  const bilirubin = n('bili'), albumin = n('alb'), useInr = get('cp_coag') === 'inr';
  const coag = n(useInr ? 'inr' : 'cp_pt');
  const ascites = CHILD_ASC.find(([id]) => id === String(get('cp_asc')));
  const encephalopathy = CHILD_ENC.find(([id]) => id === String(get('cp_enc')));
  const items = {asc:'Асцит',enc:'Энцефалопатия',bili:'Общий билирубин',alb:'Альбумин',coag:useInr ? 'МНО' : 'Удлинение ПВ'};
  const points = {
    asc:ascites ? Number(ascites[0]) : null,
    enc:encephalopathy ? Number(encephalopathy[0]) : null,
    bili:isN(bilirubin) && bilirubin >= 0 ? (bilirubin < 34.2 ? 1 : bilirubin <= 51.3 ? 2 : 3) : null,
    alb:isN(albumin) && albumin > 0 ? (albumin > 35 ? 1 : albumin >= 28 ? 2 : 3) : null,
    coag:isN(coag) && (useInr ? coag > 0 : coag >= 0) ?
      (useInr ? (coag < 1.7 ? 1 : coag <= 2.3 ? 2 : 3) : (coag < 4 ? 1 : coag <= 6 ? 2 : 3)) : null
  };
  const inputs = {asc:ascites?.[1],enc:encephalopathy?.[1],bili:fmt(bilirubin, 3) + ' мкмоль/л',
    alb:fmt(albumin, 3) + ' г/л',coag:fmt(coag, 3) + (useInr ? '' : ' с')};
  return {points, items, inputs, useInr};
}

const NRS_ITEMS = {nutrition:'Нутритивный статус',severity:'Тяжесть заболевания',age:'Поправка на возраст'};
const NRS_LEVELS = [['', 'Не оценено'], ['0', '0 — без нарушений'], ['1', '1 — лёгкие'], ['2', '2 — умеренные'], ['3', '3 — тяжёлые']];
const NRS_SEVERITY = [['', 'Не оценено'], ['0','0 — обычные потребности'], ['1','1 — лёгкое'], ['2','2 — умеренное'], ['3','3 — тяжёлое']];
const NRS_RULES = [
  'Для каждого раздела выберите наибольший применимый балл. Потребление оценивается за предшествующую неделю в процентах от обычной потребности.',
  'Нутритивный статус, 1 балл: потеря > 5% за 3 месяца или потребление около 50–75% потребности.',
  'Нутритивный статус, 2 балла: потеря > 5% за 2 месяца, ИМТ 18,5–20,5 с ухудшением общего состояния или потребление 25–60% потребности.',
  'Нутритивный статус, 3 балла: потеря > 5% за 1 месяц или > 15% за 3 месяца, ИМТ < 18,5 с ухудшением общего состояния или потребление 0–25% потребности.',
  'Тяжесть, 1 балл: например, перелом бедра или хроническое заболевание с острым осложнением.',
  'Тяжесть, 2 балла: например, крупная абдоминальная операция, инсульт, тяжёлая пневмония.',
  'Тяжесть, 3 балла: например, тяжёлая травма головы, трансплантация костного мозга, критическое состояние в ОРИТ с APACHE II > 10.'
];
function nrsAssessment() {
  const age = n('age');
  const choices = {nutrition:parse(get('nr_st')),severity:parse(get('nr_sev'))};
  const verified = value => Number.isInteger(value) && value >= 0 && value <= 3 ? value : null;
  const points = {nutrition:verified(choices.nutrition),severity:verified(choices.severity),
    age:Number.isInteger(age) && age >= 18 ? Number(age >= 70) : null};
  return {points, age};
}

reg({
  id: 'sc2', g: 'Шкалы', t: 'Другие шкалы', s: 'CAM-ICU, NEWS2, SAPS II, Чайлд–Пью, MELD, NRS-2002',
  view() {
    const t = get('sc2_t') || 'cam';
    let h = seg('sc2_t', SC2, { def: 'cam', w: 1 });
    if (t === 'cam') h += sec('CAM-ICU — скрининг делирия', `<p class="mini">RASS берётся из раздела <a href="#gcs">«ШКГ и RASS»</a>. При RASS −4 и −5 оценка невозможна.</p>` +
      grid(sel('cam1', [['', 'Не оценено'], ['true', 'Да'], ['no', 'Нет']], {l:'1. Изменение от исходного состояния или колебания за 24 ч'}),
        num('cam2', {l:'2. Ошибки в тесте внимания', u:'из 10', h:'Целое число от 0 до 10'}),
        num('cam4', {l:'4. Ошибки в вопросах и командах', u:'из 5', h:'Целое число от 0 до 5'})) +
      `<p class="mini">3. Уровень сознания оценивается по RASS.</p>`);
    if (t === 'news') h += sec('NEWS2', grid(num('rr'), num('spo2'), num('sbp'), num('hr'), num('t', {l:'Температура'}),
      sel('nw_o2', [['', 'Не указано'], ['true', 'Дополнительный кислород'], ['no', 'Воздух']], {l:'Дыхание'}),
      sel('nw_cvpu', [['', 'Не оценено'], ['no', 'A — бодрствует без новой спутанности'], ['true', 'C, V, P или U']], {l:'Сознание (ACVPU)', w:1})) +
      '<p class="mini">C — новая спутанность, V — реакция на голос, P — на боль, U — реакции нет. Из карты берутся последние значения каждого показателя. Проверьте, что они относятся к одному осмотру.</p>' +
      `<div class="togs">${tog('nw_s2', 'Использовать шкалу SpO₂ 2', 'При подтверждённой газами крови гиперкапнической ДН с назначенной целью SpO₂ 88–92%')}</div>`);
    if (t === 'saps') {
      const window = apacheWindow(), mvKey = window ? 'spMv24' : 'sp_mv';
      h += sec('SAPS II', grid(txt('admit'), txt('admitTime')) +
        '<p class="mini">Для витальных показателей и анализов с известным временем берётся замер с наибольшим баллом. Для точной даты и времени откройте «Новый замер».</p>' +
        grid(sel('spCohort',[['','Не проверено'],['eligible','Нет перечисленных исключений'],['excluded','Есть исключение']],{l:'Применимость прогноза SAPS II',h:'Из исходной выборки исключали пациентов с ожогами, кардиохирургических больных и пациентов блоков коронарной помощи. Только взрослые.',w:1}),
          ...Object.keys(SAPS_RULES).map(key => num(key)),
          sel(mvKey, [['', 'Не оценено'], ['true', 'Была'], ['no', 'Не было']], {l:'ИВЛ, BPAP или CPAP в периоде'}),
          ...(window ? [num('spUo24', {l:'Объём мочи за первые 24 ч',u:'мл'}),
            num('apGcs24', {l:'Наименьшая ШКГ за первые 24 ч',u:'балл.',h:'При седации укажите оценку до седации'}), num('spPf24', {l:'Наименьшее PaO₂/FiO₂ на ИВЛ, BPAP или CPAP',u:'мм рт. ст.'})]
            : [num('uo24'), num('pao2'), num('fio2')]),
          sel('spChr24', [['', 'Не оценено'], ...Object.entries(SAPS_CHRONIC).map(([key,[label]]) => [key,label])],
            {l:'Сопутствующее заболевание', h:'При нескольких выберите наиболее тяжёлое: СПИД → гематологическое → метастатическое',w:1}),
          sel(window ? 'apAdm' : 'a_adm', [['', 'Не указано'], ...Object.entries(SAPS_ADMISSION).map(([key,[label]]) => [key,label])],
            {l:'Тип поступления',w:1})));
    }
    if (t === 'child') {
      const useInr = get('cp_coag') === 'inr';
      h += sec('Чайлд–Пью', grid(num('bili'), num('alb'),
        sel('cp_asc', [['', 'Не оценено'], ...CHILD_ASC], {l:'Асцит'}),
        sel('cp_enc', [['', 'Не оценено'], ...CHILD_ENC], {l:'Печёночная энцефалопатия'}),
        sel('cp_coag', [['pt','Удлинение ПВ · КР РФ'], ['inr','МНО']], {def:'pt',l:'Критерий коагуляции'}),
        useInr ? num('inr') : num('cp_pt', {l:'Удлинение ПВ относительно контроля',u:'с'})));
    }
    if (t === 'meld') h += sec('MELD и MELD-Na', grid(num('bili'), num('inr'), num('cr'), num('na')) +
      sel('meldDial', [['', 'Не указано'], ['true', 'Да'], ['no', 'Нет']], {l:'Критерий диализа для MELD', w:1, h:'За предыдущие 7 дней: ≥ 2 сеансов диализа или 24 ч непрерывного вено-венозного гемодиализа'}));
    if (t === 'nrs') h += sec('NRS-2002 · итоговый этап скрининга',
      grid(sel('nr_st', NRS_LEVELS, {l:'Нарушение нутритивного статуса'}),
        sel('nr_sev', NRS_SEVERITY, {l:'Тяжесть заболевания'}),
        num('age')) +
      det('Как выбрать баллы', steps(NRS_RULES)) +
      det('Первичный скрининг', steps(['ИМТ < 20,5 кг/м²?', 'Была потеря массы за последние 3 месяца?',
        'Снизилось потребление пищи за последнюю неделю?', 'Есть тяжёлое заболевание?']) +
        '<p class="mini">При любом ответе «Да» переходят к итоговому этапу. Если на все вопросы ответили «Нет», скрининг повторяют еженедельно.</p>') +
      '<p class="mini"><a href="#nutr">Открыть mNUTRIC в разделе питания</a></p>');
    return h + `<div id="out"></div>`;
  },
  out() {
    const t = get('sc2_t') || 'cam'; const p = P();
    if (t === 'cam') {
      const cam = camAssessment(), result = cam.result;
      const title = {pos:'Положительный скрининг', neg:'Отрицательный скрининг', coma:'Оценка невозможна'}[result] || 'Оценка не завершена';
      const reason = {pos:'Выполнены признаки 1 и 2 и хотя бы один из признаков 3 и 4.',
        neg:'По введённым признакам критерии CAM-ICU не выполнены.', coma:'При RASS −4 или −5 CAM-ICU откладывают до возможности оценки.'}[result] || 'Для следующего шага: ' + cam.needed + '.';
      const entries = [null, cam.attention, cam.r, cam.thinking];
      const details = CAM_ITEMS.map((label, index) => {
        const status = result === 'coma' ? null : cam.features[index];
        return `${index + 1}. ${label} · ${status == null ? 'не оценено' : status ? 'есть' : 'нет'}${entries[index] == null ? '' : ' (ввод: ' + fmt(entries[index], 2) + ')'}.`;
      });
      return big('CAM-ICU', title, '', reason, result === 'pos' ? 'bad' : result === 'neg' ? 'ok' : '') +
        calcDetails('CAM-ICU', ['Положительный скрининг: 1 и 2 и (3 или 4). Для признака 2 — более 2 ошибок, для признака 4 — более 1. Признак 3 положительный при RASS ≠ 0.', ...details, reason],
          ['https://www.icudelirium.org/resource-downloads/cam-icu-worksheet', 'CAM-ICU · бланк разработчиков']) +
        (result === 'pos' ? call('Проверьте возможные причины делирия и оцените пациента клинически.', 'warn') : '') +
        '<p class="mini"><a href="https://cr.minzdrav.gov.ru/view-cr/742_2" target="_blank" rel="noopener noreferrer">КР РФ по делирию у пожилых · № 742_2, приложение Г1 (CAM)</a></p>';
    }
    if (t === 'news') {
      const {points, inputs} = newsAssessment();
      const {count, total, sum} = scoreCoverage(points, NEWS_ITEMS);
      const any3 = Object.values(points).includes(3);
      const partial = count < total ? '<p class="mini">Оценка неполная. Уже набрано не менее '+sum+' балл. Уточните оставшиеся показатели.</p>' : '';
      const response = sum >= 7 ? call('Высокий балл (≥ 7). Нужна экстренная клиническая оценка.', 'bad')
        : sum >= 5 ? call(count === total ? 'Средний балл (5–6). Нужна срочная клиническая оценка.' : 'Порог 5 баллов уже достигнут. Нужна срочная оценка, итоговый риск может быть выше.', 'warn')
        : any3 ? call('Один параметр набрал 3 балла. Нужна срочная клиническая оценка.', 'warn')
        : count === total ? call(sum === 0 ? '0 баллов. Продолжайте плановое наблюдение.' :
          'Низкий балл (1–4). Оцените пациента и решите, нужно ли участить наблюдение.', 'info') : '';
      const interpretation = calcDetails('Интерпретация NEWS2', [
        '0 — плановое наблюдение. При 1–4 баллах — клиническая оценка для решения о частоте наблюдения.',
        '3 балла по любому одному параметру — отдельный повод для срочной оценки.',
        '5–6 — срочная оценка. 7 и более — экстренная оценка.'
      ], ['https://www.rcp.ac.uk/media/mrllczrj/news2-chart-4_clinical-response-to-news-trigger-thresholds_0.pdf', 'Royal College of Physicians · действия по баллам NEWS2']);
      return scoreResult('NEWS2', points, NEWS_ITEMS, {inputs, notes:['Суммируются баллы по каждому из семи пунктов. Укажите показатели одного осмотра.'],
        source:['https://www.rcp.ac.uk/media/alxev00t/news2-chart-1_the-news-scoring-system_0_0.pdf', 'Royal College of Physicians · таблица NEWS2']}) +
        partial + response + interpretation + basis([[false, 'NEWS2 — раннее выявление ухудшения у взрослых вне ОРИТ', 'Royal College of Physicians, 2017']]);
    }
    if (t === 'saps') {
      const window = apacheWindow(), {points, inputs} = sapsAssessment(window);
      const {count,total,sum} = scoreCoverage(points, SAPS_ITEMS);
      const completed = window && window.end <= Date.now();
      const cohort = get('spCohort');
      const excluded = cohort === 'excluded' || fl('burn') || fl('card_s') || (isN(P().age) && P().age < 18);
      const canPredict = completed && count === total && cohort === 'eligible' && !excluded;
      const notes = [window ? `Окно первых 24 ч: ${apacheDateTime(window.start)} — ${apacheDateTime(window.end)}.`
        : 'Ориентировочная оценка по выбранным суткам. Для оценки за первые 24 ч укажите дату и время поступления в ОРИТ.',
        !isN(points.pf) ? 'Укажите респираторную поддержку. При ИВЛ, BPAP или CPAP требуется PaO₂/FiO₂ на поддержке.' : '',
        'В таблице 17 исходных переменных. Три заболевания сведены в один пункт, за который берётся наибольший балл.'];
      notes.push('Модель Le Gall 1993 оценивает госпитальную летальность в группах взрослых пациентов. Индивидуальный исход по ней не определяется.');
      if (window && !completed) notes.push('Первые 24 ч ещё не закончились.');
      return scoreResult('SAPS II', points, SAPS_ITEMS, {inputs, notes,
        source:['https://jamanetwork.com/journals/jama/article-abstract/409979', 'Le Gall и соавт. · оригинальная публикация']}) +
        (canPredict ? big('Госпитальная летальность по модели', fmt(C.sapsMort(sum) * 100, 1), '%',
          'Исходная популяционная модель SAPS II') + calcDetails('Прогноз SAPS II', [
          `z = −7,7631 + 0,0737 × ${sum} + 0,9971 × ln(${sum} + 1).`,
          `Вероятность = eᶻ / (1 + eᶻ) × 100% = ${fmt(C.sapsMort(sum) * 100, 1)}%.`
        ]) : call(excluded ? 'Пациент относится к группе, исключённой из исходного исследования. Прогноз не выводится.' : 'Для прогноза нужны полные первые 24 ч, все пункты шкалы и проверка применимости модели.', 'warn')) +
        '<p class="mini"><a href="https://pubmed.ncbi.nlm.nih.gov/8254858/" target="_blank" rel="noopener noreferrer">Исходная выборка и исключения SAPS II</a></p>' +
        calcDetails('Ориентиры SAPS II', ['Примеры госпитальной летальности, рассчитанные по исходной формуле Le Gall и соавт.',
          ...[20,40,60,80].map(score => `${score} балл. — около ${fmt(C.sapsMort(score) * 100, 1)}%.`)],
          ['https://jamanetwork.com/journals/jama/article-abstract/409979', 'Le Gall и соавт. · модель SAPS II']);
    }
    if (t === 'child') {
      const {points, items, inputs, useInr} = childAssessment();
      const {count,total,sum} = scoreCoverage(points, items);
      const coagRule = useInr ? 'МНО: < 1,7 / 1,7–2,3 / > 2,3.' : 'Удлинение ПВ: < 4 / 4–6 / > 6 с.';
      const category = sum <= 6 ? ['A','Относительно сохранная функция печени'] :
        sum <= 9 ? ['B','Выраженное нарушение функции печени'] : ['C','Декомпенсация функции печени'];
      return (count === total ? big('Класс Чайлд–Пью', category[0], '', `${sum} балл. · ${category[1]}`) : '') +
        scoreResult('Чайлд–Пью', points, items, {inputs, notes:['Границы для 1 / 2 / 3 баллов.',
          'Общий билирубин: < 34,2 / 34,2–51,3 / > 51,3 мкмоль/л (2 и 3 мг/дл).',
          'Альбумин: > 35 / 28–35 / < 28 г/л.', coagRule, 'Классы по сумме: A — 5–6, B — 7–9, C — 10–15.'],
          source:[LIVER_GUIDELINE, 'КР РФ «Цирроз и фиброз печени» · приложение Г1 (вариант по ПВ)']}) +
        (useInr ? '<p class="mini"><a href="https://www.hepatitisc.uw.edu/pdf/evaluation-staging-monitoring/evaluation-prognosis-cirrhosis/core-concept/all#page=20" target="_blank" rel="noopener noreferrer">Таблица Чайлд–Пью с МНО · University of Washington</a></p>' : '');
    }
    if (t === 'meld') {
      const bilirubin = n('bili'), inr = n('inr'), creatinine = n('cr'), sodium = n('na'), dialysis = binaryAssessment('meldDial');
      const reviewDialysis = dialysis == null;
      const meld = reviewDialysis ? null : C.meldTerms(bilirubin, inr, creatinine, dialysis === true);
      const withNa = C.meldNaTerms(meld?.score, sodium);
      return big('MELD', meld?.score ?? '—', '', meld ? 'баллов' : reviewDialysis ? 'Уточните критерий диализа за последние 7 дней.' : 'Нужны общий билирубин, МНО и креатинин либо критерий диализа') +
        big('MELD-Na', withNa?.score ?? '—', '', withNa ? 'баллов · версия OPTN 2016' : 'Нужны MELD и сывороточный натрий') +
        calcDetails('MELD и MELD-Na', [
          'MELD = 9,57 × ln(креатинин) + 3,78 × ln(билирубин) + 11,2 × ln(МНО) + 6,43.',
          'Креатинин и билирубин переводятся в мг/дл. Нижняя граница всех трёх переменных — 1. Для креатинина верхняя граница — 4 мг/дл, это же значение используется при выполнении критерия диализа.',
          meld ? `9,57 × ln(${fmt(meld.c, 6)}) + 3,78 × ln(${fmt(meld.b, 6)}) + 11,2 × ln(${fmt(meld.i, 6)}) + 6,43 ≈ ${fmt(meld.raw, 4)}. После округления и ограничения 40 баллами: ${meld.score}.` : '',
          'В версии OPTN 2016 поправка на натрий применяется при MELD > 11. Натрий в формуле ограничивается интервалом 125–137 ммоль/л.',
          withNa ? (meld.score <= 11 ? `MELD ≤ 11: поправка равна нулю, результат ${withNa.score}.` :
            `${meld.score} + 1,32 × (137 − ${fmt(withNa.s, 3)}) − 0,033 × ${meld.score} × (137 − ${fmt(withNa.s, 3)}) ≈ ${fmt(withNa.raw, 4)}. После округления и ограничения 40 баллами: ${withNa.score}.`) : ''
        ], [MELD_POLICY, 'OPTN · формула MELD-Na и критерий диализа']) +
        (withNa ? call(withNa.score >= 15 ? 'MELD-Na ≥ 15. При прогрессирующей печёночной недостаточности на фоне цирроза это один из критериев оценки показаний к трансплантации по КР РФ.' :
          'MELD-Na ниже 15. При жизнеугрожающих осложнениях цирроза показания к направлению на трансплантацию оцениваются отдельно.', 'info') : '') +
        `<p class="mini"><a href="${LIVER_GUIDELINE}" target="_blank" rel="noopener noreferrer">КР РФ «Цирроз и фиброз печени» · раздел 3.4 и приложение Г2</a></p>`;
    }
    if (t === 'nrs') {
      const {points, age} = nrsAssessment();
      const {count,total,sum} = scoreCoverage(points, NRS_ITEMS);
      return scoreResult('NRS-2002', points, NRS_ITEMS, {
        inputs:{age:`${age} лет`},notes:['Сумма баллов нутритивного статуса и тяжести заболевания. В возрасте 70 лет и старше добавляется 1 балл.'],
        source:['https://www.espen.org/documents/Screening.pdf#page=6', 'ESPEN · исходная таблица NRS-2002']
      }) + (count === total ? call(sum >= 3 ? 'Нутритивный риск выявлен. Требуется план нутритивной поддержки.' :
        'Сумма ниже порога 3 баллов. Повторите скрининг через неделю.', sum >= 3 ? 'warn' : 'info') : '') + nutritionRiskSource();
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
  sum() { const level = rassLevel(); return level ? `RASS ${rassText(level.score)}` : ''; },
  view() {
    const id = get('sd_d') || 'prop1'; const g = SEDS[id];
    return sec('Калькулятор', sel('sd_d', Object.entries(SEDS).map(([k, v]) => [k, v.t]), { l: 'Препарат', def: 'prop1', w: 1 }) + grid(num('sd_mg', { l: 'В шприце', u: 'мг', ph: String(g.mg).replace('.', ',') }), num('sd_ml', { l: 'Объём', u: 'мл', ph: String(g.ml) }), num('weight'), num('sd_dose', { l: 'Доза', u: sdU(id), h: '→ скорость' }), num('sd_rate', { l: 'или скорость', u: 'мл/ч', h: '→ доза' }))) +
      sec('Цель седации', grid(sel('rass', [['', 'Не оценено'], ...RASS], {l:'RASS сейчас'}),
        sel('sd_target', [['', 'Индивидуальная цель не указана'], ...RASS], {l:'Назначенная цель RASS'})) +
        `<div class="togs">${tog('sd_deep', 'Есть показания к глубокой седации', 'постгипоксическая энцефалопатия, рефрактерный эпистатус, рефрактерная внутричерепная гипертензия, миоплегия')}${tog('sd_icp', 'Внутричерепная гипертензия / острый период постгипоксической энцефалопатии')}</div>`) + `<div id="out"></div>`;
  },
  out() {
    const id = get('sd_d') || 'prop1'; const g = SEDS[id]; const w = P().weight;
    const mg = n('sd_mg') ?? g.mg, ml = n('sd_ml') ?? g.ml;
    const ds = n('sd_dose'), rt = n('sd_rate');
    const perKg = g.u !== 'mgh', micrograms = g.u === 'mcgkgh';
    let h = '';
    if (!(mg > 0) || !(ml > 0)) h += call('Количество препарата и объём раствора должны быть больше нуля.', 'bad');
    else if (ds < 0 || rt < 0) h += call('Доза и скорость должны быть неотрицательными.', 'bad');
    else if (perKg && !(w > 0)) h += call('Для пересчёта дозы на кг укажите массу тела больше нуля.');
    else {
      const c = sdConc(mg, ml), shownConc = micrograms ? c * 1000 : c;
      if (infusionMismatch(ds,rt,sdRate(id,ds,c,w))) h += call(infusionWarning,'bad');
      const unit = micrograms ? 'мкг/мл' : 'мг/мл';
      const weightFactor = perKg ? ` × ${fmt(w, 6)} кг` : '';
      const usedDefault = n('sd_mg') === null || n('sd_ml') === null;
      h += res('Концентрация', fmt(shownConc, 6), unit, `${fmt(mg, 6)} мг в ${fmt(ml, 6)} мл`) +
        calcDetails('Концентрация', [
          usedDefault ? 'Для пустых полей использованы значения из шаблона. Сверьте разведение с этикеткой шприца.' : '',
          `${fmt(mg, 6)} мг${micrograms ? ' × 1000 мкг/мг' : ''} / ${fmt(ml, 6)} мл ≈ ${fmt(shownConc, 6)} ${unit}`
        ]);
      if (isN(ds)) {
        const speed = fmt(sdRate(id, ds, c, w), 3);
        h += big('Скорость', speed, 'мл/ч', `для ${fmt(ds, 6)} ${sdU(id)}`, ds > g.mx ? 'bad' : '') +
          calcDetails('Скорость', [
            `Скорость = доза${perKg ? ' × масса' : ''} / концентрация.`,
            `(${fmt(ds, 6)} ${sdU(id)}${weightFactor}) / ${fmt(shownConc, 6)} ${unit} ≈ ${speed} мл/ч`
          ]);
      }
      if (isN(rt)) {
        const dose = sdDose(id, rt, c, w), shownDose = fmt(dose, 3);
        h += big('Доза', shownDose, sdU(id), `при ${fmt(rt, 6)} мл/ч`, dose > g.mx ? 'bad' : dose > g.r[1] ? 'warn' : 'ok') +
          calcDetails('Доза', [
            `Доза = скорость × концентрация${perKg ? ' / масса' : ''}.`,
            `${fmt(rt, 6)} мл/ч × ${fmt(shownConc, 6)} ${unit}${perKg ? ' / ' + fmt(w, 6) + ' кг' : ''} ≈ ${shownDose} ${sdU(id)}`
          ]);
      }
      const st = [g.r[0], (g.r[0] + g.r[1]) / 2, g.r[1]];
      h += `<div class="scroll"><table class="tb"><thead><tr><th>Доза, ${sdU(id)}</th>${st.map(d => `<th>${fmt(d, 2)}</th>`).join('')}</tr></thead><tbody><tr><td>мл/ч</td>${st.map(d => `<td><b>${fmt(sdRate(id, d, c, w), 1)}</b></td>`).join('')}</tr></tbody></table></div>`;
      h += call(`${g.kr ? kr('sed') : nokr()}<b>${g.t}:</b> ${g.n}`, 'info');
      if (id === 'dex') h += '<p class="mini"><a href="https://mirpharm.ru/file/655/download?lang=en" target="_blank" rel="noopener noreferrer">Дексмедетомидин · инструкция РФ, дозирование и приготовление раствора</a></p>';
      if (id.startsWith('prop') && isN(rt)) h += res('Калории пропофола', fmt(rt * 24 * 1.1), 'ккал/сут', '≈ 1,1 ккал/мл (10% жировая эмульсия) — учитывается в «Питании» само');
    }
    const interruption = on('sd_icp') ? `${kr('sed')}При внутричерепной гипертензии и в остром периоде постгипоксической энцефалопатии седацию не прерывать.` :
      on('sd_deep') ? 'Проверьте сохраняющиеся показания к глубокой седации перед решением о пробе пробуждения.' :
        `${kr('sed')}Ежедневно оценивать возможность прерывания седации и включать пробу пробуждения в протокол отлучения от ИВЛ.`;
    h += sec('Седация', rassResult() + steps([`${kr('sed')}Регулярно оценивать уровень седации по RASS; лёгкая седация, если нет показаний к глубокой.`, interruption, `${kr('sed')}Пропофол или дексмедетомидин вместо бензодиазепинов; при возбуждении и риске делирия — дексмедетомидин.`, `${kr('sed')}Рутинный мониторинг ЭЭГ / BIS для седации не рекомендуется.`, `${nokr()}Сначала обезболивание (аналгоседация): оценка боли по BPS / CPOT у пациентов на ИВЛ.`]));
    return h + basis([[true, 'Цель RASS −2…0, ежедневное прерывание, выбор препаратов, дозы пропофола, дексмедетомидина и мидазолама', 'sed'], [false, 'Дозы опиоидов и кетамина, оценка боли BPS / CPOT', 'PADIS (SCCM) 2018']]);
  }
});
