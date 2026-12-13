/* Электролиты и КОС */
const tbw = () => { const p = P(); return isN(p.weight) ? p.weight * C.tbwFrac(p.sex, p.age) : null; };

const ABG_SOURCE = ['https://www.nejm.org/doi/full/10.1056/NEJMra1003327', 'Berend и соавт. · оценка КОС, NEJM 2014'];
const SODIUM_SOURCE = ['https://www.nejm.org/doi/abs/10.1056/NEJM200005183422006', 'Adrogué и Madias · гипернатриемия, NEJM 2000'];
const DM_SODIUM_SOURCE = ['https://www.endocrincentr.ru/sites/default/files/all/specialists/algoritmy_specializirovannoy_medicinskoi_pomoschi_bolnym_sd_2025.pdf', 'Алгоритмы помощи больным СД · 12-й выпуск, 2025, раздел 8.1'];

const KCL_BUFFER_SOURCE = ['https://www.renewal.ru/upload/iblock/850/6nv1dqiw2lsu0ucw476ib00ynidfaxqv/Kaliya-khlorid-bufus-40-mg_ml-10-ml-_10-_-instruktsiya-po-primeneniyu.pdf','Калия хлорид буфус · российская инструкция, 40 мг/мл'];
const K_CKD_SOURCE = ['https://cr.minzdrav.gov.ru/view-cr/469_3','КР Минздрава России · Хроническая болезнь почек, 2024, № 469_3'];
const K_AKI_SOURCE = ['https://rusnephrology.org/wp-content/uploads/2020/12/AKI_final.pdf#page=66','Ассоциация нефрологов · Острое повреждение почек, 2020, гиперкалиемия'];
const K_UKKA_SOURCE = ['https://www.ukkidney.org/sites/renal.org/files/FINAL%20VERSION%20-%20UKKA%20CLINICAL%20PRACTICE%20GUIDELINE%20-%20MANAGEMENT%20OF%20HYPERKALAEMIA%20IN%20ADULTS%20-%20191223_0.pdf','UK Kidney Association · гиперкалиемия у взрослых, 2023'];

function prescribedVolume(amount, concentration) {
  return amount > 0 && concentration > 0 ? amount / concentration : null;
}

function potassiumBlock() {
  const k = n('k'), hi = n('k_hi'), lo = n('k_lo');
  if (!(k > 0) || on('k_ecg')) return 'Проверьте актуальный K⁺ и ЭКГ до пересчёта KCl.';
  if (hi !== null && (!(hi > 0) || lo >= hi)) return 'Проверьте границы референса K⁺.';
  if (k > Math.min(5,hi ?? 5)) return 'Пересчёт KCl остановлен. Калий выше референса лаборатории или границы из инструкции Буфус. Исключите гиперкалиемию и повторно проверьте назначение.';
  if (get('k_prepareForm') === 'bufus' && n('k_finalVol') > 0 && n('k_dose') * 74.55 > n('k_finalVol') * 5)
    return 'Пересчёт остановлен. Концентрация превышает 5 мг/мл. Сверьте разведение, растворитель и объём с инструкцией Буфус.';
  return '';
}
function potassiumPreparation() {
  if (potassiumBlock()) return null;
  const dose = n('k_dose'), form = get('k_prepareForm');
  const strength = form === 'bufus' ? 40 / 74.55 : form === 'label' ? n('k_perMl') : null;
  const volume = prescribedVolume(dose,strength);
  const finalVolume = n('k_finalVol'), hours = n('k_hours');
  if (!on('k_verified') || volume === null || (isN(finalVolume) && finalVolume <= volume) || (isN(hours) && hours <= 0)) return null;
  return {dose,form,strength,volume,finalVolume,hours};
}

