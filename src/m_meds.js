/* Лист назначений: таблетки, ампулы, ингаляции и др. — график приёма и отметки «введено» */

const MFORM = { tab: 'таблетка', tab_mr: 'таблетка пролонг. / кишечнораств.', caps: 'капсула', sol_po: 'раствор / сироп внутрь', sol_top: 'раствор для местного применения', powder: 'порошок / саше', amp: 'ампула (р-р для инъекций)', vial: 'флакон (лиофилизат)', inf: 'раствор для инфузий', inh: 'ингаляция / небулайзер', supp: 'суппозиторий', patch: 'пластырь', drops: 'капли', oint: 'мазь / гель / крем', spray: 'спрей' };
const MROUTE = { po: 'внутрь', tube: 'в зонд', sl: 'под язык', iv_b: 'в/в струйно', iv_d: 'в/в капельно', im: 'в/м', sc: 'п/к', inh: 'ингаляционно', pr: 'ректально', td: 'трансдермально', top: 'местно', eye: 'в глаза', nas: 'интраназально' };
const MUNIT = ['мг', 'г', 'мкг', 'ЕД', 'МЕ', 'мл', 'ммоль', 'таб.', 'капс.', 'кап.', 'доза', 'ингал.', 'саше'];
const MFREQ = [['1', '1 раз в сутки'], ['2', '2 раза (каждые 12 ч)'], ['3', '3 раза (каждые 8 ч)'], ['4', '4 раза (каждые 6 ч)'], ['6', '6 раз (каждые 4 ч)'], ['po3', '3 раза: 8–14–20'], ['once', 'однократно'], ['prn', 'по требованию']];
const MCAT = { abx: 'Антибактериальные / противогрибковые', ac: 'Антикоагулянты', ppi: 'ИПП / профилактика стресс-язв', other: 'Другое' };
// частые препараты ОРИТ: [название, форма, доза, ед., путь, кратность, категория] — дозы типовые, проверяйте по инструкции
const MCAT_DB = [
  ['Эноксапарин натрия', 'amp', 40, 'мг', 'sc', '1', 'ac'], ['Гепарин натрия', 'amp', 5000, 'ЕД', 'sc', '3', 'ac'], ['Надропарин кальция', 'amp', 0.4, 'мл', 'sc', '1', 'ac'], ['Ривароксабан', 'tab', 10, 'мг', 'po', '1', 'ac'], ['Апиксабан', 'tab', 2.5, 'мг', 'po', '2', 'ac'],
  ['Омепразол', 'vial', 40, 'мг', 'iv_b', '1', 'ppi'], ['Омепразол', 'caps', 20, 'мг', 'po', '1', 'ppi'], ['Пантопразол', 'vial', 40, 'мг', 'iv_b', '1', 'ppi'], ['Эзомепразол', 'vial', 40, 'мг', 'iv_b', '1', 'ppi'], ['Фамотидин', 'tab', 20, 'мг', 'po', '2', 'ppi'],
  ['Цефтриаксон', 'vial', 2, 'г', 'iv_b', '1', 'abx'], ['Цефепим', 'vial', 2, 'г', 'iv_b', '2', 'abx'], ['Меропенем', 'vial', 1, 'г', 'iv_d', '3', 'abx'], ['Пиперациллин/тазобактам', 'vial', 4.5, 'г', 'iv_d', '4', 'abx'], ['Ванкомицин', 'vial', 1, 'г', 'iv_d', '2', 'abx'], ['Линезолид', 'inf', 600, 'мг', 'iv_d', '2', 'abx'], ['Метронидазол', 'inf', 500, 'мг', 'iv_d', '3', 'abx'], ['Амоксициллин/клавуланат', 'vial', 1.2, 'г', 'iv_b', '3', 'abx'], ['Левофлоксацин', 'inf', 500, 'мг', 'iv_d', '1', 'abx'], ['Флуконазол', 'inf', 400, 'мг', 'iv_d', '1', 'abx'],
  ['Парацетамол', 'inf', 1000, 'мг', 'iv_d', '4', 'other'], ['Парацетамол', 'tab', 500, 'мг', 'po', 'prn', 'other'], ['Кеторолак', 'amp', 30, 'мг', 'im', '3', 'other'], ['Трамадол', 'amp', 100, 'мг', 'iv_b', 'prn', 'other'], ['Морфин', 'amp', 10, 'мг', 'sc', 'prn', 'other'],
  ['Метоклопрамид', 'amp', 10, 'мг', 'iv_b', '3', 'other'], ['Ондансетрон', 'amp', 4, 'мг', 'iv_b', 'prn', 'other'], ['Лактулоза', 'sol_po', 15, 'мл', 'po', '2', 'other'], ['Сеннозиды', 'tab', 1, 'таб.', 'po', '1', 'other'],
  ['Фуросемид', 'amp', 20, 'мг', 'iv_b', '2', 'other'], ['Спиронолактон', 'tab', 25, 'мг', 'po', '1', 'other'], ['Калия хлорид', 'tab_mr', 1, 'таб.', 'po', '2', 'other'], ['Калия и магния аспарагинат', 'tab', 1, 'таб.', 'po', '3', 'other'], ['Магния сульфат 25%', 'amp', 10, 'мл', 'iv_d', '1', 'other'],
  ['Амиодарон', 'tab', 200, 'мг', 'po', '1', 'other'], ['Бисопролол', 'tab', 2.5, 'мг', 'po', '1', 'other'], ['Метопролол', 'tab', 25, 'мг', 'po', '2', 'other'], ['Амлодипин', 'tab', 5, 'мг', 'po', '1', 'other'], ['Каптоприл', 'tab', 25, 'мг', 'po', 'prn', 'other'], ['Ацетилсалициловая кислота', 'tab_mr', 100, 'мг', 'po', '1', 'other'], ['Клопидогрел', 'tab', 75, 'мг', 'po', '1', 'other'], ['Аторвастатин', 'tab', 40, 'мг', 'po', '1', 'other'],
  ['Нимодипин', 'tab', 60, 'мг', 'po', '6', 'other'], ['Леветирацетам', 'tab', 500, 'мг', 'po', '2', 'other'], ['Вальпроевая кислота', 'tab_mr', 300, 'мг', 'po', '2', 'other'], ['Галоперидол', 'amp', 2.5, 'мг', 'im', 'prn', 'other'], ['Кветиапин', 'tab', 25, 'мг', 'po', '2', 'other'],
  ['Гидрокортизон', 'vial', 50, 'мг', 'iv_b', '4', 'other'], ['Дексаметазон', 'amp', 8, 'мг', 'iv_b', '1', 'other'], ['Инсулин гларгин', 'amp', 10, 'ЕД', 'sc', '1', 'other'], ['Метформин', 'tab', 500, 'мг', 'po', '2', 'other'], ['Тиамин', 'amp', 50, 'мг', 'im', '1', 'other'],
  ['Ацетилцистеин', 'amp', 300, 'мг', 'iv_d', '2', 'other'], ['Амброксол', 'inh', 2, 'мл', 'inh', '3', 'other'], ['Сальбутамол', 'inh', 2.5, 'мг', 'inh', '4', 'other'], ['Ипратропия бромид + фенотерол', 'inh', 20, 'кап.', 'inh', '3', 'other'], ['Будесонид', 'inh', 0.5, 'мг', 'inh', '2', 'other'], ['Хлоргексидин 0,05%', 'sol_top', 15, 'мл', 'top', '3', 'other'],
];
// предупреждения по функции почек (по инструкциям к препаратам — не КР)
const MRENAL = [[/фамотидин/i,30,'КК < 30 мл/мин: по инструкции Фамотидина Фармасинтеза суточная доза 20 мг. Сверьте показание и форму'], [/леветирацетам/i,80,'При снижении функции почек нужна таблица дозирования конкретной формы леветирацетама; учитывайте диализ'], [/метоклопрамид/i,60,'При нарушении почек пересмотрите дозу метоклопрамида по инструкции'], [/эноксапарин/i, 30, 'КК < 30 мл/мин: профилактика — 20 мг 1 раз в сутки, лечение — 1 мг/кг 1 раз в сутки (инструкция)'], [/метформин/i, 30, 'СКФ < 30 — противопоказан; при ОПП, шоке, контрасте — отменить'], [/дабигатран/i, 30, 'КК < 30 — противопоказан'], [/ривароксабан|апиксабан/i, 15, 'КК < 15 — не применять'], [/кеторолак|диклофенак|ибупрофен|кетопрофен/i, 60, 'НПВС при ОПП / сниженной функции почек — избегать'], [/ванкомицин|амикацин|гентамицин/i, 50, 'нефротоксичен — доза и интервал по КК / концентрации'], [/спиронолактон/i, 30, 'КК < 30 — риск гиперкалиемии']];
const mTimes = f => ({ 1: ['08:00'], 2: ['08:00', '20:00'], 3: ['06:00', '14:00', '22:00'], 4: ['06:00', '12:00', '18:00', '24:00'], 6: ['02:00', '06:00', '10:00', '14:00', '18:00', '22:00'], po3: ['08:00', '14:00', '20:00'], once: [hhmm()], prn: [] }[f] || []);
const mStr = m => `${fmt(m.dose, m.dose < 1 ? 2 : 1).replace(/,0$/, '')} ${m.unit} ${MROUTE[m.route] || ''}${m.freq === 'prn' ? ' по требованию' : m.freq === 'once' ? ' однократно' : ' ' + (m.times || []).join(', ')}`;
function scheduledAt(day, time) {
  return time === '24:00' ? dAdd(day, 1) + 'T00:00' : day + 'T' + time;
}
function orderAt(m, stamp) {
  return (m.history || []).find(version => stamp < version.until)?.order || m;
}
function mActive(m, day = P().day) {
  if (m.start && day < m.start || m.stop && day > m.stop) return false;
  if (m.freq === 'once') return day === m.start;
  return !(m.days && m.start && dDiff(m.start, day) >= m.days);
}
const mDay = (m, day = P().day) => m.start ? dDiff(m.start, day) + 1 : null;
function courseDetails(meds) {
  const lines = meds.filter(m=>m.start && mDay(m)>0).map(m=>`${m.name} · с ${dRu(m.start)} по ${dRu(P().day)} · ${mDay(m)-1} + 1 = ${mDay(m)} сут.`);
  return lines.length ? calcDetails('Календарные сутки курса',[
    'Разница дат + 1. Дата начала считается первыми сутками. Часы после первой дозы и фактические введения здесь не подсчитываются.',...lines
  ]) : '';
}
function medsActive(cat, day = P().day) {
  const stamp = day + 'T' + (day === today() ? hhmm() : '23:59');
  return (P().meds || []).map(m => orderAt(m, stamp)).filter(m => mActive(m, day) && (!cat || m.cat === cat));
}
function plannedTimes(m, day) {
  const versions = [orderAt(m, day + 'T00:00'), ...(m.history || []).filter(v => v.until.slice(0, 10) === day).map(v => orderAt(m, v.until)), orderAt(m, scheduledAt(day, '24:00'))];
  const times = new Set(versions.flatMap(v => v.times || []));
  return [...times].sort().filter(t => {
    const v = orderAt(m, scheduledAt(day, t));
    return v.freq !== 'prn' && mActive(v, day) && (v.times || []).includes(t) && (v.freq !== 'once' || t === v.times[0]);
  });
}
function marOf(id, d = D()) { return d?.mar?.[id] || []; }
function marSt(m, t, d = D()) { return marOf(m.id, d).find(z => z.t === t); }
const doseText = (v, unit) => isN(v) ? fmt(v, 6) + ' ' + unit : 'неизвестно';
const MAR_STATUS = { g: 'Введено', p: 'Частично', x: 'Инфузия остановлена', s: 'Пропуск' };

