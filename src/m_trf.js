/* Журнал трансфузий использует записи «Кровь и компоненты» гидробаланса. */
RU.o1134 = 'Приказ Минздрава России от 20.10.2020 № 1134н';
RU.o730 = 'Приказ Минздрава России от 17.08.2026 № 730н';
const TRC = {
  rbc: {t:'Эритроцитсодержащие', n:'Эритроцитная взвесь', re:/эритр|эр\.?\s*(взв|масс)|ЭМОЛТ|(?:^|\s)Э[ВМ](?:\s|$)/i},
  ffp: {t:'СЗП', n:'СЗП', re:/СЗП|плазм/i},
  plt: {t:'Тромбоциты', n:'Тромбоконцентрат', re:/тромбо/i},
  cryo: {t:'Криопреципитат', n:'Криопреципитат', re:/крио/i},
  oth: {t:'Другое', n:'Другой компонент'}
};
const TRX = [['', 'нет'], ['feb', 'фебрильная негемолитическая'], ['all', 'аллергическая (крапивница, зуд)'], ['ana', 'анафилактическая'], ['hem', 'гемолитическая'], ['taco', 'перегрузка объёмом (TACO)'], ['trali', 'TRALI'], ['oth', 'другая']];
const trReaction = code => TRX.find(([key]) => key === code)?.[1] || 'не уточнена';
const ord730 = iso => iso >= '2027-01-01';
const trOrder = iso => ord730(iso) ?
  ['https://www.consultant.ru/document/cons_doc_LAW_544399/', RU.o730] :
  ['https://base.garant.ru/74900960/', RU.o1134];
const trComp = x => Object.hasOwn(TRC, x.cmp) ? x.cmp :
  Object.keys(TRC).find(k => TRC[k].re?.test(x.t || '')) || 'oth';
const trCount = value => { const n = parse(value); return Number.isSafeInteger(n) && n > 0 ? n : null; };
const trVolume = value => { const ml = parse(value); return ml > 0 ? ml : null; };
const trTime = time => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time || '') ? time : '';
function trList(patient = P()) {
  const out = [];
  for (const iso of Object.keys(patient.days).sort()) {
    (patient.days[iso]?.bal?.in || []).forEach((x, i) => {
      if (x.c !== 'blood') return;
      const ml = trVolume(x.ml), n = trCount(x.n), tm = trTime(x.tm);
      if (ml === null && n === null && !x.t) return;
      const ts = tm ? new Date(`${iso}T${tm}`).getTime() : null;
      out.push({...x, iso, i, k:trComp(x), n, ml, tm, ts:isN(ts) ? ts : null});
    });
  }
  return out;
}
function trSum(rows) {
  const sums = {};
  for (const x of rows) {
    const sum = sums[x.k] ||= {n:0, ml:0, missingN:0, missingMl:0};
    sum.n += x.n ?? 0;
    sum.ml += x.ml ?? 0;
    sum.missingN += Number(x.n === null);
    sum.missingMl += Number(x.ml === null);
  }
  return sums;
}
function trWindow(rows, end, hours) {
  const start = end - hours * 3600000;
  return rows.filter(x => x.ts !== null && x.ts > start && x.ts <= end);
}
function trTotals(sums) {
  const total = {n:0, ml:0, missingN:0, missingMl:0};
  for (const component of Object.values(sums)) {
    for (const key of Object.keys(total)) total[key] += component[key];
  }
  return total;
}
const trTxt = sums => Object.entries(sums).map(([k, o]) => `${TRC[k].t}: ${o.n ? fmt(o.n) + ' доз.' : 'дозы не указаны'}${o.missingN && o.n ? ' (частично)' : ''}, ${o.ml ? fmt(o.ml, 2) + ' мл' : 'объём не указан'}${o.missingMl && o.ml ? ' (частично)' : ''}`).join('; ');

