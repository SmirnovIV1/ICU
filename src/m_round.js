/* Ежедневный обход: чек-лист ABCDEF + профилактика, катетеры, питание, пролежни (Ватерлоу) */

const BPS = [
  ['Выражение лица', [[1, 'расслаблено'], [2, 'частично напряжено (нахмурены брови)'], [3, 'полностью напряжено (зажмурены глаза)'], [4, 'гримаса']]],
  ['Верхние конечности', [[1, 'нет движений'], [2, 'частично согнуты'], [3, 'полностью согнуты, пальцы сжаты'], [4, 'постоянно приведены']]],
  ['Синхронность с ИВЛ', [[1, 'переносит'], [2, 'кашляет, но большую часть времени переносит'], [3, 'борется с респиратором'], [4, 'вентиляция невозможна']]],
];
const BPS_NI = ['Вокализация', [[1, 'нет звуков боли'], [2, 'стоны редкие (≤ 3/мин) и короткие (≤ 3 с)'], [3, 'стоны частые (> 3/мин) или долгие (> 3 с)'], [4, 'вой, жалобы («ой», «больно»), задержка дыхания']]];
const CPOT = [
  ['Выражение лица', [[0, 'расслаблено, нейтрально'], [1, 'напряжено: нахмурены брови, сжаты веки'], [2, 'гримаса, веки плотно сжаты']]],
  ['Движения тела', [[0, 'нет движений или обычное положение'], [1, 'защитные: медленные, осторожные, касается больного места'], [2, 'беспокойство: тянет трубку, пытается сесть, не выполняет команды']]],
  ['Мышечное напряжение (пассивное сгибание рук)', [[0, 'нет сопротивления'], [1, 'напряжение, ригидность'], [2, 'сильное напряжение, не разогнуть']]],
  ['Синхронность с ИВЛ', [[0, 'переносит, тревоги не срабатывают'], [1, 'кашляет, тревоги срабатывают и прекращаются'], [2, 'борется с респиратором']]],
];
const CPOT_NI = ['Вокализация (без трубки)', [[0, 'говорит обычным тоном или молчит'], [1, 'вздыхает, стонет'], [2, 'кричит, рыдает']]];
const IMS = [[0, '0 — лежит, только пассивные упражнения'], [1, '1 — активные упражнения в постели / сидит в кровати'], [2, '2 — пассивно пересажен в кресло'], [3, '3 — сидит на краю кровати'], [4, '4 — стоит'], [5, '5 — пересаживается с кровати в кресло'], [6, '6 — шагает на месте'], [7, '7 — ходит с помощью 2 и более человек'], [8, '8 — ходит с помощью 1 человека'], [9, '9 — ходит сам с опорой'], [10, '10 — ходит сам']];