reg({
  id:'k', g:'Электролиты и КОС', t:'Калий', s:'лабораторный референс и пересчёт назначения',
  sum() { const k = n('k'); return k > 0 ? `K⁺ ${fmt(k, 2)}` : ''; },
  view() {
    const form = get('k_prepareForm');
    return sec('Измерение и референс',grid(num('k'),num('mg'),num('ph'),
      num('k_lo',{l:'Нижняя граница лаборатории',u:'ммоль/л'}),num('k_hi',{l:'Верхняя граница лаборатории',u:'ммоль/л'}))) +
      sec('Контекст гиперкалиемии',tog('k_ecg','Подтверждены характерные изменения ЭКГ') +
        tog('k_ckd','Подтверждена ХБП') + tog('k_aki','Подтверждено ОПП')) +
      extraPanel('potassiumDose','Пересчёт уже назначенного KCl','Форма, доза, объём и длительность',sel('k_prepareForm',[['','Выберите форму'],['bufus','Калия хлорид буфус 40 мг/мл'],['label','Другая форма · по маркировке']],
        {l:'Концентрат KCl',w:1}) +
        grid(num('k_dose',{l:'Назначено K⁺',u:'ммоль'}),...(form === 'label' ? [num('k_perMl',{l:'K⁺ по маркировке',u:'ммоль/мл'})] : []),
          num('k_finalVol',{l:'Конечный объём после разведения',u:'мл'}),num('k_hours',{l:'Назначенная длительность',u:'ч'})) +
        tog('k_verified','Доза и форма сверены с назначением и маркировкой'),['k_prepareForm','k_dose','k_finalVol','k_hours','k_verified']) + '<div id="out"></div>';
  },
  out() {
    const k = n('k');
    let h = labElectrolyteResult('k','Измеренный калий',n('k_lo'),n('k_hi'));
    if (k >= 6.5 || on('k_ecg')) h += call('Выраженная гиперкалиемия или характерные изменения ЭКГ требуют немедленной клинической оценки и мониторинга. Проверьте ЭКГ, функцию почек и возможный гемолиз пробы. При ЭКГ-изменениях оценка и лечение идут параллельно с подтверждением.', 'bad') +
      src(bloodSource(K_UKKA_SOURCE));
    if (on('k_ckd')) {
      const threshold = k > 6 || (k > 5.5 && on('k_ecg'));
      h += call(threshold ? 'Для подтверждённой ХБП введённые данные пересекают порог неотложной терапии из КР РФ.' :
        'Для подтверждённой ХБП оцените калий, ЭКГ и нарушения ритма по профильным КР.', threshold ? 'bad' : 'info') +
        src(bloodSource(K_CKD_SOURCE));
    }
    if (on('k_aki')) h += call('При ОПП тактика лечения гиперкалиемии зависит от калия, ЭКГ и ответа на первичные меры. Схемы и показания к ЗПТ приведены в профильном документе.') + src(bloodSource(K_AKI_SOURCE));
    const r = potassiumPreparation();
    if (potassiumBlock() && (isN(n('k_dose')) || on('k_verified'))) h += call(potassiumBlock(),'bad');
    else if (r) {
      h += res('Объём концентрата',fmt(r.volume, 3),'мл','Для приготовления раствора') +
        (r.finalVolume > 0 ? res('Концентрация в готовом растворе',fmt(r.dose * 1000 / r.finalVolume, 3),'ммоль/л') : '') +
        (r.hours > 0 && r.finalVolume > 0 ? res('Темп калия',fmt(r.dose / r.hours, 3),'ммоль/ч') +
          res('Скорость раствора',fmt(r.finalVolume / r.hours, 3),'мл/ч') : '') +
        calcDetails('Пересчёт назначения KCl',[
          r.form === 'bufus' ? '40 мг KCl/мл ÷ 74,55 мг/ммоль ≈ 0,537 ммоль K⁺/мл.' : 'Концентрация K⁺ взята из поля маркировки.',
          `${fmt(r.dose, 3)} ммоль / ${fmt(r.strength, 5)} ммоль/мл ≈ ${fmt(r.volume, 3)} мл.`,
          r.finalVolume > 0 ? `${fmt(r.dose, 3)} ммоль × 1000 / ${fmt(r.finalVolume, 3)} мл ≈ ${fmt(r.dose * 1000 / r.finalVolume, 3)} ммоль/л.` : '',
          r.hours > 0 && r.finalVolume > 0 ? `${fmt(r.dose, 3)} ммоль / ${fmt(r.hours, 3)} ч ≈ ${fmt(r.dose / r.hours, 3)} ммоль/ч; ${fmt(r.finalVolume, 3)} мл / ${fmt(r.hours, 3)} ч ≈ ${fmt(r.finalVolume / r.hours, 3)} мл/ч.` : ''
        ], r.form === 'bufus' ? KCL_BUFFER_SOURCE : null);
    } else if (isN(n('k_dose')) || on('k_verified')) h += call('Укажите положительную дозу и концентрацию, подтвердите сверку. Конечный объём, если указан, должен быть больше объёма концентрата.');
    return h + det('О препарате и мониторинге',call('Концентрат KCl вводят после разведения. Допустимые концентрация, скорость, доступ и мониторинг зависят от инструкции выбранного препарата и клинического контекста.') +
      src(bloodSource(KCL_BUFFER_SOURCE)));
  }
});