function trEventText(row) {
  return `${row.t} ${row.n ? fmt(row.n) + ' доз. · ' : ''}${row.ml ? fmt(row.ml, 2) + ' мл' : 'объём не указан'}${row.tm ? ' в ' + row.tm : ''}${row.rx ? ' — реакция: ' + trReaction(row.rx) : ''}`;
}
function trDialog(k, patient, iso, record) {
  const T = TRC[k];
  const recorded = record || {};
  const time = record ? trTime(record.tm) : iso === today() ? hhmm() : '';
  const reactionOptions = TRX.map(([v,t]) => `<option value="${v}" ${recorded.rx === v ? 'selected' : ''}>${t}</option>`).join('');
  const input = (id, label, value, mode, unit = '') => `<label class="fld"><span class="fl">${label}</span><span class="fi"><input id="${id}" type="text" inputmode="${mode}" value="${esc(value ?? '')}">${unit ? '<em>' + unit + '</em>' : ''}</span></label>`;
  const html = `<h3>${esc(recorded.t || T.n)} · ${dRu(iso)}</h3><div class="grid"><label class="fld"><span class="fl">Время начала</span><span class="fi"><input id="trT" type="time" value="${time}"></span></label>` +
    input('trN','Фактические дозы',record ? trCount(record.n) : 1,'numeric') +
    input('trV','Фактический объём',trVolume(recorded.ml),'decimal','мл') +
    input('trB','№ контейнера',recorded.bag,'text') +
    (k === 'oth' ? input('trNm','Название',recorded.t,'text') : '') + '</div>' +
    '<p class="mini">Объём вводится по факту. Время можно оставить пустым, если оно неизвестно.</p>' +
    `<div class="togs">${k === 'rbc' ? `<label class="tog"><input id="trC" type="checkbox" ${recorded.chk ? 'checked' : ''}><span class="tg"></span><span class="tl"><span>Проверка AB0, резуса и пробы на совместимость выполнены</span></span></label>` : ''}${k !== 'cryo' || ord730(iso) ? `<label class="tog"><input id="trP" type="checkbox" ${recorded.bio ? 'checked' : ''}><span class="tg"></span><span class="tl"><span>Биологическая проба выполнена</span></span></label>` : ''}</div>` +
    `<label class="fld w"><span class="fl">Реакция / осложнение</span><span class="fi"><select id="trR">${reactionOptions}</select></span></label><p class="mini" id="trErr" role="alert"></p>`;
  dlg(html, [{t:'Отмена'}, {t:'Сохранить',cls:'pri',
    validate:() => {
      const doses = $('#trN').value.trim(), volume = $('#trV').value.trim();
      const error = doses && trCount(doses) === null ? 'Количество доз должно быть положительным целым числом.' :
        volume && trVolume(volume) === null ? 'Введите положительный фактический объём.' :
        !record && (!doses || !volume) ? 'Укажите фактические дозы и объём для новой записи.' : '';
      $('#trErr').textContent = error;
      return !error;
    },
    f:() => {
      const details = {
        c:'blood', cmp:k, t:$('#trNm')?.value.trim() || recorded.t || T.n, ml:trVolume($('#trV').value),
        n:trCount($('#trN').value), tm:trTime($('#trT').value), bag:$('#trB').value.trim(),
        chk:$('#trC')?.checked ?? null, bio:$('#trP')?.checked ?? null, rx:$('#trR').value
      };
      if (record) {
        Object.assign(record, details);
        const event = patient.events?.find(item => record.trEvent && item.id === record.trEvent);
        if (event) event.t = trEventText(record);
      } else {
        details.trEvent = uid();
        patient.days[iso].bal.in.push(details);
        (patient.events ||= []).push({id:details.trEvent,d:iso,cat:'transf',t:trEventText(details)});
      }
      save(); render(true); toast('Трансфузия сохранена в журнале и гидробалансе');
    }}]);
}
A.trAdd = b => { const patient = P(); D(); trDialog(b.dataset.k, patient, patient.day); };
A.trRx = b => {
  const [iso, index] = b.dataset.r.split('|');
  const patient = P(), record = patient.days[iso]?.bal?.in?.[+index];
  if (record?.c === 'blood') trDialog(trComp(record), patient, iso, record);
};

function trPeriod(label, rows, note = '') {
  const sums = trSum(rows), total = trTotals(sums);
  const doses = total.n ? fmt(total.n) + ' доз.' : total.missingN ? 'дозы не указаны' : '0 доз.';
  const volume = total.ml ? fmt(total.ml, 2) + ' мл' : total.missingMl ? 'объём не указан' : '0 мл';
  const details = [trTxt(sums), total.missingN ? `Без числа доз: ${total.missingN} зап.` : '',
    total.missingMl ? `Без объёма: ${total.missingMl} зап.` : '', note].filter(Boolean).join(' · ');
  return res(label, doses + ' · ' + volume, '', details);
}

