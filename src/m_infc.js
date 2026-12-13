/* Универсальный калькулятор инфузий и справочная номограмма гепарина по АЧТВ */

// единицы дозы → количество в час (база: мг | ЕД | ммоль)
const IU = {
  mcgkgmin: ['мкг/кг/мин', 'm', (d, w) => d * w * 60 / 1000, 1], mcgkgh: ['мкг/кг/ч', 'm', (d, w) => d * w / 1000, 1], mgkgh: ['мг/кг/ч', 'm', (d, w) => d * w, 1], mgkgd: ['мг/кг/сут', 'm', (d, w) => d * w / 24, 1],
  mcgmin: ['мкг/мин', 'm', d => d * 60 / 1000], mcgh: ['мкг/ч', 'm', d => d / 1000], mgmin: ['мг/мин', 'm', d => d * 60], mgh: ['мг/ч', 'm', d => d], gh: ['г/ч', 'm', d => d * 1000],
  Uh: ['ЕД/ч', 'u', d => d], Ukgh: ['ЕД/кг/ч', 'u', (d, w) => d * w, 1], Umin: ['ЕД/мин', 'u', d => d * 60], mmolh: ['ммоль/ч', 'x', d => d],
};
const IA = { 'мг': ['m', 1], 'мкг': ['m', 0.001], 'г': ['m', 1000], 'ЕД': ['u', 1], 'тыс. ЕД': ['u', 1000], 'ммоль': ['x', 1] };
// пресеты: [название, количество, ед., объём мл, ед. дозы, [мин, макс], примечание, источник]
const IPRE = [
  ['Амиодарон', 300, 'мг', 50, 'mgkgd', [10, 20], 'нагрузка 5 мг/кг за 20–120 мин, затем 10–20 мг/кг/сут, не более 1200 мг/сут; через ЦВК', 'lab'],
  ['Нитроглицерин', 50, 'мг', 500, 'mcgmin', [], 'Для концентрата Озон инструкция описывает начало с 0,5–1 мг/ч (около 8–16 мкг/мин), далее титрование по АД и клиническому ответу. Пример 50 мг до конечного объёма 500 мл даёт 100 мкг/мл. Уточните совместимость инфузионной системы и фактическую концентрацию', 'lab'],
  ['Нитропруссид натрия', 30, 'мг', 500, 'mcgkgmin', [0.3, 10], 'Нанипрус 30 мг. Разведение и растворитель — по инструкции, обязательны защита от света и непрерывный контроль АД. Болюс противопоказан. Не превышать 500 мкг/мин. Если 10 мкг/кг/мин за 10 минут не даёт адекватного снижения АД, прекратить инфузию. Риск цианидной интоксикации', 'lab'],
  ['Эсмолол', 500, 'мг', 50, 'mcgkgmin', [50, 200], 'При суправентрикулярных тахиаритмиях 50–200 мкг/кг/мин. Для контроля АД в отдельных ситуациях 250–300 мкг/кг/мин. Это разные показания. Нагрузочная схема выбирается отдельно по инструкции', 'lab'],
  ['Урапидил', 100, 'мг', 50, 'mgh', [], 'Средняя поддерживающая 9 мг/ч, титрование по АД. Для Эбрантила 100 мг разводят до 50 мл. Концентрация не выше 4 мг/мл. Максимальная начальная скорость 2 мг/мин относится к начальному введению', 'lab'],
  ['Фуросемид', 200, 'мг', 50, 'mgh', [5, 20], 'при гиперволемии: с 5 мг/ч, максимум 20 мг/ч; > 400 мг/сут не оправдано', 'aki'],
  ['Гепарин натрия', 25000, 'ЕД', 50, 'Ukgh', [], '', 'lab'],
  ['Инсулин короткого действия', 50, 'ЕД', 50, 'Uh', [0.5, 7], 'по алгоритмам НВИИ — раздел «Глюкоза и инсулин»', 'dm'],
  ['Кетамин', 500, 'мг', 50, 'mgkgh', [0.1, 0.5], 'анальгезия 0,1–0,5 мг/кг/ч', 'lab'],
  ['Фентанил', 0.5, 'мг', 50, 'mcgkgh', [0.7, 10], 'PADIS 2018', 'lab'],
  ['Морфин', 20, 'мг', 50, 'mgh', [2, 30], 'PADIS 2018; кумуляция при ОПП', 'lab'],
  ['Цисатракурий', 150, 'мг', 75, 'mgh', [37.5, 37.5], 'КР ОРДС, рекомендация 73. Интубация, P/F < 120, ПДКВ > 5 см вод. ст., ДО 6–8 мл/кг идеальной массы, первые 48 ч после интубации. 15 мг болюсно и 37,5 мг/ч — схема исследования ACURASYS. Обеспечьте ИВЛ, седацию и анальгезию', 'ards'],
  ['Рокуроний', 250, 'мг', 50, 'mgkgh', [0.3, 0.6], 'ОРИТ, взрослые на ИВЛ. Начальный диапазон относится только к первому часу инфузии. Далее титровать по TOF. Обязательны седация и обезболивание. См. ограничения инструкции для пожилых', 'lab'],
  ['Магния сульфат', 5, 'г', 50, 'gh', [], 'Доза зависит от показания и функции почек. При преэклампсии схему уточняют по приложению А3.3 КР РФ', 'lab'],
  ['Калия хлорид · проверка разведения', null, 'ммоль', null, 'mmolh', [], '', 'lab'],
  ['Нимодипин', 10, 'мг', 50, 'mgh', [1, 2], 'При массе тела значительно ниже 70 кг или лабильном АД начальная скорость 0,5 мг/ч. Иначе 1 мг/ч первые 2 ч. Увеличение до 2 мг/ч только при хорошей переносимости без существенного снижения АД', 'lab'],
  ['Октреотид', 0.5, 'мг', 50, 'mcgh', [25, 50], 'При кровотечении из варикозно расширенных вен пищевода: Октреотид ДЕКО 50/100 мкг, непрерывная в/в инфузия 25–50 мкг/ч до 5 суток. Контролируйте глюкозу. Для другой формы, показания и пути введения нужна отдельная схема', 'lab'],
  ['Эзомепразол', 80, 'мг', 100, 'mgh', [], 'Нексиум: после эндоскопического гемостаза пептической язвы — 80 мг инфузией за 30 минут, затем 8 мг/ч по инструкции. При тяжёлом нарушении функции печени поддерживающая доза не выше 4 мг/ч. Растворитель — только NaCl 0,9%. Раствор использовать сразу, срок хранения не более 12 ч при ≤ 30 °C', 'lab'],
];
const ipSrc = s => s === 'lab' ? nokr() : s === 'dm' ? alg() : kr(s);
function isPotassiumPreset(p) {
  return p === IPRE[14] || /kcl|ксл|калия хлорид|хлорид калия|50 мл 4% = 2 г/i.test(p[0] + ' ' + p[6]);
}
const potassiumRoute = () => call('Концентрат KCl требует разведения. В разделе «Калий» укажите измеренный K⁺, форму, назначенную дозу, конечный объём и длительность.','warn') +
  '<a class="btn" href="#k">Перейти к пересчёту KCl</a>' + src(bloodSource(KCL_BUFFER_SOURCE));