const NA_SOL = [['0', '0', 'Глюкоза 5% / вода'], ['77', '0', 'NaCl 0,45%'], ['130', '4', 'Рингер-лактат'], ['145', '4', 'Стерофундин изотонический'], ['140', '5', 'Плазма-Лит 148'], ['154', '0', 'NaCl 0,9%'], ['513', '0', 'NaCl 3%'], ['1711', '0', 'NaCl 10%']];
reg({
  id: 'na', g: 'Электролиты и КОС', t: 'Натрий', s: 'гипо- и гипернатриемия, осмоляльность',
  sum() { const v = n('na'); return isN(v) ? `Na⁺ ${fmt(v)}` : ''; },
  view() {
    return sec('Данные', grid(num('na'), num('glu'), num('urea'), num('na_tgt', { l: 'Целевое изменение за 24 ч', u: 'ммоль/л', ph: '8' }))) +
      sec('Гипонатриемия', seg('na_sym', [['0', 'Нет / лёгкие'], ['m', 'Умеренные: тошнота, спутанность, головная боль'], ['s', 'Тяжёлые: рвота, судороги, сопор, кома']], { l: 'Симптомы', def: '0', w: 1 }) +
        seg('na_dur', [['ch', 'Хроническая / неизвестно (> 48 ч)'], ['ac', 'Острая (< 48 ч)']], { l: 'Давность', def: 'ch', w: 1 }) +
        `<div class="togs">${tog('na_ods', 'Факторы риска осмотического демиелинизирующего синдрома', 'Na ≤ 105, алкоголизм, истощение, гипокалиемия, болезни печени')}</div>`) +
      sec('Раствор для расчёта', sel('na_sol', NA_SOL.map((s, i) => [i, `${s[2]} — Na ${s[0]}${s[1] !== '0' ? ', K ' + s[1] : ''}`]), { l: 'Раствор (формула Адрогэ–Мадиаса)', def: 6, w: 1 })) + `<div id="out"></div>`;
  },
  out() {
    const na = n('na'); if (!isN(na)) return need(['na']);
    const tw = tbw(); const glu = n('glu');
    const nac = C.naCorrGlu(na, glu);
    let h = '';
    const urea = n('urea');
    const os = isN(glu) && isN(urea) ? C.osm(na, glu, urea) : null;
    let r = res('Осмоляльность расчётная', fmt(os), 'мОсм/кг', isN(os) ? '2·Na + глюкоза + мочевина; норма 275–295' : 'Нужны глюкоза и мочевина в ммоль/л');
    if (isN(glu) && glu > 10) r += res('Na с поправкой на гипергликемию', fmt(nac, 1), 'ммоль/л', `${alg()}+1,6 на каждые 5,5 ммоль/л глюкозы выше 5,5 <span class="alt">по коэффициенту 2,4 (Hillier 1999, нет в КР РФ): ${fmt(C.naCorrGlu(na, glu, 2.4), 1)}</span>`);
    if (isN(tw)) r += res('Общая вода организма', fmt(tw, 1), 'л');
    const si = parse(get('na_sol') ?? 6); const so = NA_SOL[si] || NA_SOL[6];
    const dper = C.adrogue(na, tw, +so[0], +so[1]);
    if (na < 135) {
      const sev = na < 125 ? 'bad' : 'warn'; const sym = get('na_sym') || '0';
      const odsR = [on('na_ods') ? 'отмечено вручную' : '', fl('alcohol') ? 'алкоголизм' : '', fl('cachexia') ? 'истощение' : '', fl('liver') ? 'болезнь печени' : '', isN(n('k')) && n('k') < 3.5 ? 'гипокалиемия' : '', na <= 105 ? 'Na ≤ 105' : ''].filter(Boolean);
      const lim = odsR.length ? 8 : 10;
      h += `<div class="bigs">${big('Гипонатриемия', na < 125 ? 'тяжёлая' : na < 130 ? 'умеренная' : 'лёгкая', '', `Na⁺ ${fmt(na)} ммоль/л`, sev)}${big('Предел коррекции', '≤ ' + lim, 'ммоль/л за 24 ч', odsR.length ? `высокий риск ОДС (${odsR.join(', ')}): цель 4–6, не более 8` : 'далее ≤ 8 ммоль/л за каждые следующие 24 ч')}</div>`;
      if (sym === 's' || (sym === 'm' && get('na_dur') === 'ac')) h += sec('Тяжёлые симптомы — сразу', steps(['NaCl 3% 150 мл в/в за 20 мин (или 2 мл/кг).', 'Проверить Na⁺ через 20 мин; повторить 150 мл 3% (до 2 раз), пока Na⁺ не вырастет на 5 ммоль/л или не уйдут симптомы.', 'После прироста на 5 ммоль/л — остановить гипертонический раствор, дальше не превышать предел за 24 ч.', `Приготовить 150 мл 3% NaCl: <b>NaCl 10% 35 мл + NaCl 0,9% 115 мл</b>.`]), { cls: 'alert' });
      else if (sym === 'm') h += call('Умеренные симптомы: однократно NaCl 3% 150 мл за 20 мин, далее искать причину; цель — прирост ~5 ммоль/л за 24 ч.', 'warn');
      h += steps(['Определить волемию и осмоляльность мочи / Na мочи: гиповолемия → изотонический кристаллоид; SIADH → ограничение жидкости, при необходимости соль/мочевина; гиперволемия → ограничение воды, диуретики.', 'Na⁺ каждые 4–6 ч. При слишком быстром росте (риск превышения предела) — остановить коррекцию; при превышении — 5% глюкоза 10 мл/кг и/или десмопрессин 2 мкг в/в для обратного снижения.', 'Остерегайтесь «самокоррекции» на фоне водного диуреза после устранения гиповолемии, отмены тиазидов или десмопрессина.']);
    } else if (na > 145) {
      const fwd = C.freeWaterDef(na, tw); const tgt = n('na_tgt') ?? 10;
      h += `<div class="bigs">${big('Гипернатриемия', na > 160 ? 'тяжёлая' : na > 150 ? 'умеренная' : 'лёгкая', '', `Na⁺ ${fmt(na)} ммоль/л`, na > 155 ? 'bad' : 'warn')}${big('Дефицит свободной воды', fmt(fwd, 1), 'л', 'ОВО × (Na/140 − 1)')}</div>`;
      if (isN(dper) && dper < 0) h += res(`Чтобы снизить Na⁺ на ${fmt(tgt)} ммоль/л за 24 ч`, fmt(tgt / -dper, 1), 'л', `${so[2]}, плюс восполнение текущих потерь; ≈ ${fmt(tgt / -dper * 1000 / 24)} мл/ч`);
      h += steps(['Хроническая гипернатриемия: снижать не быстрее 10–12 ммоль/л за 24 ч (≈ 0,5 ммоль/л/ч). Острая (< 48 ч) — допустимо быстрее.', 'Предпочтителен энтеральный путь (вода в зонд); в/в — 5% глюкоза или 0,45% NaCl.', 'Na⁺ каждые 4–6 ч, учитывать продолжающиеся потери (диурез, лихорадка, ЖКТ). Исключить несахарный диабет (полиурия + гипоосмолярная моча).']);
    } else h += `<div class="bigs">${big('Натрий', 'норма', '', `Na⁺ ${fmt(na)} ммоль/л (135–145)`, 'ok')}</div>`;
    if (isN(dper)) r += res(`1 л «${so[2]}» изменит Na⁺ на`, sgn(dper, 1), 'ммоль/л', '(Na раствора + K раствора − Na плазмы) / (ОВО + 1)');
    h += `<div class="rs">${r}</div>`;
    h += calcDetails('Осмоляльность', [
      'Осмоляльность ≈ 2 × Na + глюкоза + мочевина. Все исходные концентрации в ммоль/л.',
      isN(os) ? `2 × ${fmt(na, 2)} + ${fmt(glu, 2)} + ${fmt(urea, 2)} ≈ ${fmt(os, 2)} мОсм/кг` : 'Для подстановки нужны глюкоза и мочевина.'
    ]);
    if (isN(glu) && glu > 10) h += calcDetails('Натрий при гипергликемии', [
      `Na с поправкой = ${fmt(na, 2)} + 1,6 × (${fmt(glu, 2)} − 5,5) / 5,5 ≈ ${fmt(nac, 2)} ммоль/л`,
      `При коэффициенте Hillier 2,4 получается ${fmt(C.naCorrGlu(na, glu, 2.4), 2)} ммоль/л.`
    ], DM_SODIUM_SOURCE);
    h += calcDetails('Общая вода и изменение натрия', [
      isN(tw) ? `ОВО ≈ масса × коэффициент = ${fmt(P().weight, 2)} × ${fmt(C.tbwFrac(P().sex, P().age), 2)} ≈ ${fmt(tw, 2)} л` : 'Для расчёта общей воды укажите массу.',
      isN(dper) ? `Для 1 л ${so[2]}: ΔNa = (${so[0]} + ${so[1]} − ${fmt(na, 2)}) / (${fmt(tw, 2)} + 1) ≈ ${sgn(dper, 2)} ммоль/л` : '',
      na > 145 && isN(tw) ? `Дефицит свободной воды ≈ ${fmt(tw, 2)} × (${fmt(na, 2)} / 140 − 1) ≈ ${fmt(C.freeWaterDef(na, tw), 2)} л` : '',
      na > 145 && dper < 0 ? `Оценка объёма по выбранному снижению: ${fmt(n('na_tgt') ?? 10, 2)} / ${fmt(-dper, 2)} ≈ ${fmt((n('na_tgt') ?? 10) / -dper, 2)} л. Расчёт без текущих потерь.` : ''
    ], SODIUM_SOURCE);
    h += det('Приготовить гипертонический раствор', `<p class="mini">NaCl 3% (513 ммоль/л) из 10% и 0,9%: на каждые 100 мл — 23 мл NaCl 10% + 77 мл NaCl 0,9%. 150 мл: 35 + 115 мл; 250 мл: 58 + 192 мл. Осмолярность 3% NaCl ≈ 1027 мОсм/л — допустим в периферическую вену при болюсном введении.</p>`);
    return h + basis([[false, 'Пределы скорости коррекции, болюсы 3% NaCl, дефицит свободной воды, формула Адрогэ–Мадиаса', 'Spasovski и др., Eur J Endocrinol 2014; Verbalis и др., Am J Med 2013; Adrogué, Madias, NEJM 2000. Отдельных КР РФ по дизнатриемиям у взрослых в ОРИТ не найдено'], ['a', 'Поправка Na на гипергликемию: +1,6 на каждые 5,5 ммоль/л глюкозы выше 5,5 (формула Katz)', 'dm'], [false, 'Справочно — коэффициент 2,4', 'Hillier и др., Am J Med 1999']]);
  }
});

