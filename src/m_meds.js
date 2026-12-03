/* Лист назначений: таблетки, ампулы, ингаляции и др. — график приёма и отметки «введено» */

const MFORM = { tab: 'таблетка', tab_mr: 'таблетка пролонг. / кишечнораств.', caps: 'капсула', sol_po: 'раствор / сироп внутрь', powder: 'порошок / саше', amp: 'ампула (р-р для инъекций)', vial: 'флакон (лиофилизат)', inf: 'раствор для инфузий', inh: 'ингаляция / небулайзер', supp: 'суппозиторий', patch: 'пластырь', drops: 'капли', oint: 'мазь / гель / крем', spray: 'спрей' };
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
  ['Метоклопрамид', 'amp', 10, 'мг', 'iv_b', '3', 'other'], ['Ондансетрон', 'amp', 4, 'мг', 'iv_b', 'prn', 'other'], ['Лактулоза', 'sol_po', 15, 'мл', 'tube', '2', 'other'], ['Сеннозиды', 'tab', 2, 'таб.', 'tube', '1', 'other'],
  ['Фуросемид', 'amp', 20, 'мг', 'iv_b', '2', 'other'], ['Спиронолактон', 'tab', 25, 'мг', 'tube', '1', 'other'], ['Калия хлорид', 'tab_mr', 1, 'таб.', 'po', '2', 'other'], ['Калия и магния аспарагинат', 'tab', 1, 'таб.', 'tube', '3', 'other'], ['Магния сульфат 25%', 'amp', 10, 'мл', 'iv_d', '1', 'other'],
  ['Амиодарон', 'tab', 200, 'мг', 'tube', '1', 'other'], ['Бисопролол', 'tab', 2.5, 'мг', 'tube', '1', 'other'], ['Метопролол', 'tab', 25, 'мг', 'tube', '2', 'other'], ['Амлодипин', 'tab', 5, 'мг', 'tube', '1', 'other'], ['Каптоприл', 'tab', 25, 'мг', 'sl', 'prn', 'other'], ['Ацетилсалициловая кислота', 'tab_mr', 100, 'мг', 'po', '1', 'other'], ['Клопидогрел', 'tab', 75, 'мг', 'tube', '1', 'other'], ['Аторвастатин', 'tab', 40, 'мг', 'tube', '1', 'other'],
  ['Нимодипин', 'tab', 60, 'мг', 'tube', '6', 'other'], ['Леветирацетам', 'tab', 500, 'мг', 'tube', '2', 'other'], ['Вальпроевая кислота', 'tab_mr', 300, 'мг', 'po', '2', 'other'], ['Галоперидол', 'amp', 2.5, 'мг', 'iv_b', 'prn', 'other'], ['Кветиапин', 'tab', 25, 'мг', 'tube', '2', 'other'],
  ['Гидрокортизон', 'vial', 50, 'мг', 'iv_b', '4', 'other'], ['Дексаметазон', 'amp', 8, 'мг', 'iv_b', '1', 'other'], ['Инсулин гларгин', 'amp', 10, 'ЕД', 'sc', '1', 'other'], ['Метформин', 'tab', 500, 'мг', 'po', '2', 'other'], ['Тиамин', 'amp', 100, 'мг', 'im', '1', 'other'],
  ['Ацетилцистеин', 'amp', 300, 'мг', 'iv_b', '2', 'other'], ['Амброксол', 'inh', 2, 'мл', 'inh', '3', 'other'], ['Сальбутамол', 'inh', 2.5, 'мг', 'inh', '4', 'other'], ['Ипратропия бромид + фенотерол', 'inh', 20, 'кап.', 'inh', '3', 'other'], ['Будесонид', 'inh', 0.5, 'мг', 'inh', '2', 'other'], ['Хлоргексидин 0,05%', 'sol_po', 15, 'мл', 'top', '3', 'other'],
];
// предупреждения по функции почек (по инструкциям к препаратам — не КР)
const MRENAL = [[/эноксапарин/i, 30, 'КК < 30 мл/мин: профилактика — 20 мг 1 раз в сутки, лечение — 1 мг/кг 1 раз в сутки (инструкция)'], [/метформин/i, 30, 'СКФ < 30 — противопоказан; при ОПП, шоке, контрасте — отменить'], [/дабигатран/i, 30, 'КК < 30 — противопоказан'], [/ривароксабан|апиксабан/i, 15, 'КК < 15 — не применять'], [/кеторолак|диклофенак|ибупрофен|кетопрофен/i, 60, 'НПВС при ОПП / сниженной функции почек — избегать'], [/ванкомицин|амикацин|гентамицин/i, 50, 'нефротоксичен — доза и интервал по КК / концентрации'], [/спиронолактон/i, 30, 'КК < 30 — риск гиперкалиемии']];
const mTimes = f => ({ 1: ['08:00'], 2: ['08:00', '20:00'], 3: ['06:00', '14:00', '22:00'], 4: ['06:00', '12:00', '18:00', '24:00'], 6: ['02:00', '06:00', '10:00', '14:00', '18:00', '22:00'], po3: ['08:00', '14:00', '20:00'], once: [hhmm()], prn: [] }[f] || []);
const mStr = m => `${fmt(m.dose, m.dose < 1 ? 2 : 1).replace(/,0$/, '')} ${m.unit} ${MROUTE[m.route] || ''}${m.freq === 'prn' ? ' по требованию' : m.freq === 'once' ? ' однократно' : ' ' + (m.times || []).join(', ')}`;
function mActive(m, day = P().day) { if (m.start && day < m.start) return false; if (m.stop && day > m.stop) return false; if (m.days && m.start && dDiff(m.start, day) >= m.days) return false; return true; }
const mDay = (m, day = P().day) => m.start ? dDiff(m.start, day) + 1 : null;
function medsActive(cat, day) { return (P().meds || []).filter(m => mActive(m, day) && (!cat || m.cat === cat)); }
const marOf = (id, d = D()) => ((d.mar ||= {})[id] ||= []);
function marSt(m, t, d = D()) { const x = marOf(m.id, d).find(z => z.t === t); return x ? x : null; }

