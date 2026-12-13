/* Гемодинамика: вазопрессоры и кардиотоники, Фик, ОПСС, ЦВД, НПВ */
const SEPSIS_LINKS = '<p class="mini"><a href="https://cr.minzdrav.gov.ru/view-cr/898_1" target="_blank" rel="noopener noreferrer">КР Минздрава «Сепсис (у взрослых)» · раздел 3</a></p>';
const INFUSION_LABELS = {
  ne: ['Норэпинефрин · инструкция, РУ ЛП-№(014073)-(РФ-RU)', '2 мг битартрата в 1 мл соответствуют 1 мг основания.', 'https://files.dev.lsgeotar.ru/public/PZ1AzG6CykNF1seh1cWjeg.pdf#page=1'],
  epi: ['Адреналин (Эндофарм) · инструкция, РУ ЛП-№(007881)-(РГ-RU)', 'Раствор 1 мг эпинефрина в 1 мл.', 'https://www.lsgeotar.ru/drugs/adrenaline-BAEl'],
  dopa: ['Дофамин-Ферейн · инструкция, РУ ЛП-№(008720)-(РГ-RU)', 'Две формы концентрата: 5 и 40 мг допамина гидрохлорида в 1 мл. Для просчёта укажите количество по маркировке формы и конечный объём после разведения.', 'https://www.lsgeotar.ru/drugs/dopamine-ferein-BAPN'],
  dobu: ['Добутамин (Озон) · инструкция, РУ ЛП-№(008251)-(РГ-RU)', 'В 1 мл концентрата 14 мг гидрохлорида соответствуют 12,5 мг добутамина. Ампула 10 мл содержит 125 мг в пересчёте на добутамин. Для расчёта вводите массу в пересчёте на добутамин.', 'https://www.lsgeotar.ru/drugs/dobutamine-BAH9'],
  phe: ['Мезатон (Дальхимфарм) · инструкция, РУ ЛП-№(007926)-(РГ-RU)', 'Раствор 10 мг фенилэфрина гидрохлорида в 1 мл. В разделе дозирования описано капельное введение при коллапсе у взрослых. Для пересчёта введите конечный объём раствора.', 'https://www.lsgeotar.ru/drugs/mezaton-AGoS'],
  vaso: ['Vasostrict · инструкция FDA, март 2021', 'Пример зарубежной формы: концентрат 20 ЕД/мл. Российская инструкция для этой формы при сверке не найдена.', 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2021/204485Orig1s017lbl.pdf#page=1'],
  levo: ['Симдакс · инструкция, таблицы 1 и 2', 'Концентрат 2,5 мг/мл. В инструкции приведены таблицы для готовых растворов 0,025 и 0,05 мг/мл.', 'https://www.lsgeotar.ru/drugs/simdax-ABf8'],
  mil: ['Милдиест-Нова · инструкция', 'Раствор милринона 1 мг/мл, 10 мл.', 'https://medvestnik.ru/ls/a2604085-8471-4942-8cbc-d0011ef06575.html'],
};
const INFUSION_TABLES = {
  ne: ['Clinical Excellence Commission (Австралия), сентябрь 2026', 'Примеры концентраций для взрослых в отделении интенсивной терапии. Периферический доступ: 8 и 40 мкг/мл. Центральный: 40, 80, 160 и 320 мкг/мл.', 'https://cec.health.nsw.gov.au/therapeutics-safety/continuous-infusions/adult/noradrenaline'],
  dobu: ['Добутамин (Р-Фарм) · таблицы 1 и 2, ЛП-003922', 'Справочная таблица из инструкции к лиофилизату 250 мг. Для готовых растворов 250, 500 и 1000 мкг/мл скорость указана в мл/кг/мин. В карточке этой регистрации указан срок до 31.12.2025; проверьте инструкцию к имеющейся форме.', 'https://www.lsgeotar.ru/drugs/dobutamine-AAHG'],
  mil: ['Милдиест-Нова · раздел «Режим дозирования» в российской инструкции', 'Таблица поддерживающей инфузии для готового раствора 200 мкг/мл. При нарушении функции почек в инструкции предусмотрена отдельная коррекция.', INFUSION_LABELS.mil[2]],
  levo: ['Симдакс · таблицы 1 и 2 в российской инструкции', 'Для взрослых. Таблицы содержат скорости нагрузочной и непрерывной инфузии по массе при 0,05 и 0,025 мг/мл соответственно.', INFUSION_LABELS.levo[2]],
};
function infusionSource([title, note, url]) {
  return `<p>${note} <a href="${url}" target="_blank" rel="noopener noreferrer">${title}</a></p>`;
}
function infusionReferences(id) {
  const drug = DRUGS[id];
  const published = INFUSION_TABLES[id];
  const clinical = drug.kr ? call(`${kr('sepsis')}${drug.n}`, 'info') + SEPSIS_LINKS : '';
  return clinical + det('Лекарственная форма и инструкция', infusionSource(INFUSION_LABELS[id])) +
    (published ? det('Опубликованная таблица', infusionSource(published)) : '');
}
const DRUGS = {
  ne: { t: 'Норадреналин', mg: 8, ml: 50, st: [0.05, 0.1, 0.2, 0.3, 0.5], salt: 1, kr: 1, n: 'Первая линия у взрослых при гипотензии и гипоперфузии, не связанных с гиповолемией. Начальная доза 0,1–0,3 мкг/кг/мин с титрованием до среднего АД ≥ 65 мм рт. ст. При сепсис-индуцированной гипотензии решение о глюкокортикоидах индивидуализируют. Гидрокортизон 200 мг/сут обсуждается в комментарии к КР о рефрактерном септическом шоке.' },
  epi: { t: 'Адреналин', mg: 5, ml: 50, st: [0.01, 0.05, 0.1, 0.2, 0.5], kr: 1, n: 'При сепсис-индуцированной гипотензии и недостаточном среднем АД на норадреналине КР предусматривают добавление адреналина в дозе 1–10 мкг/мин в зависимости от эффекта. При сопутствующей сердечной дисфункции КР предусматривают адреналин или комбинацию норадреналина с добутамином.' },
  dopa: { t: 'Дофамин', mg: 200, ml: 50, st: [2, 5, 10, 15, 20], kr: 1, n: 'В комментарии к КР со ссылкой на SSC 2021 дофамин рассматривается как альтернатива при абсолютной или относительной брадикардии. В том же разделе отмечен более высокий риск аритмий по сравнению с норадреналином.' },
  dobu: { t: 'Добутамин', mg: 250, ml: 50, st: [2.5, 5, 10, 15, 20], kr: 1, n: 'При сепсис-индуцированной гипотензии и сердечной дисфункции КР предусматривают комбинацию с норадреналином или монотерапию адреналином.' },
  phe: { t: 'Фенилэфрин (мезатон)', mg: 10, ml: 50, st: [0.5, 1, 2, 3] },
  vaso: { t: 'Вазопрессин', mg: 20, ml: 50, st: [0.01, 0.02, 0.03, 0.04], U: 1 },
  levo: { t: 'Левосимендан', mg: 12.5, ml: 250, st: [0.05, 0.1, 0.15, 0.2], kr: 1, n: 'При стойкой гипотензии и инструментально подтверждённом снижении сократимости и/или диастолической дисфункции КР предлагают рассмотреть левосимендан в диапазоне 0,05–0,2 мкг/кг/мин по инструкции. В комментарии указано, что преимущества по летальности перед добутамином не показаны.' },
  mil: { t: 'Милринон', mg: 10, ml: 50, st: [0.375, 0.5, 0.625, 0.75] },
};
const doseU = id => DRUGS[id].U ? 'ЕД/мин' : 'мкг/кг/мин';
const hasAbsoluteDose = id => id === 'epi' || id === 'phe';
const absoluteInfusion = id => hasAbsoluteDose(id) && on('vz_absMode');
function conc(id, amount, volume, salt) {
  if (!(amount > 0) || !(volume > 0)) return null;
  const base = id === 'ne' && salt ? amount / 2 : amount;
  return DRUGS[id].U ? base / volume : base * 1000 / volume;
}
function infusionMismatch(dose, rate, expected) {
  return isN(dose) && isN(rate) && (!isN(expected) || (rate === 0) !== (expected === 0) || Math.abs(rate - expected) > 0.0005000001);
}
const infusionWarning = 'Доза и скорость не совпадают. Проверьте разведение и оставьте одно исходное значение.';
function rateFor(id, dose, concentration, weight, absolute = false) {
  const scale = DRUGS[id].U || absolute ? 1 : weight;
  return concentration > 0 && scale > 0 && isN(dose) && dose >= 0 ? dose * scale * 60 / concentration : null;
}
function doseFor(id, rate, concentration, weight, absolute = false) {
  const scale = DRUGS[id].U || absolute ? 1 : weight;
  return concentration > 0 && scale > 0 && isN(rate) && rate >= 0 ? rate * concentration / (60 * scale) : null;
}
function infusionTable(id, concentration, weight, amount, volume, salt) {
  const drug = DRUGS[id];
  const weights = [40,50,60,70,80,90,100,110,120];
  if (!drug.U && weight > 0 && !weights.includes(weight)) weights.push(weight);
  weights.sort((a,b)=>a-b);
  const formula = drug.U ? 'Доза × 60 / концентрация' : 'Доза × масса × 60 / концентрация';
  const unit = drug.U ? 'ЕД/мл' : 'мкг/мл';
  const prep = drug.U ? fmt(amount,3)+' ЕД' : fmt(amount,3)+(salt ? ' мг тартрата = '+fmt(amount/2,3)+' мг основания' : id === 'ne' ? ' мг основания' : ' мг');
  const header = '<tr><th>Масса</th>'+drug.st.map(d=>'<th>'+fmt(d,3)+'</th>').join('')+'</tr>';
  const row = w => '<tr><th>'+(drug.U ? 'Любая' : fmt(w,2)+' кг')+(w === weight && !drug.U ? ' · пациент' : '')+'</th>'+
    drug.st.map(d=>'<td>'+fmt(rateFor(id,d,concentration,w),3)+'</td>').join('')+'</tr>';
  const table = rows => '<div class="scroll"><table class="tb"><thead>'+header+'</thead><tbody>'+rows+'</tbody></table></div>';
  const note = `<p class="mini">${drug.t} · ${prep} в ${fmt(volume,3)} мл · ${fmt(concentration,4)} ${unit}. В столбцах примеры доз в ${doseU(id)}, в ячейках скорость в мл/ч. Назначенную дозу задают в калькуляторе.</p>`;
  const single = drug.U || weight > 0 ? table(row(weight)) : '<p class="mini">Введите массу, чтобы получить строку пациента.</p>';
  const matrix = drug.U ? '' : det('Сравнить по массе',table(weights.map(row).join('')));
  return sec('Расчётная таблица · доза → мл/ч',note+single+matrix+det('Как рассчитано',`<p>${formula}. Концентрация рассчитана по итоговому объёму. Дозы в заголовке — точки пересчёта.</p>`));
}
// скорость инфузии в момент t (по журналу смен скорости); mode 'max' — максимальная за сутки
function rateAt(x, t) {
  if (!x.log || !x.log.length) return x.rate;
  if (t === 'max') return Math.max(...x.log.map(z => z.rate).filter(isN), isN(x.rate) ? x.rate : 0);
  const L = x.log.slice().sort((a, b) => (a.t || '') < (b.t || '') ? -1 : 1); let r = L[0].rate;
  for (const z of L) if ((z.t || '') <= t) r = z.rate; return r;
}
function infDoses(t) {
  const out = { other: false, pending: [] }; const w = P().weight;
  for (const x of D().inf || []) {
    const rate = t === undefined ? x.rate : rateAt(x, t);
    if (!DRUGS[x.d] || !(rate > 0)) continue;
    const c = conc(x.d, x.mg, x.ml, x.salt);
    const d = doseFor(x.d, rate, c, w);
    if (!isN(d)) {
      if (!out.pending.includes(x.d)) out.pending.push(x.d);
      continue;
    }
    const k = x.d === 'vaso' ? 'vasoUmin' : x.d; out[k] = (out[k] || 0) + d;
    if (['vaso', 'phe', 'levo', 'mil'].includes(x.d) && d > 0) out.other = true;
  }
  return out;
}

reg({
  id: 'vaso', g: 'Гемодинамика', t: 'Вазопрессоры и кардиотоники', s: 'доза ⇄ скорость, текущие инфузии, VIS',
  sum() { const d = infDoses(); return d.ne ? `НА ${fmt(d.ne, 2)} мкг/кг/мин` : (D().inf || []).length ? `${D().inf.length} инфуз.` : ''; },
  view() {
    const id = get('vz_d') || 'ne'; const g = DRUGS[id];
    const rows = (D().inf || []).map((x, i) => `<div class="brow inf"><select data-row="inf.${i}.d" data-t="c">${Object.entries(DRUGS).map(([k, v]) => `<option value="${k}" ${x.d === k ? 'selected' : ''}>${v.t}</option>`).join('')}</select><span class="fi"><input type="text" inputmode="decimal" data-row="inf.${i}.mg" data-t="n" value="${isN(x.mg) ? x.mg : ''}"><em>${DRUGS[x.d] && DRUGS[x.d].U ? 'ЕД' : 'мг'}</em></span><span class="fi"><input type="text" inputmode="decimal" data-row="inf.${i}.ml" data-t="n" value="${isN(x.ml) ? x.ml : ''}"><em>мл</em></span><span class="fi"><input type="text" inputmode="decimal" data-row="inf.${i}.rate" data-t="n" value="${isN(x.rate) ? x.rate : ''}" placeholder="скорость"><em>мл/ч</em></span><button type="button" class="x" data-a="infDel" data-i="${i}" aria-label="Удалить">×</button><button type="button" class="chip tm" data-a="infRate" data-i="${i}">⏱ смена скорости</button>${x.log && x.log.length ? `<span class="mini lg">${x.log.slice().sort((a, b) => (a.t || '') < (b.t || '') ? -1 : 1).map(z => `${z.t || 'начало'}: ${fmt(z.rate, 1)} мл/ч`).join(' → ')}</span>` : ''}${x.d === 'ne' ? `<label class="mini chk"><input type="checkbox" data-row="inf.${i}.salt" ${x.salt ? 'checked' : ''}> указан тартрат (соль)</label>` : ''}</div>`).join('');
    return ((D().inf||[]).length ? '<button class="btn sm ghost" data-a="toRunning">Текущие инфузии · '+D().inf.length+' ↓</button>' : '') + sec('Калькулятор', sel('vz_d', Object.entries(DRUGS).map(([k, v]) => [k, v.t]), { l: 'Препарат', def: 'ne', w: 1 }) +
      (hasAbsoluteDose(id) ? tog('vz_absMode', 'Вводить дозу в мкг/мин', 'Абсолютная доза без пересчёта на массу') : '') +
      grid(num('vz_mg', { l: g.U ? 'В шприце, ЕД' : 'В шприце, мг', u: g.U ? 'ЕД' : 'мг' }), num('vz_ml', { l: 'Итоговый объём раствора', u: 'мл' }), num('weight'), num('vz_dose', { l: 'Доза', u: absoluteInfusion(id) ? 'мкг/мин' : doseU(id), h: '→ скорость' }), num('vz_rate', { l: 'или скорость', u: 'мл/ч', h: '→ доза' })) +
      (g.salt ? `<div class="togs">${tog('vz_salt', 'Количество указано в мг тартрата', 'Используйте только если на этикетке указано, что 2 мг тартрата соответствуют 1 мг основания. В выключенном положении количество считается в мг основания.')}</div>` : '') +
      (canLoadInfusionProfile(id) ? '<button type="button" class="btn ghost" data-a="infProfile">Подставить разведение отделения</button>' : '') +
      `<div id="out"></div><button type="button" class="btn" data-a="infAdd">Добавить в текущие инфузии</button>`) +
      '<div id="runningInfusions">'+sec('Текущие инфузии (за эти сутки)', (rows || '<p class="mini">Нет инфузий. Добавьте из калькулятора — дозы автоматически попадут в SOFA-2 и VIS.</p>') + `<div id="out2"></div>`)+'</div>';
  },
  out() {
    const id = get('vz_d') || 'ne'; const g = DRUGS[id]; const w = P().weight;
    const mg = n('vz_mg'), ml = n('vz_ml'); const salt = g.salt && on('vz_salt');
    const c = conc(id, mg, ml, salt);
    if (!c) return call('Введите количество препарата и итоговый объём раствора для расчёта.','info') + infusionReferences(id);
    if (n('vz_rate') < 0 || n('vz_dose') < 0) return call('Доза и скорость должны быть неотрицательными.','bad') + infusionReferences(id);
    const absolute = absoluteInfusion(id), needsWeight = !g.U && !absolute;
    const unit = absolute ? 'мкг/мин' : doseU(id);
    let h = '';
    if (needsWeight && !(w > 0)) h += need(['weight']);
    else {
      const ds = n('vz_dose'), rt = n('vz_rate');
      if (infusionMismatch(ds,rt,rateFor(id,ds,c,w,absolute))) h += call(infusionWarning,'bad');
      h += `<div class="bigs">`;
      if (isN(ds)) h += big('Скорость', fmt(rateFor(id, ds, c, w, absolute), 3), 'мл/ч', `для ${fmt(ds, 3)} ${unit}`);
      if (isN(rt)) { const d = doseFor(id, rt, c, w, absolute); h += big('Доза', fmt(d, 3), unit, `при ${fmt(rt, 1)} мл/ч`); }
      h += `</div>${res('Концентрация', fmt(c, g.U ? 3 : 1), g.U ? 'ЕД/мл' : 'мкг/мл', `${fmt(mg, 2)} ${g.U ? 'ЕД' : 'мг'}${salt ? ' тартрата (= ' + fmt(mg / 2, 2) + ' мг основания)' : ''} в ${fmt(ml)} мл`)}`;
      h += calcDetails('Концентрация',[
        `${fmt(mg,4)} ${g.U ? 'ЕД' : 'мг'} в ${fmt(ml,4)} мл`,
        salt ? `Масса основания = ${fmt(mg,4)} / 2 = ${fmt(mg/2,4)} мг по выбранному соответствию на этикетке` : '',
        `${fmt(g.U ? mg : (salt ? mg/2 : mg)*1000,4)} / ${fmt(ml,4)} = ${fmt(c,6)} ${g.U ? 'ЕД/мл' : 'мкг/мл'}`
      ]);
      const scale = needsWeight ? w : 1;
      const weightTerm = !needsWeight ? '' : ` × ${fmt(w,4)} кг`;
      if (isN(ds)) h += calcDetails('Скорость',[
        `Доза ${weightTerm ? '× масса ' : ''}× 60 / концентрация`,
        `${fmt(ds,6)} ${unit}${weightTerm} × 60 / ${fmt(c,6)} ≈ ${fmt(rateFor(id,ds,c,w,absolute),3)} мл/ч`
      ]);
      if (isN(rt)) h += calcDetails('Доза',[
        `Скорость × концентрация / (60${weightTerm ? ' × масса' : ''})`,
        `${fmt(rt,6)} × ${fmt(c,6)} / (60${needsWeight ? ' × '+fmt(scale,4) : ''}) ≈ ${fmt(doseFor(id,rt,c,w,absolute),3)} ${unit}`
      ]);
      if (id === 'epi') h += res('Адреналин при сепсисе · пересчёт 1–10 мкг/мин',
        `${fmt(rateFor(id, 1, c, w, true), 3)}–${fmt(rateFor(id, 10, c, w, true), 3)}`, 'мл/ч',
        w > 0 ? `${fmt(1 / w, 4)}–${fmt(10 / w, 4)} мкг/кг/мин при массе ${fmt(w, 2)} кг` : 'Абсолютная скорость при выбранном разведении');
    }
    h += infusionTable(id,c,w,mg,ml,salt);
    return h + infusionReferences(id);
  },
});
const VIS_SOURCE = ['https://pubmed.ncbi.nlm.nih.gov/19794327/', 'Gaies и соавт. · VIS после детской кардиохирургии'];
const NEE_SOURCE = ['https://pubmed.ncbi.nlm.nih.gov/33220576/', 'Goradia и соавт. · предложенная формула норадреналинового эквивалента'];
const VIS_PARTS = [['dopa',1], ['dobu',1], ['epi',100], ['ne',100], ['mil',10], ['vaso',10000]];
const NEE_PARTS = [['ne',1], ['epi',1], ['dopa',0.01], ['phe',0.1], ['vaso',2.5]];
function vasoIndexResult(doses, weight, index) {
  const vis = index === 'vis', factors = vis ? VIS_PARTS : NEE_PARTS;
  const title = vis ? 'VIS' : 'Норадреналиновый эквивалент';
  const unit = vis ? '' : 'мкг/кг/мин';
  const source = vis ? VIS_SOURCE : NEE_SOURCE;
  const pending = doses.pending.filter(drug => factors.some(([key]) => key === drug));
  if (pending.length || (vis && doses.vasoUmin > 0 && !(weight > 0))) {
    const missing = pending.map(drug => DRUGS[drug].t);
    if (vis && doses.vasoUmin > 0 && !(weight > 0)) missing.push('масса для вазопрессина');
    return res(title, '—', unit, 'Нужны данные: ' + missing.join(', '));
  }
  const value = drug => drug === 'vaso' ? (doses.vasoUmin || 0) / (vis && weight > 0 ? weight : 1) : doses[drug] || 0;
  const used = factors.filter(([drug]) => value(drug) > 0);
  if (!used.length) return '';
  const shown = vis ? C.vis({...doses, vasoUkgmin:value('vaso')}) : C.nee(doses);
  const formula = factors.map(([drug, factor]) => `${factor === 1 ? '' : fmt(factor, 2) + ' × '}${DRUGS[drug].t}`).join(' + ');
  return res(title, fmt(shown, vis ? 2 : 4), unit, 'По текущим инфузиям в карте') +
    calcDetails(title, [
      formula + '.',
      ...(vis && doses.vasoUmin > 0 ? [`Вазопрессин: ${fmt(doses.vasoUmin, 7)} ЕД/мин / ${fmt(weight, 4)} кг ≈ ${fmt(value('vaso'), 8)} ЕД/кг/мин.`] : []),
      ...used.map(([drug, factor]) => `${DRUGS[drug].t}: ${fmt(value(drug), 8)} ${drug === 'vaso' ? (vis ? 'ЕД/кг/мин' : 'ЕД/мин') : 'мкг/кг/мин'} × ${fmt(factor, 2)} ≈ ${fmt(value(drug) * factor, 6)}.`),
      `Сумма вкладов ≈ ${fmt(shown, vis ? 2 : 4)}${unit ? ' ' + unit : ''}.`,
      vis ? 'VIS отражает интенсивность поддержки. Исходная работа изучала детей после кардиохирургии. Оценку у взрослых сопоставляют с клиническим контекстом.' :
        'Эта версия учитывает пять препаратов, доступных в карточке. Эквивалент описывает суммарную поддержку, а подбор доз проводят по показаниям к конкретному препарату.'
    ], source);
}

// вторая область результатов (сводка по инфузиям)
const _vasoOut = MI.vaso.out;
MI.vaso.out = () => {
  const o2 = $('#out2');
  if (o2) {
    const d = infDoses(); const w = P().weight;
    const list = (D().inf || []).map(x => {
      if (!DRUGS[x.d] || !isN(x.rate)) return '';
      const dose = doseFor(x.d,x.rate,conc(x.d,x.mg,x.ml,x.salt),w);
      return res(DRUGS[x.d].t,isN(dose) ? fmt(dose,3) : 'Доза не рассчитана',isN(dose) ? doseU(x.d) : '',fmt(x.rate,3)+' мл/ч');
    }).join('');

    const s2 = C.sofa2(sofa2In()).cv;
    o2.innerHTML = list ? `<div class="rs">${list}</div>${vasoIndexResult(d, w, 'vis')}${vasoIndexResult(d, w, 'nee')}${res('SOFA-2: кровообращение', isN(s2) ? s2 : '—', 'балла', 'с учётом других препаратов и среднего АД')}` + `${(D().inf || []).some(x => x.log && x.log.length) ? (() => { const mx = vasoStr(infDoses('max')); return mx ? `<p class="mini">Максимальные дозы за сутки по журналу скоростей: ${mx.replace(/^на фоне /, '')} — их берёт SOFA.</p>` : ''; })() : ''}` : '';
  }
  return _vasoOut();
};
function canLoadInfusionProfile(id) {
  const profile = deptOn() && S.set.dept.vaso?.[id];
  return profile?.mg > 0 && profile?.ml > 0;
}
A.infProfile = () => {
  const id = get('vz_d') || 'ne';
  if (!canLoadInfusionProfile(id)) return;
  const {mg, ml} = S.set.dept.vaso[id];
  Object.assign(D().f, {vz_mg: mg, vz_ml: ml});
  save();
  render(true);
};
A.infAdd = () => {
  const id = get('vz_d') || 'ne'; const g = DRUGS[id];
  const mg = n('vz_mg'), ml = n('vz_ml'), salt = g.salt && on('vz_salt');
  const concentration = conc(id,mg,ml,salt);
  const expected = rateFor(id,n('vz_dose'),concentration,P().weight,absoluteInfusion(id));
  if (infusionMismatch(n('vz_dose'),n('vz_rate'),expected)) return toast(infusionWarning);
  const rate = n('vz_rate') ?? expected;
  if (!isN(rate)) return toast('Проверьте дозу, скорость, разведение и массу тела.');
  if (!concentration || n('vz_dose') < 0 || (isN(rate) && rate < 0)) return toast('Проверьте разведение и скорость.');
  (D().inf ||= []).push({d:id,mg,ml,salt,rate});

  save(); render(true); toast('Добавлено в текущие инфузии');
};
A.infDel = b => { D().inf.splice(+b.dataset.i, 1); save(); render(true); };

const VO2_METHODS = [['bsa','125 мл/мин/м²'],['kg','3,5 мл/кг/мин'],['brody','По Броди'],['man','Измерено']];
const BRODY_SOURCE = 'https://www.draeger.com/Content/Documents/Products/low-minimal-flow-anaesthesie-bk-9067990-en.pdf#page=30';
const FICK_SOURCE = 'https://accessanesthesiology.mhmedical.com/content.aspx?bookid=572&sectionid=42543814';
const positive = value => isN(value) && value > 0 ? value : null;
const saturation = value => value >= 0 && value <= 100 && isN(value) ? value : null;
function observationSource(key) {
  const x = hist(key).at(-1);
  return x ? `${dRu(P().day)} · ${x.t || 'время не указано'}` : 'нет данных';
}

reg({
  id: 'fick', g: 'Гемодинамика', t: 'СВ по Фику и ОПСС', s: 'сердечный выброс, доставка O₂, ОПСС',
  sum() { const r = fickCalc(); return isN(r.co) ? `СВ ${fmt(r.co,1)} л/мин` : ''; },
  view() {
    const method = get('fk_vo2m') || 'bsa';
    return sec('Потребление O₂', seg('fk_vo2m',VO2_METHODS,{def:'bsa',w:1}) +
      grid(...(method === 'man' ? [num('fk_vo2',{l:'VO₂ измеренное',u:'мл/мин'})] : [num('weight')]),num('height'))) +
      sec('Содержание кислорода', seg('fk_sample',[['unknown','Не указан'],['mixed','Смешанная венозная'],['central','Центральная венозная']],{def:'unknown',l:'Тип венозной пробы'}) +
      grid(num('hb'),num('sao2',{h:'Если нет, используется SpO₂'}),num('pao2'),num('scvo2',{l:'Венозная сатурация O₂'}),num('pvo2'))) +
      extraPanel('co2','Разница по CO₂','Артериальная и венозная пробы',grid(num('paco2'),num('pvco2')),['paco2','pvco2']) +
      extraPanel('resistance','Гемодинамика и ОПСС','АД, ЧСС, ЦВД и СВ другим методом',grid(num('sbp'),num('dbp'),num('map'),num('hr'),num('cvp',{u:cvpUL()}),num('fk_co',{l:'СВ другим методом',u:'л/мин',h:'Используется для ОПСС'})),['sbp','dbp','map','hr','cvp','fk_co']) +
      '<div id="out"></div>';
  },
  out() {
    const r = fickCalc();
    const label = VO2_METHODS.find(([id])=>id===r.method)[1];
    const sample = {mixed:'смешанная венозная проба',central:'центральная венозная проба',unknown:'тип венозной пробы не указан'}[r.sample];
    const mass = positive(P().weight), height = positive(P().height);
    const missingVo2 = r.method === 'man' ? 'укажите измеренное VO₂' : r.method === 'bsa' ? 'укажите массу и рост' : 'укажите массу';
    let html = res('Потребление O₂ (VO₂)',fmt(r.vo2,1),'мл/мин',isN(r.vo2) ? `${label} · ${r.method === 'man' ? 'введённый результат' : 'расчётная оценка'}` : missingVo2);
    if (isN(r.vo2)) {
      const steps = {
        brody:[`10 × (${fmt(mass,3)} кг)^0,75 ≈ ${fmt(r.vo2,1)} мл/мин`, 'Броди даёт расчётную величину. При анестезии возможна переоценка, особенно при большой массе тела. Погрешность VO₂ переносится на сердечный выброс.'],
        kg:[`3,5 мл/кг/мин × ${fmt(mass,3)} кг = ${fmt(r.vo2,1)} мл/мин`],
        bsa:[`ППТ по Мостеллеру = √(${fmt(mass,3)} × ${fmt(height,3)} / 3600) ≈ ${fmt(r.bsa,4)} м²`,`125 мл/мин/м² × ${fmt(r.bsa,4)} м² ≈ ${fmt(r.vo2,1)} мл/мин`],
        man:[`Использовано введённое измеренное VO₂ = ${fmt(r.vo2,1)} мл/мин`]
      };
      html += calcDetails('VO₂',steps[r.method],r.method==='brody' ? [BRODY_SOURCE,'Формула Броди, Dräger'] : null);
    }
    const oxygenContent = (title, value, sat, pressure, satKey, pressureKey, note) => {
      if (!isN(value)) return '';
      return res(title,fmt(value,2),'мл/дл',note) + calcDetails(title,[
        `Hb ${fmt(r.hb,3)} г/л ÷ 10 = ${fmt(r.hb/10,3)} г/дл · ${observationSource('hb')}`,
        `${satKey === 'spo2' ? 'SpO₂' : 'Сатурация'} ${fmt(sat,3)}% · ${observationSource(satKey)}`,
        isN(pressure) ? `pO₂ ${fmt(pressure,2)} мм рт. ст. · ${observationSource(pressureKey)}` : 'pO₂ не введено, вклад растворённого кислорода принят за 0',
        `1,34 × ${fmt(r.hb/10,3)} × (${fmt(sat,3)} / 100) + 0,0031 × ${fmt(pressure ?? 0,3)} ≈ ${fmt(value,2)} мл/дл`
      ],[FICK_SOURCE,'Формулы содержания O₂ и Фика']);
    };
    html += oxygenContent('CaO₂',r.ca,r.sa,r.pa,r.saKey,'pao2',r.saKey === 'spo2' ? 'оценка по SpO₂' : 'артериальная проба');
    html += oxygenContent('CvO₂',r.cv,r.venous,r.pv,'scvo2','pvo2',sample);
    const result = (title,value,unit,steps,note='',digits=2) => isN(value) ?
      res(title,fmt(value,digits),unit,note) + calcDetails(title,steps) : '';
    if (isN(r.co)) {
      html += result('Сердечный выброс по Фику',r.co,'л/мин',[
        `СВ = VO₂ / [(CaO₂ − CvO₂) × 10]`,
        `${fmt(r.vo2,4)} / [(${fmt(r.ca,5)} − ${fmt(r.cv,5)}) × 10] ≈ ${fmt(r.co,2)} л/мин`,
        'Коэффициент 10 переводит мл O₂/дл крови в мл O₂/л крови.'
      ],`VO₂: ${label} · ${sample}${r.sample!=='mixed'||r.saKey==='spo2'||r.method!=='man'||r.pa===null||r.pv===null ? ' · приближённая оценка' : ''}`);
      html += result('Сердечный индекс',r.ci,'л/мин/м²',[
        `ППТ = √(${fmt(mass,3)} × ${fmt(height,3)} / 3600) ≈ ${fmt(r.bsa,4)} м²`,
        `СВ / ППТ = ${fmt(r.co,5)} / ${fmt(r.bsa,5)} ≈ ${fmt(r.ci,2)} л/мин/м²`
      ],'По Фику');
      if (!isN(r.ci)) html += call('Для сердечного индекса нужны положительные значения массы и роста.','info');
    } else {
      const missing = [!r.hb && 'Hb',r.sa === null && 'артериальную сатурацию или SpO₂',r.venous === null && 'венозную сатурацию',!r.vo2 && 'VO₂ выбранным методом'].filter(Boolean);
      html += call(missing.length ? 'Для СВ по Фику укажите '+missing.join(', ')+'.' : 'Для СВ по Фику CaO₂ должно быть больше CvO₂. Проверьте пробы и исходные значения.','info');
    }
    html += result('Доставка O₂ (DO₂)',r.do2,'мл/мин',[
      `СВ × CaO₂ × 10 = ${fmt(r.co,5)} × ${fmt(r.ca,5)} × 10 ≈ ${fmt(r.do2,1)} мл/мин`,
      isN(r.ci) ? `Индекс доставки = DO₂ / ППТ ≈ ${fmt(r.do2/r.bsa,1)} мл/мин/м²` : ''
    ],'СВ по Фику',1);
    html += result('Экстракция O₂',isN(r.er) ? 100*r.er : null,'%',[
      `(CaO₂ − CvO₂) / CaO₂ × 100 = (${fmt(r.ca,5)} − ${fmt(r.cv,5)}) / ${fmt(r.ca,5)} × 100 ≈ ${fmt(r.er*100,2)}%`
    ],sample);
    html += result('Ударный объём',r.sv,'мл',[
      `СВ × 1000 / ЧСС = ${fmt(r.co,5)} × 1000 / ${fmt(r.hr,2)} ≈ ${fmt(r.sv,2)} мл`,
      isN(r.ci) ? `Ударный индекс = УО / ППТ ≈ ${fmt(r.sv/r.bsa,1)} мл/м²` : ''
    ],observationSource('hr'));
    html += result('ОПСС',r.svr,'дин·с·см⁻⁵',[
      `80 × (среднее АД − ЦВД) / СВ = 80 × (${fmt(r.map,4)} − ${fmt(r.cvp ?? 0,4)}) / ${fmt(r.coForSvr,5)} ≈ ${fmt(r.svr,0)} дин·с·см⁻⁵`,
      r.cvp === null ? 'При отсутствии ЦВД для оценки принято ЦВД = 0 мм рт. ст.' : `ЦВД · ${observationSource('cvp')}`,
      isN(r.bsa) ? `ИОПСС = ОПСС × ППТ ≈ ${fmt(r.svr*r.bsa,0)} дин·с·см⁻⁵·м²` : ''
    ],(r.externalCo ? 'Использован СВ другим методом' : 'Использован СВ по Фику') + (r.cvp===null ? ' · расчётное допущение ЦВД = 0' : ''),0);
    html += result('Pv-aCO₂',r.gap,'мм рт. ст.',[
      `PvCO₂ − PaCO₂ = ${fmt(n('pvco2'),3)} − ${fmt(n('paco2'),3)} = ${fmt(r.gap,1)} мм рт. ст.`,
      `PvCO₂ · ${observationSource('pvco2')}`,`PaCO₂ · ${observationSource('paco2')}`
    ],sample,1);
    html += result('Pv-aCO₂ / Ca-vO₂',r.ratio,'',[
      `(${fmt(r.gap,4)}) / (${fmt(r.ca,5)} − ${fmt(r.cv,5)}) ≈ ${fmt(r.ratio,2)}`
    ],sample);
    return html + call('Расчётное VO₂ — ориентир. У критически больных погрешность зависит от метаболического состояния. Для прямого метода Фика используют измеренное VO₂ и смешанную венозную кровь. При центральной венозной пробе результат является приближением.','info');
  }
});
function fickCalc() {
  const p = P();
  const mass = positive(p.weight), height = positive(p.height);
  const bsa = C.bsa(mass,height);
  const saKey = saturation(n('sao2')) !== null ? 'sao2' : 'spo2';
  const sa = saturation(n(saKey)), hb = positive(n('hb')), venous = saturation(n('scvo2'));
  const pressure = k => isN(n(k)) && n(k) >= 0 ? n(k) : null;
  const pa = pressure('pao2'), pv = pressure('pvo2');
  const ca = C.cao2(hb,sa,pa), cv = C.cao2(hb,venous,pv);
  const method = VO2_METHODS.some(([id])=>id===get('fk_vo2m')) ? get('fk_vo2m') : 'bsa';
  const selectedSample = get('fk_sample');
  const sample = ['mixed','central'].includes(selectedSample) ? selectedSample : 'unknown';
  const vo2 = {man:positive(n('fk_vo2')),brody:C.brody(mass),kg:mass ? 3.5*mass : null,bsa:bsa ? 125*bsa : null}[method];
  const co = C.fick(vo2,ca,cv), externalCo = positive(n('fk_co')), coForSvr = externalCo ?? co;
  const map = mapNow(), cvp = cvpMm(), hr = positive(n('hr'));
  const gap = isN(pressure('pvco2')) && isN(pressure('paco2')) ? n('pvco2')-n('paco2') : null;
  const difference = isN(ca) && isN(cv) && ca > cv ? ca-cv : null;
  return {method,sample,bsa,saKey,sa,hb,venous,pa,pv,ca,cv,vo2,co,externalCo,coForSvr,map,cvp,hr,
    ci:isN(co) && bsa ? co/bsa : null, do2:isN(co) ? co*ca*10 : null,
    er:isN(difference) ? difference/ca : null, sv:isN(co) && hr ? co*1000/hr : null,
    svr:C.svr(map,cvp,coForSvr), gap, ratio:isN(gap) && difference ? gap/difference : null};
}
const cvpU0 = () => (S.set.dept && S.set.dept.on && S.set.dept.cvpU) || 'mm';
const cvpUL = () => ({ mm: 'мм рт. ст.', cm: 'см вод. ст.', mmw: 'мм вод. ст.' }[get('cvpU') || cvpU0()]);
function cvpMm() { const v = n('cvp'); if (!isN(v)) return null; const u = get('cvpU') || cvpU0(); return u === 'cm' ? v / 1.36 : u === 'mmw' ? v / 13.6 : v; }

const IVC_ASE = ['https://www.asecho.org/wp-content/uploads/2025/03/PIIS0894731725000379.pdf#page=20', 'ASE · оценка правых отделов сердца, 2025'];
const IVC_Barbier = ['https://pubmed.ncbi.nlm.nih.gov/15034650/', 'Barbier и соавт. · исследование растяжимости НПВ при ИВЛ'];
const CVP_FAR = ['https://intensive-care.ru/index.php/acc/article/view/636', 'ФАР · «Гиповолемический шок у взрослых», 2024'];
function ivcVariation(max, min, ventilated) {
  if (!isN(max) || !isN(min) || !(max > 0) || min < 0 || min > max || (ventilated && min === 0)) return null;
  return 100 * (max - min) / (ventilated ? min : max);
}
function ivcResult(max, min, ventilated) {
  const index = ivcVariation(max, min, ventilated);
  if (index === null) return call('Укажите оба диаметра. Максимальный должен быть положительным и не меньше минимального. Для индекса растяжимости минимум должен быть больше нуля.');
  const title = ventilated ? 'Растяжимость НПВ' : 'Коллабирование НПВ';
  const denom = ventilated ? min : max;
  let html = res(title, fmt(index, 2), '%') + calcDetails(title, [
    `Индекс = 100 × (максимум − минимум) / ${ventilated ? 'минимум' : 'максимум'}.`,
    `100 × (${fmt(max, 3)} − ${fmt(min, 3)}) / ${fmt(denom, 3)} ≈ ${fmt(index, 2)}%.`,
    'Оба диаметра измеряются в одной плоскости и в рамках одного исследования.'
  ], ventilated ? IVC_Barbier : IVC_ASE);
  if (ventilated) return html + call('Порог 18% исследовался у пациентов с сепсисом на контролируемой ИВЛ. Оцените дыхательные усилия и условия теста перед интерпретацией. Оценка давления в правом предсердии по схеме ASE применяется при самостоятельном дыхании.');
  const small = max <= 21, collapses = index >= 50;
  const [pressure, range] = small && collapses ? [3,'0–5'] : !small && !collapses ? [15,'10–20'] : [8,'5–10'];
  html += res('Давление в правом предсердии · оценка',fmt(pressure),'мм рт. ст.',`Диапазон ${range} мм рт. ст. по ASE`) +
    calcDetails('Оценка давления в правом предсердии', [
      `Диаметр НПВ ${fmt(max, 3)} мм. Сравнение с 21 мм и коллабированием 50% даёт оценку ${pressure} мм рт. ст.`,
      'Для оценки по ASE измеряют диаметр в конце выдоха и дыхательные изменения с коротким вдохом носом. При промежуточном сочетании учитывают дополнительные эхокардиографические признаки.'
    ], IVC_ASE);
  return html;
}

reg({
  id: 'cvp', g: 'Гемодинамика', t: 'ЦВД и НПВ', s: 'интерпретация, перфузионное давление',
  sum() { const v = cvpMm(); return isN(v) ? `ЦВД ${fmt(v)} мм рт. ст.` : ''; },
  view() {
    return sec('ЦВД', grid(num('cvp', { u: cvpUL() })) + seg('cvpU', [['mm', 'мм рт. ст.'], ['cm', 'см вод. ст.'], ['mmw', 'мм вод. ст.']], { l: 'Единицы', def: cvpU0(), w: 1 }) + grid(num('map'), num('sbp'), num('dbp'))) +
      sec('Нижняя полая вена (УЗИ)', grid(num('ivc_max', { l: 'Диаметр максимальный', u: 'мм' }), num('ivc_min', { l: 'Диаметр минимальный', u: 'мм' })) + seg('ivc_v', [['sp', 'Самостоятельное дыхание'], ['mv', 'ИВЛ']], { l: 'Дыхание', def: 'sp', w: 1 })) + `<div id="out"></div>`;
  },
  out() {
    const c = cvpMm(), map = mapSelection(), input = n('cvp');
    const unit = get('cvpU') || cvpU0();
    let h = '';
    if (isN(c)) {
      const divisor = unit === 'cm' ? 1.36 : unit === 'mmw' ? 13.6 : 1;
      h += res('ЦВД', fmt(c, 2), 'мм рт. ст.') + calcDetails('ЦВД', [
        `Значение ${fmt(input, 3)} ${cvpUL()} / ${fmt(divisor, 2)} ≈ ${fmt(c, 2)} мм рт. ст.`,
        `ЦВД · ${observationSource('cvp')}`
      ]);
      if (isN(map.value)) h += res('Среднее АД − ЦВД', fmt(map.value - c, 2), 'мм рт. ст.') +
        calcDetails('Среднее АД − ЦВД', [
          map.calculated ? `Расчётное среднее АД: (${fmt(map.sbp, 3)} + 2 × ${fmt(map.dbp, 3)}) / 3 ≈ ${fmt(map.value, 2)} мм рт. ст. Систолическое АД: ${observationSource('sbp')}. Диастолическое АД: ${observationSource('dbp')}.` :
            `Среднее АД из карты: ${fmt(map.value, 2)} мм рт. ст. · ${observationSource('map')}.`,
          `${fmt(map.value, 2)} − ${fmt(c, 2)} ≈ ${fmt(map.value - c, 2)} мм рт. ст.`,
          'Сопоставляйте давление и ЦВД, измеренные в сопоставимых условиях.'
        ]);
      h += call('При гиповолемическом шоке ФАР рекомендует оценивать ответ на жидкость по динамическим показателям в клиническом контексте. ' + bloodSource(CVP_FAR));
    }
    const max = n('ivc_max'), min = n('ivc_min');
    if (max !== null || min !== null) h += ivcResult(max, min, get('ivc_v') === 'mv');
    return h || call('Введите ЦВД или диаметры нижней полой вены.');

  }
});

A.infRate = b => {
  const x = D().inf[+b.dataset.i];
  dlg(`<h3>${DRUGS[x.d].t}: смена скорости</h3><div class="grid"><label class="fld"><span class="fl">Время</span><span class="fi"><input type="time" id="ir_t" value="${P().day === today() ? hhmm() : '12:00'}"></span></label><label class="fld"><span class="fl">Новая скорость</span><span class="fi"><input type="text" inputmode="decimal" id="ir_r" value="${isN(x.rate) ? String(x.rate).replace('.', ',') : ''}"><em>мл/ч</em></span></label></div><p class="mini">Время смен сохраняется: SOFA берёт максимальную дозу суток, а у замеров АД — дозу на момент измерения.</p>`,
    [{ t: 'Отмена', cls: 'ghost' }, { t: 'Сохранить', f: () => { const r = parse($('#ir_r').value); if (!isN(r)) return; x.log ||= []; if (!x.log.length && isN(x.rate)) x.log.push({ t: '', rate: x.rate }); x.log.push({ t: $('#ir_t').value || '', rate: r }); x.rate = rateAt(x, '99:99'); save(); render(true); } }]);
};

A.toRunning=()=>$('#runningInfusions')?.scrollIntoView({block:'start'});