const CHLORIDE_URINE_SOURCE = ['https://pmc.ncbi.nlm.nih.gov/articles/PMC10947768/', 'Do и соавт. · метаболический алкалоз, AJKD Core Curriculum 2022, рис. 6'];
const NACLO9_SOURCE = ['https://files.dev.lsgeotar.ru/public/kYErVP2rp0-eNyCgWsUrQg.pdf', 'Натрия хлорид 0,9% · российская инструкция, состав'];
function electrolyteReference(value, lower, upper) {
  if (!(value > 0) || !(lower > 0) || !(upper > lower)) return null;
  return value < lower ? 'Ниже референса' : value > upper ? 'Выше референса' : 'В пределах референса';
}
function labElectrolyteResult(key, label, lo, hi) {
  const value = n(key), status = electrolyteReference(value, lo, hi);
  return (value > 0 ? res(label, fmt(value, 3), 'ммоль/л', observationSource(key)) : '') +
    (status ? res('Сравнение с диапазоном лаборатории', status, '', `${fmt(lo, 3)}–${fmt(hi, 3)} ммоль/л`) :
      call('Для сравнения укажите результат и обе границы референса лаборатории.'));
}

reg({
  id:'cl', g:'Электролиты и КОС', t:'Хлор', s:'лабораторный референс, хлор мочи и хлоридная нагрузка',
  sum() { const v = n('cl'); return v > 0 ? `Cl⁻ ${fmt(v, 2)}` : ''; },
  view() {
    return sec('Измерение и референс', grid(num('cl'), num('na'), num('hco3'), num('ph'),
      num('cl_lo',{l:'Нижняя граница лаборатории',u:'ммоль/л'}), num('cl_hi',{l:'Верхняя граница лаборатории',u:'ммоль/л'}))) +
      sec('Хлорид мочи', tog('cl_alk','Метаболический алкалоз подтверждён') +
        grid(num('cl_ur',{l:'Cl⁻ в разовой пробе мочи',u:'ммоль/л'}))) +
      extraPanel('chlorideVolume','Хлорид в указанном объёме раствора','Объём и концентрация по маркировке', grid(num('cl_vol',{l:'Объём раствора',u:'мл'}),
        num('cl_conc',{l:'Хлорид по маркировке',u:'ммоль/л'})),['cl_vol','cl_conc']) + '<div id="out"></div>';
  },
  out() {
    const cl = n('cl'), na = n('na'), urine = n('cl_ur'), vol = n('cl_vol'), conc = n('cl_conc');
    let h = labElectrolyteResult('cl','Измеренный хлорид',n('cl_lo'),n('cl_hi'));
    if (na > 0 && cl > 0) h += res('Na⁺ − Cl⁻',fmt(na - cl, 2),'ммоль/л','Для сопоставимых проб') +
      calcDetails('Разница Na⁺ − Cl⁻', [
        `${fmt(na, 2)} − ${fmt(cl, 2)} = ${fmt(na - cl, 2)} ммоль/л.`,
        `Na⁺: ${observationSource('na')}. Cl⁻: ${observationSource('cl')}.`,
        'Интерпретируйте вместе с pH, HCO₃⁻ и остальными данными КОС.'
      ]);
    if (on('cl_alk') && isN(urine) && urine >= 0) {
      const status = urine < 20 ? 'Ветвь хлорид-чувствительного алкалоза' : urine > 20 ?
        'Ветвь хлорид-резистентного алкалоза' : 'Граница ветвей алгоритма';
      h += res('Cl⁻ мочи при метаболическом алкалозе',fmt(urine, 2),'ммоль/л',status) +
        calcDetails('Хлорид мочи', [
          'В источнике ветви заданы как < 20 и > 20 ммоль/л. Значение ровно 20 показано отдельно.',
          'Учитывайте недавний приём диуретиков, артериальное давление и оценку объёмного статуса.'
        ], CHLORIDE_URINE_SOURCE);
    } else if (on('cl_alk') || isN(urine)) h += call('Для интерпретации укажите неотрицательный Cl⁻ мочи и подтвердите метаболический алкалоз.');
    if (vol > 0 && isN(conc) && conc >= 0) {
      const amount = vol * conc / 1000;
      h += res('Хлорид в указанном объёме',fmt(amount, 3),'ммоль') +
        calcDetails('Количество хлорида в растворе', [
          `${fmt(vol, 3)} мл × ${fmt(conc, 3)} ммоль/л / 1000 = ${fmt(amount, 3)} ммоль.`
        ]);
    } else if (isN(vol) || isN(conc)) h += call('Укажите положительный объём и неотрицательную концентрацию хлорида.');
    return h + det('Пример концентрации', '<p>0,9% NaCl (9 г NaCl/л) содержит около 154 ммоль хлорида на литр. Для расчёта используйте маркировку своего раствора.</p>' + src(bloodSource(NACLO9_SOURCE))) +
      '<p class="mini"><a href="#abg">КОС и анионная разница</a></p>';
  }
});