reg({
  id: 'meds', g: 'Катетеры и карта', t: 'Назначения: препараты', s: 'таблетки, инъекции, ингаляции; график и отметки «введено»',
  sum() { const a = medsActive(); const due = mDue(); if (!a.length && !due.now && !due.over) return ''; return `${a.length} назнач.${due.over ? ` · просрочено ${due.over}` : due.now ? ` · сейчас ${due.now}` : ''}`; },
  view() {
    const a = medsActive(); const all = P().meds || [];
    let h = '';
    if (P().day === today()) { const due = mDue(true); if (due.list.length) h += sec('Сейчас и просрочено', due.list.map(({m,t,day,late}) => `<div class="mrow due${late ? ' late' : ''}"><div><b>${esc(m.name)}</b><small>${esc(doseText(m.dose,m.unit))} · план ${dRu(scheduledAt(day,t).slice(0,10))} ${t === '24:00' ? '00:00' : t}${late ? ' · выполнение не отмечено' : ''}</small></div><button type="button" class="btn sm" data-a="marT" data-id="${esc(m.id)}" data-day="${day}" data-t="${esc(t)}">Отметить</button></div>`).join('')); }
    h += `<div class="row wrap"><button type="button" class="btn" data-a="mdAdd">+ Назначение</button><input type="search" id="md_q" placeholder="Найти препарат…" autocomplete="off" list="md_dl" aria-label="Быстрое добавление препарата"><datalist id="md_dl">${mCatalogByName().map(x => `<option value="${esc(x[0] + ' — ' + MFORM[x[1]] + ', ' + fmt(x[2], x[2] < 1 ? 2 : 1).replace(/,0$/, '') + ' ' + x[3] + ' ' + MROUTE[x[4]])}">`).join('')}</datalist></div>`;
    h += mGrid(all);
    h += shiftJournal();
    if (a.length) h += sec('Активные назначения', a.map(mRow).join(''));
    const old = all.filter(m => !mActive(m));
    if (old.length) h += det(`Отменённые и завершённые · ${old.length}`, old.map(mRow).join(''));
    return h + `<div id="out"></div>`;
  },
  out() {
    const a = medsActive(); if (!a.length) return call('На выбранную дату активных назначений нет.', 'info');
    const w = []; const cc = crcl(); const eg = typeof C.ckdepi09 === 'function' ? C.ckdepi09(P().age, n('cr'), P().sex) : null;
    for (const m of a) {
      w.push(...medicationDoseWarnings(m));
      for (const [re, thr, txt] of MRENAL) if (re.test(m.name)) { const v = /СКФ/.test(txt) ? eg : cc; if (isN(v) && v < thr) w.push(`<b>${esc(m.name)}</b>: ${/СКФ/.test(txt) ? 'СКФ' : 'КК'} ${fmt(v)} — ${txt}`); }
      if (m.form === 'tab_mr' && (m.route === 'tube')) w.push(`<b>${esc(m.name)}</b>: пролонгированные и кишечнорастворимые формы нельзя измельчать для введения в зонд — замените форму.`);
      if (m.cat === 'abx' && mDay(m) >= 7) w.push(`<b>${esc(m.name)}</b>: ${mDay(m)}-е сутки — оцените длительность курса и деэскалацию.`);
      if (m.days && m.start && dDiff(m.start, P().day) + 1 === m.days) w.push(`<b>${esc(m.name)}</b>: последний день курса (${m.days} сут).`);
    }
    const ac = a.filter(m => m.cat === 'ac'); if (ac.length > 1) w.push(`Назначено ${ac.length} антикоагулянта: ${ac.map(m => esc(m.name)).join(', ')} — проверьте дублирование.`);
    const pp = a.filter(m => m.cat === 'ppi'); if (pp.length > 1) w.push(`Назначено ${pp.length} препарата для профилактики язв — дублирование?`);
    let h = w.length ? call(`${nokr()}${w.join('<br>')}`, 'warn') : '';
    const ab = a.filter(m => m.cat === 'abx'); if (ab.length) h += `<div class="rs">${ab.map(m => res(esc(m.name), mDay(m) ? `${mDay(m)}-е` : '—', 'сутки', mStr(m) + (m.days ? ` · курс ${m.days} сут` : ''))).join('')}</div>` + courseDetails(ab);
    const bl = (D().bal.in || []).filter(x => x.mar).reduce((s, x) => s + (x.ml || 0), 0); if (bl) h += `<p class="mini">В баланс автоматически добавлено ${fmt(bl)} мл с отмеченными капельными введениями.</p>`;
    return h + basis([[false, 'Типовые дозы в списке частых препаратов, предупреждения по функции почек и формам для зонда', 'инструкции к препаратам; проверяйте назначение по инструкции и протоколу отделения']]);
  }
});
function mCatalog() { const my = (S.set.myMeds || []).map(x => [x.name, x.form, x.dose, x.unit, x.route, x.freq, x.cat]); const seen = new Set(); return [...my, ...MCAT_DB].filter(x => { const k = x.slice(0, 5).join('|'); if (seen.has(k)) return false; seen.add(k); return true; }); }
function mCatalogByName() { return mCatalog().sort((a, b) => a[0].localeCompare(b[0], 'ru')); }
function mRow(m) {
  const act = mActive(m); const dn = mDay(m);
  return `<div class="mrow${act ? '' : ' off'}"><div><b>${esc(m.name)}</b> <span class="mini">${MFORM[m.form] || ''}</span><small>${esc(mStr(m))}${dn && act ? ` · ${dn}-е сутки` : ''}${m.days ? ` · курс ${m.days} сут` : ''}${m.stop ? ` · отменён ${dShort(m.stop)}` : ''}${m.note ? ' · ' + esc(m.note) : ''}</small></div><button type="button" class="btn sm ghost" data-a="mdEd" data-id="${m.id}">Изменить</button>${act ? `<button type="button" class="btn sm ghost" data-a="mdStop" data-id="${m.id}">Отменить</button>` : `<button type="button" class="x" data-a="mdDel" data-id="${m.id}" aria-label="Удалить">×</button>`}</div>`;
}
function mGrid(orders) {
  const day = P().day;
  const rows = [];
  for (const m of orders) {
    const current = orderAt(m,day + 'T' + (day === today() ? hhmm() : '23:59'));
    const prn = mActive(current,day) && current.freq === 'prn';
    const times = new Set([...plannedTimes(m,day), ...marOf(m.id).map(r=>r.t)]);
    if (!times.size && !prn) continue;
    const buttons = [...times].sort().map(t => {
      const r = marSt(m,t);
      const plan = r?.plan || orderAt(m,scheduledAt(day,t));
      const status = r ? MAR_STATUS[r.st] : doseText(plan.dose,plan.unit);
      return `<button type="button" class="mc ${r ? (r.st==='s' ? 's' : 'g') : ''}" data-a="marT" data-id="${esc(m.id)}" data-t="${esc(t)}">${esc(t)} · ${esc(status)}</button>`;
    });
    if (prn) buttons.push(`<button class="mc add" data-a="marPrn" data-id="${esc(m.id)}">+ Введение</button>`);
    rows.push(`<div class="mg"><b>${esc(current.name)}</b><span class="mcs2">${buttons.join('')}</span></div>`);
  }
  return rows.length ? sec('Лист введения за ' + dRu(day),rows.join('')) : '';
}