function trLabs(kind, field, title, iso, rows, unit) {
  const relevant = rows.filter(x => x.k === kind);
  if (!relevant.length || relevant.some(x => !x.tm)) return '';
  const sorted = relevant.map(x => x.tm).sort();
  const values = hist(field, P().days[iso]).filter(x => isN(x.v) && trTime(x.t));
  const before = values.filter(x => x.t < sorted[0]).at(-1);
  const later = values.find(x => x.t > sorted.at(-1));
  if (!before && !later) return '';
  const show = x => x ? `${fmt(x.v, 2)} (${x.t})` : '—';
  return res(title, `${show(before)} → ${show(later)}`, unit, 'Замеры до первого и после начала последнего введения. Время окончания не учитывается.');
}

reg({
  id:'trf', g:'Кровь и гемостаз', t:'Трансфузии: учёт', s:'компоненты, дозы и объём за сутки, 24 часа и весь период',
  sum() {
    const rows = trList().filter(x => x.iso === P().day);
    const total = trTotals(trSum(rows));
    return rows.length ? `${total.n ? fmt(total.n) + ' доз. · ' : ''}${total.ml ? fmt(total.ml, 2) + ' мл' : fmt(rows.length) + ' зап.'}` : '';
  },
  view() {
    return sec('Записать трансфузию', `<div class="cprbtns">${Object.entries(TRC).map(([k,T]) =>
      `<button type="button" class="btn${k === 'rbc' ? ' pri' : ''}" data-a="trAdd" data-k="${k}">+ ${T.n}</button>`).join('')}</div>` +
      '<p class="mini">Журнал и гидробаланс используют одну запись на каждое введение. <a href="#mtp">Критерии массивной трансфузии</a></p>') + '<div id="out"></div>';
  },
  out() {
    const patient = P(), rows = trList(), iso = patient.day;
    const daily = rows.filter(x => x.iso === iso);
    const end = iso === today() ? Date.now() : new Date(iso + 'T23:59:59.999').getTime();
    const rolling = trWindow(rows, end, 24);
    const endLabel = iso === today() ? hhmm() : '23:59';
    const unplaced = rows.filter(x => x.ts === null && (x.iso === iso || x.iso === dAdd(iso,-1))).length;
    let h = sec('Итоги', trPeriod('За сутки ' + dRu(iso), daily) +
      trPeriod('За 24 ч до ' + endLabel, rolling, unplaced ? `Записей без времени в этих двух датах: ${unplaced}. Они учтены в календарных итогах.` : '') +
      trPeriod('За весь период', rows) +
      calcDetails('Итоги трансфузий', [
        'Суммируются записанные дозы и фактические мл по компонентам. Сутки — выбранная дата. Всего — все даты в карте.',
        '24 ч — скользящее окно до текущего времени сегодня или до конца выбранной прошлой даты. Записи без времени исключаются из окна.'
      ]));
    const sD = trSum(daily), s24 = trSum(rolling), rbc24 = s24.rbc?.n ?? 0;
    if (rbc24 >= 10) h += call(`За 24 ч записано как минимум ${fmt(rbc24)} доз эритроцитов. В КР ФАР ≥ 10 доз за сутки — один из количественных признаков массивной трансфузии. Решение об активации протокола принимают по клиническим признакам. ${bloodSource(BLOOD_SHOCK_SOURCE)}`, 'warn');
    if (patient.weight > 0 && sD.ffp?.ml) h += res('СЗП за сутки на кг', fmt(sD.ffp.ml / patient.weight, 2), 'мл/кг', sD.ffp.missingMl ? 'Объём указан частично' : '') +
      calcDetails('СЗП за сутки на кг', [`${fmt(sD.ffp.ml, 2)} мл / ${fmt(patient.weight, 2)} кг ≈ ${fmt(sD.ffp.ml / patient.weight, 2)} мл/кг.`]);
    if (s24.rbc?.n && s24.ffp?.n && !s24.rbc.missingN && !s24.ffp.missingN && !unplaced) {
      const ratio = fmt(s24.rbc.n / s24.ffp.n, 2);
      h += res('Эритроциты : СЗП за 24 ч', ratio + ' : 1', '', 'По записанным дозам') +
        calcDetails('Соотношение доз эритроцитов и СЗП', [`${fmt(s24.rbc.n)} / ${fmt(s24.ffp.n)} ≈ ${ratio}.`]);
    }
    h += trLabs('rbc','hb','Hb по времени введения',iso,daily,'г/л') +
      trLabs('plt','plt','Тромбоциты по времени введения',iso,daily,'×10⁹/л');
    const byDay = {};
    for (const row of rows) (byDay[row.iso] ||= []).push(row);
    h += sec('Журнал', Object.keys(byDay).reverse().map(day => `<h4>${dRu(day)}</h4><div class="rs">${byDay[day]
      .sort((a,b) => (a.tm || '99:99').localeCompare(b.tm || '99:99'))
      .map(x => `<div class="res${x.rx ? ' bad' : ''}"><span class="rl">${x.tm ? `<b>${x.tm}</b> ` : ''}${esc(x.t || TRC[x.k].n)}
        <small>${[x.n ? fmt(x.n) + ' доз.' : 'дозы не указаны', x.tm ? '' : 'время не указано', x.bag ? '№ ' + esc(x.bag) : '',
          x.chk ? 'совместимость ✓' : '', x.bio ? 'биопроба ✓' : '', x.rx ? 'реакция: ' + trReaction(x.rx) : ''].filter(Boolean).join(' · ')}</small></span>
        <span class="rv">${x.ml ? fmt(x.ml, 2) + ' мл' : 'объём не указан'} <button type="button" class="chip" data-a="trRx" data-r="${x.iso}|${x.i}">Изменить</button></span></div>`).join('')}</div>`).join('') || '<p class="mini">Записей пока нет.</p>');
    const orderNotes = ord730(iso) ? '' : steps([
      'По № 1134н биопроба проводится перед каждой новой единицей, включая экстренную трансфузию. Для криопреципитата предусмотрено исключение.',
      'При биопробе первые 15 минут переливают со скоростью 2 мл/мин с наблюдением. При признаках реакции переливание прекращают.',
      'После трансфузии дважды за 2 часа контролируют температуру, АД, пульс, диурез и цвет мочи.'
    ]);
    return h + sec('Порядок трансфузии', '<p class="mini">Документ, применимый на выбранную дату. Сверяйте порядок биопробы, совместимость и наблюдение с действующим документом.</p>' + orderNotes +
      src(bloodSource(trOrder(iso))) +
      '<p class="mini"><a href="#anem">Анемия</a> · <a href="#coag">Гемостаз</a> · <a href="#plt">Тромбоцитопения</a></p>');
  }
});