const CA_HYPOPARA_SOURCE = ['https://aintermed.com/klinrek/endokrinologiya/kr627','КР РФ · Гипопаратиреоз у взрослых, 2025'];
const CA_SHOCK_SOURCE = ['https://intensive-care.ru/index.php/acc/article/view/636','ФАР · Гиповолемический шок у взрослых, 2024'];
const CA_CHLORIDE_SOURCE = ['https://files.dev.lsgeotar.ru/public/i_vNRRTzhG0Ednnq4f0mhw.pdf','Кальция хлорид · российская инструкция, гексагидрат 100 мг/мл'];
const CA_GLUCONATE_SOURCE = ['https://files.dev.lsgeotar.ru/public/LumRwMn0R9JwfGpYVRJ2hg.pdf','Кальция глюконат · российская инструкция, 100 мг соли/мл'];
const CA_CORRECTED_SOURCE = ['https://jamanetwork.com/journals/jamanetworkopen/fullarticle/2829419','Desgagnés и соавт. · ограничения коррекции по альбумину, 2025'];

reg({
  id:'ca', g:'Электролиты и КОС', t:'Кальций', s:'ионизированный кальций и пересчёт назначения',
  sum() { const v = n('cai'); return v > 0 ? `Ca²⁺ ${fmt(v, 2)}` : ''; },
  view() {
    return sec('Измерение и референс',grid(num('cai'),num('ca'),num('alb'),num('mg'),
      num('ca_lo',{l:'Нижняя граница для ионизированного Ca',u:'ммоль/л'}),
      num('ca_hi',{l:'Верхняя граница для ионизированного Ca',u:'ммоль/л'}))) +
      sec('Клинический контекст',tog('ca_shock','Подтверждён геморрагический шок') +
        tog('ca_mt','Кровотечение или массивная трансфузия') +
        tog('ca_sym','Есть симптомы, совместимые с гипокальциемией') +
        tog('ca_hypopara','Подтверждён гипопаратиреоз')) +
      extraPanel('calciumDose','Пересчёт уже назначенного кальция','Форма препарата и назначенная доза',sel('ca_form',[['','Выберите форму'],['chloride','Кальция хлорид · гексагидрат 100 мг/мл'],
        ['label','По содержанию элементарного кальция на маркировке']],{l:'Препарат',w:1}) +
        grid(num('ca_order',{l:'Назначено элементарного Ca²⁺',u:'ммоль'}),
          ...(get('ca_form') === 'label' ? [num('ca_perMl',{l:'Элементарный Ca²⁺ по маркировке',u:'ммоль/мл'})] : [])) +
        tog('ca_verified','Доза и форма сверены с назначением и маркировкой'),['ca_form','ca_order','ca_verified']) + '<div id="out"></div>';
  },
  out() {
    const ci = n('cai'), ca = n('ca'), alb = n('alb'), form = get('ca_form'), dose = n('ca_order');
    let h = labElectrolyteResult('cai','Измеренный ионизированный кальций',n('ca_lo'),n('ca_hi'));
    if (ca > 0) h += res('Измеренный общий кальций',fmt(ca, 3),'ммоль/л',observationSource('ca'));
    if (ca > 0 && alb > 0) {
      const cc = C.caCorr(ca,alb);
      h += det('Справочная оценка по альбумину',res('Скорректированный общий кальций',fmt(cc, 3),'ммоль/л') +
        calcDetails('Кальций с поправкой на альбумин',[
          `${fmt(ca, 3)} + 0,02 × (40 − ${fmt(alb, 3)}) ≈ ${fmt(cc, 3)} ммоль/л. Альбумин в г/л.`,
          'При критическом состоянии для клинической оценки используйте измеренный ионизированный кальций.'
        ],CA_CORRECTED_SOURCE));
    }
    if (on('ca_shock')) h += call(ci > 0 && ci < 1 ?
      'При геморрагическом шоке и ионизированном Ca²⁺ < 1 ммоль/л ФАР рекомендует коррекцию кальция хлоридом.' :
      'В рекомендациях ФАР по геморрагическому шоку порог для коррекции кальция хлоридом — ионизированный Ca²⁺ < 1 ммоль/л.',ci > 0 && ci < 1 ? 'bad' : 'info') +
      src(bloodSource(CA_SHOCK_SOURCE));
    else if (on('ca_mt')) h += call('При продолжающемся кровотечении или массивной трансфузии оцените ионизированный кальций по протоколу.', 'warn') + src(bloodSource(CA_SHOCK_SOURCE));
    if (on('ca_sym')) h += call('При симптомах проверьте ионизированный кальций, ЭКГ и клиническую причину.', 'warn');
    if (on('ca_hypopara')) h += call('При острой гипокальциемии в контексте гипопаратиреоза КР содержат отдельную схему внутривенного введения глюконата кальция и мониторинга.') +
      src(bloodSource(CA_HYPOPARA_SOURCE));
    const per = form === 'chloride' ? 100 / 219.08 : form === 'label' ? n('ca_perMl') : null;
    const volume = prescribedVolume(dose,per);
    if (on('ca_verified') && isN(volume)) h += res('Объём исходного препарата',fmt(volume, 3),'мл') +
      calcDetails('Пересчёт назначения кальция',[
        form === 'chloride' ? '100 мг гексагидрата CaCl₂/мл ÷ 219,08 мг/ммоль ≈ 0,456 ммоль Ca²⁺/мл.' : 'Использовано содержание элементарного Ca²⁺, введённое с маркировки.',
        `${fmt(dose, 3)} ммоль Ca²⁺ / ${fmt(per, 5)} ммоль/мл ≈ ${fmt(volume, 3)} мл.`,
        'Конечное разведение, венозный доступ и скорость — по инструкции конкретной формы.'
      ],form === 'chloride' ? CA_CHLORIDE_SOURCE : null);
    else if (isN(dose) || on('ca_verified')) h += call('Укажите назначенные ммоль элементарного кальция, выберите форму и подтвердите сверку дозы.');
    return h + det('Инструкции к формам',src(bloodSource(CA_CHLORIDE_SOURCE)) + src(bloodSource(CA_GLUCONATE_SOURCE)));
  }
});

