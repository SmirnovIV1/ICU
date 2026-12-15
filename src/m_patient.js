/* Главная, пациент, почки */
let offlineText = '';
const ICON = {
  'Пациент': '<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0"/>',
  'Шкалы': '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  'Питание': '<path d="M7 3v8a3 3 0 0 0 3 3v7M7 3v5m3-5v5m0 0H7M17 3c-2 2-2 6 0 8v10"/>',
  'Инфузия и баланс': '<path d="M9 2h6v4l-1 1v3H10V7L9 6zM10 10h4v8a2 2 0 0 1-4 0zM12 20v2"/>',
  'Электролиты и КОС': '<path d="M5 12h4l2-6 2 12 2-6h4"/>',
  'Кровь': '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11Z"/>',
  'Гемодинамика': '<path d="M3 12h4l2-5 3 10 2-5h7"/>',
  'Профилактика': '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>',
  'Катетеры и карта': '<path d="M4 4h16v16H4zM8 9h8M8 13h8M8 17h5"/>',
};
const ico = g => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[g] || ''}</svg>`;

reg({
  id: 'home', t: 'Разделы', view() {
    const p = P();
    let h = '';
    h += `<div class="hsrch"><input type="search" id="hs" placeholder="Показатель, шкала, раздел" autocomplete="off" aria-label="Поиск по приложению"><a class="btn" href="#quick">+ Замер</a></div>
      <div id="hres">${findStart()}</div>`;
    h += `<p class="mini hlink" id="offlineStatus" role="status">${offlineText}</p>`;
    h += workspaceActions()+deskVitals();
    if(!realCards)h += backupBanner();
    if (p.day !== today()) h += `<div class="call info bb">Вы смотрите сутки <b>${dRu(p.day)}</b> — данные вносятся в них. <button type="button" class="btn sm" data-a="dayToday">К сегодняшним</button></div>`;
    h += '<section id="myTools" aria-label="Мои инструменты">'+toolPanel()+'</section>';
    h += wardShortcuts() + welcomeCard();
    const miss = ['age', 'height', 'weight'].filter(k => !isN(p[k]));
    if (miss.length || p.name.startsWith('Пациент ')) h += `<a class="start" href="#pt"><b>Начните с данных пациента</b><span>Пол, возраст, рост и масса нужны почти всем расчётам — их достаточно ввести один раз.</span></a>`;
    h += '<div class="catalogTitle"><b>Все разделы</b><button class="btn sm ghost" data-a="findExpand">Развернуть все</button></div>';
    for (const g of deskGroups()) {
      const ms = MODS.filter(m => m.g === g && !(typeof deptHidden === 'function' && deptHidden(m.id)));
      if (!ms.length) continue;
      h += `<details class="grp catalog"><summary>${ico(g)}${g}<small>${ms.length}</small></summary><div class="tiles">${ms.map(m => { let s = ''; try { s = m.sum ? m.sum() : ''; } catch (e) { } return `<a class="tile" href="#${m.id}"><b>${m.t}</b><span>${s || m.s || ''}</span></a>`; }).join('')}</div></details>`;
    }
    h += `<p class="disc">Справочник помогает считать и ничего не назначает: дозы и пороги сверяйте с инструкцией к препарату, клиническими рекомендациями и протоколами отделения. Данные хранятся только на этом устройстве. <a href="#about">О справочнике и источниках</a></p>`;
    return h;
  }
});

const PT_BMI_SOURCE = ['https://cr.minzdrav.gov.ru/view-cr/28_3','КР Минздрава России · Ожирение у взрослых, 2024, № 28_3'];
const PT_LBW_SOURCE = ['https://pubmed.ncbi.nlm.nih.gov/16176118/','Janmahasatian и соавт. · тощая масса, 2005'];
const PT_BSA_SOURCE = ['https://pubmed.ncbi.nlm.nih.gov/3657876/','Mosteller · площадь поверхности тела, 1987'];
function anthropometry(p) {
  const {weight:w,height:h,sex} = p;
  if (!(w > 0) || !(h > 0)) return null;
  const bmi = C.bmi(w,h), bsa = C.bsa(w,h);
  const knownSex = sex === 'm' || sex === 'f';
  const ideal = knownSex ? C.ibw(h,sex) : null;
  if (!(ideal > 0)) return {bmi,bsa,ideal:null};
  const adjusted33 = C.adjbw(w,ideal,0.33), adjusted40 = C.adjbw(w,ideal,0.4);
  const ebvWeight = w > 1.2 * ideal ? adjusted40 : w;
  return {bmi,bsa,ideal,adjusted33,adjusted40,ebvWeight,
    lean:C.lbw(w,h,sex),ebv:C.ebv(ebvWeight,sex),water:isN(p.age) && p.age >= 18 ? C.tbwFrac(sex,p.age) * w : null};
}
function anthropometryOut(p, r) {
  const f = value => fmt(value, 3);
  const {weight:w,height:h,sex,age} = p;
  const {bmi,bsa,ideal,adjusted33,adjusted40,lean,ebvWeight,ebv,water} = r;
  const female = sex === 'f';
  let out = res('ИМТ',f(bmi),'кг/м²',C.bmiCat(bmi)) + res('Площадь поверхности тела',f(bsa),'м²','Мостеллер') +
    calcDetails('ИМТ',[`${f(w)} кг / (${f(h)} см / 100)² ≈ ${f(bmi)} кг/м².`],PT_BMI_SOURCE) +
    calcDetails('Площадь поверхности тела',[`√(${f(w)} кг × ${f(h)} см / 3600) ≈ ${f(bsa)} м².`],PT_BSA_SOURCE);
  if (!isN(ideal)) return out + call('Для должной, скорректированной и тощей массы, а также расчётов по ним укажите пол и проверьте рост.');
  out += res('Должная масса тела',f(ideal),'кг') +
    res('ДО 6–8 мл/кг ДМТ',`${fmt(ideal * 6)}–${fmt(ideal * 8)}`,'мл','Диапазон для интубированных взрослых с ОРДС') +
    calcDetails('Должная масса тела и диапазон ДО',[
      `${female ? '45,5' : '50'} + 0,91 × (${f(h)} − 152,4) ≈ ${f(ideal)} кг.`,
      `ДО: 6 × ${f(ideal)} ≈ ${fmt(6 * ideal)} мл; 8 × ${f(ideal)} ≈ ${fmt(8 * ideal)} мл.`
    ],ARDS_SOURCE) +
    res('Фактическая масса от должной',f(w / ideal * 100),'%') +
    res('Скорректированная масса',f(adjusted33),'кг','Коэффициент 0,33') +
    res('Скорректированная масса',f(adjusted40),'кг','Коэффициент 0,40') +
    calcDetails('Соотношение и поправки массы',[
      `${f(w)} / ${f(ideal)} × 100 ≈ ${f(w / ideal * 100)} %.`,
      w > ideal ? `${f(ideal)} + 0,33 × (${f(w)} − ${f(ideal)}) ≈ ${f(adjusted33)} кг; при 0,40 ≈ ${f(adjusted40)} кг.` :
        `Фактическая масса ≤ должной: для обеих поправок используется ${f(w)} кг.`,
      'Коэффициент 0,33 применяется в нутритивном расчёте при ожирении. Правило выбора массы для лекарственного препарата смотрите в его инструкции.'
    ],NUTR_SOURCES.far) +
    res('Тощая масса',f(lean),'кг','Janmahasatian') +
    calcDetails('Тощая масса',[
      `(9270 × ${f(w)}) / (${female ? '8780 + 244' : '6680 + 216'} × ${f(bmi)}) ≈ ${f(lean)} кг.`
    ],PT_LBW_SOURCE) +
    res('Оценка ОЦК',f(ebv),'мл','По массе тела') +
    calcDetails('Оценка объёма циркулирующей крови',[
      `ОЦК ≈ ${f(ebvWeight)} кг × ${female ? '65' : '70'} мл/кг ≈ ${f(ebv)} мл.`,
      w > 1.2 * ideal ? 'В этом расчёте при фактической массе больше 120% ДМТ используется поправка 0,40.' : 'В этом расчёте используется фактическая масса.'
    ]);
  return out + (isN(water) ? res('Оценка общей воды организма',f(water),'л') +
    calcDetails('Общая вода организма',[
      `${f(w)} кг × ${f(C.tbwFrac(sex,age))} л/кг ≈ ${f(water)} л.`,
      `Коэффициент зависит от пола и возраста (${fmt(age)} лет). Оценка по массе тела.`
    ]) : call('Для расчёта общей воды организма укажите возраст взрослого пациента.'));
}

reg({
  id: 'pt', g: 'Пациент', t: 'Пациент: рост, масса, ИМТ', s: 'ИМТ, идеальная масса, ППТ, ОЦК',
  sum() {
    const r = anthropometry(P());
    return r ? `ИМТ ${fmt(r.bmi, 1)}${isN(r.ideal) ? ' · ДМТ ' + fmt(r.ideal) + ' кг' : ''}` : '';
  },
  view() {
    return sec('', grid(txt('name', { w: 1 }), txt('bed'), txt('hist'), txt('admit'), txt('admitTime'), txt('dx', { w: 1 }))) +
      sec('Антропометрия', grid(seg('sex', [['m', 'Мужской'], ['f', 'Женский']], { l: 'Пол', def: 'm', w: 1 }), num('age'), num('height'), num('weight'))) + evView() +
      sec('Передача смены',seg('wardPressors',[['unknown','Сведений нет'],['yes','Получает'],['no','Отсутствие подтверждено']],{def:'unknown',l:'Вазопрессорная поддержка за выбранную дату',w:1})) +
      sec('Сопутствующие и факторы риска', `<p class="mini">Отмеченное здесь само подставляется в шкалы Каприни и Падуа, APACHE II, профилактику стресс-язв, пороги трансфузии, коррекцию натрия и подсказки по инфузии. Отмечено: <b>${COMORB.flatMap(g => g[1]).filter(([k]) => fl(k)).length}</b>.</p>` +
        COMORB.map(([g, items]) => { const c = items.filter(([k]) => fl(k)).length; return det(`${g}${c ? ` · <b>${c}</b>` : ''}`, `<div class="togs">${items.map(([k, t]) => tog('fl_' + k, t)).join('')}</div>`, c > 0); }).join('')) +
      `<div id="out"></div>`;
  },
  out() {
    const p = P(), r = anthropometry(p);
    return r ? sec('Результаты антропометрии',anthropometryOut(p,r)) : call('Для антропометрических расчётов укажите положительные рост и массу.');
  }
});

const CKD_SOURCE = ['https://cr.minzdrav.gov.ru/view-cr/469_3', 'Минздрав России · ХБП, 2024, приложение Г'];
const AKI_SOURCE = ['https://base.garant.ru/411222865/0d2f79f053cdc22026b250e15496ff4b/', 'Минздрав России · Сепсис у взрослых, 2024, приложение А.3.7'];
const COCKCROFT_SOURCE = ['https://pubmed.ncbi.nlm.nih.gov/1244564/', 'Cockcroft и Gault · исходная формула, 1976'];
const CKD21_SOURCE = ['https://www.kidney.org/professionals/ckd-epi-creatinine-equation-2021', 'National Kidney Foundation · формула CKD-EPI 2021'];

function kidneyStageDetails(aki, cr) {
  const current = hist('cr').at(-1);
  const automatic = uoAuto();
  const date = point => `${dShort(point.d)} ${point.t} (${fmt(point.hours, 1)} ч назад)`;
  const urineStage = {u1: 1, u2: 2, u3: 3}[aki.uoCat] || 0;
  return calcDetails('Критерии и стадия ОПП', [
    cr > 0 ? `Текущий креатинин: ${fmt(cr, 2)} мкмоль/л · ${dShort(P().day)} · ${current?.t || 'время не указано'}` : 'Введите текущий креатинин.',
    isN(aki.rise48) ? `Прирост за 48 ч = ${fmt(cr, 2)} − ${fmt(aki.ref48, 2)} = ${sgn(aki.rise48, 2)} мкмоль/л. Предыдущий анализ: ${aki.previous ? date(aki.previous) : 'ручной, интервал подтверждён'}.` : 'Для оценки прироста нужен предыдущий анализ в пределах 48 ч.',
    isN(aki.ratio) ? `К исходному за 7 сут: ${fmt(cr, 2)} / ${fmt(aki.base, 2)} ≈ ${fmt(aki.ratio, 3)}. Исходный: ${aki.baseline ? date(aki.baseline) : 'ручной, интервал подтверждён'}.` : 'Для оценки кратности нужен исходный анализ в пределах 7 сут.',
    automatic ? `Почасовой диурез: ${automatic.txt}.` : 'Почасовые данные для расчёта диуреза недоступны.',
    urineStage ? `Стадия по диурезу с учётом ручного выбора: ${urineStage}.` : '',
    aki.rrt ? 'Отмечено начало ЗПТ из-за текущего ОПП. Это критерий стадии 3.' : '',
    aki.st ? `Итоговая стадия: ${aki.st}. Берётся наибольшая из стадий по выполненным критериям.` : 'По доступным данным критерии ОПП не выполнены.'
  ], AKI_SOURCE);
}

reg({
  id: 'kidney', g: 'Пациент', t: 'Почки: КК, СКФ, ОПП', s: 'формулы клиренса и СКФ, ОПП по KDIGO',
  sum() { const v = crcl(); return v ? `КК ${fmt(v)} мл/мин` : ''; },
  view() {
    return sec('Кровь', grid(num('cr'), num('cys', { h: 'необязательно' }), num('crBase', { h: 'исходное значение' }), num('cr48', { h: 'ручное значение' })) + '<div class="togs">' + tog('kd_confirm7','Подтверждена динамика от указанного исходного в пределах 7 суток') + tog('kd_confirm48','Указанный вручную предыдущий анализ взят в пределах 48 часов') + '</div>') +
      extraPanel('urineClearance','Клиренс по моче (необязательно)','Креатинин мочи, объём и длительность сбора', grid(num('ucr'), num('uvol'), num('uhrs', { h: 'фактическая длительность сбора в часах' })) + `<p class="mini">Креатинин мочи — в ммоль/л, как в большинстве лабораторий. Пробу крови берут в середине сбора.</p>`,['ucr','uvol','uhrs']) +
      sec('Темп диуреза', grid(num('uo24', { h: 'если не задан — берётся из баланса' })) + `<p class="mini">${uoAuto() ? `По почасовому диурезу: <b>${uoAuto().txt}</b>` : 'Почасовой диурез вносится в <a href="#bal">«Гидробалансе»</a> — тогда темп диуреза для ОПП определится автоматически.'}</p>` + seg('kd_uo', [['u0', 'Норма'], ['u1', '< 0,5 мл/кг/ч 6–12 ч'], ['u2', '< 0,5 мл/кг/ч ≥ 12 ч'], ['u3', '< 0,3 мл/кг/ч ≥ 24 ч или анурия ≥ 12 ч']], { def: 'u0', w: 1, l: 'Вручную' }) + `<div class="togs">${tog('rrt', 'Заместительная почечная терапия')}${tog('kd_rrtAcute', 'ЗПТ начата из-за текущего ОПП')}</div>`) +
      sec('Для показаний к ЗПТ', `<p class="mini">Калий, pH, мочевина, магний и натрий берутся из анализов.</p><div class="togs">${tog('k_ecg', 'Изменения ЭКГ при гиперкалиемии')}${tog('kd_ovr', 'Гипергидратация, не отвечающая на диуретики')}${tog('kd_ovr2', 'Гипергидратация, отвечающая на диуретики')}${tog('kd_mgx', 'Анурия и отсутствие сухожильных рефлексов (при Mg > 4)')}${tog('kd_met', 'Лактат-ацидоз на фоне метформина')}</div>`) +
      `<div id="out"></div>`;
  },
  out() {
    const p = P(); const cr = n('cr'), cys = n('cys');
    let h = need(['age', 'weight', 'cr']);
    const ib = C.ibw(p.height, p.sex), bs = C.bsa(p.weight, p.height);
    const cw = C.cgWeight(p.weight, p.height, p.sex);
    const cg = C.cockcroft(p.age, cw.w, cr, p.sex);
    const ce = C.ckdepi(p.age, cr, p.sex);
    const hrs = n('uhrs'), ucr = n('ucr'), uvol = n('uvol');
    const mins = hrs > 0 ? hrs * 60 : null;
    const mu = ucr > 0 && uvol > 0 ? C.crclUrine(ucr, uvol, mins, cr) : null;
    const e9 = C.ckdepi09Ru(p.age, cr, p.sex);
    const cys12 = C.ckdCys(p.age, cys, p.sex), combined = C.ckdCrCys(p.age, cr, cys, p.sex);
    const aki = akiNow(), s = aki.st;
    const mdrd = p.age >= 18 ? C.mdrd(p.age,cr,p.sex) : null;
    const ekfc = p.age >= 25 ? C.ekfc(p.age,cr,p.sex) : null;
    const jelliffe = p.age >= 18 ? C.jelliffe(p.age,cr,p.sex) : null;
    const rows = [
      ['Кокрофт–Голт, выбранная масса', cg, 'мл/мин', 'масса: ' + cw.why, 1],
      ['Кокрофт–Голт, фактическая масса', C.cockcroft(p.age, p.weight, cr, p.sex), 'мл/мин', ''],
      ['Кокрофт–Голт, идеальная масса', C.cockcroft(p.age, ib, cr, p.sex), 'мл/мин', ''],
      ['Кокрофт–Голт, скорректированная масса', C.cockcroft(p.age, C.adjbw(p.weight, ib), cr, p.sex), 'мл/мин', 'ИдМТ + 0,4 × (факт − ИдМТ)'],
      ['Клиренс по сбору мочи', mu, 'мл/мин', isN(mu) ? `${fmt(n('uvol'))} мл за ${fmt(mins / 60)} ч` : 'нужны креатинин крови и мочи, объём и длительность сбора', 1],
      ['CKD-EPI 2009 (креатинин)', e9, 'мл/мин/1,73 м²', 'КР «ХБП» 2024, приложение Г', 1],
      ['CKD-EPI 2021 (креатинин)', ce, 'мл/мин/1,73 м²', 'без расы, KDIGO 2024'],
      ['Jelliffe 1973', jelliffe, 'мл/мин/1,73 м²', 'Историческая оценка клиренса по одному анализу'],
      ['MDRD (IDMS)', mdrd, 'мл/мин/1,73 м²', 'Историческая оценка СКФ по креатинину'],
      ['EKFC 2021', ekfc, 'мл/мин/1,73 м²', 'Вариант с фиксированными Q для возраста ≥ 25 лет'],
      ['CKD-EPI 2012 (цистатин C)', cys12, 'мл/мин/1,73 м²', isN(cys) ? 'КР «ХБП» 2024, приложение Г' : 'нужен цистатин C'],
      ['CKD-EPI 2021 (креатинин + цистатин C)', combined, 'мл/мин/1,73 м²', isN(cys) ? 'комбинированная оценка' : 'нужен цистатин C'],
    ];
    const primary = [
      isN(cg) ? big('Клиренс креатинина (Кокрофт–Голт)', fmt(cg), 'мл/мин', 'масса: ' + cw.why) : '',
      isN(e9) ? big('СКФ CKD-EPI 2009 · КР РФ', fmt(e9), 'мл/мин/1,73 м²', s ? 'При ОПП расчётная СКФ неприменима' : `Категория СКФ ${C.ckdStage(e9)}${isN(bs) ? ` · без индексации ${fmt(C.deindex(e9, bs))} мл/мин` : ''}`) : ''
    ].join('');
    if (primary) h += `<div class="bigs">${primary}</div>`;
    if (isN(cr) || isN(cys)) h += `<div class="rs">${rows.map(([t, v, u, nt, key]) => res(key ? `<b>${t}</b>` : t, isN(v) ? fmt(v) : '—', isN(v) ? u : '', nt)).join('')}</div>`;
    if (isN(cg)) {
      const factor = p.sex === 'f' ? 0.85 : 1;
      const weightValues = [
        ['Фактическая', p.weight],
        ['Идеальная', ib],
        ['Скорректированная', C.adjbw(p.weight, ib)],
      ];
      h += calcDetails('Кокрофт–Голт и выбор массы', [
        `Креатинин: ${fmt(cr, 2)} мкмоль/л / 88,4 ≈ ${fmt(C.crMg(cr), 3)} мг/дл`,
        `Выбрана масса ${fmt(cw.w, 2)} кг (${cw.why}). Выбор массы — правило приложения.`,
        `КК ≈ (140 − ${fmt(p.age)}) × ${fmt(cw.w, 2)} × ${fmt(factor, 2)} / (72 × ${fmt(C.crMg(cr), 3)}) ≈ ${fmt(cg, 2)} мл/мин`,
        ...weightValues.filter(([, w]) => isN(w)).map(([label, w]) => `${label}: ${fmt(w, 2)} кг → КК ${fmt(C.cockcroft(p.age, w, cr, p.sex), 2)} мл/мин`)
      ], COCKCROFT_SOURCE);
    }
    if (isN(e9)) {
      const {constant, cutoff, scale, exponent} = C.ckdepi09RuTerms(cr, p.sex);
      h += calcDetails('CKD-EPI 2009 по КР РФ', [
        `Креатинин ${fmt(cr, 2)} мкмоль/л ${cr <= cutoff ? '≤' : '>'} ${cutoff}. Для этой ветви степень равна ${fmt(exponent, 3)}.`,
        `рСКФ ≈ ${constant} × 0,993^${fmt(p.age)} × ((${fmt(cr, 2)} / 88,4) / ${fmt(scale, 1)})^(${fmt(exponent, 3)}) ≈ ${fmt(e9, 2)} мл/мин/1,73 м²`,
        isN(bs) ? `ППТ по Мостеллеру = √(${fmt(p.weight, 2)} × ${fmt(p.height, 2)} / 3600) ≈ ${fmt(bs, 3)} м². рСКФ без индексации ≈ ${fmt(e9, 2)} × ${fmt(bs, 3)} / 1,73 ≈ ${fmt(C.deindex(e9, bs), 2)} мл/мин.` : '',
        'Категория G описывает уровень СКФ. Для диагноза ХБП учитывают критерии хронического поражения.'
      ], CKD_SOURCE);
    }
    if (isN(ce)) {
      const {ratio, scale, low, sexFactor} = C.ckdepi21Terms(cr, p.sex);
      const q = fmt(ratio, 4);
      h += calcDetails('CKD-EPI 2021 по креатинину', [
        `Отношение креатинина к коэффициенту: (${fmt(cr, 2)} / 88,4) / ${fmt(scale, 1)} ≈ ${q}`,
        `рСКФ ≈ 142 × min(${q}, 1)^(${fmt(low, 3)}) × max(${q}, 1)^(−1,2) × 0,9938^${fmt(p.age)} × ${fmt(sexFactor, 3)} ≈ ${fmt(ce, 2)} мл/мин/1,73 м²`
      ], CKD21_SOURCE);
    }
    if (isN(cys12)) h += calcDetails('CKD-EPI 2012 по цистатину C', [
      `Цистатин C: ${fmt(cys, 2)} мг/л. Возраст: ${fmt(p.age)} лет.`,
      `рСКФ = 133 × min(${fmt(cys, 2)} / 0,8, 1)^(−0,499) × max(${fmt(cys, 2)} / 0,8, 1)^(−1,328) × 0,996^${fmt(p.age)} × ${p.sex === 'f' ? '0,932' : '1'} ≈ ${fmt(cys12, 2)} мл/мин/1,73 м²`
    ], CKD_SOURCE);
    if (isN(combined)) {
      const female = p.sex === 'f';
      const q = fmt(C.crMg(cr) / (female ? 0.7 : 0.9), 4), c = fmt(cys / 0.8, 4);
      h += calcDetails('CKD-EPI 2021 по креатинину и цистатину C', [
        `Креатинин: (${fmt(cr, 2)} / 88,4) / ${female ? '0,7' : '0,9'} ≈ ${q}. Цистатин C: ${fmt(cys, 2)} мг/л / 0,8 ≈ ${c}.`,
        `рСКФ ≈ 135 × min(${q}, 1)^(${female ? '−0,219' : '−0,144'}) × max(${q}, 1)^(−0,544) × min(${c}, 1)^(−0,323) × max(${c}, 1)^(−0,778) × 0,9961^${fmt(p.age)} × ${female ? '0,963' : '1'} ≈ ${fmt(combined, 2)} мл/мин/1,73 м²`
      ], ['https://www.kidney.org/professionals/ckd-epi-creatinine-cystatin-equation-2021', 'National Kidney Foundation · комбинированная формула 2021']);
    }
    const crMg = fmt(C.crMg(cr), 4), age = fmt(p.age, 2), female = p.sex === 'f';
    if (isN(mdrd)) h += calcDetails('MDRD (IDMS)',[
      `Креатинин: ${fmt(cr, 2)} мкмоль/л / 88,4 ≈ ${crMg} мг/дл.`,
      `рСКФ = 175 × ${crMg}^(−1,154) × ${age}^(−0,203) × ${female ? '0,742' : '1'} ≈ ${fmt(mdrd, 2)} мл/мин/1,73 м².`,
      'Историческая оценка по стандартизированному креатинину (IDMS).'
    ],['https://pubmed.ncbi.nlm.nih.gov/17332152/','Levey и соавт. · MDRD IDMS, 2007']);
    if (isN(ekfc)) {
      const q = female ? 62 : 80, ratio = cr / q;
      h += calcDetails('EKFC 2021',[
        `Креатинин / Q = ${fmt(cr, 2)} / ${q} ≈ ${fmt(ratio, 4)}. Степень: ${ratio < 1 ? '−0,322' : '−1,132'}.`,
        `рСКФ ≈ 107,3 × ${fmt(ratio, 4)}^(${ratio < 1 ? '−0,322' : '−1,132'})${p.age > 40 ? ' × 0,990^(' + age + ' − 40)' : ''} ≈ ${fmt(ekfc, 2)} мл/мин/1,73 м².`,
        'Здесь показан вариант с фиксированным Q для возраста от 25 лет.'
      ],['https://pubmed.ncbi.nlm.nih.gov/33166224/','Pottel и соавт. · EKFC, 2021']);
    }
    if (isN(jelliffe)) h += calcDetails('Jelliffe 1973',[
      `Креатинин: ${fmt(cr, 2)} мкмоль/л / 88,4 ≈ ${crMg} мг/дл.`,
      `Клиренс ≈ [98 − 0,8 × (${age} − 20)] × ${female ? '0,9' : '1'} / ${crMg} ≈ ${fmt(jelliffe, 2)} мл/мин/1,73 м².`,
      'Исторический расчёт по одному анализу. Для оценки при ОПП российские рекомендации описывают метод с динамикой креатинина.'
    ],['https://pubmed.ncbi.nlm.nih.gov/4748282/','Jelliffe · расчёт клиренса, 1973']);
    if (isN(mu)) h += calcDetails('Клиренс креатинина по моче', [
      `Креатинин мочи = ${fmt(ucr, 2)} ммоль/л × 1000 = ${fmt(ucr * 1000, 2)} мкмоль/л`,
      `Длительность сбора = ${fmt(hrs, 2)} ч × 60 = ${fmt(mins, 2)} мин`,
      `КК = (${fmt(ucr * 1000, 2)} × ${fmt(uvol, 2)}) / (${fmt(cr, 2)} × ${fmt(mins, 2)}) ≈ ${fmt(mu, 2)} мл/мин`
    ]);
    if (isN(cr) || isN(cys)) h += `<p class="mini">Для корректировки доз проверьте, какой показатель и какие единицы указаны в инструкции к препарату. СКФ в мл/мин/1,73 м² и клиренс в мл/мин имеют разные единицы.</p>`;
    if (s >= 1) h += call(`${kr('aki')}При ОПП CKD-EPI, MDRD и другие формулы для стабильного креатинина неприменимы. В российских рекомендациях описан расчёт Jelliffe по динамике креатинина. На этом экране доступна версия Jelliffe по одному анализу.`, 'warn');
    let r = '';
    const urine = urineReport(D());
    if (urine) r += res('Диурез за смену', urine);
    if (isN(aki.rise48)) r += res('Прирост за 48 ч', sgn(aki.rise48,1), 'мкмоль/л',
      aki.previous ? `От ${fmt(aki.previous.v,1)} мкмоль/л · ${dShort(aki.previous.d)} ${aki.previous.t} · ${fmt(aki.previous.hours,1)} ч` : 'По подтверждённому ручному значению');
    if (isN(aki.ratio)) r += res('Креатинин / исходный в окне 7 сут', fmt(aki.ratio,2), '×');
    h += sec('ОПП по KDIGO', `<div class="bigs">${big('Стадия', s ? s : 'критерии не выявлены', '', s ? ['', '1,5–1,9 × исходного, рост ≥ 26,5 за 48 ч или диурез < 0,5 мл/кг/ч 6–12 ч', '2,0–2,9 × исходного или диурез < 0,5 мл/кг/ч ≥ 12 ч', '≥ 3 × исходного, ≥ 353,6 мкмоль/л, ЗПТ, диурез < 0,3 мл/кг/ч ≥ 24 ч или анурия ≥ 12 ч'][s] : 'по доступным данным', s >= 2 ? 'bad' : s ? 'warn' : '')}</div><div class="rs">${r}</div>` + kidneyStageDetails(aki, cr) +
      (s ? steps(['Пересмотреть нефротоксичные препараты и проверить дозы с учётом динамики функции почек.', 'Оценить волемию и перфузионное давление (САД − ЦВД).', 'Контроль K⁺, КОС, диуреза каждый час.', s >= 2 ? 'Срочные показания к ЗПТ: K⁺ ≥ 6,5 ммоль/л, pH < 7,15, перегрузка объёмом с отёком лёгких, уремические осложнения.' : '']) : ''));
    h += '<p class="mini"><a href="https://base.garant.ru/411222865/0d2f79f053cdc22026b250e15496ff4b/" target="_blank" rel="noopener noreferrer">Стадии ОПП при сепсисе · КР Минздрава России, 2024, приложение А.3.7</a></p>';
    h += rrtBlock(s);
    return h + basis([[true, 'Классификация ОПП только по KDIGO 2012; MDRD и CKD-EPI при ОПП неприменимы; показания к ЗПТ; фуросемид при гиперволемии', 'aki'], [true, 'CKD-EPI 2009 по креатинину и CKD-EPI 2012 по цистатину C', 'ckd'], [false, 'Клиренс креатинина (Кокрофт–Голт), выбор массы, клиренс по моче', 'Cockcroft, Gault 1976; правило выбора массы — международная практика дозирования'], [false, 'CKD-EPI 2021, MDRD, EKFC, Jelliffe 1973 по одному анализу', 'Inker 2021; Levey 2009; Pottel 2021; Jelliffe 1973']]);
  }
});