function mDue(list, now = new Date()) {
  const out = [];
  if (P().day !== today()) return {now:0,over:0,list:[]};
  const through = new Date(now.getTime() + 30 * 60000);
  const last = through.getHours() < now.getHours() ? dAdd(today(),1) : today();
  for (const med of P().meds || []) {
    const versions = [...(med.history || []).map(x=>x.order),med];
    // Старые карты могли содержать подтверждение разовой дозы на следующих сутках.
    if (versions.every(v => v.freq === 'prn')) continue;
    if (versions.length === 1 && med.freq === 'once' && Object.values(P().days).some(d => marOf(med.id,d).length)) continue;
    const starts = versions.map(v=>v.start || P().admit || today()).sort();
    const end = versions.every(v => v.freq === 'once') ? starts.at(-1) : last;
    for (let day = starts[0]; day <= last && day <= end; day = dAdd(day,1)) {
      for (const t of plannedTimes(med,day)) {
        const stamp = scheduledAt(day,t);
        const delta = now - new Date(stamp);
        if (delta < -30 * 60000 || marSt(med,t,P().days[day] || {})) continue;
        out.push({m:orderAt(med,stamp), day,t,stamp,late:delta > 60 * 60000});
      }
    }
  }
  const over = out.filter(x=>x.late).length;
  return {now:out.length-over,over,list:list ? out.sort((a,b)=>a.stamp.localeCompare(b.stamp)) : []};
}

