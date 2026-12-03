/* Подсказки диагнозов по официальным критериям: показываем, что выполнено и чего не хватает; ставит диагноз врач */

function sofa1Sum() { try { const x = sofa2In(); return C.sumPts(C.sofa1({ pf: x.pf, vent: x.advResp, plt: x.plt, bili: x.bili, map: x.map, ne: x.ne, epi: x.epi, dopa: vd('dopa'), dobu: vd('dobu'), gcs: x.gcs, cr: x.cr, uo24: uo24() })); } catch (e) { return null; } }
const mrDic = () => `<span class="bdg ra" title="${esc(RU.dic)}">МР РФ</span>`;
const yn = v => v === true ? 'y' : v === false ? 'n' : 'q';
function dxPeep() { const v = n('v_peep'); if (isN(v)) return v; const L = sTry(() => vjSorted(), []).filter(e => e.d === P().day); const l = L[L.length - 1]; return l && isN(l.peep) ? l.peep : null; }

// каждый диагноз: { id, t, src (бейдж), items: [[статус, текст, manualKey?]], met, note }
function dxList() {
  const R = []; const add = o => { o.met = o.items.every(x => x[0] === true); o.miss = o.items.filter(x => x[0] === null).length; o.no = o.items.filter(x => x[0] === false).length; R.push(o); };
  // инфекция
  const abx = sTry(() => medsActive('abx'), []); const cult = (P().cult || []).filter(c => c.org && !/рост(а)? нет|отриц/i.test(c.org));
  const infAuto = abx.length || cult.length; const inf = on('dx_inf') ? true : on('dx_noinf') ? false : null;
  const s1 = sofa1Sum(); const s0 = n('dx_sofa0') ?? 0; const dS = isN(s1) ? s1 - s0 : null;
  const sep = inf === true && isN(dS) && dS >= 2;
  add({ id: 'sepsis', t: 'Сепсис', src: kr('sepsis'), items: [
    [inf, `Подтверждённая или предполагаемая инфекция${inf === null && infAuto ? ` — <i>есть ${abx.length ? 'антибиотики' : ''}${abx.length && cult.length ? ' и ' : ''}${cult.length ? 'положительные посевы' : ''}: отметьте, если инфекция</i>` : ''}`, 'inf'],
    [isN(dS) ? dS >= 2 : null, `Рост SOFA на ≥ 2 балла от исходного${isN(s1) ? ` (сейчас ${s1}, исходно ${s0}${n('dx_sofa0') === null ? ' — принято 0' : ''})` : ' — посчитайте SOFA'}`, 'sofa0']] });
  // септический шок
  const vp = !!vasoNow(); const m = mapNow(); const lac = n('lac');
  add({ id: 'sshock', t: 'Септический шок', src: kr('sepsis'), items: [
    [inf === null || !isN(dS) ? null : sep, 'Сепсис (см. выше)'],
    [vp ? true : (isN(m) ? false : null), `Вазопрессоры для поддержания САД ≥ 65 мм рт. ст.${vp ? ` (${vasoNow()})` : isN(m) ? ' — вазопрессоров нет' : ''}`],
    [isN(lac) ? lac > 2 : null, `Лактат > 2 ммоль/л${isN(lac) ? ` (${fmt(lac, 1)})` : ''}`],
    [on('dx_fluid') ? true : null, 'Несмотря на адекватную инфузионную терапию', 'fluid']] });
  // ОРДС
  const pf = sTry(() => pfNow()); const f = sTry(() => fio2f()); const sp = n('spo2'); const sf = isN(f) && isN(sp) && sp <= 97 && f > 0 ? sp / f : null; const peep = dxPeep();
  const oxy = isN(pf) ? pf <= 300 : isN(sf) ? sf <= 315 : null;
  add({ id: 'ards', t: 'ОРДС', src: kr('ards'), items: [
    [on('dx_a1') ? true : null, 'Начало в течение 1 недели после известного фактора или нарастание респираторных симптомов', 'a1'],
    [on('dx_a2') ? true : null, 'Двусторонние затемнения (рентген, КТ или УЗИ), не объяснимые выпотом, ателектазом, узлами', 'a2'],
    [on('dx_a3') ? true : null, 'Не объясняется полностью сердечной недостаточностью или перегрузкой жидкостью', 'a3'],
    [oxy, `Гипоксемия: PaO₂/FiO₂ ≤ 300 или SpO₂/FiO₂ ≤ 315 (SpO₂ ≤ 97%)${isN(pf) ? ` — P/F ${fmt(pf)}` : isN(sf) ? ` — S/F ${fmt(sf)}` : ''}`],
    [isN(peep) ? peep >= 5 : (on('dx_hfno') ? true : null), `PEEP ≥ 5 см вод. ст.${isN(peep) ? ` (${fmt(peep)})` : ''} или ВПО ≥ 30 л/мин`, 'hfno']],
    note: isN(pf) ? (pf < 100 ? 'тяжёлый' : pf < 200 ? 'среднетяжёлый' : pf <= 300 ? 'лёгкий' : '') : isN(sf) ? (sf < 148 ? 'тяжёлый' : sf < 235 ? 'среднетяжёлый' : sf <= 315 ? 'лёгкий' : '') : '' });
  // ОПП
  const cr = n('cr'), base = na('crBase'), c48 = na('cr48'); const uc = sTry(() => uoCatNow(), 0);
  const st = sTry(() => C.kdigo({ cr, base, rise48: isN(cr) && isN(c48) ? cr - c48 : null, uoCat: uc, rrt: on('rrt') }), 0);
  add({ id: 'aki', t: `ОПП${st ? ', стадия ' + st : ''}`, src: kr('aki'), any: 1, items: [
    [isN(cr) && isN(c48) ? cr - c48 >= 26.5 : null, `Рост креатинина ≥ 26,5 мкмоль/л за 48 ч${isN(cr) && isN(c48) ? ` (${sgn(cr - c48)})` : ''}`],
    [isN(cr) && isN(base) ? cr / base >= 1.5 : null, `Креатинин ≥ 1,5 × исходного за 7 сут${isN(cr) && isN(base) ? ` (${fmt(cr / base, 2)} ×)` : ''}`],
    [uc ? true : null, 'Диурез < 0,5 мл/кг/ч ≥ 6 ч']] });
  // ДКА / ГГС
  const dk = sTry(() => dkaDx(), {});
  if (dk && (isN(dk.g) || isN(dk.ph))) {
    add({ id: 'dka', t: 'Диабетический кетоацидоз', src: alg(), items: [
      [isN(dk.g) ? (dk.g > 11.1 || fl('dm1') || fl('dm2')) : (fl('dm1') || fl('dm2') ? true : null), `Гликемия > 11,1 ммоль/л или известный СД${isN(dk.g) ? ` (${fmt(dk.g, 1)})` : ''}`],
      [dk.ketosis ? true : (isN(dk.kt) || dk.uk ? false : null), `Кетонемия ≥ 3 ммоль/л или кетонурия ≥ ++${isN(dk.kt) ? ` (${fmt(dk.kt, 1)})` : ''}`],
      [dk.acid ? true : (isN(dk.pha) || isN(dk.hc) ? false : null), `pH < 7,3 или HCO₃⁻ < 18 ммоль/л${isN(dk.ph) ? ` (pH ${fmt(dk.ph, 2)})` : ''}`]], note: dk.dka && dk.name ? dk.name.replace('ДКА ', '') : '' });
    add({ id: 'hhs', t: 'Гиперосмолярное гипергликемическое состояние', src: alg(), items: [
      [isN(dk.g) ? dk.g > 30 : null, `Гликемия > 30 ммоль/л${isN(dk.g) ? ` (${fmt(dk.g, 1)})` : ''}`],
      [isN(dk.eo) ? dk.eo > 320 : null, `Эффективная осмолярность > 320 мОсм/кг${isN(dk.eo) ? ` (${fmt(dk.eo)})` : ''}`],
      [isN(dk.pha) || isN(dk.hc) ? !dk.dka && (!isN(dk.pha) || dk.pha > 7.3) && (!isN(dk.hc) || dk.hc > 15) : null, 'Без выраженного кетоацидоза (pH > 7,3, HCO₃⁻ > 15)']] });
  }
  // кардиогенный шок (SCAI C и выше)
  const cs = sTry(() => csStage());
  add({ id: 'cshock', t: `Кардиогенный шок${cs && 'CDE'.includes(cs) ? ', SCAI ' + cs : ''}`, src: kr('cs'), items: [
    [on('dx_card') ? true : null, 'Причина — поражение сердца (ОКС, кардиомиопатия, аритмия, клапан, тампонада…)', 'card'],
    [cs ? 'CDE'.includes(cs) : null, `Гипотензия / вазопрессоры + признаки гипоперфузии (стадия SCAI C–E)${cs ? ` — сейчас ${cs}` : ''}`]] });
  // делирий
  const cam = sTry(() => camRes());
  if (cam) add({ id: 'delir', t: 'Делирий', src: nokr(), items: [[cam === 'pos' ? true : cam === 'neg' ? false : null, `CAM-ICU положительный${cam === 'coma' ? ' — RASS −4/−5, оценка невозможна' : ''}`]] });
  // сепсис-индуцированная коагулопатия (ISTH 2019)
  sTry(() => {
    const pl = n('plt'), inr = n('inr'); if (!isN(pl) && !isN(inr)) return;
    const x = sofa2In(); const so = C.sofa1({ pf: x.pf, vent: x.advResp, bili: x.bili, map: x.map, ne: x.ne, epi: x.epi, dopa: vd('dopa'), dobu: vd('dobu'), cr: x.cr, uo24: uo24() });
    const s4 = ['resp', 'cv', 'liver', 'renal'].reduce((a, k) => a + (so[k] || 0), 0);
    const pp = isN(pl) ? (pl < 100 ? 2 : pl < 150 ? 1 : 0) : null, ip = isN(inr) ? (inr > 1.4 ? 2 : inr >= 1.2 ? 1 : 0) : null, sp = Math.min(2, s4);
    if (!(pp || ip)) return;
    const tot = (pp || 0) + (ip || 0) + sp;
    add({ id: 'sic', t: 'Сепсис-индуцированная коагулопатия', src: nokr(), items: [
      [inf ?? (inDx('Сепсис') ? true : null), 'Инфекция / сепсис (см. выше или диагноз в карте)'],
      [isN(pl) && isN(inr) ? tot >= 4 : null, `SIC ≥ 4 баллов (сейчас ${tot}: тромбоциты ${isN(pl) ? fmt(pl) + ' → ' + pp : '—'}, МНО ${isN(inr) ? fmt(inr, 2) + ' → ' + ip : '—'}, SOFA 4 систем → ${sp})`],
      [isN(pl) && isN(inr) ? pp + ip > 2 : null, 'Сумма баллов тромбоцитов и МНО > 2'],
    ], note: 'ISTH 2019' });
  });
  // явный ДВС-синдром (ISTH; акушерская шкала Erez) — по МР ФАР 2022
  sTry(() => {
    const pl = n('plt'), fb = n('fib'), pt = n('dx_pt'), fd = get('dx_fdp');
    if (!isN(pt) && fd == null && !(isN(pl) && pl < 100) && !(isN(fb) && fb < 1.5)) return;
    const ps = isN(pl) ? (pl < 50 ? 2 : pl <= 100 ? 1 : 0) : null, fs = fd == null ? null : +fd, ts = isN(pt) ? (pt > 6 ? 2 : pt >= 3 ? 1 : 0) : null, gs = isN(fb) ? (fb < 1 ? 1 : 0) : null;
    const all = [ps, fs, ts, gs].every(v => v !== null); const sum = [ps, fs, ts, gs].reduce((a, v) => a + (v || 0), 0);
    const miss = [ps === null ? 'тромбоциты' : '', fs === null ? 'D-димер / РФМК' : '', ts === null ? 'удлинение ПВ' : '', gs === null ? 'фибриноген' : ''].filter(Boolean);
    add({ id: 'dic', t: 'ДВС-синдром (явный, ISTH)', src: mrDic(), items: [[all ? sum > 5 : (sum > 5 ? true : null), `Шкала ISTH > 5 баллов (сейчас ${sum}${miss.length ? `; не хватает: ${miss.join(', ')}` : ''})`]], note: `${sum} балл.` });
    if (fl('preg')) {
      const pe = isN(pl) ? (pl < 50 ? 1 : pl < 100 ? 2 : pl <= 185 ? 1 : 0) : null, te = isN(pt) ? (pt > 1.5 ? 25 : pt > 1 ? 12 : pt >= 0.5 ? 5 : 0) : null, fe = isN(fb) ? (fb <= 3 ? 25 : fb <= 4 ? 6 : fb <= 4.5 ? 1 : 0) : null;
      const se = (pe || 0) + (te || 0) + (fe || 0); const ae = [pe, te, fe].every(v => v !== null);
      add({ id: 'dicob', t: 'ДВС-синдром в акушерстве (Erez)', src: mrDic(), items: [[ae ? se > 26 : (se > 26 ? true : null), `Шкала Erez > 26 баллов (сейчас ${se}: тромбоциты, удлинение ПВ, фибриноген)`]], note: `${se} балл.` });
    }
  });
  // внутричерепная гипертензия
  const icp = n('icp'); if (isN(icp)) add({ id: 'ich', t: 'Внутричерепная гипертензия', src: kr('tbi'), items: [[icp > 20, `ВЧД > 20 мм рт. ст. дольше 10 мин (${fmt(icp)})`]] });
  // рефидинг
  const rf = sTry(() => refeedDx()); if (rf && (rf.drops.length || rf.rh)) add({ id: 'refeed', t: 'Рефидинг-синдром', src: nokr(), items: [[true, `Снижение ${rf.drops.map(x => x.t + ' на ' + fmt(x.pct) + '%').join(', ') || 'фосфора'} в первые 5 сут питания (${rf.drops.length ? rf.drops.reduce((a, x) => x.pct > a.pct ? x : a).g : 'гипофосфатемия'})`]] });
  for (const o of R) if (o.any) { o.met = o.items.some(x => x[0] === true); o.miss = o.met ? 0 : o.items.filter(x => x[0] === null).length; }
  return R;
}
const inDx = t => { const d = (P().dx || '').toLowerCase(); const k = t.split(',')[0].toLowerCase(); return d.includes(k) || (k === 'сепсис' && d.includes('септический шок')); };
A.dxAdd = b => { const p = P(); const t = b.dataset.t; p.dx = p.dx ? p.dx.replace(/[.;\s]+$/, '') + '; ' + t : t; (p.events ||= []).push({ id: uid(), d: p.day, cat: 'other', t: 'Диагноз: ' + t + ' (критерии проверены)' }); save(); render(true); toast('Внесено в диагноз: ' + t); };
const DXK = { inf: ['dx_inf', 'Инфекция есть'], fluid: ['dx_fluid', 'Адекватная инфузия проведена'], a1: ['dx_a1', 'Начало ≤ 1 нед'], a2: ['dx_a2', 'Двусторонние затемнения'], a3: ['dx_a3', 'Не сердечная причина'], hfno: ['dx_hfno', 'ВПО ≥ 30 л/мин'], card: ['dx_card', 'Причина кардиальная'] };

