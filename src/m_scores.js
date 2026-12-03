/* Шкалы: ШКГ, RASS, SOFA, SOFA-2, qSOFA, APACHE II */
const GCS_E = [[4, '4 — спонтанно'], [3, '3 — на речь'], [2, '2 — на боль'], [1, '1 — нет']];
const GCS_V = [[5, '5 — ориентирован'], [4, '4 — спутанная речь'], [3, '3 — отдельные слова'], [2, '2 — нечленораздельные звуки'], [1, '1 — нет'], ['T', 'T — интубирован (не оценить)']];
const GCS_M = [[6, '6 — выполняет команды'], [5, '5 — локализует боль'], [4, '4 — отдёргивает'], [3, '3 — патологическое сгибание'], [2, '2 — разгибание'], [1, '1 — нет']];
const RASS = [[4, '+4 Агрессивен'], [3, '+3 Сильно возбуждён'], [2, '+2 Возбуждён'], [1, '+1 Беспокоен'], [0, '0 Спокоен, внимателен'], [-1, '−1 Сонлив (открывает глаза на голос > 10 с)'], [-2, '−2 Лёгкая седация (< 10 с)'], [-3, '−3 Умеренная (движение на голос, нет контакта глаз)'], [-4, '−4 Глубокая (реакция только на физ. стимул)'], [-5, '−5 Нет реакции']];

function gcsVal() {
  const e = parse(get('gE')), v = get('gV'), m = parse(get('gM'));
  if (!isN(e) || !isN(m) || v == null || v === '') return n('gcsMan');
  if (v === 'T') return e + m + 1; // условно V = 1 для расчётов шкал
  return e + parse(v) + m;
}
const vd = k => { const m = n('sf_' + k); if (m !== null) return m; const a = (on('s_last') ? infDoses() : infDoses('max'))[k]; return a || null; };
function pfNow() { const f = fio2f(), p = n('pao2'); return isN(f) && isN(p) && f > 0 ? p / f : null; }
function sfNow() { const f = fio2f(), s = n('spo2'); return isN(f) && isN(s) && f > 0 && s < 98 ? s / f : null; }

reg({
  id: 'gcs', g: 'Шкалы', t: 'ШКГ и RASS', s: 'шкала комы Глазго, седация',
  sum() { const g = gcsVal(); return g ? 'ШКГ ' + g + (isN(parse(get('rass'))) ? ' · RASS ' + get('rass') : '') : ''; },
  view() {
    return sec('Шкала комы Глазго', grid(sel('gE', [['', '—'], ...GCS_E], { l: 'Открывание глаз' }), sel('gV', [['', '—'], ...GCS_V], { l: 'Речевой ответ' }), sel('gM', [['', '—'], ...GCS_M], { l: 'Двигательный ответ' }), num('gcsMan', { l: 'или сумма вручную', u: 'баллов' }))) +
      sec('RASS — шкала возбуждения-седации Ричмонда', sel('rass', [['', '—'], ...RASS], { l: 'Уровень', w: 1 })) + `<div id="out"></div>`;
  },
  out() {
    const g = gcsVal(); let h = '';
    if (isN(g)) {
      const tone = g <= 8 ? 'bad' : g <= 12 ? 'warn' : g < 15 ? 'warn' : 'ok';
      h += `<div class="bigs">${big('ШКГ', g + (get('gV') === 'T' ? 'T' : ''), 'баллов', g >= 15 ? 'ясное сознание' : g >= 13 ? 'оглушение (лёгкое нарушение)' : g >= 9 ? 'сопор / умеренное нарушение' : 'кома — ≤ 8: решить вопрос о защите дыхательных путей', tone)}</div>`;
      if (get('gV') === 'T') h += call('При интубации речь не оценивается: в сумме для SOFA и APACHE взят V = 1. Корректнее записывать как «E_M_VT».', 'info');
    }
    const r = parse(get('rass'));
    if (isN(r)) h += `<div class="bigs">${big('RASS', (r > 0 ? '+' : '') + r, '', r >= 2 ? 'возбуждение: исключить боль, делирий, гипоксию' : r >= -2 ? 'целевая лёгкая седация (обычно 0…−2)' : 'глубокая седация — нужна ли она? Ежедневное пробуждение', r >= 2 || r <= -4 ? 'warn' : 'ok')}</div>` + (r >= -3 ? call('При RASS ≥ −3 можно оценить делирий по CAM-ICU.', 'info') : '');
    return (h || need(['gE'])) + basis([[true, 'ШКГ — входит в SOFA, ежедневный расчёт которой рекомендован', 'sepsis'], [false, 'RASS', 'Sessler 2002; PADIS (SCCM) 2018']]);
  }
});

