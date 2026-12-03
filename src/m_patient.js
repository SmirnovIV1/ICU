/* Главная, пациент, почки */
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
    h += backupBanner();
    h += `<div class="hsrch"><input type="search" id="hs" placeholder="Поиск: калий, АД, SOFA…" autocomplete="off" aria-label="Поиск показателя или раздела"><a class="btn" href="#quick">+ Замер</a></div><div id="hres"></div>`;
    if (p.day !== today()) h += `<div class="call info bb">Вы смотрите сутки <b>${dRu(p.day)}</b> — данные вносятся в них. <button type="button" class="btn sm" data-a="dayToday">К сегодняшним</button></div>`;
    const miss = ['age', 'height', 'weight'].filter(k => !isN(p[k]));
    if (miss.length || p.name.startsWith('Пациент ')) h += `<a class="start" href="#pt"><b>Начните с данных пациента</b><span>Пол, возраст, рост и масса нужны почти всем расчётам — их достаточно ввести один раз.</span></a>`;
    for (const g of GROUPS) {
      const ms = MODS.filter(m => m.g === g && !(typeof deptHidden === 'function' && deptHidden(m.id)));
      if (!ms.length) continue;
      h += `<section class="grp"><h3>${ico(g)}${g}</h3><div class="tiles">${ms.map(m => { let s = ''; try { s = m.sum ? m.sum() : ''; } catch (e) { } return `<a class="tile" href="#${m.id}"><b>${m.t}</b><span>${s || m.s || ''}</span></a>`; }).join('')}</div></section>`;
    }
    h += `<p class="disc">Справочник помогает считать и ничего не назначает: дозы и пороги сверяйте с инструкцией к препарату, клиническими рекомендациями и протоколами отделения. Данные хранятся только на этом устройстве. <a href="#about">О справочнике и источниках</a></p>`;
    return h;
  }
});

reg({
  id: 'pt', g: 'Пациент', t: 'Пациент: рост, масса, ИМТ', s: 'ИМТ, идеальная масса, ППТ, ОЦК',
  sum() { const p = P(); const b = C.bmi(p.weight, p.height); return b ? `ИМТ ${fmt(b, 1)} · ИдМТ ${fmt(C.ibw(p.height, p.sex), 0)} кг` : ''; },
  view() {
    return sec('', grid(txt('name', { w: 1 }), txt('bed'), txt('hist'), txt('admit'), txt('dx', { w: 1 }))) +
      sec('Антропометрия', grid(seg('sex', [['m', 'Мужской'], ['f', 'Женский']], { l: 'Пол', def: 'm', w: 1 }), num('age'), num('height'), num('weight'))) + evView() +
      sec('Сопутствующие и факторы риска', `<p class="mini">Отмеченное здесь само подставляется в шкалы Каприни и Падуа, APACHE II, mNUTRIC, профилактику стресс-язв, пороги трансфузии, коррекцию натрия и подсказки по инфузии. Отмечено: <b>${COMORB.flatMap(g => g[1]).filter(([k]) => fl(k)).length}</b>.</p>` +
        COMORB.map(([g, items]) => { const c = items.filter(([k]) => fl(k)).length; return det(`${g}${c ? ` · <b>${c}</b>` : ''}`, `<div class="togs">${items.map(([k, t]) => tog('fl_' + k, t)).join('')}</div>`, c > 0); }).join('')) +
      `<div id="out"></div>`;
  },
  out() {
    const p = P(); const w = p.weight, h = p.height;
    if (!isN(w) || !isN(h)) return need(['height', 'weight']);
    const b = C.bmi(w, h), i = C.ibw(h, p.sex), a = C.adjbw(w, i, 0.33), a4 = C.adjbw(w, i, 0.4), l = C.lbw(w, h, p.sex), s = C.bsa(w, h);
    const ebv = C.ebv(w > 1.2 * i ? a4 : w, p.sex);
    const tone = b < 18.5 || b >= 30 ? 'warn' : 'ok';
    return sec('Результат', `<div class="bigs">${big('ИМТ', fmt(b, 1), 'кг/м²', C.bmiCat(b), tone)}${big('Идеальная масса', fmt(i, 1), 'кг', p.sex === 'f' ? '45,5 + 0,91 × (рост − 152,4)' : '50 + 0,91 × (рост − 152,4)')}</div>` +
      `<div class="rs">${res('Скорректированная масса', fmt(a, 1), 'кг', w > i ? `${kr('nut')}ИдМТ + 0,33 × (факт − ИдМТ) — для питания при ожирении. Для доз препаратов чаще берут коэффициент 0,4: ${fmt(a4, 1)} кг` : 'фактическая масса не выше идеальной')}${res('Факт / идеальная', fmt(w / i * 100, 0), '%')}${res('Тощая масса', fmt(l, 1), 'кг', 'Janmahasatian')}${res('Площадь поверхности тела', fmt(s, 2), 'м²', 'Mosteller')}${res('ОЦК', fmt(ebv, 0), 'мл', (p.sex === 'f' ? '65' : '70') + ' мл/кг' + (w > 1.2 * i ? ', на скорректированную массу' : ''))}${res('Общая вода организма', fmt(w * C.tbwFrac(p.sex, p.age), 1), 'л', fmt(C.tbwFrac(p.sex, p.age) * 100) + '% массы')}${res('ДО 6–8 мл/кг ИдМТ', fmt(i * 6, 0) + '–' + fmt(i * 8, 0), 'мл', 'протективная ИВЛ')}</div>`) +
      basis([[true, 'Скорректированная масса с коэффициентом 0,33 (питание при ожирении)', 'nut'], [false, 'ИМТ (ВОЗ), идеальная масса (Devine / ARDSnet), тощая масса (Janmahasatian), ППТ (Mosteller), ОЦК 65–70 мл/кг', 'общепринятые формулы; числовых норм в КР РФ не найдено']]);
  }
});