reg({
  id: 'meds', g: 'Катетеры и карта', t: 'Назначения: препараты', s: 'таблетки, инъекции, ингаляции; график и отметки «введено»',
  sum() { const a = medsActive(); if (!a.length) return ''; const due = mDue(); return `${a.length} назнач.${due.over ? ` · просрочено ${due.over}` : due.now ? ` · сейчас ${due.now}` : ''}`; },
  view() {
    const a = medsActive(); const all = P().meds || [];
    let h = '';
    if (P().day === today()) { const due = mDue(true); if (due.list.length) h += sec('Сейчас и просрочено', due.list.map(([m, t, late]) => `<div class="mrow due${late ? ' late' : ''}"><div><b>${esc(m.name)}</b><small>${esc(mStr(m).replace(/ (\d\d:\d\d, )*\d\d:\d\d$/, ''))} · ${t}${late ? ' — просрочено' : ''}</small></div><button type="button" class="btn sm" data-a="marGive" data-id="${m.id}" data-t="${t}">✓ Введено</button><button type="button" class="btn sm ghost" data-a="marSkip" data-id="${m.id}" data-t="${t}">Пропуск</button></div>`).join('')); }
    h += `<div class="row wrap"><button type="button" class="btn" data-a="mdAdd">+ Назначение</button><input type="search" id="md_q" placeholder="Найти препарат…" autocomplete="off" list="md_dl" aria-label="Быстрое добавление препарата"><datalist id="md_dl">${mCatalog().map(x => `<option value="${esc(x[0] + ' — ' + MFORM[x[1]] + ', ' + fmt(x[2], x[2] < 1 ? 2 : 1).replace(/,0$/, '') + ' ' + x[3] + ' ' + MROUTE[x[4]])}">`).join('')}</datalist></div>`;
    h += mGrid(a);
    if (a.length) h += sec('Активные назначения', a.map(mRow).join(''));
    const old = all.filter(m => !mActive(m));
    if (old.length) h += det(`Отменённые и завершённые · ${old.length}`, old.map(mRow).join(''));
    return h + `<div id="out"></div>`;
  },
  out() {
    const a = medsActive(); if (!a.length) return call('Назначений нет. Добавьте препарат — выберите из списка частых или введите свой (он запомнится).', 'info');
    const w = []; const cc = crcl(); const eg = typeof C.ckdepi09 === 'function' ? C.ckdepi09(P().age, n('cr'), P().sex) : null;
    for (const m of a) {
      for (const [re, thr, txt] of MRENAL) if (re.test(m.name)) { const v = /СКФ/.test(txt) ? eg : cc; if (isN(v) && v < thr) w.push(`<b>${esc(m.name)}</b>: ${/СКФ/.test(txt) ? 'СКФ' : 'КК'} ${fmt(v)} — ${txt}`); }
      if (m.form === 'tab_mr' && (m.route === 'tube')) w.push(`<b>${esc(m.name)}</b>: пролонгированные и кишечнорастворимые формы нельзя измельчать для введения в зонд — замените форму.`);
      if (m.cat === 'abx' && mDay(m) >= 7) w.push(`<b>${esc(m.name)}</b>: ${mDay(m)}-е сутки — оцените длительность курса и деэскалацию.`);
      if (m.days && m.start && dDiff(m.start, P().day) + 1 === m.days) w.push(`<b>${esc(m.name)}</b>: последний день курса (${m.days} сут).`);
    }
    const ac = a.filter(m => m.cat === 'ac'); if (ac.length > 1) w.push(`Назначено ${ac.length} антикоагулянта: ${ac.map(m => esc(m.name)).join(', ')} — проверьте дублирование.`);
    const pp = a.filter(m => m.cat === 'ppi'); if (pp.length > 1) w.push(`Назначено ${pp.length} препарата для профилактики язв — дублирование?`);
    let h = w.length ? call(`${nokr()}${w.join('<br>')}`, 'warn') : '';
    const ab = a.filter(m => m.cat === 'abx'); if (ab.length) h += `<div class="rs">${ab.map(m => res(esc(m.name), mDay(m) ? `${mDay(m)}-е` : '—', 'сутки', mStr(m) + (m.days ? ` · курс ${m.days} сут` : ''))).join('')}</div>`;
    const bl = (D().bal.in || []).filter(x => x.mar).reduce((s, x) => s + (x.ml || 0), 0); if (bl) h += `<p class="mini">В баланс автоматически добавлено ${fmt(bl)} мл с отмеченными капельными введениями.</p>`;
    return h + basis([[false, 'Типовые дозы в списке частых препаратов, предупреждения по функции почек и формам для зонда', 'инструкции к препаратам; проверяйте назначение по инструкции и протоколу отделения']]);
  }
});
function mCatalog() { const my = (S.set.myMeds || []).map(x => [x.name, x.form, x.dose, x.unit, x.route, x.freq, x.cat]); const seen = new Set(); return [...my, ...MCAT_DB].filter(x => { const k = x.slice(0, 5).join('|'); if (seen.has(k)) return false; seen.add(k); return true; }); }
function mRow(m) {
  const act = mActive(m); const dn = mDay(m);
  return `<div class="mrow${act ? '' : ' off'}"><div><b>${esc(m.name)}</b> <span class="mini">${MFORM[m.form] || ''}</span><small>${esc(mStr(m))}${dn && act ? ` · ${dn}-е сутки` : ''}${m.days ? ` · курс ${m.days} сут` : ''}${m.stop ? ` · отменён ${dShort(m.stop)}` : ''}${m.note ? ' · ' + esc(m.note) : ''}</small></div><button type="button" class="btn sm ghost" data-a="mdEd" data-id="${m.id}">Изменить</button>${act ? `<button type="button" class="btn sm ghost" data-a="mdStop" data-id="${m.id}">Отменить</button>` : `<button type="button" class="x" data-a="mdDel" data-id="${m.id}" aria-label="Удалить">×</button>`}</div>`;
}
function mGrid(a) {
  const sch = a.filter(m => m.freq !== 'prn'); const prn = a.filter(m => m.freq === 'prn');
  if (!a.length) return '';
  const cell = (m, t) => { const x = marSt(m, t); const c = x ? (x.st === 'g' ? 'g' : 's') : ''; return `<button type="button" class="mc ${c}" data-a="marT" data-id="${m.id}" data-t="${t}" title="${x && x.at ? 'отмечено в ' + x.at : ''}">${t.slice(0, 5)}${x ? (x.st === 'g' ? ' ✓' : ' ✗') : ''}</button>`; };
  let h = sch.map(m => `<div class="mg"><span><b>${esc(m.name)}</b><small>${fmt(m.dose, m.dose < 1 ? 2 : 1).replace(/,0$/, '')} ${m.unit} ${MROUTE[m.route] || ''}</small></span><span class="mcs2">${(m.times || []).map(t => cell(m, t)).join('')}</span></div>`).join('');
  h += prn.map(m => { const g = marOf(m.id).filter(x => x.st === 'g'); return `<div class="mg"><span><b>${esc(m.name)}</b><small>по требованию · ${fmt(m.dose, 1).replace(/,0$/, '')} ${m.unit} ${MROUTE[m.route] || ''}</small></span><span class="mcs2">${g.map(x => `<button type="button" class="mc g" data-a="marT" data-id="${m.id}" data-t="${x.t}">${x.t} ✓</button>`).join('')}<button type="button" class="mc add" data-a="marPrn" data-id="${m.id}">+ ввести</button></span></div>`; }).join('');
  return sec(`Лист введения за ${dShort(P().day)}`, h + '<p class="mini">Нажатие: ✓ введено → ✗ пропуск → снять отметку. Капельные введения с объёмом сами попадают в гидробаланс («Препараты в разведении»).</p>');
}
// что пора ввести: в пределах 30 мин вперёд и просроченное (> 60 мин)
function mDue(list) {
  const now = hhmm(); const toM = t => { const [a, b] = t.split(':').map(Number); return a * 60 + b; }; const nm = toM(now); const out = [];
  if (P().day !== today()) return { now: 0, over: 0, list: [] };
  for (const m of medsActive()) for (const t of m.times || []) { if (m.freq === 'prn' || marSt(m, t)) continue; const tm = toM(t) % 1440 || (t === '24:00' ? 1440 : 0); if (tm <= nm + 30) out.push([m, t, nm - tm > 60]); }
  return { now: out.filter(x => !x[2]).length, over: out.filter(x => x[2]).length, list: list ? out.sort((a, b) => a[1] < b[1] ? -1 : 1) : [] };
}
function marBal(m, t, on2) {
  const d = D(); const key = m.id + '@' + t; const i = d.bal.in.findIndex(x => x.mar === key);
  if (on2 && m.bal && isN(m.vol) && m.vol > 0 && i < 0) d.bal.in.push({ c: 'drug', t: m.name, ml: m.vol, mar: key });
  if (!on2 && i >= 0) d.bal.in.splice(i, 1);
}
function marSet(id, t, st) {
  const m = (P().meds || []).find(z => z.id === id); if (!m) return; const L = marOf(id); const i = L.findIndex(z => z.t === t);
  if (st === null) { if (i >= 0) L.splice(i, 1); marBal(m, t, false); }
  else { const rec = { t, st, at: P().day === today() ? hhmm() : '' }; if (i >= 0) L[i] = rec; else L.push(rec); marBal(m, t, st === 'g'); }
  save(); render(true);
}
A.marT = b => { const m = (P().meds || []).find(z => z.id === b.dataset.id); const x = marSt(m, b.dataset.t); marSet(b.dataset.id, b.dataset.t, !x ? 'g' : x.st === 'g' && m.freq !== 'prn' ? 's' : null); };
A.marGive = b => { marSet(b.dataset.id, b.dataset.t, 'g'); toast('Отмечено: введено'); };
A.marSkip = b => marSet(b.dataset.id, b.dataset.t, 's');
A.marPrn = b => dlg(`<h3>Введение по требованию</h3><label class="fld"><span class="fl">Время</span><span class="fi"><input type="time" id="mp_t" value="${P().day === today() ? hhmm() : '12:00'}"></span></label>`, [{ t: 'Отмена', cls: 'ghost' }, { t: 'Отметить', f: () => marSet(b.dataset.id, $('#mp_t').value || hhmm(), 'g') }]);
function mForm(m) {
  const sel2 = (id, obj, v) => `<select id="${id}">${Object.entries(obj).map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  return `<h3>${m.id ? 'Изменить назначение' : 'Новое назначение'}</h3><div class="grid">
  <label class="fld w"><span class="fl">Препарат</span><span class="fi"><input type="text" id="md_n" list="md_dl2" value="${esc(m.name || '')}" placeholder="название" autocomplete="off"></span><datalist id="md_dl2">${[...new Set(mCatalog().map(x => x[0]))].map(x => `<option value="${esc(x)}">`).join('')}</datalist><small>из списка — форма, доза и путь подставятся</small></label>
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
  <label class="tog"><input type="checkbox" id="md_b" ${m.bal !== false ? 'checked' : ''}><span class="tg"></span><span class="tl"><span>Объём разведения — в гидробаланс при отметке «введено»</span></span></label>`;
}
function mSaveForm(m) {
  const name = $('#md_n').value.trim(); const dose = parse($('#md_d').value); if (!name || !isN(dose)) { toast('Укажите препарат и дозу'); return false; }
  const freq = $('#md_fr').value; let times = $('#md_t').value.split(/[,;\s]+/).map(x => x.trim()).filter(x => /^\d{1,2}:\d\d$/.test(x)).map(x => x.padStart(5, '0'));
  if (freq === 'prn') times = []; else if (!times.length) times = mTimes(freq);
  Object.assign(m, { name, form: $('#md_f').value, dose, unit: $('#md_u').value, route: $('#md_r').value, freq, times, start: $('#md_s').value || P().day, days: parse($('#md_k').value) || null, vol: parse($('#md_v').value), cat: $('#md_c').value, note: $('#md_no').value.trim(), bal: $('#md_b').checked });
  // запомнить как «свой» препарат
  const my = (S.set.myMeds ||= []); if (!MCAT_DB.some(x => x[0] === m.name && x[1] === m.form && x[2] === m.dose)) { const i = my.findIndex(x => x.name === m.name && x.form === m.form); const rec = { name: m.name, form: m.form, dose: m.dose, unit: m.unit, route: m.route, freq: m.freq, cat: m.cat }; if (i >= 0) my[i] = rec; else my.unshift(rec); S.set.myMeds = my.slice(0, 60); }
  return true;
}
function mFill(x) { if (!x) return; $('#md_f').value = x[1]; $('#md_d').value = String(x[2]).replace('.', ','); $('#md_u').value = x[3]; $('#md_r').value = x[4]; $('#md_fr').value = x[5]; $('#md_t').value = mTimes(x[5]).join(', '); $('#md_c').value = x[6] || 'other'; }
function mDialog(m, isNew) {
  dlg(mForm(m), [{ t: 'Отмена', cls: 'ghost' }, { t: 'Сохранить', f: () => { if (!mSaveForm(m)) { setTimeout(() => mDialog(m, isNew), 0); return; } if (isNew) (P().meds ||= []).push(m); save(); render(true); toast(isNew ? 'Назначение добавлено' : 'Сохранено'); } }]);
}
A.mdAdd = () => mDialog({ id: uid() }, true);
A.mdEd = b => mDialog((P().meds || []).find(z => z.id === b.dataset.id), false);
A.mdStop = b => { const m = P().meds.find(z => z.id === b.dataset.id); dlg(`<p>Отменить <b>${esc(m.name)}</b>? Последний день введения:</p><label class="fld"><span class="fi"><input type="date" id="ms_d" value="${P().day}"></span></label>`, [{ t: 'Нет', cls: 'ghost' }, { t: 'Отменить', cls: 'danger', f: () => { m.stop = $('#ms_d').value || P().day; save(); render(true); } }]); };
A.mdDel = b => dlg('<p>Удалить назначение из списка совсем? Отметки введения тоже пропадут из карты.</p>', [{ t: 'Нет', cls: 'ghost' }, { t: 'Удалить', cls: 'danger', f: () => { const i = P().meds.findIndex(z => z.id === b.dataset.id); if (i >= 0) P().meds.splice(i, 1); save(); render(true); } }]);
document.addEventListener('change', e => {
  const el = e.target;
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
  if (a.length) r.push({ t: 'Назначения', rows: a.map(m => { const L = marOf(m.id).filter(x => x.st === 'g').map(x => x.t); return [m.name, mStr(m) + (mDay(m) ? `, ${mDay(m)}-е сут` : '') + (L.length ? ` · введено: ${L.join(', ')}` : '')]; }) });
  return r;
};
function extraSheets() {
  const p = P(); const days = Object.keys(p.days).sort();
  const s = [{ c: ['Дата', 'Препарат', 'Форма', 'Доза', 'Ед.', 'Путь', 'Время по графику', 'Отметка', 'Отмечено в', 'Сутки курса'], s: 1 }];
  for (const dd of days) for (const m of (p.meds || []).filter(z => mActive(z, dd))) { const ts = m.freq === 'prn' ? (p.days[dd].mar && p.days[dd].mar[m.id] || []).map(x => x.t) : m.times || []; for (const t of ts.length ? ts : ['']) { const x = ((p.days[dd].mar || {})[m.id] || []).find(z => z.t === t); s.push([dRu(dd), m.name, MFORM[m.form] || '', m.dose, m.unit, MROUTE[m.route] || '', t, x ? (x.st === 'g' ? 'введено' : 'пропуск') : '', x ? x.at || '' : '', mDay(m, dd) || '']); } }
  return [['Назначения', s, [12, 28, 22, 8, 7, 14, 10, 10, 10, 8]]];
}