reg({
  id: 'sofa', g: 'Шкалы', t: 'SOFA-2, SOFA, qSOFA', s: 'органная дисфункция',
  sum() { const p = C.sofa2(sofa2In()); const k = Object.keys(p).filter(x => x[0] !== '_').length; return k ? `SOFA-2 ${C.sumPts(p)} (${k}/6 систем)` : ''; },
  view() {
    const auto = infDoses();
    const ph = k => auto[k] ? fmt(auto[k], 3) + ' — авто' : '';
    return sec('Дыхание', grid(num('pao2'), num('fio2', { h: '21–100 %' }), num('spo2', { h: 'если нет газов и SpO₂ < 98%' })) + `<div class="togs">${tog('s_adv', 'Респираторная поддержка', 'ИВЛ, НИВЛ, CPAP/BiPAP, высокопоточная оксигенация')}${tog('s_ecmoR', 'ЭКМО по дыхательным показаниям')}${tog('s_ceilR', 'Поддержка недоступна / ограничена решением', 'тогда тяжесть — только по индексу')}</div>`) +
      sec('Кровообращение', grid(num('map', { h: 'если не задано — из АДс/АДд' }), num('sf_ne', { l: 'Норадреналин (основание)', u: 'мкг/кг/мин', ph: ph('ne') }), num('sf_epi', { l: 'Адреналин', u: 'мкг/кг/мин', ph: ph('epi') }), num('sf_dopa', { l: 'Дофамин', u: 'мкг/кг/мин', ph: ph('dopa') }), num('sf_dobu', { l: 'Добутамин', u: 'мкг/кг/мин', ph: ph('dobu') })) +
        `<div class="togs">${tog('s_oth', 'Другой вазопрессор / инотроп', 'вазопрессин, фенилэфрин, левосимендан, милринон, добутамин…')}${tog('s_mcs', 'Механическая поддержка кровообращения', 'ВА-ЭКМО, ВАБК, LVAD, Impella')}${tog('s_ceilC', 'Вазопрессоры недоступны / ограничены решением')}</div><p class="mini">Учитываются инфузии длительностью ≥ 1 ч. Дозы норадреналина — в пересчёте на основание (2 мг тартрата моногидрата = 1 мг основания).</p>`) +
      sec('ЦНС', `<p class="mini">ШКГ берётся из раздела «ШКГ и RASS» (сейчас: <b>${gcsVal() ?? '—'}</b>). У пациента в седации — последняя ШКГ до седации.</p>` + grid(num('gcsSed', { l: 'ШКГ до седации', u: 'баллов', h: 'если пациент в седации' })) + `<div class="togs">${tog('s_del', 'Получает препараты для лечения делирия', 'SOFA-2: +1 балл даже при ШКГ 15')}</div>`) +
      sec('Печень, почки, гемостаз', grid(num('bili'), num('cr'), num('plt'), num('uo24'), num('k'), num('ph'), num('hco3')) +
        seg('kd_uo', [['u0', 'Диурез норма'], ['u1', '< 0,5 мл/кг/ч 6–12 ч'], ['u2', '< 0,5 ≥ 12 ч'], ['u3', '< 0,3 ≥ 24 ч / анурия ≥ 12 ч']], { def: 'u0', w: 1, l: 'Темп диуреза' }) +
        `<div class="togs">${tog('rrt', 'ЗПТ (в т. ч. хроническая; не для удаления токсинов)')}${tog('s_uo6', 'Диурез < 0,3 мл/кг/ч > 6 ч', 'для критерия «показания к ЗПТ» SOFA-2')}</div>`) +
      sec('Какие значения брать', `<div class="togs">${tog('s_last', 'Последние значения вместо худших за сутки', 'по умолчанию SOFA считается по худшим значениям из всех замеров суток')}</div>`) +
      sec('qSOFA', `<div class="togs">${tog('q_rr', 'ЧД ≥ 22/мин')}${tog('q_sbp', 'АД сист. ≤ 100 мм рт. ст.', vasoNow() || 'без вазопрессоров')}${tog('q_mind', 'Изменённое сознание (ШКГ < 15)')}</div>`) +
      `<div id="out"></div>`;
  },
  out() {
    const x = sofa2In();
    const p2 = C.sofa2(x), p1 = C.sofa1({ pf: x.pf, vent: x.advResp, plt: x.plt, bili: x.bili, map: x.map, ne: x.ne, epi: x.epi, dopa: vd('dopa'), dobu: vd('dobu'), gcs: x.gcs, cr: x.cr, uo24: uo24() });
    const names2 = { brain: 'Мозг', resp: 'Дыхание', cv: 'Кровообращение', liver: 'Печень', kidney: 'Почки', hemo: 'Гемостаз' };
    const names1 = { cns: 'ЦНС', resp: 'Дыхание', cv: 'Кровообращение', liver: 'Печень', renal: 'Почки', coag: 'Коагуляция' };
    const bar = (p, nm) => `<div class="pts six">${Object.entries(nm).map(([k, t]) => `<div class="pt${isN(p[k]) ? ' s' + p[k] : ''}"><span>${t}</span><b>${isN(p[k]) ? p[k] : '—'}</b></div>`).join('')}</div>`;
    const s2 = C.sumPts(p2), s1 = C.sumPts(p1);
    const k2 = Object.keys(names2).filter(k => isN(p2[k])).length;
    let h = `<div class="bigs">${big('SOFA-2', s2, 'из 24', k2 < 6 ? `оценено систем: ${k2} из 6 — без данных система = 0` : 'все 6 систем', s2 >= 8 ? 'bad' : s2 >= 2 ? 'warn' : 'ok')}${big('SOFA (1996)', s1, 'из 24', '', s1 >= 8 ? 'bad' : s1 >= 2 ? 'warn' : 'ok')}</div>`;
    h += `<h4>SOFA-2 по системам</h4>${bar(p2, names2)}<h4>SOFA по системам</h4>${bar(p1, names1)}`;
    if (p2._meetsRRT && !x.rrt) h += call('Есть критерии ЗПТ (креатинин > 110 или олигурия плюс K⁺ ≥ 6 или pH ≤ 7,20 с HCO₃⁻ ≤ 12): по SOFA-2 почки — 4 балла.', 'warn');
    if (isN(x.map)) h += `<p class="mini">САД для SOFA: <b>${fmt(x.map)}</b> мм рт. ст.${on('s_last') ? '' : ' (минимальное за сутки)'} — ${vasoNow() || 'без вазопрессоров'}.</p>`;
    const pf = x.pf, sf = x.sf;
    if (pf) h += `<p class="mini">PaO₂/FiO₂${on('s_last') ? '' : ' (худшее за сутки)'} = <b>${fmt(pf)}</b> мм рт. ст. (${fmt(pf / 7.5, 1)} кПа)</p>`; else if (sf) h += `<p class="mini">SpO₂/FiO₂ = <b>${fmt(sf)}</b> (используется вместо PaO₂/FiO₂)</p>`;
    h += call(`${kr('sepsis')}Рост SOFA на ≥ 2 балла при инфекции — сепсис; SOFA рекомендуется считать ежедневно (УУР A). Берутся худшие значения суток.`, 'info');
    const q = ['q_rr', 'q_sbp', 'q_mind'].filter(on).length;
    h += sec('qSOFA', `<div class="bigs">${big('qSOFA', q, 'из 3', q >= 2 ? 'высокий риск неблагоприятного исхода — ищите органную дисфункцию' : 'скрининговая шкала вне ОРИТ; не заменяет SOFA', q >= 2 ? 'bad' : 'ok')}</div>`);
    return h + basis([[true, 'SOFA (1996) — диагностика сепсиса, ежедневная оценка', 'sepsis'], [true, 'Септический шок: вазопрессоры для САД ≥ 65 и лактат > 2 ммоль/л при адекватной инфузии', 'sepsis'], [false, 'SOFA-2 — новая шкала 2025 г., в КР РФ пока не включена', 'Ranzani и др., JAMA 2025'], [false, 'qSOFA — скрининг вне ОРИТ', 'Seymour и др., JAMA 2016 (Сепсис-3)']]);
  }
});
function sofa2In() {
  const g = n('gcsSed') ?? gcsVal(); const W = !on('s_last');
  const wv = (k, dir) => W ? worst(k, dir) : n(k);
  const mapW = W ? (() => { const a = [...hist('map').map(x => x.v), ...dayTimes().map(t => derivedAt(t).mapc)].filter(isN); return a.length ? Math.min(...a) : mapNow(); })() : mapNow();
  const pfW = W ? (pfWorst() ?? pfNow()) : pfNow();
  return {
    gcs: g, delir: on('s_del'), pf: pfW, sf: pfW ? null : sfNow(), advResp: on('s_adv'), ceilResp: on('s_ceilR'), ecmoResp: on('s_ecmoR'),
    ne: vd('ne') || 0, epi: vd('epi') || 0, dopaOnly: (vd('ne') || vd('epi')) ? 0 : (vd('dopa') || 0),
    otherVaso: on('s_oth') || !!vd('dobu') || !!infDoses().other || (!!vd('dopa') && !!(vd('ne') || vd('epi'))), mcs: on('s_mcs'), ceilCV: on('s_ceilC'), map: mapW,
    bili: wv('bili', 'max'), cr: wv('cr', 'max'), uoCat: uoCatNow(), uo03_6h: on('s_uo6') || (uoAuto() && uoAuto().n03 >= 6), rrt: on('rrt'), k: wv('k', 'max'), ph: wv('ph', 'min'), hco3: wv('hco3', 'min'), plt: wv('plt', 'min')
  };
}