reg({
  id: 'kidney', g: 'Пациент', t: 'Почки: КК, СКФ, ОПП', s: '8 формул, ОПП по KDIGO',
  sum() { const v = crcl(); return v ? `КК ${fmt(v)} мл/мин` : ''; },
  view() {
    return sec('Кровь', grid(num('cr'), num('cys', { h: 'необязательно' }), num('crBase', { h: 'до болезни или минимальный за 7 сут' }), num('cr48', { h: 'для критерия +26,5 мкмоль/л' }))) +
      sec('Клиренс по моче (необязательно)', grid(num('ucr'), num('uvol'), num('uhrs')) + `<p class="mini">Креатинин мочи — в ммоль/л, как в большинстве лабораторий. Пробу крови берут в середине сбора.</p>`) +
      sec('Темп диуреза', grid(num('uo24', { h: 'если не задан — берётся из баланса' })) + `<p class="mini">${uoAuto() ? `По почасовому диурезу: <b>${uoAuto().txt}</b>` : 'Почасовой диурез вносится в «Гидробалансе» — тогда темп диуреза для ОПП определится автоматически.'}</p>` + seg('kd_uo', [['u0', 'Норма'], ['u1', '< 0,5 мл/кг/ч 6–12 ч'], ['u2', '< 0,5 мл/кг/ч ≥ 12 ч'], ['u3', '< 0,3 мл/кг/ч ≥ 24 ч или анурия ≥ 12 ч']], { def: 'u0', w: 1, l: 'Вручную' }) + `<div class="togs">${tog('rrt', 'Заместительная почечная терапия')}</div>`) +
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
    const mins = (n('uhrs') ?? 24) * 60;
    const mu = C.crclUrine(n('ucr'), n('uvol'), mins, cr);
    const rows = [
      ['Кокрофт–Голт, выбранная масса', cg, 'мл/мин', 'масса: ' + cw.why, 1],
      ['Кокрофт–Голт, фактическая масса', C.cockcroft(p.age, p.weight, cr, p.sex), 'мл/мин', ''],
      ['Кокрофт–Голт, идеальная масса', C.cockcroft(p.age, ib, cr, p.sex), 'мл/мин', ''],
      ['Кокрофт–Голт, скорректированная масса', C.cockcroft(p.age, C.adjbw(p.weight, ib), cr, p.sex), 'мл/мин', 'ИдМТ + 0,4 × (факт − ИдМТ)'],
      ['Клиренс по моче (измеренный)', mu, 'мл/мин', isN(mu) ? `${fmt(n('uvol'))} мл за ${fmt(mins / 60)} ч` : 'введите креатинин мочи и объём', 1],
      ['CKD-EPI 2009 (креатинин)', C.ckdepi09(p.age, cr, p.sex), 'мл/мин/1,73 м²', 'формула КР «ХБП» 2024; стадия ' + C.ckdStage(C.ckdepi09(p.age, cr, p.sex)), 1],
      ['CKD-EPI 2021 (креатинин)', ce, 'мл/мин/1,73 м²', 'без расы, KDIGO 2024'],
      ['Jelliffe 1973', C.jelliffe(p.age, cr, p.sex), 'мл/мин/1,73 м²', 'КР «ОПП» называет формулу Jelliffe более подходящей при ОПП'],
      ['MDRD (4 переменные)', C.mdrd(p.age, cr, p.sex), 'мл/мин/1,73 м²', 'занижает СКФ > 60'],
      ['EKFC 2021', C.ekfc(p.age, cr, p.sex), 'мл/мин/1,73 м²', 'взрослые ≥ 25 лет'],
      ['CKD-EPI 2012 (цистатин C)', C.ckdCys(p.age, cys, p.sex), 'мл/мин/1,73 м²', isN(cys) ? 'не зависит от мышечной массы' : 'нужен цистатин C'],
      ['CKD-EPI 2021 (креатинин + цистатин C)', C.ckdCrCys(p.age, cr, cys, p.sex), 'мл/мин/1,73 м²', isN(cys) ? 'самая точная оценка' : 'нужен цистатин C'],
    ];
    if (isN(cg)) h += `<div class="bigs">${big('Клиренс креатинина (Кокрофт–Голт)', fmt(cg), 'мл/мин', 'для доз препаратов; масса: ' + cw.why, cg < 30 ? 'bad' : cg < 60 ? 'warn' : 'ok')}${(() => { const e9 = C.ckdepi09(p.age, cr, p.sex); return big('СКФ CKD-EPI 2009', fmt(e9), 'мл/мин/1,73 м²', `${kr('ckd')}стадия ${C.ckdStage(e9)}${isN(bs) ? ` · без индексации ${fmt(C.deindex(e9, bs))} мл/мин` : ''}`); })()}</div>`;
    if (isN(cr)) h += `<div class="rs">${rows.map(([t, v, u, nt, key]) => res(key ? `<b>${t}</b>` : t, isN(v) ? fmt(v) : '—', isN(v) ? u : '', nt)).join('')}</div>`;
    const band = !isN(cg) ? '' : cg > 130 ? 'КК > 130 — усиленный почечный клиренс: риск недодозировки антибиотиков' : cg >= 50 ? 'КК ≥ 50 — коррекция доз обычно не нужна' : cg >= 30 ? 'КК 30–50 — для многих препаратов снижают дозу' : cg >= 10 ? 'КК 10–30 — коррекция доз большинства препаратов' : 'КК < 10 — дозы как при диализе';
    if (band) h += call(band, cg > 130 ? 'warn' : 'info');
    if (isN(cr)) h += `<p class="mini">Креатинин ${fmt(cr)} мкмоль/л = ${fmt(C.crMg(cr), 2)} мг/дл. Все формулы по креатинину рассчитаны на стабильную функцию почек: при быстро меняющемся креатинине (ОПП) оценка неточна — надёжнее клиренс по моче. Для доз берут клиренс в мл/мин (Кокрофт–Голт или СКФ без индексации), для стадии ХБП — СКФ на 1,73 м².</p>`;
    const uo = uo24();
    const base = na('crBase'), c48 = na('cr48'); const s = C.kdigo({ cr, base, rise48: isN(cr) && isN(c48) ? cr - c48 : null, uoCat: uoCatNow(), rrt: on('rrt') });
    if (s >= 1) h += call(`${kr('aki')}При ОПП формулы MDRD и CKD-EPI неприменимы (не учитывают изменение кинетики креатинина) — для доз ориентируйтесь на клиренс по моче или формулу Jelliffe и динамику.`, 'warn');
    let r = '';
    if (isN(uo) && isN(p.weight)) r += res('Темп диуреза за сутки', fmt(uo / p.weight / 24, 2), 'мл/кг/ч', fmt(uo) + ' мл/сут');
    if (isN(cr) && isN(base)) r += res('Креатинин / исходный', fmt(cr / base, 2), '×', isN(p.crBase) ? '' : 'исходный — ' + auto('crBase')[1]);
    h += sec('ОПП по KDIGO', `<div class="bigs">${big('Стадия', s ? s : 'нет ОПП', '', s ? ['', '1,5–1,9 × исходного, рост ≥ 26,5 за 48 ч или диурез < 0,5 мл/кг/ч 6–12 ч', '2,0–2,9 × исходного или диурез < 0,5 мл/кг/ч ≥ 12 ч', '≥ 3 × исходного, ≥ 353,6 мкмоль/л, ЗПТ, диурез < 0,3 мл/кг/ч ≥ 24 ч или анурия ≥ 12 ч'][s] : 'по введённым данным', s >= 2 ? 'bad' : s ? 'warn' : 'ok')}</div><div class="rs">${r}</div>` +
      (s ? steps(['Отменить нефротоксичные препараты, пересчитать дозы по КК.', 'Оценить волемию и перфузионное давление (САД − ЦВД).', 'Контроль K⁺, КОС, диуреза каждый час.', s >= 2 ? 'Срочные показания к ЗПТ: K⁺ ≥ 6,5 ммоль/л, pH < 7,15, перегрузка объёмом с отёком лёгких, уремические осложнения.' : '']) : ''));
    h += rrtBlock(s);
    return h + basis([[true, 'Классификация ОПП только по KDIGO 2012; MDRD и CKD-EPI при ОПП неприменимы; показания к ЗПТ; фуросемид при гиперволемии', 'aki'], [true, 'Расчёт СКФ по CKD-EPI (2009) для стадии ХБП', 'ckd'], [false, 'Клиренс креатинина (Кокрофт–Голт), выбор массы, клиренс по моче', 'Cockcroft, Gault 1976; правило выбора массы — международная практика дозирования'], [false, 'CKD-EPI 2021, MDRD, EKFC, цистатин C, Jelliffe 1973 (сама формула в доступном тексте КР не приведена)', 'Inker 2021; Levey 2009; Pottel 2021; Jelliffe 1973']]);
  }
});