// Excel и дневник используют те же записи и отмечают пропущенные величины.
{
  const x0 = extraSheets;
  extraSheets = function () {
    const sheets = x0(), rows = trList();
    if (rows.length) {
      const sheet = [{c:['Дата','Время','Компонент','Доз','Объём, мл','№ контейнера','Пробы на совместимость','Биопроба','Реакция'],s:1}];
      for (const x of rows) sheet.push({c:[dRu(x.iso),x.tm,x.t,x.n ?? '',x.ml ?? '',x.bag || '',x.chk ? 'да' : '',x.bio ? 'да' : '',x.rx ? trReaction(x.rx) : '']});
      sheets.push(['Трансфузии',sheet,[12,8,22,6,10,16,14,10,22]]);
    }
    return sheets;
  };
  const d0 = diaryText;
  diaryText = function (...args) {
    const text = d0(...args), rows = trList().filter(x => x.iso === P().day);
    if (!rows.length) return text;
    const weight = P().weight, sums = trSum(rows);
    const perKg = weight > 0 && sums.ffp?.ml ? ` (СЗП ${fmt(sums.ffp.ml / weight, 2)} мл/кг по учтённому объёму)` : '';
    const reactions = rows.filter(x => x.rx).map(x => trReaction(x.rx));
    return text + `\nТрансфузии: ${trTxt(sums)}${perKg}${reactions.length ? '; реакции: ' + reactions.join(', ') : ''}.`;
  };
}

/* ФАР «Гиповолемический шок у взрослых», рекомендации 10 и 43–46. */
const MTP_ABC = {
  penetrating:'Пенетрирующий механизм травмы',
  sbp:'Систолическое АД < 90 мм рт. ст.',
  hr:'ЧСС > 120 уд./мин',
  fast:'Положительный FAST'
};
const MTP_CLINICAL = {
  mtp_unstable:'Стойкая гемодинамическая нестабильность',
  mtp_control:'Активное кровотечение, требующее операции или эмболизации',
  mtp_mechanism:'Очевидная массивная кровопотеря по механизму травмы'
};
const MTP_SOURCE = ['https://intensive-care.ru/index.php/acc/article/view/636', 'ФАР · «Гиповолемический шок у взрослых», 2024'];
const MTP_CHOICES = [['','Не оценено'], ['true','Да'], ['no','Нет']];