const MG_HEPTAHYDRATE = ['https://files.dev.lsgeotar.ru/public/CEjKujOG3Ci06ANVQO57qA.pdf','Магния сульфат 250 мг/мл · российский листок-вкладыш, ЛП-№(011370)-(PF-RU)'];
const MG_PHARMACOPOEIA = ['https://pharmacopoeia.ru/wp-content/uploads/2016/09/FS.2.2.0010.15-Magniya-sulfat.pdf','Государственная фармакопея РФ · магния сульфат, ФС.2.2.0010.15'];
const MG_TDP_SOURCE = ['https://bazanpa.ru/minzdrav-rossii-klinicheskie-rekomendatsii-ot01012025-h6883245/','КР РФ · Желудочковые нарушения ритма сердца. Внезапная сердечная смерть, 2025'];
const MG_HEPTAHYDRATE_MASS = 246.48;
const MG_HEPTAHYDRATE_CONCENTRATION = 250;
function magnesiumConversion(grams, mmol) {
  if ((grams === null) === (mmol === null) || (grams !== null && !(grams > 0)) ||
    (mmol !== null && !(mmol > 0))) return null;
  const mg = grams !== null ? grams * 1000 : mmol * MG_HEPTAHYDRATE_MASS;
  return {mg, mmol:mg / MG_HEPTAHYDRATE_MASS, volume:mg / MG_HEPTAHYDRATE_CONCENTRATION};
}
reg({
  id:'mg', g:'Электролиты и КОС', t:'Магний', s:'лабораторный референс и пересчёт назначенной дозы',
  sum() { const v = n('mg'); return v > 0 ? `Mg²⁺ ${fmt(v, 2)}` : ''; },
  view() {
    return sec('Измерение и референс', grid(num('mg'),num('mg_lo',{l:'Нижняя граница лаборатории',u:'ммоль/л'}),
      num('mg_hi',{l:'Верхняя граница лаборатории',u:'ммоль/л'}))) +
      extraPanel('magnesiumDose','Пересчёт по маркировке','Назначенная доза в граммах или ммоль', grid(num('mg_g',{l:'Назначено MgSO₄·7H₂O',u:'г'}),
        num('mg_mmol',{l:'Назначено Mg²⁺',u:'ммоль'})) +
        '<p class="mini">Заполните одно поле для назначенной дозы. Расчёт объёма для раствора MgSO₄·7H₂O 250 мг/мл.</p>', ['mg_g','mg_mmol']) +
      sec('Клинический контекст', tog('mg_tdp','Подтверждена желудочковая тахикардия типа «пируэт»')) + '<div id="out"></div>';
  },
  out() {
    const grams = n('mg_g'), mmol = n('mg_mmol'), r = magnesiumConversion(grams, mmol);
    let h = labElectrolyteResult('mg','Измеренный магний',n('mg_lo'),n('mg_hi'));
    if (r) h += res('Магний в назначенной дозе',fmt(r.mmol, 3),'ммоль Mg²⁺') +
      res('Объём раствора 250 мг/мл',fmt(r.volume, 3),'мл','MgSO₄·7H₂O') +
      calcDetails('Пересчёт сульфата магния', [
        grams !== null ? `${fmt(grams, 3)} г × 1000 = ${fmt(r.mg, 3)} мг MgSO₄·7H₂O.` :
          `${fmt(mmol, 3)} ммоль Mg²⁺ × 246,48 мг/ммоль = ${fmt(r.mg, 3)} мг MgSO₄·7H₂O.`,
        `${fmt(r.mg, 3)} мг / 246,48 мг/ммоль ≈ ${fmt(r.mmol, 3)} ммоль Mg²⁺.`,
        `${fmt(r.mg, 3)} мг / 250 мг/мл ≈ ${fmt(r.volume, 3)} мл.`
      ], MG_PHARMACOPOEIA) + src(bloodSource(MG_HEPTAHYDRATE));
    else if (isN(grams) || isN(mmol)) h += call('Укажите одну положительную дозу. Второе поле оставьте пустым.');
    if (on('mg_tdp')) h += call('При ЖТ типа «пируэт» российские рекомендации предусматривают сульфат магния, в том числе при нормальной концентрации магния в крови.', 'warn') +
      src(bloodSource(MG_TDP_SOURCE));
    else if (on('mg_arr')) h += call('В старой записи отмечена аритмия. Для подсказки по ЖТ типа «пируэт» отдельно подтвердите её тип.');
    return h;
  }
});