const MANUAL_INFUSION = ['Другой препарат · свои единицы',null,'мг',null,'mgh',[],'','manual'];
function iPreset() { const i = get('ic_p'); if (i === 'manual') return MANUAL_INFUSION; const all = [...IPRE, ...(S.set.myInf || []).map(x => [x.n, x.a, x.au, x.v, x.u, x.r || [], x.note || 'свой', 'my', x.rangeUnit || x.u])]; return all[+(i ?? 0)] || MANUAL_INFUSION; }
reg({
  id: 'infc', g: 'Гемодинамика', t: 'Калькулятор инфузий', s: 'любой препарат: доза ⇄ мл/ч',
  sum() { const d = n('ic_d'), r = n('ic_r'); return isN(d) || isN(r) ? esc(iPreset()[0]) : ''; },
  view() {
    const p = iPreset(); const all = [...IPRE, ...(S.set.myInf || []).map(x => [esc(x.n) + ' (свой)'])];
    const selector = sec('Препарат', sel('ic_p', [...all.map((x, i) => [i, x[0]]),['manual',MANUAL_INFUSION[0]]], { l: 'Пресет', def: 0, w: 1 }) + `<p class="mini"><a href="#vaso">Вазопрессоры и кардиотоники</a> · <a href="#sed">Седация и обезболивание</a></p>`);
    if (isPotassiumPreset(p)) return selector + '<div id="out"></div>';
    return selector + sec('Разведение', grid(num('ic_a', { l: 'В шприце / флаконе', u: get('ic_au') || p[2], ph: get('ic_au') && get('ic_au') !== p[2] ? '' : String(p[1] ?? '').replace('.', ',') }), num('ic_v', { l: 'Общий объём', u: 'мл', ph: String(p[3] ?? '') }), num('weight')) + seg('ic_au', Object.keys(IA).map(k => [k, k]), { l: 'Единицы количества', def: p[2], w: 1 })) +
      sec('Доза', sel('ic_u', Object.entries(IU).map(([k, v]) => [k, v[0]]), { l: 'Единицы дозы', def: p[4], w: 1 }) + grid(num('ic_d', { l: 'Доза', u: IU[get('ic_u') || p[4]]?.[0] || 'уточните единицы', h: '→ скорость' }), num('ic_r', { l: 'или скорость', u: 'мл/ч', h: '→ доза' }))) +
      (p === IPRE[17] ? sec('Условия схемы Нексиума',sel('ic_esLiver',[['','Не уточнено'],['usual','Нет тяжёлого нарушения функции печени'],['severe','Тяжёлое нарушение функции печени']],{l:'Функция печени',w:1}) + tog('ic_esHemostasis','Эндоскопический гемостаз пептической язвы выполнен')) : '') +
      (p === IPRE[6] ? hepView() : '') +
      det('Свой пресет', '<button type="button" class="btn ghost" data-a="icSave">Сохранить как свой пресет</button>') + '<div id="out"></div>';
  },
  out() {
    const p = iPreset(); if (p === MANUAL_INFUSION && get('ic_p') !== 'manual') return call('Выберите препарат заново.','bad'); if (isPotassiumPreset(p)) return potassiumRoute(); const heparin = p === IPRE[6] ? hepOut() : ''; const w = P().weight; const au = get('ic_au') || p[2]; const uk = get('ic_u') || p[4]; const U = IU[uk];
    if (!Object.hasOwn(IA,au) || !Object.hasOwn(IU,uk)) return heparin + call('Проверьте единицы.','bad');
    if (au !== p[2] && !isN(n('ic_a'))) return heparin + call('Введите количество препарата в новых единицах.','bad');
    const amt = n('ic_a') ?? p[1], vol = n('ic_v') ?? p[3];
    if (p !== MANUAL_INFUSION && IA[au][0] !== IA[p[2]][0]) return heparin + call('Единицы не соответствуют препарату. Верните исходную размерность или выберите «Другой препарат».','bad');
    if (IA[au][0] !== U[1]) return heparin + call(`Единицы не совпадают: в шприце — ${au}, доза — ${U[0]}. Выберите подходящие.`, 'bad');
    if (!(amt > 0) || !(vol > 0)) return heparin + call('Укажите положительные количество и конечный объём.','bad');
    if (n('ic_d') < 0 || n('ic_r') < 0) return heparin + call('Доза и скорость должны быть неотрицательными.','bad');
    if (U[3] && !(w > 0)) return heparin + call('Введите положительную массу тела.');
    const c = amt * IA[au][1] / vol; // база/мл
    const perH = d => U[2](d, w); const rate = d => perH(d) / c; const dose = r => { const one = U[2](1, w); return r * c / one; };
    const bu = U[1] === 'm' ? 'мг' : U[1] === 'u' ? 'ЕД' : 'ммоль';
    let h = res('Концентрация', fmt(c, c < 1 ? 3 : c < 10 ? 2 : 1), bu + '/мл', `${fmt(amt, amt < 1 ? 2 : 1)} ${au} в ${fmt(vol)} мл${U[1] === 'm' && c < 1 ? ` = ${fmt(c * 1000, 1)} мкг/мл` : ''}`);
    const d = n('ic_d'), r = n('ic_r'); const [lo, hi] = p[5] || [];
    if (infusionMismatch(d,r,rate(d))) h += call(infusionWarning,'bad');
    const amio = p === IPRE[0] || /амиодарон|кордарон/i.test(p[0]);
    if (amio) {
      const ref = src(bloodSource(['https://medi.ru/instrukciya/amiodaron_17583/','Амиодарон · Эллара, поддерживающая инфузия']));
      if (c < 0.6) return call('Концентрация ниже 0,6 мг/мл. Проверьте лекарственную форму и разведение по инструкции.','bad') + ref;
      if ((isN(d) && perH(d) > 50 + 1e-9) || (isN(r) && r*c > 50 + 1e-9))
        return call('При сохранении этого темпа 24 часа будет превышен предел поддерживающей инфузии 1200 мг/сут. Сверьте назначение.','bad') + ref;
      h += ref;
    }
    const presetIndex = IPRE.indexOf(p);
    const extraSources = {
      1:['https://medi.ru/instrukciya/nitroglitserin_21672/','Нитроглицерин · Озон, концентрат'],
      2:['https://www.rlsnet.ru/drugs/naniprus-2110','Нанипрус · инструкция, 2017'],
      16:['https://medi.ru/instrukciya/oktreotid_21908/','Октреотид · ДЕКО 50/100 мкг'],
      17:['https://medi.ru/instrukciya/neksium-liofilizat_15065/','Нексиум · инструкция, лиофилизат']
    };
    if (extraSources[presetIndex]) h += src(bloodSource(extraSources[presetIndex]));
    if (presetIndex === 2) {
      if ((isN(d) && perH(d) > 30 + 1e-9) || (isN(r) && r*c > 30 + 1e-9))
        return call('Превышено 500 мкг/мин для Нанипруса. Проверьте дозу, массу и концентрацию.','bad') + src(bloodSource(extraSources[2]));
    }
    if (presetIndex === 17) {
      const liver = get('ic_esLiver');
      if (!on('ic_esHemostasis') || !['usual','severe'].includes(liver))
        return call('Подтвердите эндоскопический гемостаз и уточните функцию печени для этой схемы Нексиума.','warn') + src(bloodSource(extraSources[17]));
      const limit = liver === 'severe' ? 4 : 8;
      if ((isN(d) && perH(d) > limit + 1e-9) || (isN(r) && r*c > limit + 1e-9))
        return call('Для выбранной схемы превышена поддерживающая доза '+limit+' мг/ч. Сверьте назначение.','bad') + src(bloodSource(extraSources[17]));
      h += call(liver === 'severe' ? 'Тяжёлое нарушение печени: после 80 мг за 30 минут — не более 4 мг/ч в течение 71,5 ч по инструкции.' : 'После 80 мг за 30 минут инструкция описывает продолженную инфузию 8 мг/ч в течение 72 ч. Не переносите эту схему на профилактику стресс-язв.','info');
    }

    if ([3,4,5].includes(presetIndex)) {
      const links = {
        3:['https://medi.ru/instrukciya/breviblok_18309/','Бревиблок · раствор 10 мг/мл, дозы по показаниям'],
        4:['https://medi.ru/instrukciya/ebrantil_10264/','Эбрантил · разведение и поддерживающее введение'],
        5:['https://rusnephrology.org/wp-content/uploads/2020/12/AKI_final.pdf#page=71','ОПП · рекомендации ассоциации нефрологов, 2020']
      };
      h += src(bloodSource(links[presetIndex]));
      if (presetIndex === 3 && ((isN(d) && perH(d) > IU.mcgkgmin[2](200,w)) || (isN(r) && r*c > IU.mcgkgmin[2](200,w))))
        h += call('Доза выше 200 мкг/кг/мин. Для контроля желудочкового ритма при суправентрикулярной тахиаритмии она не рекомендуется. Уточните показание. Безопасность выше 300 мкг/кг/мин не изучена.','warn');
      if (presetIndex === 4 && c > 4)
        return call('Концентрация выше 4 мг/мл. Сверьте разведение Эбрантила.','bad') + src(bloodSource(links[4]));
      if (presetIndex === 5 && ((isN(d) && perH(d)*24 > 400 + 1e-9) || (isN(r) && r*c*24 > 400 + 1e-9)))
        h += call('При сохранении этого темпа 24 часа получится более 400 мг фуросемида. В рекомендациях по ОПП 2020 такая суточная доза названа неоправданной. Проверьте длительность и уже введённую дозу. Расчёт за 24 часа не является фактически введённой дозой.','warn');
    }
    const range = IU[p[8] || p[4]];
    const comparable = range && range[1] === U[1] && (!range[3] || w > 0) && isN(lo) && isN(hi);
    const lower = comparable ? range[2](lo,w) : null, upper = comparable ? range[2](hi,w) : null;
    const tone = amount => comparable && (amount > upper * 1.000001 || amount < lower * 0.999999) ? 'warn' : '';
    if (isN(lo) && !comparable) h += call('Для сравнения с диапазоном нужны совместимые единицы и, при необходимости, масса.','info');
    h += `<div class="bigs">${isN(d) ? big('Скорость', fmt(rate(d), rate(d) < 10 ? 2 : 1), 'мл/ч', `для ${fmt(d, d < 1 ? 3 : 2)} ${U[0]} · ${fmt(perH(d), 2)} ${bu}/ч, ${fmt(perH(d) * 24, 1)} ${bu}/сут`, tone(perH(d))) : ''}${isN(r) ? (() => { const x = dose(r); return big('Доза', fmt(x, x < 1 ? 3 : 2), U[0], `при ${fmt(r, 1)} мл/ч · ${fmt(r * c, 2)} ${bu}/ч · ${fmt(r * c * 24, 1)} ${bu}/сут`, tone(r*c)); })() : ''}</div>`;
    h += calcDetails('Концентрация',[
      `Количество × коэффициент единиц / объём = ${fmt(amt,6)} × ${fmt(IA[au][1],6)} / ${fmt(vol,6)} ≈ ${fmt(c,8)} ${bu}/мл`
    ]);
    const factor = U[2](1,w);
    if (isN(d)) h += calcDetails('Скорость',[
      `Количество за час = ${fmt(d,6)} × ${fmt(factor,8)} ≈ ${fmt(perH(d),8)} ${bu}/ч`,
      U[3] ? `Коэффициент включает массу ${fmt(w,4)} кг.` : '',
      `Скорость = количество за час / концентрация = ${fmt(perH(d),8)} / ${fmt(c,8)} ≈ ${fmt(rate(d),rate(d)<10?2:1)} мл/ч`
    ]);
    if (isN(r)) h += calcDetails('Доза',[
      `Количество за час = ${fmt(r,6)} × ${fmt(c,8)} ≈ ${fmt(r*c,8)} ${bu}/ч`,
      `Доза = количество за час / коэффициент = ${fmt(r*c,8)} / ${fmt(factor,8)} ≈ ${fmt(dose(r),dose(r)<1?3:2)} ${U[0]}`
    ]);
    if (comparable && uk === (p[8] || p[4])) { const st = (lo === hi ? [lo] : [lo, lo + (hi - lo) / 4, (lo + hi) / 2, lo + 3 * (hi - lo) / 4, hi]).filter(x => (!amio || perH(x) <= 50 + 1e-9) && (presetIndex !== 2 || perH(x) <= 30 + 1e-9)); if (st.length) h += `<div class="scroll"><table class="tb"><thead><tr><th>${U[0]}</th>${st.map(x => `<th>${fmt(x, x < 1 ? 2 : 1)}</th>`).join('')}</tr></thead><tbody><tr><td>мл/ч</td>${st.map(x => `<td><b>${fmt(rate(x), rate(x) < 10 ? 2 : 1)}</b></td>`).join('')}</tr></tbody></table></div>`; }
    if (p === IPRE[12]) h += src(bloodSource(['https://medi.ru/instrukciya/rokuronij_16376/','Рокуроний · инструкция, применение в ОРИТ']));
    if (p === IPRE[13]) h += src(bloodSource(['https://base.garant.ru/409626439/','КР РФ · преэклампсия, 2024']));
    if (p === IPRE[15]) h += src(bloodSource(['https://medi.ru/instrukciya/nimotop_1805/','Нимотоп · инструкция, раствор для инфузий']));
    if (p[6]) h += call(`${ipSrc(p[7])}<b>${esc(p[0])}:</b> ${esc(p[6])}${/[.!]$/.test(p[6]) ? '' : '.'}${isN(lo) ? ` Типичный диапазон ${fmt(lo, 2)}–${fmt(hi, 2)} ${IU[p[8] || p[4]][0]}.` : ''}`, 'info');
    return h + heparin + basis([[false, 'Типичные дозы и разведения в пресетах', 'инструкции к препаратам; PADIS 2018 — проверяйте по инструкции и протоколу отделения'], ...(p === IPRE[5] ? [[true,'Фуросемид при гиперволемии и ОПП · пределы темпа и суточной дозы','aki']] : p === IPRE[11] ? [[true,'Цисатракурий при ОРДС · рекомендация 73','ards']] : [])]);
  }
});
A.icSave = () => {
  const p = iPreset(), au = get('ic_au') || p[2], u = get('ic_u') || p[4];
  if (isPotassiumPreset(p)) return toast('Используйте раздел «Калий».');
  if (!Object.hasOwn(IA,au) || !Object.hasOwn(IU,u) || IA[au][0] !== IU[u][1] || (p !== MANUAL_INFUSION && IA[au][0] !== IA[p[2]][0]) ||
      !((n('ic_a') ?? (au === p[2] ? p[1] : null)) > 0) || !((n('ic_v') ?? p[3]) > 0))
    return toast('Проверьте количество, объём и единицы.');
  dlg(`<h3>Свой пресет</h3><label class="fld w"><span class="fl">Название</span><span class="fi"><input type="text" id="icn" value="${esc(p[7] === 'my' ? p[0] : '')}" placeholder="например, Амиодарон 600 мг / 50 мл"></span></label>`, [{ t: 'Отмена', cls: 'ghost' }, { t: 'Сохранить', f: () => {
    const nm = $('#icn').value.trim(); if (!nm) return; const rec = { n: nm, a: n('ic_a') ?? p[1], au: get('ic_au') || p[2], v: n('ic_v') ?? p[3], u: get('ic_u') || p[4], r: nm === p[0] ? p[5] : [], rangeUnit: nm === p[0] ? p[8] || p[4] : u, note: nm === p[0] ? p[6] : '' };
    (S.set.myInf ||= []).push(rec); set('ic_p', String(IPRE.length + S.set.myInf.length - 1)); save(); render(true); toast('Пресет сохранён — попадёт и в профиль отделения');
  } }]);
};
const HEP_VTE_SOURCE = ['https://bazanpa.ru/minzdrav-rossii-klinicheskie-rekomendatsii-ot01012025-h6914704/', 'КР РФ «Тромбоз глубоких вен конечностей» № 960_1, 2025 · таблицы 9–10'];
const HEP_LABEL = ['https://www.lsgeotar.ru/drugs/heparin-BAcv', 'Гепарин, Микроген · РУ ЛП-№(009723)-(РГ-RU) · раствор 5000 МЕ/мл'];
const HEP_ROWS = [
  {range:'< 1,2', delta:4, bolus:80, pause:false},
  {range:'1,2–1,5', delta:2, bolus:40, pause:false},
  {range:'1,5–2,3', delta:0, bolus:0, pause:false},
  {range:'2,3–3,0', delta:-2, bolus:0, pause:false},
  {range:'> 3,0', delta:-3, bolus:0, pause:true}
];
function hepView() {
  return sec('НФГ при ТГВ · опубликованная номограмма', sel('hp_phase', [['','Выберите этап'], ['start','Начало терапии'], ['adjust','Коррекция действующей инфузии']], {l:'Этап',w:1}) +
    tog('hp_verified','Таблицы 9–10 КР приняты протоколом отделения для этого пациента', 'Взрослый с ТГВ, для которого выбрана лечебная в/в инфузия НФГ. Применимость АЧТВ и риск кровотечения проверены.') +
    (get('hp_phase') === 'adjust' ? grid(
      num('hp_aptt', {l:'АЧТВ контрольного забора',u:'с'}),
      num('hp_control', {l:'Контрольное АЧТВ по протоколу лаборатории',u:'с',h:'Введите контроль для этой номограммы. Общая ВГН из карты не подставляется.'}),
      num('hp_hours', {l:'От начала или смены скорости до забора',u:'ч'}),
      num('hp_cur', {l:'Текущая доза инфузии',u:'ЕД/кг/ч'})
    ) : ''));
}
function hepRow(aptt, control) {
  if (!(aptt > 0) || !(control > 0)) return null;
  const ratio = aptt / control;
  if ([1.5, 2.3].some(edge => Math.abs(ratio - edge) < 1e-12)) return {ratio, row:null};
  return {ratio, row:HEP_ROWS[ratio < 1.2 ? 0 : ratio < 1.5 ? 1 : ratio < 2.3 ? 2 : ratio <= 3 ? 3 : 4]};
}
function hepOut() {
  const phase = get('hp_phase'), weight = P().weight;
  const applies = '<p class="mini">Для взрослых с ТГВ при лечебной в/в инфузии НФГ. При ОКС, профилактике, ЭКМО и других показаниях используйте их протоколы. При активном кровотечении, подозрении на ГИТ или ненадёжности АЧТВ (например, исходно удлинённое АЧТВ) нужна отдельная оценка.</p>';
  const table = '<div class="scroll"><table class="tb"><thead><tr><th>Отношение АЧТВ</th><th>Изменение, ЕД/кг/ч</th><th>Дополнительно</th></tr></thead><tbody>' +
    HEP_ROWS.map(({range,delta,bolus,pause}) => `<tr><td>${esc(range)}</td><td>${sgn(delta)}</td><td>${bolus ? 'Болюс ' + bolus + ' ЕД/кг' : pause ? 'Перерыв 1 ч' : '—'}</td></tr>`).join('') +
    '</tbody></table></div><p class="mini">В таблице КР соседние интервалы пересекаются при 1,5 и 2,3. В этих точках руководствуйтесь локальным протоколом.</p>';
  const refs = src(bloodSource(HEP_VTE_SOURCE) + ' · ' + bloodSource(HEP_LABEL)) +
    det('Историческая номограмма Raschke', '<p>Таблица 1993 года содержит интервалы АЧТВ в секундах. Пересчёт в этой карточке использует отношения из российской таблицы 10.</p>' +
      src(bloodSource(['https://pubmed.ncbi.nlm.nih.gov/8214998/', 'Raschke и соавт., 1993']) + ' · ' +
        bloodSource(['https://heart.bmj.com/content/heartjnl/85/3/351.full.pdf#page=3', 'Опубликованная таблица в Heart'])));
  let h = applies + det('Опубликованная таблица 10 · КР РФ', table) + refs;
  if (on('pl_heparin')) return h + call('В карте отмечено подозрение на ГИТ. Откройте <a href="#plt">оценку 4Ts</a>.', 'warn');
  if (!on('hp_verified') || !['start','adjust'].includes(phase)) return h + call('Для пересчёта выберите этап и подтвердите применимость протокола.');
  if (!(weight > 0)) return h + call('Для пересчёта в ЕД укажите положительную массу тела.');
  if (phase === 'start') {
    return h + res('Стартовая схема по массе · таблица 9', fmt(80 * weight, 2) + ' ЕД болюс', '', fmt(18 * weight, 2) + ' ЕД/ч') +
      calcDetails('Старт НФГ', [
        `Болюс = 80 ЕД/кг × ${fmt(weight, 3)} кг = ${fmt(80 * weight, 2)} ЕД.`,
        `Скорость в ЕД/ч = 18 ЕД/кг/ч × ${fmt(weight, 3)} кг = ${fmt(18 * weight, 2)} ЕД/ч.`
      ], HEP_VTE_SOURCE);
  }
  const aptt = n('hp_aptt'), control = n('hp_control'), hours = n('hp_hours'), current = n('hp_cur');
  const result = hepRow(aptt, control);
  if (!result || hours === null || hours < 6 || !(current > 0)) return h + call('Нужны положительные АЧТВ и контрольное значение, текущая доза и забор не ранее 6 ч от начала инфузии или смены скорости.');
  const {ratio, row} = result;
  h += res('Отношение АЧТВ к контролю',fmt(ratio, 4));
  if (!row) return h + call('Отношение на пересечении интервалов таблицы. Сверьте граничное правило локального протокола.', 'warn');
  const next = current + row.delta;
  if (next <= 0) return h + call('Расчёт даёт нулевую или отрицательную скорость. Уточните дозу и тактику по локальному протоколу.', 'warn');
  const note = [row.bolus ? 'Болюс по таблице ' + fmt(row.bolus * weight, 2) + ' ЕД' : '', row.pause ? 'По таблице перерыв 1 ч перед возобновлением' : '', 'Контроль АЧТВ через 6 ч по таблице'].filter(Boolean).join(' · ');
  return h + res('Скорость по таблице 10',fmt(next, 3),'ЕД/кг/ч',note) +
    calcDetails('Коррекция НФГ', [
      `${fmt(aptt, 3)} с / ${fmt(control, 3)} с ≈ ${fmt(ratio, 4)}. Строка ${row.range}.`,
      `Текущая доза ${fmt(current, 3)} ЕД/кг/ч. Изменение ${sgn(row.delta)} ЕД/кг/ч. Итог ${fmt(next, 3)} ЕД/кг/ч × ${fmt(weight, 3)} кг = ${fmt(next * weight, 2)} ЕД/ч.`,
      row.bolus ? `Болюс = ${row.bolus} ЕД/кг × ${fmt(weight, 3)} кг = ${fmt(row.bolus * weight, 2)} ЕД.` : '',
      'Используется контрольное значение, установленное лабораторией для этого протокола.'
    ], HEP_VTE_SOURCE);
}