reg({
  id: 'dx', g: 'Пациент', t: 'Диагнозы: подсказки по критериям', s: 'сепсис, шок, ОРДС, ОПП, ДКА, ГГС…',
  sum() { const L = dxList().filter(x => x.met && !inDx(x.t)); return L.length ? 'выполнены критерии: ' + L.map(x => x.t.split(',')[0]).join(', ') : ''; },
  view() { return `<p class="lead">Приложение сверяет введённые данные с официальными критериями и показывает, что выполнено, а чего не хватает. Диагноз ставит врач — кнопка «Внести в диагноз» появляется, только когда выполнены все критерии.</p>` + sec('Исходные данные', grid(num('dx_sofa0', { l: 'SOFA до болезни', u: 'баллов', ph: '0', h: 'хронические нарушения (ХБП, цирроз…); если неизвестно — 0' }))) + det('Гемостаз — для шкалы ДВС-синдрома', grid(num('plt'), num('fib'), num('dx_pt', { l: 'Удлинение протромбинового времени', u: 'с', h: 'на сколько секунд ПВ больше верхней границы нормы' })) + seg('dx_fdp', [['0', 'нет'], ['2', 'умеренное'], ['3', 'значительное']], { l: 'D-димер / РФМК: увеличение', w: 1 }) + `<div class="togs">${tog('fl_preg', 'Беременность / роды — акушерская шкала (Erez)')}</div>`) + `<div id="out"></div>`; },
  out() {
    const L = dxList(); const ic = v => v === true ? '✓' : v === false ? '✗' : '?';
    const card = o => {
      const st = o.met ? (inDx(o.t) ? ['в диагнозе', 'ok'] : ['критерии выполнены', 'bad']) : o.no && !o.any ? ['не выполнены', ''] : ['не хватает данных', 'warn'];
      const tg = o.items.filter(x => x[2] && DXK[x[2]]).map(x => DXK[x[2]]);
      return `<section class="card dxc ${o.met ? (inDx(o.t) ? 'done' : 'met') : ''}"><div class="dxh"><h3>${o.t}${o.note ? ` <small>${o.note}${o.id === 'ards' ? ' по оксигенации' : ''}</small>` : ''}</h3><span class="wf ${st[1]}">${st[0]}</span></div>` +
        `<div class="dxi">${o.items.map(([v, t]) => `<div class="${yn(v)}"><span>${ic(v)}</span><span>${t}</span></div>`).join('')}</div>` +
        (tg.length ? `<div class="togs">${tg.map(([k, l]) => tog(k, l)).join('')}</div>` : '') +
        `<div class="dxf"><span class="mini">${o.src}${o.any ? 'достаточно одного критерия' : 'нужны все критерии'}</span>${o.met && !inDx(o.t) ? `<button type="button" class="btn pri" data-a="dxAdd" data-t="${esc(o.t)}">Внести в диагноз</button>` : ''}</div></section>`;
    };
    const met = L.filter(x => x.met), part = L.filter(x => !x.met && x.miss && (!x.no || x.any)), rest = L.filter(x => !x.met && !part.includes(x));
    let h = met.length ? `<h4>Критерии выполнены</h4>` + met.map(card).join('') : `<p class="mini">Ни один набор критериев сейчас не выполнен полностью.</p>`;
    if (part.length) h += `<h4>Не хватает данных — отметьте или введите</h4>` + part.map(card).join('');
    if (rest.length) h += det(`Критерии не выполнены (${rest.length})`, rest.map(card).join(''));
    if (P().dx) h += `<p class="mini">Диагноз в карте: <b>${esc(P().dx)}</b> — редактируется в разделе <a href="#pt">«Пациент»</a>.</p>`;
    return h + basis([
      [true, 'Сепсис: инфекция + рост SOFA ≥ 2; септический шок: вазопрессоры для САД ≥ 65 и лактат > 2 ммоль/л при адекватной инфузии (СРБ и ПКТ критериями не являются)', 'sepsis'],
      [true, 'ОРДС: сроки, двусторонние затемнения, не кардиогенный, PaO₂/FiO₂ ≤ 300 при PEEP ≥ 5 или SpO₂/FiO₂ ≤ 315', 'ards'],
      [true, 'ОПП по KDIGO: креатинин + 26,5 за 48 ч, × 1,5 за 7 сут, диурез < 0,5 мл/кг/ч 6 ч', 'aki'],
      ['a', 'ДКА: гликемия > 11,1 или СД, кетоны ≥ 3 / кетонурия ≥ ++, pH < 7,3 или HCO₃⁻ < 18; ГГС: гликемия > 30, осмолярность > 320, нет выраженного кетоацидоза', 'dm'],
      [true, 'Кардиогенный шок — стадии SCAI', 'cs'], [true, 'Внутричерепная гипертензия — ВЧД > 20 дольше 10 мин', 'tbi'],
      [false, 'Делирий — CAM-ICU; рефидинг-синдром — ASPEN 2020', 'PADIS 2018; ASPEN 2020'],
      ['m', 'Явный ДВС-синдром: шкала ISTH (тромбоциты, D-димер / РФМК, удлинение ПВ, фибриноген), > 5 баллов; в акушерстве — модифицированная шкала Erez, > 26 баллов (в оригинальных шкалах — ≥ 5 и ≥ 26). Шкалы выявляют гипокоагуляцию, а не тромботический фенотип', 'dic'],
      [false, 'Сепсис-индуцированная коагулопатия: тромбоциты (< 150 — 1, < 100 — 2), МНО (1,2–1,4 — 1, > 1,4 — 2), SOFA дыхания + ССС + печени + почек (1 — 1, ≥ 2 — 2); SIC ≥ 4 при сумме тромбоцитов и МНО > 2. Явный ДВС — по шкале ISTH 2001 (нужен D-димер)', 'ISTH 2019 (Iba et al., J Thromb Haemost); в КР «Сепсис» критериев ДВС нет']]);
  }
});