function isMV() {
  if ((P().lines || []).some(l => !l.out && (l.ty === 'ett' || l.ty === 'trach'))) return true;
  const m = get('v_mode') || sTry(() => { const L = vjSorted().filter(e => e.d === P().day); const l = L[L.length - 1]; return l && l.mode; }) || '';
  return !!m && !/НИВЛ|Высоко|кислород/i.test(m);
}
function camRes() {
  const r = parse(get('rass')); if (isN(r) && r <= -4) return 'coma';
  if (!on('cam1') && !isN(n('cam2'))) return null;
  const f1 = on('cam1'), f2 = isN(n('cam2')) ? n('cam2') > 2 : null, f3 = isN(r) ? r !== 0 : null, f4 = isN(n('cam4')) ? n('cam4') > 1 : null;
  if (f1 && f2 && (f3 || f4)) return 'pos'; if (!f1 || f2 === false) return 'neg'; return null;
}
function painRes() {
  const m = get('rd_pm') || (isMV() ? 'bps' : 'nrs');
  if (m === 'nrs') { const v = n('rd_nrs'); return isN(v) ? { m, v, max: 10, bad: v >= 4, t: `ЦРШ ${fmt(v)}/10` } : { m }; }
  const ks = m === 'bps' ? ['rd_b1', 'rd_b2', 'rd_b3'] : ['rd_c1', 'rd_c2', 'rd_c3', 'rd_c4'];
  const vs = ks.map(k => parse(get(k))); if (vs.some(v => !isN(v))) return { m };
  const s = vs.reduce((a, b) => a + b, 0);
  return m === 'bps' ? { m, v: s, max: 12, bad: s > 5, t: `BPS ${s}/12` } : { m, v: s, max: 8, bad: s > 2, t: `CPOT ${s}/8` };
}
function waterlow() {
  const p = P(); const b = bmiNow(); const it = [];
  const bld = isN(b) ? (b < 20 ? 3 : b < 25 ? 0 : b < 30 ? 1 : 2) : null; it.push(['Телосложение (ИМТ)', bld]);
  const skin = [['wl_s1', 1], ['wl_s2', 1], ['wl_s3', 1], ['wl_s4', 1], ['wl_s5', 2], ['wl_s6', 3]].reduce((a, [k, v]) => a + (on(k) ? v : 0), 0); it.push(['Кожа', skin]);
  const sx = p.sex === 'f' ? 2 : p.sex === 'm' ? 1 : null; it.push(['Пол', sx]);
  const ag = isN(p.age) ? (p.age < 14 ? 0 : p.age < 50 ? 1 : p.age < 65 ? 2 : p.age < 75 ? 3 : p.age <= 80 ? 4 : 5) : null; it.push(['Возраст', ag]);
  const v = k => isN(parse(get(k))) ? parse(get(k)) : null;
  it.push(['Недержание', v('wl_c')], ['Подвижность', v('wl_m')], ['Аппетит / питание', v('wl_a') ?? wlAppAuto()]);
  const tis = (on('wl_t1') ? 8 : 0) + (on('wl_t2') || fl('chf') ? 5 : 0) + (on('wl_t3') ? 5 : 0) + (on('wl_t4') ? 2 : 0) + (on('wl_t5') ? 1 : 0); it.push(['Нарушение питания тканей', tis]);
  it.push(['Неврологические нарушения', v('wl_n') ?? ((fl('dm1') || fl('dm2')) ? 4 : 0)]);
  it.push(['Операция / травма', (on('wl_o1') ? 5 : 0) + (on('wl_o2') ? 5 : 0)], ['Лекарства', on('wl_d') ? 4 : 0]);
  const miss = it.filter(([, x]) => !isN(x)).map(([t]) => t); const s = it.reduce((a, [, x]) => a + (x || 0), 0);
  return { s, miss, it, g: s >= 20 ? ['очень высокий', 'bad'] : s >= 15 ? ['высокий', 'bad'] : s >= 10 ? ['есть риск', 'warn'] : ['нет риска', 'ok'] };
}
function wlAppAuto() { const g = sTry(() => nutrGot()); if (!g) return null; const k = new Set(g.parts.filter(x => x.food).map(x => x.kind)); if (k.has('en')) return 2; if (k.has('pn') && !k.has('po')) return 3; if (k.has('po')) return 0; return null; }
const absDay = m => m.start ? dDiff(m.start, P().day) + 1 : null;

