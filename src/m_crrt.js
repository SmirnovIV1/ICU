/* Продлённая ЗПТ: доза, фильтрационная фракция, цитрат, баланс, дозы препаратов */

const CRM = { cvvh: 'CVVH — гемофильтрация', cvvhd: 'CVVHD — гемодиализ', cvvhdf: 'CVVHDF — гемодиафильтрация', scuf: 'SCUF — ультрафильтрация' };
const CRRT_FORMULA_SOURCE = ['https://iris.unitn.it/retrieve/handle/11572/426430/831860/reis_ronco_derosa_2023_bloodpurif.pdf', 'Reis и соавт. · номенклатура экстракорпорального очищения крови'];
const CRRT_SOURCE = ['https://rusnephrology.org/files/75/aki-final.pdf', 'Российские клинические рекомендации · Острое повреждение почек, 2020'];
function crrtCalc() {
  const w = P().weight, m = get('cr_m') || 'cvvhdf';
  const hemoFiltration = m === 'cvvh' || m === 'cvvhdf';
  const qb = n('cr_qb'), hct0 = n('hct');
  const pre = hemoFiltration ? n('cr_pre') ?? 0 : 0;
  const post = hemoFiltration ? n('cr_post') ?? 0 : 0;
  const qd = m === 'cvvhd' || m === 'cvvhdf' ? n('cr_qd') ?? 0 : 0;
  const uf = n('cr_uf') ?? 0;
  const cit = (get('cr_ac') || 'cit') === 'cit' ? n('cr_cit') ?? 0 : 0;
  const cc = n('cr_cc'), hrs = n('cr_h') ?? 24;
  const hct = isN(hct0) ? hct0 / 100 : 0.3;
  const preAll = pre + (on('cr_citrep') && m !== 'scuf' ? cit : 0);
  const eff = preAll + post + qd + uf;
  const qp = qb > 0 && hct >= 0 && hct < 1 ? qb * 60 * (1 - hct) : null;
  const corr = preAll === 0 ? 1 : qp > 0 ? qp / (qp + preAll) : null;
  const ff = qp > 0 && hemoFiltration ? (preAll + post + uf) / (qp + preAll) : null;
  const citB = qb > 0 && cit > 0 && cc > 0 ? cit * cc / (qb * 60) : null;
  const invalid = [pre, post, qd, uf, cit].some(flow => flow < 0) || hrs < 0 || hrs > 24;
  return { w, m, qb, pre, preAll, post, qd, cit, cc, eff, dose: w > 0 && eff > 0 ? eff / w : null,
    doseC: w > 0 && eff > 0 && isN(corr) ? eff * corr / w : null, corr, ff, citB, uf,
    ufkg: w > 0 ? uf / w : null, hrs, qp, hct, hct0, invalid };
}
const mrFar = () => `<span class="bdg ra" title="${esc(RU.farRen)}">МР РФ</span>`;
reg({
  id: 'crrt', g: 'Почки и ЗПТ', t: 'Продлённая ЗПТ', s: 'доза эффлюента, фильтрационная фракция, цитрат',
  sum() { const r = crrtCalc(); return !r.invalid && r.m !== 'scuf' && isN(r.doseC) ? `доза ${fmt(r.doseC, 1)} мл/кг/ч` : ''; },
  view() {
    const m = get('cr_m') || 'cvvhdf';
    return `<p class="lead">Показания к ЗПТ — в разделе <a href="#kidney">«Почки: КК, СКФ, ОПП»</a>. Здесь — параметры уже идущей процедуры. Включение ЗПТ здесь учитывается в дозах антибиотиков.</p>` +
      sec('Процедура', seg('cr_m', Object.entries(CRM), { def: 'cvvhdf', w: 1 }) + `<div class="togs">${tog('rrt', 'Пациент на ЗПТ', 'включается само, когда введён кровоток')}</div>` +
        grid(num('weight'), num('hct', { h: 'для плазмотока; если пусто — 30%' }), num('cr_qb', { l: 'Кровоток Qb', u: 'мл/мин' }),
          m === 'cvvh' || m === 'cvvhdf' ? num('cr_pre', { l: 'Замещение до фильтра', u: 'мл/ч' }) : '', m === 'cvvh' || m === 'cvvhdf' ? num('cr_post', { l: 'Замещение после фильтра', u: 'мл/ч' }) : '',
          m === 'cvvhd' || m === 'cvvhdf' ? num('cr_qd', { l: 'Диализат', u: 'мл/ч' }) : '', num('cr_uf', { l: 'Чистая ультрафильтрация', u: 'мл/ч' }), num('cr_h', { l: 'Часов работы за сутки', u: 'ч', ph: '24', h: 'с учётом остановок' }))) +
      sec('Антикоагуляция', seg('cr_ac', [['cit', 'Цитрат'], ['hep', 'Гепарин'], ['none', 'Без антикоагуляции']], { def: 'cit', w: 1 })) +
      ((get('cr_ac') || 'cit') === 'cit' ? sec('Цитрат', grid(num('cr_cit', { l: 'Скорость цитрата', u: 'мл/ч' }), num('cr_cc', { l: 'Цитрат в растворе', u: 'ммоль/л', ph: '18', h: 'Prismocitrate 18/0 — 18; 4% цитрат натрия — 136' }), num('cr_cap', { l: 'Ca²⁺ после фильтра', u: 'ммоль/л' }), num('cai'), num('ca', { h: 'общий — для отношения общий/ионизированный' })) + `<div class="togs">${tog('cr_citrep', 'Цитратный раствор подаётся как замещение до фильтра')}</div>`) : '') +
      `<div id="out"></div>`;
  },
  out() {
    const r = crrtCalc(); const w = r.w; let h = '';
    if (!(w > 0)) return need(['weight']);
    if (r.invalid) return call('Скорости должны быть неотрицательными, а время работы — от 0 до 24 ч.', 'warn');
    if (!r.eff) return call('Введите скорости замещения, диализата и ультрафильтрации.', 'info');
    if (r.m !== 'scuf') {
      const note = isN(r.doseC) ? `${r.corr < 1 ? `с поправкой ×${fmt(r.corr, 2)} · без поправки ${fmt(r.dose, 1)} · ` : ''}эффлюент ${fmt(r.eff)} мл/ч` : 'Для поправки нужны кровоток и плазмоток.';
      h += `<div class="bigs">${big('Доза (эффлюент)', fmt(r.doseC, 1), 'мл/кг/ч', note)}${isN(r.ff) ? big('Фильтрационная фракция', fmt(r.ff * 100), '%', `плазмоток ${fmt(r.qp)} мл/ч (Hct ${fmt(r.hct * 100)}%)${isN(r.hct0) ? '' : ' · Hct принят за 30%'} · > 20–25% — риск тромбоза фильтра`, r.ff > 0.25 ? 'bad' : r.ff > 0.2 ? 'warn' : 'ok') : ''}</div>`;
      if (r.hrs < 24 && isN(r.doseC)) {
        const delivered = r.doseC * r.hrs / 24;
        h += res('Средняя доза за 24 часа', fmt(delivered, 1), 'мл/кг/ч', `за ${fmt(r.hrs)} ч работы из 24`, delivered < 20 ? 'bad' : 'ok');
      }
      h += calcDetails('Эффлюент и доза ЗПТ', [
        `Эффлюент, мл/ч = замещение до фильтра + замещение после фильтра + диализат + чистая УФ = ${fmt(r.preAll, 2)} + ${fmt(r.post, 2)} + ${fmt(r.qd, 2)} + ${fmt(r.uf, 2)} = ${fmt(r.eff, 2)}`,
        r.preAll > r.pre ? `В поток до фильтра включено ${fmt(r.cit, 2)} мл/ч цитратного раствора.` : '',
        `Нескорректированная доза = ${fmt(r.eff, 2)} мл/ч / ${fmt(w, 2)} кг ≈ ${fmt(r.dose, 2)} мл/кг/ч`,
        isN(r.qp) ? `Плазмоток = ${fmt(r.qb, 2)} × 60 × (1 − ${fmt(r.hct, 3)}) ≈ ${fmt(r.qp, 2)} мл/ч.${isN(r.hct0) ? '' : ' Принят Hct 30%.'}` : '',
        isN(r.corr) && r.preAll > 0 ? `Поправка = ${fmt(r.qp, 2)} / (${fmt(r.qp, 2)} + ${fmt(r.preAll, 2)}) ≈ ${fmt(r.corr, 3)}. Скорректированная доза = ${fmt(r.dose, 2)} × ${fmt(r.corr, 3)} ≈ ${fmt(r.doseC, 2)} мл/кг/ч.` : '',
        !isN(r.corr) ? 'Для поправки на преддилюцию укажите положительный кровоток и проверьте гематокрит.' : '',
        r.hrs < 24 && isN(r.doseC) ? `Средняя за 24 ч = ${fmt(r.doseC, 2)} × ${fmt(r.hrs, 2)} / 24 ≈ ${fmt(r.doseC * r.hrs / 24, 2)} мл/кг/ч` : ''
      ], CRRT_FORMULA_SOURCE);
      h += det('Источники по дозе при ОПП', `<p>В российских рекомендациях 2020 г. диапазон 20–25 мл/кг/ч приведён для скорости субституата. В KDIGO 2012 этот диапазон указан для фактически обеспеченной дозы эффлюента.</p><p><a href="${CRRT_SOURCE[0]}" target="_blank" rel="noopener noreferrer">${CRRT_SOURCE[1]}</a></p><p><a href="https://kdigo.org/wp-content/uploads/2016/10/KDIGO-2012-AKI-Guideline-English.pdf#page=116" target="_blank" rel="noopener noreferrer">KDIGO 2012 · рекомендация 5.8.4</a></p>`);
      if (isN(r.ff)) h += calcDetails('Фильтрационная фракция', [
        `100 × (поток до фильтра + поток после фильтра + чистая УФ) / (плазмоток + поток до фильтра)`,
        `100 × (${fmt(r.preAll, 2)} + ${fmt(r.post, 2)} + ${fmt(r.uf, 2)}) / (${fmt(r.qp, 2)} + ${fmt(r.preAll, 2)}) ≈ ${fmt(r.ff * 100, 2)}%`
      ]);
    }
    h += `<div class="rs">${res('Чистая УФ', fmt(r.ufkg, 2), 'мл/кг/ч', `${fmt(r.uf)} мл/ч · за сутки ≈ ${fmt(r.uf * r.hrs)} мл${r.ufkg > 1.75 ? ' · > 1,75 мл/кг/ч связано с худшим исходом' : ''}`, r.ufkg > 1.75 ? 'warn' : '')}</div>`;
    h += calcDetails('Чистая ультрафильтрация', [
      `Темп на кг = ${fmt(r.uf, 2)} мл/ч / ${fmt(w, 2)} кг ≈ ${fmt(r.ufkg, 2)} мл/кг/ч`,
      `За период работы = ${fmt(r.uf, 2)} мл/ч × ${fmt(r.hrs, 2)} ч ≈ ${fmt(r.uf * r.hrs, 2)} мл`
    ]);
    if (r.uf > 0) h += `<div class="row wrap"><button type="button" class="btn ghost" data-a="crBal">Добавить УФ ${fmt(r.uf * r.hrs)} мл в гидробаланс</button></div>`;
    if ((get('cr_ac') || 'cit') === 'cit') {
      const cap = n('cr_cap'), cai = n('cai'), ca = n('ca'); const ratio = isN(ca) && isN(cai) && cai > 0 ? ca / cai : null;
      if (isN(r.citB) || isN(ratio)) h += calcDetails('Цитрат и отношение кальция', [
        isN(r.citB) ? `Цитрат в крови до фильтра ≈ (${fmt(r.cit, 2)} мл/ч × ${fmt(r.cc, 2)} ммоль/л) / (${fmt(r.qb, 2)} мл/мин × 60) ≈ ${fmt(r.citB, 2)} ммоль/л` : '',
        isN(ratio) ? `Общий Ca / ионизированный Ca = ${fmt(ca, 2)} / ${fmt(cai, 2)} ≈ ${fmt(ratio, 2)}. Оба исходных значения в ммоль/л.` : ''
      ]);
      h += sec('Цитратная антикоагуляция', `<div class="rs">${isN(r.citB) ? res('Цитрат в крови контура', fmt(r.citB, 1), 'ммоль/л', 'обычная цель протоколов 3–4', r.citB < 2.5 || r.citB > 5 ? 'warn' : 'ok') : ''}${isN(cap) ? res('Ca²⁺ после фильтра', fmt(cap, 2), 'ммоль/л', cap >= 0.3 ? '≥ 0,3 — увеличить цитрат (цель КР < 0,3)' : 'цель КР — < 0,3', cap >= 0.3 ? 'warn' : 'ok') : ''}${isN(cai) ? res('Ca²⁺ системный', fmt(cai, 2), 'ммоль/л', cai < 0.9 ? '< 0,9 — увеличить инфузию кальция' : cai > 1.2 ? '> 1,2 — уменьшить кальций' : 'цель КР 0,9–1,2', cai < 0.9 || cai > 1.2 ? 'warn' : 'ok') : ''}${isN(ratio) ? res('Общий / ионизированный Ca', fmt(ratio, 2), '', ratio > 2.5 ? '> 2,5 — накопление цитрата: уменьшить цитрат, увеличить диализат' : 'норма < 2,5', ratio > 2.5 ? 'bad' : 'ok') : ''}</div>` +
        `<p class="mini">${kr('aki')}Дозу цитрата титруют до Ca²⁺ после фильтра < 0,3 ммоль/л; системный Ca²⁺ 0,9–1,2 ммоль/л поддерживают кальцием дозатором через отдельный ЦВК. ${nokr()}Цитрат в крови контура 3–4 ммоль/л — по типичным протоколам; конкретные шаги коррекции — по протоколу аппарата и отделения. Признаки накопления цитрата: растущая потребность в кальции, отношение общий/ионизированный > 2,5, метаболический ацидоз с ростом анионного интервала.</p>`);
    } else if (get('cr_ac') === 'hep') h += call(`${kr('aki')}Низкий или средний риск кровотечения — НФГ или НМГ (одинаково безопасны). Высокий риск без системной антикоагуляции — регионарная цитратная антикоагуляция (если нет противопоказаний к цитрату) или регионарная НФГ с нейтрализацией протамина сульфатом. Шкалы HAS-BLED, CRUSADE, ATRIA для этого решения не используют. Дозирование гепарина: <a href="#infc">Калькулятор инфузий → Гепарин натрия</a>.`, 'info');
    else if (get('cr_ac') === 'none') h += call(`${kr('aki')}Высокий риск кровотечения — регионарная цитратная антикоагуляция (если нет противопоказаний) или регионарная НФГ с протамином; без антикоагуляции — чаще тромбоз фильтра, рассмотреть преддилюцию.`, 'warn');
    const abx = typeof medsActive === 'function' ? medsActive('abx') : [];
    if (abx.length) h += sec('Антибиотики на ЗПТ', abx.map(m => {
      const drug = abxMatch(m.name);
      return res(esc(m.name), '', '', drug ? `<button type="button" class="chip" data-a="abxOpen" data-k2="${drug.k}">Проверить режим и источник</button>` : 'Сверьте режим по инструкции конкретной формы.');
    }).join(''));
    h += sec('Питание на ЗПТ', `<p class="mini">${mrFar()}Белок при ОПП на ЗПТ — 1,0–1,5 г/кг/сут${isN(w) ? ` (${fmt(w)}–${fmt(1.5 * w)} г)` : ''} (без ЗПТ — 0,8–1,0); > 2 и < 0,8 г/кг/сут нецелесообразно. ${nokr()}При ПЗПТ и гиперкатаболизме — до 1,7 г/кг/сут (KDIGO 2012); потери аминокислот, фосфора и магния с эффлюентом — контроль фосфора и магния ежедневно.</p>`);
    { const u = uo24(), kk = n('k'), hc = n('hco3'), ur = n('urea'), cv = n('cvp'); const ukh = isN(u) && isN(w) ? u / w / 24 : null;
      const it = [[ukh, 'Диурез > 0,5 мл/кг/ч (петлевые диуретики ≤ 200 мг/сут, ЦВД не выше 15 мм вод. ст. — так в КР)', ukh > 0.5, isN(ukh) ? fmt(ukh, 2) + ' мл/кг/ч' : ''], [kk, 'K⁺ ≤ 5,6 ммоль/л', kk <= 5.6, isN(kk) ? fmt(kk, 1) : ''], [hc, 'Нет тяжёлого ацидоза: SB > 15 ммоль/л без бикарбоната', hc > 15, isN(hc) ? 'HCO₃⁻ ' + fmt(hc, 1) : ''], [ur, 'Мочевина перед сеансом < 20 ммоль/л', ur < 20, isN(ur) ? fmt(ur, 1) : '']];
      h += sec('Когда можно прекращать ЗПТ', `<p class="mini">${kr('aki')}ЗПТ продолжают до восстановления водовыделения, азотистого и электролитного баланса и КОС. Ориентиры:</p>` + `<div class="rnd">${it.map(([v, t, okk, s]) => { const st = !isN(v) ? 'todo' : okk ? 'ok' : 'warn'; return `<div class="ri ${st}"><span class="rc" aria-hidden="true">${{ todo: '○', ok: '✓', warn: '!' }[st]}</span><span class="rt"><b>${t}</b><small>${s || 'нет данных'}</small></span></div>`; }).join('')}</div>`); }
    h += det('Выбор метода и доступ', steps([`${kr('aki')}Продлённые процедуры предпочтительнее при нестабильной гемодинамике, остром повреждении мозга, декомпенсированных нарушениях обмена, гиперкатаболизме, фульминантной печёночной недостаточности, прогрессирующей ПОН.`, `${kr('aki')}ОПП без системного воспаления — можно продлённый гемодиализ; сепсис, септический шок, тяжёлый панкреатит, ожоги, тяжёлая сочетанная травма — продлённая гемодиафильтрация или гемофильтрация.`, `${kr('aki')}Буфер — гидрокарбонат (диализат и замещающие растворы), особенно при шоке, печёночной недостаточности, лактат-ацидозе.`, `${kr('aki')}Доступ — нетуннельный двухпросветный катетер под УЗ-наведением; вены по порядку: правая внутренняя яремная → бедренная → левая внутренняя яремная → подключичная (в последнюю очередь, доминантная сторона).`, `${kr('aki')}Интермиттирующий ГД: spKt/V ≥ 1,2 за процедуру (> 3,9 в неделю); первая процедура 1–1,5 ч; при мочевине > 40 ммоль/л — URR около 40% (профилактика дисэквилибриума).`]));
    return h + basis([[true, 'Показания к ЗПТ, поток субституата 20–25 мл/кг/ч, антикоагуляция, цитрат (Ca²⁺ после фильтра < 0,3, системный 0,9–1,2), выбор метода, буфер, доступ, критерии прекращения', 'aki'], ['m', 'Белок при ОПП: 0,8–1,0 г/кг без ЗПТ, 1,0–1,5 г/кг на ЗПТ', 'farRen'], [false, 'Поправка на преддилюцию, фильтрационная фракция, цитрат в контуре 3–4 ммоль/л, УФ > 1,75 мл/кг/ч, белок до 1,7 г/кг', 'KDIGO AKI 2012; типичные протоколы цитратной антикоагуляции; Murugan 2019']]);
  }
});
A.crBal = () => { const r = crrtCalc(); if (r.invalid || !(r.uf > 0)) return; const v = Math.round(r.uf * r.hrs); const d = D(); const i = d.bal.out.findIndex(x => x.c === 'uf' && x.crrt); if (i >= 0) d.bal.out[i].ml = v; else d.bal.out.push({ c: 'uf', t: 'ПЗПТ', ml: v, crrt: 1 }); save(); toast(`Ультрафильтрация ${fmt(v)} мл — в балансе`); render(true); };
// режим ЗПТ — в дозы антибиотиков: если ПЗПТ включена здесь, abx_dose считает «продлённая ЗПТ»