function mtpAssessment() {
  const shock = binaryAssessment('mtp_shock'), trauma = binaryAssessment('mtp_trauma');
  const sbp = n('mtp_sbp'), hr = n('mtp_hr'), loss = n('mtp_loss'), volume = n('mtp_volume');
  const points = {
    penetrating:binaryAssessment('mtp_penetrating'),
    sbp:sbp > 0 ? sbp < 90 : null,
    hr:hr > 0 ? hr > 120 : null,
    fast:binaryAssessment('mtp_fast')
  };
  for (const key of Object.keys(points)) if (points[key] !== null) points[key] = Number(points[key]);
  const abc = scoreCoverage(points, MTP_ABC);
  const percent = loss !== null && loss >= 0 && volume > 0 ? 100 * (loss / volume) : null;
  const checklist = Object.entries(MTP_CLINICAL)
    .filter(([key]) => key !== 'mtp_mechanism' || trauma === true)
    .map(([key,label]) => ({label, status:binaryAssessment(key)}));
  if (trauma === true) checklist.push({label:'ABC ≥ 2 баллов', status:abc.sum >= 2 ? true : abc.count === abc.total ? false : null});
  checklist.push({label:'Оценочная кровопотеря > 40% ОЦК', status:percent === null ? null : loss > 0.4 * volume});
  const found = checklist.filter(item => item.status === true);
  const pending = trauma === null || checklist.some(item => item.status === null);
  return {shock, trauma, sbp, hr, loss, volume, percent, points, abc, checklist, found, pending};
}

function shockIndexResult(hr, sbp, {postpartum = false, confounded = false} = {}) {
  const index = C.shockIndex(hr, sbp);
  if (index === null) return call('Для шокового индекса нужны положительные ЧСС и систолическое АД одного осмотра.');
  const high = postpartum ? index > 1 : index >= 0.9;
  const [lowRef, highRef] = postpartum ? [0.7, 0.9] : [0.5, 0.7];
  const range = `референсного диапазона ${fmt(lowRef, 1)}–${fmt(highRef, 1)}${postpartum ? ' после родов' : ' у взрослых'}.`;
  const relative = index < lowRef ? 'Ниже ' : index > highRef ? 'Выше ' : 'В пределах ';
  let note;
  if (confounded) note = 'Интерпретация ограничена: изменена реакция ЧСС на гиповолемию.';
  else if (postpartum && high) note = 'При массивном акушерском кровотечении > 1,0 помогает оценить риск потребности в трансфузии.';
  else if (!postpartum && index >= 1) note = 'При кровопотере ≥ 1,0 более специфично для значимой кровопотери, чем ≥ 0,9.';
  else if (!postpartum && high) note = 'При кровопотере ≥ 0,9 — маркер значимой кровопотери по комментарию ФАР.';
  else note = relative + range;
  return res('Шоковый индекс', fmt(index, 3), '', note, high || confounded ? 'warn' : '') +
    calcDetails('Шоковый индекс', [
      'ШИ = ЧСС / систолическое АД.',
      `${fmt(hr, 3)} уд./мин / ${fmt(sbp, 3)} мм рт. ст. ≈ ${fmt(index, 3)}.`,
      'Используйте ЧСС и систолическое АД одного осмотра.',
      postpartum ? 'Послеродовой референс и порог относятся к акушерскому контексту.' :
        'Сопоставляйте индекс с перфузией и динамикой. Бета-блокаторы, аритмии, нарушения проводимости и кардиостимуляция могут ограничивать интерпретацию.',
      postpartum ? '' : 'В рекомендации 46 ФАР и комментарии к ней указан разный знак порога 0,9. Здесь порог из комментария используется как маркер кровопотери. Критерии активации приведены отдельно по рекомендациям 43–45.'
    ], postpartum ? BLOOD_PPH_SOURCE : MTP_SOURCE);
}