reg({
  id: 'apache', g: 'Шкалы', t: 'APACHE II', s: 'худшие значения первых 24 ч',
  sum() { const p = ap2Pts(); const k = Object.keys(p).filter(x => x[0] !== '_').length; return k > 3 ? 'APACHE II ' + C.sumPts(p) : ''; },
  view() {
    return `<p class="lead">Берутся наихудшие значения за первые 24 ч в ОРИТ: по умолчанию для каждого параметра — самый «тяжёлый» балл среди всех замеров выбранных суток. Возраст — из данных пациента.</p><div class="togs">${tog('a_last', 'Считать по последним значениям, а не по худшим')}</div>` +
      sec('Физиология', grid(num('t', { l: 'Температура (ректальная)' }), num('map'), num('hr'), num('rr'), num('fio2'), num('pao2'), num('paco2'), num('ph'), num('hco3', { h: 'если нет газов артерии' }), num('na'), num('k'), num('cr'), num('hct'), num('wbc'))) +
      sec('Прочее', `<p class="mini">ШКГ: <b>${gcsVal() ?? '—'}</b> (раздел «ШКГ и RASS»)</p>` + `<div class="togs">${tog('a_arf', 'Острая почечная недостаточность', 'баллы за креатинин удваиваются')}${tog('a_chr', 'Тяжёлая хроническая органная недостаточность или иммунодефицит', 'цирроз с порт. гипертензией, NYHA IV, тяжёлая ХОБЛ, диализ, иммуносупрессия')}</div>` +
        seg('a_adm', [['nonop', 'Нехирургический'], ['emerg', 'Экстренная операция'], ['elective', 'Плановая операция']], { l: 'Тип поступления', def: 'nonop', w: 1 })) + `<div id="out"></div>`;
  },
  out() {
    const p = ap2Pts(); const s = C.sumPts(p);
    const nm = { t: 'Темп.', map: 'САД', hr: 'ЧСС', rr: 'ЧД', ox: 'Оксиг.', ph: 'pH/HCO₃', na: 'Na', k: 'K', cr: 'Креат.', hct: 'Ht', wbc: 'Лейк.', gcs: '15−ШКГ', age: 'Возраст', chr: 'Хрон.' };
    const k = Object.keys(nm).filter(x => isN(p[x])).length;
    let h = `<div class="bigs">${big('APACHE II', s, 'баллов', `заполнено ${k} из 14 · ориентировочная летальность ${C.ap2Mort(s)}`, s >= 25 ? 'bad' : s >= 15 ? 'warn' : 'ok')}</div>`;
    h += `<div class="pts">${Object.entries(nm).map(([kk, t]) => `<div class="pt${isN(p[kk]) ? (p[kk] >= 3 ? ' s3' : p[kk] ? ' s1' : ' s0') : ''}"><span>${t}</span><b>${isN(p[kk]) ? p[kk] : '—'}</b></div>`).join('')}</div>`;
    if (isN(p._aa)) h += `<p class="mini">A–aDO₂ = ${fmt(p._aa)} мм рт. ст. (FiO₂ ≥ 50% — оценивается градиент)</p>`;
    const ar = apChrAuto(); if (ar.length) h += `<p class="mini">Тяжёлая хроническая патология — из сопутствующих: ${ar.join(', ')}.</p>`;
    h += call('Летальность — грубый ориентир по сумме баллов (Knaus 1985) без учёта диагностической категории; для прогноза конкретного пациента не используется.', 'info');
    return h + basis([[false, 'APACHE II — в КР РФ встречается как прогностическая шкала, но правил расчёта не даёт', 'Knaus и др., Crit Care Med 1985']]);
  }
});
function ap2In() {
  const p = P();
  return { t: n('t'), map: mapNow(), hr: n('hr'), rr: n('rr'), fio2: fio2f(), pao2: n('pao2'), paco2: n('paco2'), ph: n('ph'), hco3: n('hco3'), na: n('na'), k: n('k'), cr: n('cr'), arf: on('a_arf'), hct: n('hct'), wbc: n('wbc'), gcs: gcsVal(), age: p.age, chronic: on('a_chr') || apChrAuto().length > 0, adm: get('a_adm') || 'nonop' };
}