const BICARB_4_SOURCE = ['https://files.dev.lsgeotar.ru/public/g3EcKE3c8jbSCJJz4Dek5A.pdf','Натрия гидрокарбонат 40 мг/мл · российская инструкция'];
const BICARB_TRIAL_SOURCE = ['https://pubmed.ncbi.nlm.nih.gov/41159812/','BICARICU-2 · JAMA, 2025'];
function bicarbonateOut() {
  const form = get('s_orderForm'), dose = n('s_order');
  const strength = form === '4' ? 0.476 : form === 'label' ? n('s_perMl') : null;
  const volume = prescribedVolume(dose,strength);
  let h = '';
  if (on('s_verified') && isN(volume)) h += res('Объём исходного раствора',fmt(volume, 3),'мл') +
    res('Натрий в назначенном количестве NaHCO₃',fmt(dose, 3),'ммоль') +
    calcDetails('Пересчёт назначения гидрокарбоната',[
      form === '4' ? 'Гидрокарбонат 4%: 476 ммоль/л = 0,476 ммоль/мл.' : 'Количество HCO₃⁻ на мл взято с маркировки.',
      `${fmt(dose, 3)} ммоль / ${fmt(strength, 5)} ммоль/мл ≈ ${fmt(volume, 3)} мл.`,
      `На 1 ммоль NaHCO₃ приходится 1 ммоль Na⁺: натриевая нагрузка от соли ≈ ${fmt(dose, 3)} ммоль.`
    ],form === '4' ? BICARB_4_SOURCE : null);
  else if (isN(dose) || on('s_verified')) h += call('Укажите положительную назначенную дозу, форму и подтвердите сверку.');
  if (on('s_lact')) h += call('Для ДКА и лактатацидоза применяются разные протоколы. При подозрении на ДКА откройте <a href="#dka">«ДКА и ГГС»</a>.') +
    src(bloodSource(DM_ALG_2026));
  h += det('Тяжёлая ацидемия и ОПП',call('В BICARICU-2 у взрослых с тяжёлой метаболической ацидемией и ОПП 2–3 стадии летальность на 90-е сутки составила 62,1% с гидрокарбонатом и 61,7% в контроле. ЗПТ потребовалась у 35% и 50% соответственно (вторичный исход).') +
    src(bloodSource(BICARB_TRIAL_SOURCE)));
  return sec('Пересчёт гидрокарбоната и клинический контекст',h + '<p class="mini">Для назначения проверьте причину ацидемии и возможность мониторинга КОС, натрия, калия, ионизированного кальция и объёмной нагрузки.</p>');
}