// список пунктов обхода: [группа, название, статус ok|warn|bad|todo|na, подробно, ссылка]
function roundItems() {
  const I = []; const add = (g, t, st, d, a, id, k) => I.push({ g, t, st, d, a, id, k });
  const mv = isMV(); const pr = painRes(); const r = parse(get('rass')); const deep = on('sd_deep');
  add('A', 'Боль оценена', isN(pr.v) ? (pr.bad ? 'bad' : 'ok') : 'todo', isN(pr.v) ? `${pr.t}${pr.bad ? ' — значимая боль: обезболить, затем переоценить' : ' — без значимой боли'}` : 'оцените по ЦРШ, BPS или CPOT', '');
  const sedOn = isN(n('sd_rate'));
  add('B', 'Седация: RASS', isN(r) ? ((deep || (r >= -2 && r <= 0)) ? 'ok' : 'warn') : 'todo', isN(r) ? `RASS ${r > 0 ? '+' + r : String(r).replace('-', '−')}; цель ${deep ? 'глубокая по показаниям' : '−2…0'}` : 'введите RASS', 'gcs');
  if (sedOn || mv) { const icp = n('icp'); const hi = isN(icp) && icp > 20; const no = hi || on('rd_satno'); add('B', 'Ежедневное прерывание седации', no ? 'na' : on('rd_sat') ? 'ok' : 'todo', hi ? `не проводится: ВЧД ${fmt(icp)} мм рт. ст. — внутричерепная гипертензия` : no ? 'не проводится (отмечено врачом)' : on('rd_sat') ? 'проведено' : 'отметьте, когда проведено', 'sed', null, no ? null : 'rd_sat'); }
  if (mv) { const wo = sTry(() => weaningOut(), ''); const ready = /можно тест спонтанного/.test(wo); const sbt = get('rd_sbt'); add('B', 'Тест спонтанного дыхания', sbt === 'ok' ? 'ok' : sbt === 'fail' ? 'warn' : sbt === 'no' ? 'na' : ready ? 'todo' : 'na', sbt === 'ok' ? 'пройден' : sbt === 'fail' ? 'не пройден — найти причину, повторить завтра' : sbt === 'no' ? 'не показан сегодня' : ready ? 'критерии готовности выполнены — проведите тест' : 'критерии готовности пока не выполнены', 'mv'); }
  const cam = camRes(); add('C', 'Делирий (CAM-ICU)', cam === 'pos' ? 'bad' : cam === 'neg' ? 'ok' : cam === 'coma' ? 'na' : 'todo', cam === 'pos' ? 'делирий есть: искать причину, дексмедетомидин при возбуждении' : cam === 'neg' ? 'делирия нет' : cam === 'coma' ? 'RASS −4/−5 — оценка невозможна' : 'оцените в «Других шкалах» — результат подтянется сюда', 'sc2');
  const ims = parse(get('rd_ims')); add('E', 'Мобилизация', isN(ims) ? (ims >= 1 ? 'ok' : 'warn') : 'todo', isN(ims) ? IMS[ims][1].replace(/^\d+ — /, 'IMS ' + ims + ': ') : 'отметьте уровень по шкале IMS', '');
  add('E', 'Сон', on('rd_sleep') ? 'ok' : 'todo', on('rd_sleep') ? 'ночной покой обеспечен' : 'приглушить свет и шум, без ночных процедур', '', null, 'rd_sleep');
  add('F', 'Родственники информированы', on('rd_fam') ? 'ok' : 'todo', on('rd_fam') ? 'да' : 'состояние, план, вопросы семьи', '', null, 'rd_fam');
  if (mv) add('B', 'Головной конец 30–45°', on('rd_hob') ? 'ok' : 'todo', on('rd_hob') ? 'да' : 'профилактика ИВЛ-ассоциированной пневмонии', '', null, 'rd_hob');
  const ac = sTry(() => medsActive('ac'), []); add('П', 'Профилактика ВТЭО', ac.length ? 'ok' : on('rd_vtem') ? 'ok' : on('rd_vteno') ? 'na' : 'warn', ac.length ? ac.map(m => m.name).join(', ') : on('rd_vtem') ? 'механическая' : on('rd_vteno') ? 'не показана / противопоказана' : 'не назначена — проверьте показания', 'vte');
  const sup = sTry(() => supEval(), {}); const ppi = sTry(() => medsActive('ppi'), []);
  add('П', 'Профилактика стресс-язв', sup.ind ? (ppi.length ? 'ok' : 'warn') : (ppi.length ? 'warn' : 'ok'), sup.ind ? (ppi.length ? ppi.map(m => m.name).join(', ') : 'показана, но не назначена') : ppi.length ? `показаний нет — отменить? (${ppi.map(m => m.name).join(', ')})` : 'не показана', 'sup');
  const w = waterlow(); add('П', 'Риск пролежней (Ватерлоу)', w.miss.length > 2 ? 'todo' : w.g[1] === 'ok' ? 'ok' : w.g[1], `${w.s} баллов — ${w.g[0]}${w.miss.length ? ` · не заполнено: ${w.miss.join(', ')}` : ''}`, '');
  for (const l of (P().lines || []).filter(l => !l.out)) { const T = LINES[l.ty] || {}; const d = l.dt ? dDiff(l.dt, today()) + 1 : null; const lw = lineWarn(l); add('К', `${T.t || 'Устройство'}${l.site ? ' (' + l.site + ')' : ''}`, l.chk >= today() ? (lw.length ? 'warn' : 'ok') : 'todo', `${isN(d) ? d + '-е сут' : ''}${l.chk >= today() ? ' · проверен, нужен' : ' · нужен ли ещё?'}${lw.filter(x => !/Сегодня не проверен/.test(x)).length ? ' · ' + lw.filter(x => !/Сегодня не проверен/.test(x)).join(' ') : ''}`, 'lines', l.id); }
  const g = sTry(() => nutrGot()), nc = sTry(() => nutrCalc()); if (g && nc) { const pc = g.kcal / nc.goal * 100; add('Н', 'Питание', g.kcal ? (pc >= 70 ? 'ok' : 'warn') : 'todo', g.kcal ? `${fmt(g.kcal)} ккал (${fmt(pc)}% цели), белок ${fmt(g.prot)} г` : 'за сутки не внесено', 'nutr'); }
  const gl = n('glu'); add('Н', 'Глюкоза', isN(gl) ? (gl >= 10 ? 'warn' : gl < 4 ? 'bad' : 'ok') : 'todo', isN(gl) ? `${fmt(gl, 1)} ммоль/л${gl >= 10 ? ' — ≥ 10: инсулин' : gl < 4 ? ' — гипогликемия' : ''}` : 'нет замера', 'gluc');
  const bw = get('rd_bwl'); add('Н', 'Стул', bw === 'y' ? 'ok' : bw === 'n3' ? 'warn' : 'todo', bw === 'y' ? 'был за сутки' : bw === 'n3' ? 'нет ≥ 3 сут — слабительные, исключить парез' : 'не отмечено', '');
  const ab = sTry(() => medsActive('abx'), []); if (ab.length) add('И', 'Антибиотики пересмотрены', on('rd_abx') ? 'ok' : 'todo', ab.map(m => `${m.name}${absDay(m) ? ' — ' + absDay(m) + '-е сут' : ''}`).join(', ') + (on('rd_abx') ? ' · пересмотрено' : ' · деэскалация, длительность, посевы'), 'abx_cult', null, 'rd_abx');
  return I;
}