function balanceDay(day, time) {
  return time && Number(time.slice(0,2)) < (S.set.shiftH ?? 8) ? dAdd(day,-1) : day;
}
function executionRows(shiftDay) {
  const rows = [];
  for (const [day,d] of Object.entries(P().days)) {
    for (const [id,records] of Object.entries(d.mar || {})) {
      const med = (P().meds || []).find(m=>m.id===id);
      for (const r of records) {
        if ((r.shiftDay || day) !== shiftDay) continue;
        rows.push({...r,day,name:r.plan?.name || med?.name || 'Препарат из старой записи'});
      }
    }
  }
  return rows.sort((a,b)=>((a.actualDay || a.day)+(a.at || '')).localeCompare((b.actualDay || b.day)+(b.at || '')));
}
function executionText(r) {
  const parts = [dShort(r.day) + ' ' + r.t + ' по графику'];
  if (r.plan) parts.push('назначено ' + doseText(r.plan.dose,r.plan.unit));
  parts.push(MAR_STATUS[r.st]);
  if (!r.plan) parts.push('фактические доза и объём неизвестны');
  else if (r.st !== 's') {
    parts.push(doseText(r.dose,r.plan.unit),MROUTE[r.plan.route]);
    if (isN(r.vol)) parts.push(fmt(r.vol,3) + ' мл');
  }
  parts.push([dShort(r.actualDay || r.day),r.at].filter(Boolean).join(' '),r.note);
  return parts.filter(Boolean).join(' · ');
}
function shiftJournal() {
  const shift = P().day;
  const rows = executionRows(shift).map(r=>[r.name,executionText(r)]);
  for (const day of [dAdd(shift,-1), shift, dAdd(shift,1)]) {
    for (const med of P().meds || []) {
      for (const t of plannedTimes(med,day)) {
        const stamp = scheduledAt(day,t);
        if (balanceDay(stamp.slice(0,10),stamp.slice(11)) !== shift) continue;
        const recorded = marSt(med,t,P().days[day] || {});
        if (recorded && (recorded.shiftDay || day) === shift) continue;
        const plan = orderAt(med,stamp);
        const status = recorded ? MAR_STATUS[recorded.st] + ' в другую смену' : 'выполнение не отмечено';
        rows.push([plan.name, dShort(stamp.slice(0,10))+' '+stamp.slice(11)+' · '+doseText(plan.dose,plan.unit)+' · '+status]);
      }
    }
  }
  return rows.length ? sec('Назначено / фактически за смену', rows.map(([name,details])=>res(esc(name),esc(details))).join('')) : '';
}
function writeExecution(m,day,t,record) {
  const d = dayObj(P(),day);
  const records = ((d.mar ||= {})[m.id] ||= []);
  const index = records.findIndex(r=>r.t===t);
  const prev = records[index];
  const key = day + '@' + m.id + '@' + t;
  if (prev) {
    const bal = P().days[prev.shiftDay || day]?.bal;
    if (bal) bal.in = bal.in.filter(x=>x.mar !== key && !(x.mar === m.id+'@'+t && !prev.plan));
  }
  if (record) {
    if (index >= 0) records[index] = record;
    else records.push(record);
    if (record.plan.bal && record.vol > 0 && record.st !== 's') {
      dayObj(P(),record.shiftDay).bal.in.push({c:'drug',t:record.plan.name,ml:record.vol,mar:key});
    }
  } else if (index >= 0) records.splice(index,1);
  save();
}
function marDialog(m,day,t,prn = false) {
  const prev = marSt(m,t,P().days[day] || {});
  const plan = prev?.plan || orderAt(m,scheduledAt(day,t));
  const planned = scheduledAt(day,t);
  const actualDay = prev?.actualDay || (prev ? day : P().day === today() ? today() : planned.slice(0,10));
  const actualTime = prev?.at || (P().day === today() ? hhmm() : planned.slice(11));
  const value = v=>isN(v) ? String(v).replace('.',',') : '';
  const input = (id,label,type,v,extra='')=>`<label class="fld"><span class="fl">${label}</span><input id="${id}" type="${type}" value="${esc(v)}" ${extra}></label>`;
  const html = `<h3>${esc(plan.name)}</h3><p>${prn ? 'По требованию' : 'План '+dRu(planned.slice(0,10))+' '+planned.slice(11)} · ${esc(doseText(plan.dose,plan.unit))} · ${esc(MROUTE[plan.route] || '')}</p>
    ${prev && !prev.plan ? '<p>Старая отметка. При исправлении укажите подтверждённые фактические данные.</p>' : ''}
    <div class="grid"><label class="fld"><span>Выполнение</span><select id="marStatus">${Object.entries(MAR_STATUS).map(([k,v])=>`<option value="${k}" ${k===(prev?.st || 'g')?'selected':''}>${v}</option>`).join('')}</select></label>
    ${input('marDate','Фактическая дата','date',actualDay)}${input('marTime','Фактическое время','time',actualTime)}
    ${input('marDose','Фактическая доза, '+esc(plan.unit),'text',value(prev ? prev.dose : plan.dose),'inputmode="decimal"')}
    ${input('marVol','Фактический объём, мл','text',value(prev ? prev.vol : plan.vol),'inputmode="decimal"')}
    ${input('marNote','Причина пропуска / остановки или примечание','text',prev?.note || '')}</div>`;
  const buttons = [{t:'Назад',cls:'ghost'}];
  if (prev) buttons.push({t:'Снять отметку',cls:'ghost',f:()=>{writeExecution(m,day,t,null);render(true);}});
  buttons.push({t:'Сохранить',f:()=>{
    const fail = msg=>{ $('#dlg').hidden=false; toast(msg); };
    const number = id=>{
      const s=$(id).value.trim();
      return s==='' ? null : /^\d+(?:[.,]\d+)?$/.test(s) ? Number(s.replace(',','.')) : NaN;
    };
    const st=$('#marStatus').value, actualDay=$('#marDate').value, at=$('#marTime').value;
    const note=$('#marNote').value.trim(), dose=st==='s' ? null : number('#marDose'), vol=st==='s' ? null : number('#marVol');
    if (!actualDay || !at || actualDay+'T'+at > today()+'T'+hhmm()) return fail('Проверьте фактическую дату и время.');
    if (st!=='s' && (!isN(dose) || (vol!==null && !isN(vol)))) return fail('Укажите подтверждённую дозу и проверьте объём.');
    if ((st==='s' || st==='x') && !note) return fail('Укажите причину.');
    if (prn && !prev && marSt(m,at,P().days[actualDay] || {})) return fail('На это время уже есть запись. Откройте её для исправления.');
    const {name,unit,form,route,bal}=plan;
    const snapshot = prev?.plan || {name,unit,form,route,bal,dose:plan.dose,vol:plan.vol};
    const slot = prn && !prev ? at : t;
    writeExecution(m,prn && !prev ? actualDay : day,slot,{t:slot,st,actualDay,at,dose,vol,note,plan:snapshot,shiftDay:balanceDay(actualDay,at)});
    render(true);
  }});
  dlg(html,buttons);
}
A.marT = b=>{
  const m=(P().meds || []).find(x=>x.id===b.dataset.id);
  if (m) marDialog(m,b.dataset.day || P().day,b.dataset.t);
};
A.marPrn = b=>{
  const m=(P().meds || []).find(x=>x.id===b.dataset.id);
  if (m) marDialog(m,P().day,P().day===today()?hhmm():'12:00',true);
};