reg({
  id: 'abg', g: 'Электролиты и КОС', t: 'КОС и сода', s: 'анионная разница, гидрокарбонат',
  sum() { const v = n('ph'); return isN(v) ? `pH ${fmt(v, 2)}` + (isN(n('be')) ? ` · BE ${sgn(n('be'), 1)}` : '') : ''; },
  view() {
    return sec('Газы крови и электролиты', grid(num('ph'), num('paco2'), num('hco3'), num('be'), num('na'), num('k'), num('cl'), num('alb'), num('lac')) +
      tog('s_lact','Рассматривается ДКА или лактатацидоз')) +
      extraPanel('bicarbonateDose','Пересчёт уже назначенного NaHCO₃','Раствор и назначенная доза',sel('s_orderForm',[['','Выберите форму'],['4','40 мг/мл (4%)'],['label','Другая форма · по маркировке']],
        {l:'Раствор',w:1}) + grid(num('s_order',{l:'Назначено NaHCO₃',u:'ммоль'}),
          ...(get('s_orderForm') === 'label' ? [num('s_perMl',{l:'HCO₃⁻ по маркировке',u:'ммоль/мл'})] : [])) +
        tog('s_verified','Доза и форма сверены с назначением и маркировкой'),['s_orderForm','s_order','s_verified']) + '<div id="out"></div>';
  },
  out() {
    const ph = n('ph'), pc = n('paco2'), hc = n('hco3');
    if (!isN(ph)) return need(['ph', 'paco2', 'hco3']) + bicarbonateOut();
    let dx = [], h = '';
    if (ph < 7.35) { if (hc > 0 && hc < 22) dx.push('метаболический ацидоз'); if (isN(pc) && pc > 45) dx.push('респираторный ацидоз'); }
    else if (ph > 7.45) { if (isN(hc) && hc > 26) dx.push('метаболический алкалоз'); if (isN(pc) && pc < 35) dx.push('респираторный алкалоз'); }
    else { if (isN(hc) && hc < 22 && isN(pc) && pc < 35) dx.push('компенсированный метаболический ацидоз / респираторный алкалоз'); else if (isN(hc) && hc > 26 && isN(pc) && pc > 45) dx.push('компенсированный метаболический алкалоз / респираторный ацидоз'); }
    let r = '', formulas = '';
    if (hc > 0 && hc < 22) { const e = 1.5 * hc + 8; formulas += calcDetails('Компенсация по Уинтерсу', [`Ожидаемый PaCO₂ = 1,5 × ${fmt(hc, 2)} + 8 = ${fmt(e, 2)} мм рт. ст.`, `Интервал ±2: ${fmt(e - 2, 2)}–${fmt(e + 2, 2)} мм рт. ст.`, isN(pc) ? `Измеренный PaCO₂: ${fmt(pc, 2)} мм рт. ст.` : 'Для сравнения введите PaCO₂.'], ABG_SOURCE); r += res('Ожидаемый PaCO₂ (Уинтерс)', fmt(e - 2) + '–' + fmt(e + 2), 'мм рт. ст.', isN(pc) ? (pc > e + 2 ? 'фактический выше — сопутствующий респираторный ацидоз' : pc < e - 2 ? 'фактический ниже — сопутствующий респираторный алкалоз' : 'компенсация адекватна') : '', isN(pc) && (pc > e + 2 || pc < e - 2) ? 'warn' : ''); }
    if (isN(hc) && hc > 26) { const e = 0.7 * hc + 21; formulas += calcDetails('Ожидаемый PaCO₂ при алкалозе', [`Оценка = 0,7 × ${fmt(hc, 2)} + 21 = ${fmt(e, 2)} мм рт. ст.`, `Интервал ±2: ${fmt(e - 2, 2)}–${fmt(e + 2, 2)} мм рт. ст.`]); r += res('Ожидаемый PaCO₂ при алкалозе', fmt(e - 2) + '–' + fmt(e + 2), 'мм рт. ст.'); }
    const ag = C.ag(n('na'), n('cl'), hc), agc = C.agCorr(ag, n('alb'));
    if (isN(ag)) {
      r += res('Анионная разница', fmt(ag), 'ммоль/л', 'Na − (Cl + HCO₃); норма 8–12');
      if (isN(n('alb'))) r += res('АР с поправкой на альбумин', fmt(agc, 1), 'ммоль/л', '+0,25 × (40 − альбумин г/л)', agc > 12 ? 'warn' : 'ok');
      if (agc > 12 && hc < 24) { const dr = (agc - 12) / (24 - hc); r += res('Дельта-отношение', fmt(dr, 2), '', dr < 0.4 ? 'гиперхлоремический ацидоз' : dr < 1 ? 'смешанный: с повышенной и нормальной АР' : dr <= 2 ? 'ацидоз с повышенной АР' : 'АР-ацидоз + метаболический алкалоз'); dx.push('с повышенной анионной разницей'); }
      else if (hc < 22) dx.push('с нормальной анионной разницей (гиперхлоремический)');
    }
    formulas += calcDetails('Анионная разница и дельта-отношение', [
      isN(ag) ? `АР без K = ${fmt(n('na'), 2)} − (${fmt(n('cl'), 2)} + ${fmt(hc, 2)}) = ${fmt(ag, 2)} ммоль/л` : 'Для анионной разницы нужны Na, Cl и HCO₃⁻ в ммоль/л.',
      isN(ag) && isN(n('alb')) ? `АР с поправкой = ${fmt(ag, 2)} + 0,25 × (40 − ${fmt(n('alb'), 2)}) = ${fmt(agc, 2)} ммоль/л` : '',
      isN(ag) && !isN(n('alb')) ? 'Альбумин не введён. В дальнейших вычислениях используется АР без поправки.' : '',
      agc > 12 && hc < 24 ? `Дельта-отношение = (${fmt(agc, 2)} − 12) / (24 − ${fmt(hc, 2)}) ≈ ${fmt((agc - 12) / (24 - hc), 2)}` : ''
    ], ABG_SOURCE);
    if (n('na') > 0 && n('cl') > 0) r += res('Na − Cl', fmt(n('na') - n('cl')), 'ммоль/л', '<a href="#cl">Хлор и время замеров</a>');
    h += `<div class="bigs">${big('Заключение', dx.length ? dx.join(', ') : (ph >= 7.35 && ph <= 7.45 ? 'pH в норме' : 'уточните данные'), '', `pH ${fmt(ph, 2)}${isN(pc) ? ' · PaCO₂ ' + fmt(pc) : ''}${isN(hc) ? ' · HCO₃⁻ ' + fmt(hc, 1) : ''}`, ph < 7.2 || ph > 7.55 ? 'bad' : ph < 7.35 || ph > 7.45 ? 'warn' : 'ok')}</div><div class="rs">${r}</div>`;
    h += formulas;
    return h + bicarbonateOut();
  }
});