reg({
  id: 'round', g: 'Пациент', t: 'Обход: чек-лист', s: 'боль, седация, делирий, SBT, мобилизация, профилактика, катетеры',
  sum() { const I = roundItems().filter(x => x.st !== 'na'); const dn = I.filter(x => x.st !== 'todo').length; return dn ? `${dn} из ${I.length}` : ''; },
  view() {
    const mv = isMV(); const pm = get('rd_pm') || (mv ? 'bps' : 'nrs');
    const pain = seg('rd_pm', [['nrs', 'Может ответить: ЦРШ 0–10'], ['bps', 'BPS'], ['cpot', 'CPOT']], { def: mv ? 'bps' : 'nrs', w: 1 }) +
      (pm === 'nrs' ? grid(num('rd_nrs', { l: 'Цифровая шкала боли', u: '0–10' })) :
        pm === 'bps' ? `<div class="grid">${[...BPS.slice(0, 2), mv ? BPS[2] : BPS_NI].map(([t, o], i) => sel('rd_b' + (i + 1), [['', '—'], ...o.map(([v, l]) => [v, `${v} — ${l}`])], { l: t, w: 1 })).join('')}</div>` :
          `<div class="grid">${[...CPOT.slice(0, 3), mv ? CPOT[3] : CPOT_NI].map(([t, o], i) => sel('rd_c' + (i + 1), [['', '—'], ...o.map(([v, l]) => [v, `${v} — ${l}`])], { l: t, w: 1 })).join('')}</div>`);
    const icp = n('icp');
    return sec('A — боль', pain + `<p class="mini">${mv ? 'Пациент на ИВЛ: BPS или CPOT.' : 'Без ИВЛ: если не может ответить — BPS (вокализация) или CPOT.'}</p>`) +
      sec('B — седация и дыхание', grid(sel('rass', [['', '—'], ...RASS], { l: 'RASS сейчас', w: 1 })) + `<div class="togs">${tog('rd_satno', 'Прерывание не проводится', isN(icp) && icp > 20 ? `ВЧД ${fmt(icp)} — прерывать не рекомендуется` : 'внутричерепная гипертензия, постгипоксическая энцефалопатия')}</div>` +
        (mv ? seg('rd_sbt', [['', 'Тест SBT —'], ['ok', 'пройден'], ['fail', 'не пройден'], ['no', 'не показан']], { l: 'Тест спонтанного дыхания', w: 1 }) : '')) +
      sec('E — мобилизация', grid(sel('rd_ims', [['', '—'], ...IMS], { l: 'Уровень мобилизации (ICU Mobility Scale)', w: 1 }))) +
      sec('Профилактика ВТЭО', sTry(() => medsActive('ac'), []).length ? `<p class="mini">Лекарственная профилактика есть в <a href="#meds">«Назначениях»</a>.</p>` : `<div class="togs">${tog('rd_vtem', 'Механическая профилактика ВТЭО')}${tog('rd_vteno', 'Профилактика ВТЭО не показана / противопоказана')}</div><p class="mini">Лекарственная профилактика ВТЭО и стресс-язв берётся из <a href="#meds">«Назначений»</a>.</p>`) +
      sec('Пролежни — шкала Ватерлоу', `<p class="mini">ИМТ, пол, возраст, ХСН и диабет подставляются сами.</p>` +
        grid(sel('wl_c', [['', '—'], [0, '0 — контролирует / катетер'], [1, '1 — недержание мочи'], [2, '2 — недержание кала'], [3, '3 — недержание мочи и кала']], { l: 'Недержание', w: 1 }),
          sel('wl_m', [['', '—'], [0, '0 — полная'], [1, '1 — беспокойный, суетливый'], [2, '2 — апатичный'], [3, '3 — ограниченная'], [4, '4 — инертный (седация, тракция)'], [5, '5 — прикован к креслу']], { l: 'Подвижность', w: 1 }),
          sel('wl_a', [['', `авто${isN(wlAppAuto()) ? ': ' + wlAppAuto() : ''}`], [0, '0 — обычный'], [1, '1 — плохой'], [2, '2 — зонд / только жидкости'], [3, '3 — не через рот / анорексия']], { l: 'Аппетит / питание', w: 1 }),
          sel('wl_n', [['', `авто${fl('dm1') || fl('dm2') ? ': 4 (диабет)' : ': 0'}`], [0, '0 — нет'], [4, '4'], [5, '5'], [6, '6 — параплегия, тяжёлый дефицит']], { l: 'Неврологические нарушения (диабет, инсульт, парезы)', w: 1 })) +
        det('Кожа и особые факторы риска', `<div class="togs">${tog('wl_s1', 'Кожа тонкая («папиросная бумага») +1')}${tog('wl_s2', 'Кожа сухая +1')}${tog('wl_s3', 'Отёчная +1')}${tog('wl_s4', 'Липкая, влажная (лихорадка) +1')}${tog('wl_s5', 'Изменение цвета +2')}${tog('wl_s6', 'Трещины, повреждения +3')}${tog('wl_t1', 'Терминальная кахексия +8')}${tog('wl_t2', 'Сердечная недостаточность +5', fl('chf') ? 'отмечена в сопутствующих' : '')}${tog('wl_t3', 'Болезни периферических сосудов +5')}${tog('wl_t4', 'Анемия +2', isN(n('hb')) ? 'Hb ' + fmt(n('hb')) + ' г/л' : '')}${tog('wl_t5', 'Курение +1')}${tog('wl_o1', 'Ортопедическая операция ниже пояса / на позвоночнике +5')}${tog('wl_o2', 'Более 2 ч на операционном столе (48 ч) +5')}${tog('wl_d', 'Цитостатики, высокие дозы стероидов, противовоспалительные +4')}</div>`)) +
      sec('Кишечник', seg('rd_bwl', [['', '—'], ['y', 'Стул был за сутки'], ['n3', 'Нет ≥ 3 сут']], { l: 'Стул', w: 1 })) +
      `<div id="out"></div>`;
  },
  out() {
    const I = roundItems(); const act = I.filter(x => x.st !== 'na'); const dn = act.filter(x => x.st !== 'todo').length;
    const pr = act.filter(x => x.st === 'bad' || x.st === 'warn');
    const ic = { ok: '✓', warn: '!', bad: '!', todo: '○', na: '—' };
    const GN = { A: 'Боль', B: 'Седация и дыхание', C: 'Делирий', E: 'Мобилизация и сон', F: 'Семья', П: 'Профилактика', К: 'Катетеры и устройства', Н: 'Питание и метаболизм', И: 'Инфекция' };
    let h = `<div class="bigs">${big('Обход', `${dn} из ${act.length}`, 'пунктов', `${pr.length ? 'требуют внимания: ' + pr.length : 'проблем не найдено'} · сутки ${dRu(P().day)}`, dn === act.length && !pr.length ? 'ok' : pr.some(x => x.st === 'bad') ? 'bad' : '')}</div>`;
    const grp = [...new Set(I.map(x => x.g))];
    h += grp.map(g => sec(GN[g] || g, `<div class="rnd">${I.filter(x => x.g === g).map(x => `<div class="ri ${x.st}"><span class="rc" aria-hidden="true">${ic[x.st]}</span><span class="rt"><b>${esc(x.t)}</b><small>${x.d}</small></span>${x.k ? `<label class="tog rsw" aria-label="${esc(x.t)}"><input type="checkbox" data-k="${x.k}" data-t="b" ${on(x.k) ? 'checked' : ''}><span class="tg"></span></label>` : x.a === 'lines' && x.st === 'todo' ? `<button type="button" class="chip" data-a="rdLine" data-id="${x.id || ''}">нужен, проверен</button>` : x.a ? `<a class="chip" href="#${x.a}" aria-label="Открыть: ${esc(x.t)}">›</a>` : ''}</div>`).join('')}</div>`)).join('');
    const w = waterlow();
    if (w.g[1] !== 'ok') h += call(`<span class="bdg ra" title="${esc(RU.gost)}">ГОСТ Р</span>Ватерлоу ${w.s} — ${w.g[0]}: смена положения, противопролежневый матрас, осмотр кожи над костными выступами ежедневно, уход за кожей, питание.`, w.g[1]);
    return h + basis([
      [true, 'Сначала анальгезия, затем седация; лёгкая седация RASS −2…0; ежедневное прерывание седации (не при внутричерепной гипертензии и в остром периоде постгипоксической энцефалопатии), включение в протокол отлучения; стратегия ABCDEF; ранняя активизация на ИВЛ; профилактика нарушений сна; дексмедетомидин при возбуждении и риске делирия', 'sed'],
      [true, 'Критерии готовности к отлучению и тест спонтанного дыхания', 'ards'],
      [true, 'Деэскалация антибиотиков ежедневно; инсулин при глюкозе ≥ 10 ммоль/л', 'sepsis'],
      [true, 'Профилактика стресс-язв — по показаниям', 'sup'],
      [true, 'Ежедневная оценка необходимости катетера', 'cvc'],
      ['g', 'Шкала Ватерлоу (10–14 — риск, 15–19 — высокий, ≥ 20 — очень высокий), ежедневная оценка у неподвижных, меры профилактики', RU.gost],
      [false, 'Шкалы боли BPS (> 5) и CPOT (> 2); CAM-ICU; ЦРШ ≥ 4', 'PADIS, SCCM 2018; Payen 2001; Gélinas 2006; в МР ФАР «Седация» шкалы боли и делирия не описаны'],
      [false, 'ICU Mobility Scale; головной конец 30–45° на ИВЛ', 'Hodgson 2014; SHEA/IDSA 2022']]);
  }
});
RU.gost = 'ГОСТ Р 56819-2015 «Надлежащая медицинская практика. Инфологическая модель. Профилактика пролежней»';
A.rdLine = b => { const l = (P().lines || []).find(x => x.id === b.dataset.id); if (l) { l.chk = today(); save(); render(true); toast('Отмечено: катетер нужен, проверен'); } };

// в дневник — строка обхода
{
  const d0 = diaryText;
  diaryText = function (...a) {
    let t = d0(...a); const pr = painRes(); const cam = camRes(); const w = waterlow(); const ims = parse(get('rd_ims'));
    const parts = [isN(pr.v) ? pr.t : '', cam === 'pos' ? 'CAM-ICU положительный' : cam === 'neg' ? 'CAM-ICU отрицательный' : '', on('rd_sat') ? 'седация прерывалась' : '', get('rd_sbt') === 'ok' ? 'SBT пройден' : get('rd_sbt') === 'fail' ? 'SBT не пройден' : '', isN(ims) ? 'мобилизация IMS ' + ims : '', w.miss.length <= 2 && w.s ? `Ватерлоу ${w.s} (${w.g[0]})` : ''].filter(Boolean);
    if (parts.length) t += `\nОбход: ${parts.join('; ')}.`;
    return t;
  };
}