function apChrAuto() { const r = []; if (fl('liver') && fl('portal')) r.push('цирроз с портальной гипертензией'); if (fl('nyha4')) r.push('ХСН IV ФК'); if (fl('copd_sev')) r.push('тяжёлая ХОБЛ'); if (fl('dial')) r.push('диализ'); if (fl('immuno') || fl('chemo') || fl('hiv')) r.push('иммунодефицит'); return r; }

// APACHE II по худшим значениям суток: для каждого параметра — максимальный балл среди всех замеров
function ap2Pts() {
  const pts = C.ap2(ap2In()); if (on('a_last')) return pts;
  const mx = (pk, vals, mk) => { for (const v of vals) { if (!isN(v)) continue; const p = C.ap2(mk(v))[pk]; if (isN(p) && (!isN(pts[pk]) || p > pts[pk])) pts[pk] = p; } };
  const hv = k => hist(k).map(x => x.v);
  mx('t', hv('t'), v => ({ t: v })); mx('hr', hv('hr'), v => ({ hr: v })); mx('rr', hv('rr'), v => ({ rr: v }));
  mx('map', [...hv('map'), ...dayTimes().map(t => derivedAt(t).mapc)], v => ({ map: v }));
  mx('na', hv('na'), v => ({ na: v })); mx('k', hv('k'), v => ({ k: v })); mx('cr', hv('cr'), v => ({ cr: v, arf: on('a_arf') }));
  mx('hct', hv('hct'), v => ({ hct: v })); mx('wbc', hv('wbc'), v => ({ wbc: v }));
  if (hist('ph').length) mx('ph', hv('ph'), v => ({ ph: v })); else mx('ph', hv('hco3'), v => ({ hco3: v }));
  for (const t of dayTimes()) { if (!hist('pao2').some(x => (x.t || '') === t)) continue; const g = k => { const x = valAt(k, t); return x ? x.v : null; }; const f = g('fio2'); const o = C.ap2({ fio2: isN(f) ? (f > 1 ? f / 100 : f) : null, pao2: g('pao2'), paco2: g('paco2') }); if (isN(o.ox) && (!isN(pts.ox) || o.ox > pts.ox)) { pts.ox = o.ox; if (isN(o._aa)) pts._aa = o._aa; } }
  return pts;
}