function mtpActivation(a) {
  const statuses = a.checklist.map(item => res(item.label, item.status === true ? 'Есть' : item.status === false ? 'Нет' : 'Не оценено', '', '', item.status === true ? 'warn' : '')).join('');
  let message = '';
  if (a.shock === true && a.found.length) message = call('Отмечен как минимум один критерий ФАР при геморрагическом шоке. Сверьте активацию с локальным протоколом.', 'bad');
  else if (a.shock !== true) message = call('Критерии активации в этом блоке относятся к геморрагическому шоку. Уточните клинический контекст.');
  else message = call(a.pending ? 'Пока нет подтверждённого критерия. Оценка неполная.' : 'По введённым данным критерии в этом перечне не отмечены.');
  return sec('Критерии активации', message + statuses + src(bloodSource(MTP_SOURCE)) +
    '<p class="mini">В журнале трансфузий отражены уже введённые дозы.</p>');
}

reg({
  id:'mtp', g:'Кровь и гемостаз', t:'Массивная трансфузия', s:'критерии ФАР, ABC и шоковый индекс',
  view() {
    return sec('Клинический контекст', grid(
      sel('mtp_shock', MTP_CHOICES, {l:'Геморрагический шок'}),
      sel('mtp_trauma', MTP_CHOICES, {l:'Травма'}))) +
      sec('Критерии и замеры', grid(
        num('mtp_sbp', {l:'Систолическое АД',u:'мм рт. ст.'}),
        num('mtp_hr', {l:'ЧСС',u:'уд./мин'})) +
        '<p class="mini">Введите ЧСС и АД одного осмотра. Для шкалы ABC используйте значения при поступлении.</p>' +
        tog('mtp_siConfound','Есть факторы, меняющие реакцию ЧСС', 'Например, β-блокаторы, аритмия или кардиостимуляция') +
        grid(...Object.entries(MTP_CLINICAL).filter(([key]) => key !== 'mtp_mechanism' || binaryAssessment('mtp_trauma') === true)
          .map(([key,label]) => sel(key, MTP_CHOICES, {l:label,w:1}))) +
        (binaryAssessment('mtp_trauma') === true ? grid(
          sel('mtp_penetrating', MTP_CHOICES, {l:'Пенетрирующий механизм'}),
          sel('mtp_fast', [['','Не оценено'], ['true','Положительный'], ['no','Отрицательный']], {l:'FAST'})) : '')) +
      sec('Оценка кровопотери', grid(num('mtp_loss', {l:'Оценочная кровопотеря',u:'мл'}), num('mtp_volume', {l:'Оценочный ОЦК',u:'мл'}))) +
      '<div id="out"></div>';
  },
  out() {
    const a = mtpAssessment();
    let h = mtpActivation(a);
    if (a.trauma === true) h += sec('ABC · взрослая травма', scoreResult('ABC', a.points, MTP_ABC, {
      inputs:{sbp:a.sbp > 0 ? `${fmt(a.sbp, 3)} мм рт. ст.` : '', hr:a.hr > 0 ? `${fmt(a.hr, 3)} уд./мин` : ''},
      notes:['Каждый признак даёт 1 балл. Сумма ≥ 2 — скрининговый порог потребности в массивной трансфузии в течение 24 часов.',
        'Расчёт следует ФАР: АД < 90 и ЧСС > 120. В исходной публикации Nunez границы включены (≤ 90 и ≥ 120).'],
      source:MTP_SOURCE
    }) + src(bloodSource(['https://pubmed.ncbi.nlm.nih.gov/19204506/', 'Nunez и соавт. · исходная шкала ABC'])));
    h += sec('Шоковый индекс', shockIndexResult(a.hr, a.sbp, {confounded:on('mtp_siConfound')}));
    if (a.percent !== null) h += res('Доля оценочной кровопотери', fmt(a.percent, 3), '% ОЦК') +
      calcDetails('Доля кровопотери', [`100 × ${fmt(a.loss, 3)} мл / ${fmt(a.volume, 3)} мл ≈ ${fmt(a.percent, 3)}% ОЦК.`], MTP_SOURCE);
    else if (a.loss !== null || a.volume !== null) h += call('Для расчёта доли нужны неотрицательная кровопотеря и положительный ОЦК.');
    return h + '<p class="mini"><a href="#trf">Открыть журнал трансфузий</a> · <a href="#coag">Коррекция гипокоагуляции</a></p>';
  }
});