function mForm(m) {
  const editing = (P().meds || []).some(x => x.id === m.id);
  const sel2 = (id, obj, v) => `<select id="${id}">${Object.entries(obj).map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  return `<h3>${editing ? 'Изменить назначение' : 'Новое назначение'}</h3><div class="grid">
  <label class="fld w"><span class="fl">Препарат</span><span class="fi"><input type="text" id="md_n" list="md_dl2" value="${esc(m.name || '')}" placeholder="название" autocomplete="off"></span><datalist id="md_dl2">${[...new Set(mCatalogByName().map(x => x[0]))].map(x => `<option value="${esc(x)}">`).join('')}</datalist><small>Из списка подставляется пример. Сверьте показание, дозу, форму и путь введения.</small></label><div class="w" id="md_acInfo">${anticoagulantOrderNote(m.name,m.form,m.route)}</div>
  <label class="fld w"><span class="fl">Форма</span><span class="fi">${sel2('md_f', MFORM, m.form || 'tab')}</span></label>
  <label class="fld"><span class="fl">Доза</span><span class="fi"><input type="text" inputmode="decimal" id="md_d" value="${isN(m.dose) ? String(m.dose).replace('.', ',') : ''}"></span></label>
  <label class="fld"><span class="fl">Единицы</span><span class="fi">${sel2('md_u', Object.fromEntries(MUNIT.map(u => [u, u])), m.unit || 'мг')}</span></label>
  <label class="fld w"><span class="fl">Путь введения</span><span class="fi">${sel2('md_r', MROUTE, m.route || 'po')}</span></label>
  <label class="fld w"><span class="fl">Кратность</span><span class="fi">${sel2('md_fr', Object.fromEntries(MFREQ), m.freq || '1')}</span></label>
  <label class="fld w"><span class="fl">Время введения</span><span class="fi"><input type="text" id="md_t" value="${esc((m.times || mTimes(m.freq || '1')).join(', '))}" placeholder="08:00, 20:00"></span><small>можно поправить под ваш лист назначений</small></label>
  <label class="fld"><span class="fl">Начало</span><span class="fi"><input type="date" id="md_s" value="${m.start || P().day}"></span></label>
  <label class="fld"><span class="fl">Курс, сут</span><span class="fi"><input type="text" inputmode="numeric" id="md_k" value="${m.days || ''}" placeholder="без срока"></span></label>
  <label class="fld"><span class="fl">Объём разведения</span><span class="fi"><input type="text" inputmode="decimal" id="md_v" value="${isN(m.vol) ? m.vol : ''}" placeholder="для капельных"><em>мл</em></span></label>
  <label class="fld w"><span class="fl">Группа</span><span class="fi">${sel2('md_c', MCAT, m.cat || 'other')}</span></label>
  <label class="fld w"><span class="fl">Примечание</span><span class="fi"><input type="text" id="md_no" value="${esc(m.note || '')}" placeholder="например, на 100 мл NaCl 0,9% за 30 мин"></span></label></div>
  ${editing ? `<label class="fld"><span>Изменения действуют с</span><input type="datetime-local" id="md_from" value="${P().day}T${P().day === today() ? hhmm() : '00:00'}"></label>` : ''}
  <label class="tog"><input type="checkbox" id="md_b" ${m.bal !== false ? 'checked' : ''}><span class="tg"></span><span class="tl"><span>Объём разведения — в гидробаланс при отметке «введено»</span></span></label>`;
}
function mSaveForm(m) {
  const name = $('#md_n').value.trim(); const dose = parse($('#md_d').value); if (!name || !isN(dose)) { toast('Укажите препарат и дозу'); return false; }
  const freq = $('#md_fr').value;
  const raw = $('#md_t').value.trim();
  let times = freq === 'prn' ? [] : raw ? raw.split(/[,;\s]+/).filter(Boolean).map(t => t.padStart(5, '0')) : mTimes(freq);
  if (times.some(t => !/^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$/.test(t)) || (freq === 'once' && times.length !== 1)) {
    toast('Проверьте время. Для однократного назначения нужно одно введение.');
    return false;
  }
  times = [...new Set(times)].sort();
  if (times.includes('00:00') && times.includes('24:00') && freq !== 'once') {
    toast('Выберите один вариант полуночи: 00:00 или 24:00'); return false;
  }
  const effective = $('#md_from')?.value;
  if ($('#md_from') && (!effective || (m.history?.length && effective < m.history.at(-1).until))) {
    toast('Укажите момент изменения после предыдущей редакции'); return false;
  }
  if (effective) {
    const { history = [], ...previous } = m;
    m.history = [...history, { until: effective, order: previous }];
  }
  Object.assign(m, { name, form: $('#md_f').value, dose, unit: $('#md_u').value, route: $('#md_r').value, freq, times, start: $('#md_s').value || P().day, days: parse($('#md_k').value) || null, vol: parse($('#md_v').value), cat: $('#md_c').value, note: $('#md_no').value.trim(), bal: $('#md_b').checked });
  // запомнить как «свой» препарат
  const my = (S.set.myMeds ||= []); if (!MCAT_DB.some(x => x[0] === m.name && x[1] === m.form && x[2] === m.dose)) { const i = my.findIndex(x => x.name === m.name && x.form === m.form); const rec = { name: m.name, form: m.form, dose: m.dose, unit: m.unit, route: m.route, freq: m.freq, cat: m.cat }; if (i >= 0) my[i] = rec; else my.unshift(rec); S.set.myMeds = my.slice(0, 60); }
  return true;
}
function medicationDoseWarnings(m) {
  const out = [], count = m.freq === 'prn' ? null : plannedTimes(m,P().day).length;
  const unitFactor = m.unit === 'мг' ? 1 : m.unit === 'г' ? 1000 : null;
  if (!/парацетамол|перфалган/i.test(m.name) || unitFactor === null || !isN(m.dose)) return out;
  const amount = m.dose * unitFactor, weight = P().weight;
  if (m.form === 'inf' && weight > 0 && weight <= 10) {
    out.push('Парацетамол: масса ≤ 10 кг выходит за область взрослых пациентов приложения. Дозирование нужно проверить отдельно, взрослый шаблон не применим.');
    return out;
  }
  if (m.form === 'inf') {
    if (!(weight > 0)) out.push('Парацетамол: для проверки инфузионной дозы нужна масса тела.');
    else if (weight <= 50 && amount > 15*weight) out.push('Парацетамол: разовая инфузионная доза превышает 15 мг/кг при массе ≤ 50 кг. Сверьте инструкцию.');
    else if (weight > 50 && amount > 1000) out.push('Парацетамол: разовая инфузионная доза превышает 1 г.');
  }
  if (count === null) out.push('Парацетамол по требованию: суточный предел проверяйте по фактическим введениям и всем содержащим его препаратам.');
  const active = medsActive().filter(x=>/парацетамол|перфалган/i.test(x.name));
  if (active.length > 1) out.push('Несколько назначений парацетамола: суммируйте дозу по всем путям введения. Отдельная карточка не проверяет общий предел автоматически.');
  if (m.form === 'inf' && count !== null && weight > 0) {
    const risk = fl('liver') || fl('aliver') || fl('alcohol') || fl('cachexia');
    const limit = weight > 50 ? (risk ? 3000 : 4000) : Math.min(weight*60,weight>33?3000:2000);
    if (amount*count > limit) out.push('Парацетамол: запланированная доза этого назначения '+fmt(amount*count)+' мг/сут превышает '+fmt(limit)+' мг/сут по выбранной инфузионной инструкции. Проверьте все назначения и факторы гепатотоксичности.');
  }
  return out;
}
function anticoagulantOrderNote(name,form,route) {
  const match = Object.keys(MEDICATION_GUIDE).find(key=>key.toLowerCase() === (name || '').trim().toLowerCase());
  let guide = MEDICATION_FORM_GUIDE[match+':'+form] || MEDICATION_GUIDE[match];
  if (!guide && typeof abxMatch === 'function') {
    const x = abxMatch(name), label = x && ABX_LABELS[x.k];
    if (label) guide = {note:'Антимикробная схема зависит от показания, функции почек, ЗПТ и лекарственной формы. Пример каталога не является индивидуальным подбором. Различайте инструкцию и схемы МР по полирезистентным инфекциям.',url:label[1]};
  }
  let html = guide ? '<p class="call info">'+esc(guide.note)+' <a href="'+esc(guide.url)+'" target="_blank" rel="noopener noreferrer">Источник для выбранной формы</a></p>' : '';
  if (route === 'tube') html += call('Для зонда отдельно подтвердите совместимость лекарственной формы, возможность измельчения и метод введения. Путь «в зонд» не устанавливается по одному названию препарата.','warn');
  if (form === 'tab_mr' && route === 'tube') html += call('Пролонгированная/кишечнорастворимая форма: не измельчайте автоматически. Нужна проверенная альтернативная форма или разрешённая инструкция приготовления.','bad');
  return html;
}
function mFill(x) { if (!x) return; const note = $('#md_acInfo'); if (note) note.innerHTML = anticoagulantOrderNote(x[0],x[1],x[4]); $('#md_f').value = x[1]; $('#md_d').value = String(x[2]).replace('.', ','); $('#md_u').value = x[3]; $('#md_r').value = x[4]; $('#md_fr').value = x[5]; $('#md_t').value = mTimes(x[5]).join(', '); $('#md_c').value = x[6] || 'other'; }
function mDialog(m, isNew) {
  dlg(mForm(m), [{ t: 'Отмена', cls: 'ghost' }, { t: 'Сохранить', f: () => { if (!mSaveForm(m)) { setTimeout(() => mDialog(m, isNew), 0); return; } if (isNew) (P().meds ||= []).push(m); save(); render(true); toast(isNew ? 'Назначение добавлено' : 'Сохранено'); } }]);
}
A.mdAdd = () => mDialog({ id: uid() }, true);
A.mdEd = b => mDialog((P().meds || []).find(z => z.id === b.dataset.id), false);
A.mdStop = b => { const m = P().meds.find(z => z.id === b.dataset.id); dlg(`<p>Отменить <b>${esc(m.name)}</b>? Последний день введения:</p><label class="fld"><span class="fi"><input type="date" id="ms_d" value="${P().day}"></span></label>`, [{ t: 'Нет', cls: 'ghost' }, { t: 'Отменить', cls: 'danger', f: () => { m.stop = $('#ms_d').value || P().day; save(); render(true); } }]); };
A.mdDel = b => {
  const id = b.dataset.id;
  if (Object.values(P().days).some(d => marOf(id,d).length)) return toast('В карте есть отметки выполнения. Используйте отмену назначения.');
  dlg('<p>Удалить назначение без отметок?</p>', [{t:'Назад'}, {t:'Удалить',cls:'danger',f:()=>{ P().meds = P().meds.filter(m=>m.id !== id); save(); render(true); }}]);
};
document.addEventListener('change', e => {
  const el = e.target;
  if (['md_n','md_f','md_r'].includes(el.id)) {
    const note = $('#md_acInfo');
    if (note) note.innerHTML = anticoagulantOrderNote($('#md_n').value,$('#md_f').value,$('#md_r').value);
  }
  if (el.id === 'md_n') { const x = mCatalog().find(z => z[0].toLowerCase() === el.value.trim().toLowerCase()); mFill(x); }
  if (el.id === 'md_fr') $('#md_t').value = mTimes(el.value).join(', ');
  if (el.id === 'md_q' && el.value.includes(' — ')) {
    const x = mCatalog().find(z => el.value === z[0] + ' — ' + MFORM[z[1]] + ', ' + fmt(z[2], z[2] < 1 ? 2 : 1).replace(/,0$/, '') + ' ' + z[3] + ' ' + MROUTE[z[4]]); el.value = '';
    if (x) { const m = { id: uid(), name: x[0], form: x[1], dose: x[2], unit: x[3], route: x[4], freq: x[5], times: mTimes(x[5]), start: P().day, cat: x[6] || 'other', bal: true }; mDialog(m, true); }
  }
});
// связь с профилактикой: ВТЭО и стресс-язвы видят назначенные препараты
for (const [id, cat, t] of [['vte', 'ac', 'антикоагулянт'], ['sup', 'ppi', 'препарат для профилактики язв']]) {
  const o = MI[id] && MI[id].out; if (!o) continue;
  MI[id].out = function () { const a = medsActive(cat); return (a.length ? call(`Назначено (лист назначений): ${a.map(m => `<b>${esc(m.name)}</b> ${esc(mStr(m))}`).join('; ')}`, 'info') : call(`В листе назначений нет: ${t}. <a href="#meds">Добавить</a>`, 'info')) + o.call(this); };
}
// в карту и Excel
const _cardData = cardData;
cardData = function () {
  const r = _cardData(); const a = medsActive();
  if (a.length) r.push({t:'Назначения', rows:a.map(m=>[m.name,mStr(m)])});
  const rows = executionRows(P().day);
  if (rows.length) r.push({t:'Лист выполнения за смену', rows:rows.map(x=>[x.name, executionText(x)])});
  return r;
};
function extraSheets() {
  const rows = [{c:['Дата листа','Плановое время','Препарат','Форма','Назначено','Единицы','Путь','Статус','Фактическая доза','Объём, мл','Фактическая дата','Время','Причина / примечание'],s:1}];
  for (const day of Object.keys(P().days).sort()) {
    for (const m of P().meds || []) {
      const records = marOf(m.id,P().days[day]);
      const times = new Set([...plannedTimes(m,day), ...records.map(r=>r.t)]);
      for (const t of [...times].sort()) {
        const r = records.find(x=>x.t===t);
        const plan = r?.plan || orderAt(m,scheduledAt(day,t));
        const legacy = r && !r.plan;
        rows.push([dRu(day),t,plan.name,legacy ? '' : MFORM[plan.form],legacy ? '' : plan.dose,legacy ? '' : plan.unit,legacy ? '' : MROUTE[plan.route],
          r ? MAR_STATUS[r.st] : 'По плану',legacy ? 'Неизвестно (старая отметка)' : r?.dose,r?.vol,dRu(r?.actualDay || (r ? day : '')),r?.at,r?.note]);
      }
    }
  }
  return [['Назначения',rows,[14,15,28,20,12,10,18,24,22,14,16,10,30]]];
}
