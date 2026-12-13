/* Совместимость в одной линии (Y-site): частичная таблица; отсутствие предупреждения ≠ совместимо */

const YK = {
  fur: ['Фуросемид', /фуросемид/i], mdz: ['Мидазолам', /мидазолам/i], dobu: ['Добутамин', /добутамин/i], amio: ['Амиодарон', /амиодарон|кордарон/i],
  mil: ['Милринон', /милринон/i], ond: ['Ондансетрон', /ондансетрон/i], ppi: ['Пантопразол / эзомепразол / омепразол в/в', /пантопразол|эзомепразол|омепразол/i],
  pip: ['Пиперациллин/тазобактам', /пиперациллин/i], cacl: ['Кальций (хлорид, глюконат)', /кальци[яй] (хлорид|глюконат)|хлорид кальция|глюконат кальция/i],
  hep: ['Гепарин', /гепарин(?! низко)/i], bic: ['Натрия гидрокарбонат', /гидрокарбонат|бикарбонат|сода/i],
  cat: ['Катехоламины (норадреналин, адреналин, дофамин, добутамин)', /норадреналин|норэпинефрин|адреналин|эпинефрин|дофамин|добутамин/i],
  ceftr: ['Цефтриаксон', /цефтриаксон/i], ceftz: ['Цефтазидим', /цефтазидим(?!\s*[\/-]?\s*авибакт)/i], vanc: ['Ванкомицин', /ванкомицин/i],
  mg: ['Магния сульфат', /магни[яй] сульфат|сульфат магния/i], ag: ['Аминогликозиды (гентамицин, амикацин, тобрамицин)', /гентамицин|амикацин|тобрамицин/i],
  bl: ['β-лактамы (пенициллины, цефалоспорины)', /пенициллин|ампицил|амоксицил|пиперацил|оксацил|цеф/i],
  lzd: ['Линезолид', /линезолид/i], dex: ['Дексмедетомидин', /дексмедетомидин/i], dzp: ['Диазепам', /диазепам|реланиум|сибазон/i],
  amB: ['Амфотерицин В', /амфотерицин/i], phen: ['Фенитоин', /фенитоин/i], ctx: ['Ко-тримоксазол', /ко-тримоксазол|сульфаметоксазол|бисептол/i],
  ery: ['Эритромицин в/в', /эритромицин/i], levo: ['Левосимендан', /левосимендан|симдакс/i], ntg: ['Нитроглицерин', /нитроглицерин/i], dig: ['Дигоксин', /дигоксин/i],
  prop: ['Пропофол', /пропофол/i], mero: ['Меропенем', /меропенем/i],
  nacl: ['0,9% NaCl', /^NaCl|натрия хлорид 0|0,9% NaCl|физ/i], glu: ['Глюкоза 5–10%', /глюкоза (5|10)/i], ca_sol: ['Рингер / Стерофундин / Йоностерил (содержат кальций)', /рингер|стерофундин|йоностерил/i],
  blood: ['Компоненты крови', /эритроц|СЗП|плазм|тромбоконц|криопреципитат/i], pn: ['Парентеральное питание (мешки, липиды)', /кабивен|нутрифлекс|оликлиномель|липофундин|смофлипид|интралипид|омегавен|аминоплазмаль|аминовен/i],
  ampi: ['Ампициллин', /ампициллин(?!.*сульбакт)/i], cacl_c: ['Кальция хлорид', /кальци[яй] хлорид|хлорид кальция/i], ca_gl: ['Кальция глюконат', /кальци[яй] глюконат|глюконат кальция/i],
  cfz: ['Цефазолин', /цефазолин/i], cfx: ['Цефуроксим', /цефуроксим/i], cip: ['Ципрофлоксацин', /ципрофлоксацин/i], clin: ['Клиндамицин', /клиндамицин/i],
  csa: ['Циклоспорин', /циклоспорин/i], dopa: ['Дофамин', /дофамин|допамин/i], epi: ['Адреналин (эпинефрин)', /адреналин|эпинефрин/i], famo: ['Фамотидин', /фамотидин|квамател/i],
  fent: ['Фентанил', /фентанил/i], fluc: ['Флуконазол', /флуконазол/i], gent: ['Гентамицин', /гентамицин/i], hydr: ['Гидралазин', /гидралазин/i], hc: ['Гидрокортизон (натрия сукцинат)', /гидрокортизон/i],
  hmor: ['Гидроморфон', /гидроморфон/i], ins: ['Инсулин короткого действия', /инсулин/i], ket: ['Кетамин', /кетамин/i], lab: ['Лабеталол', /лабеталол/i], lido: ['Лидокаин', /лидокаин/i],
  metr: ['Метронидазол', /метронидазол/i], mor: ['Морфин', /морфин(?!.*гидро)/i], nps: ['Нитропруссид натрия', /нитропруссид/i], ne: ['Норадреналин', /норадреналин|норэпинефрин/i],
  pen: ['Бензилпенициллин', /бензилпенициллин|пенициллин g/i], plyte: ['Плазма-Лит / Плазмалит (без кальция)', /плазма-?лит|plasma-?lyte/i], kcl: ['Калия хлорид', /калия хлорид|хлорид калия|\bKCl\b/i],
  kph: ['Калия фосфат', /калия фосфат|фосфат калия/i], proc: ['Прокаинамид', /прокаинамид|новокаинамид/i], remi: ['Ремифентанил', /ремифентанил/i], roc: ['Рокуроний', /рокурони/i],
  tob: ['Тобрамицин', /тобрамицин/i], vp: ['Вазопрессин', /вазопрессин/i],
};
// Y-site Compatibility Critical Care Chart, Vancouver Coastal Health (Rev. 27 Aug 2025): нижний треугольник, C — совместимы, I — несовместимы, U — зависит от концентрации, B — пусто (не смешивать, данные противоречивы)
const VCH_K = ['amio', 'ampi', 'cacl_c', 'ca_gl', 'cfz', 'ceftz', 'ceftr', 'cfx', 'cip', 'clin', 'csa', 'dex', 'dobu', 'dopa', 'epi', 'famo', 'fent', 'fluc', 'fur', 'gent', 'hep', 'hydr', 'hc', 'hmor', 'ins', 'ket', 'lab', 'lido', 'mg', 'mero', 'metr', 'mdz', 'mil', 'mor', 'ntg', 'nps', 'ne', 'pen', 'pip', 'plyte', 'kcl', 'kph', 'proc', 'prop', 'remi', 'roc', 'bic', 'tob', 'vanc', 'vp'];
const VCH_M = 'ICIIBCIBICIBICCIBIICCIBICCCCCIBCBCBBCCCCCCICIBCCCCCCCBCCCCCBCBCBBCCIIIIBIICCCCCICCICCCCCCCCCICCCCCCBCCCCCCCCCUCUCBCCCCCCUCCCCCCCBCCCCCCCCICICIIIBBCCCCCCCICCCCCCCICCUIBCCCICICCIIIICCCCCCCCCCBICCCCCCCICCCICCICCCIBBBBIIIIBBBBIBBIBBBBBIBBBCCCCICCBICCCCCCBCBBCBCCCCCCCCBCCCBCCCCCBCCCCCCCCCBCBCUBBBCCCCCBCCCIBBCCBCBCBBCCCBBBICIBCCICBCCBCIIBCBUCCCUCCBCUBICIBCBCCCCCCCCCCCCCCCCCCCBCUCBCBCICCCIIICCCCCCCCCBCCBCCCCCCIBBBBBBBIBCCBBBBBCCBCBBBCIBBBCCCCCCCCCCCCCCCCCCCCCCCCCCCCCICICCCICICBCBCCCUCCICCBICCCCCCBCCCCCCCCCCCCUCCCUCCICCCBCCCCICCCCCCCCCCCCBCCUCCCBCCBCCBCCCCCCCCCCCCBCCCCCCBCCCCCCCCCBCCICCCBCCCBCCCCBICCCICCBCCCCCCCCCCCCICCCBCCCBCCCCCCBCCCCCCBCBCCCCCCCCBCBCCIBCCCCCCCCCCBBCCCCCCBCCBICCCCCCICBCCCCICCBICBCCCCIBCCBBBBICCBICCICCCICICCICICCBCICCCCCBIBBBCCCBCCIBCCCBCCCCCUUUBBCUCCCUCUCCCBCCCCCCCCCCCCBCCCCCCCCCCCCCCCCCCCCCCCCCCCCIBIICBBBICBCIBBBBBCBCBCBCICBCBCCCBBCBCCBCCCCCCCCCBCCUCCCCCCCCCBCCCBCCCBICICCCCCCBCBBCICBCBCICCBUCCBCCCICBCCCCCBBBICCBCCCBBICBBCCBCCCCCBCBCCCCBCCBCCBCCCBBCCBCCCCCBCBBBCCCBBCCBBCCCCBBCBBBIBCIBBBIBIBBBBBCCCCBBBBICBIBBBIBIICCCIICCCIIICCCCCCBCICIIICBCICCCBICCBCBCCCBCICCIIIICCCCCCCCCCCBIBBCCCCCCBCCCCCCCIIBCCCICBCCCCCIIIICCCBCCCUCCICIBBCCBCCCCCCBCCCCCICCCCBCBCCCBCCCCCCCCCCCCCCCCBCCBCCUBCCCBCCCCCCCCCBCCCBCCCCC';
function vchPair(a, b) { let i = VCH_K.indexOf(a), j = VCH_K.indexOf(b); if (i < 0 || j < 0 || i === j) return null; if (i < j) [i, j] = [j, i]; const v = VCH_M[i * (i - 1) / 2 + j]; return { s: v, t: v === 'B' ? 'в таблице не заполнено — данные противоречивы' : '', src: 'v' }; }
const STD = 'опубликованные таблицы совместимости (Trissel, Stabilis; систематический обзор Med Intensiva 2020)';
// [a, b, I|U|C, пояснение, источник: 'i' — инструкция, 's' — опубликованные данные]
const YT = [
  ['fur', 'mdz', 'I', 'преципитат (щелочной фуросемид)', 's'], ['fur', 'dobu', 'I', 'преципитат', 's'], ['fur', 'amio', 'I', 'преципитат', 's'], ['fur', 'mil', 'I', 'преципитат', 's'],
  ['fur', 'ond', 'I', 'преципитат', 's'], ['fur', 'ppi', 'I', '', 's'], ['pip', 'ppi', 'I', '', 's'], ['mdz', 'ppi', 'I', 'преципитат', 's'],
  ['amio', 'cacl', 'I', '', 's'], ['amio', 'nacl', 'U', 'амиодарон разводят только 5% глюкозой; совместное введение с 0,9% NaCl через Y-коннектор — данные противоречивы', 'i'], ['amio', 'hep', 'I', '', 's'], ['amio', 'bic', 'I', '', 's'],
  ['ceftr', 'cacl', 'I', 'преципитат кальциевой соли цефтриаксона; у взрослых — последовательно, промыв линию', 'i'], ['ceftr', 'ca_sol', 'I', 'кальцийсодержащие растворы — тот же риск преципитата', 'i'],
  ['bic', 'cacl', 'I', 'преципитат карбоната кальция', 's'], ['bic', 'cat', 'I', 'щелочная среда инактивирует катехоламины', 'i'], ['bic', 'mg', 'U', 'в таблице VCH совместимы через Y-коннектор; при смешивании концентрированных растворов описан преципитат', 's'],
  ['vanc', 'ceftz', 'I', 'преципитат', 's'], ['vanc', 'pip', 'I', 'по таблице VCH 2025 — несовместимы; по другим данным зависит от концентрации', 's'], ['vanc', 'hep', 'I', 'по таблице VCH 2025 — несовместимы; по другим данным зависит от концентрации ванкомицина', 's'],
  ['ag', 'bl', 'I', 'взаимная инактивация при смешивании — вводить раздельно', 'i'],
  ['lzd', 'ceftr', 'I', 'химически несовместимы', 'i'], ['lzd', 'amB', 'I', '', 'i'], ['lzd', 'dzp', 'I', '', 'i'], ['lzd', 'phen', 'I', '', 'i'], ['lzd', 'ctx', 'I', '', 'i'], ['lzd', 'ery', 'I', '', 'i'],
  ['dex', 'amB', 'I', '', 'i'], ['dex', 'dzp', 'I', '', 'i'],
  ['levo', 'fur', 'C', 'параллельно в одной системе допускается (фуросемид 10 мг/мл)', 'i'], ['levo', 'dig', 'C', 'параллельно допускается (дигоксин 0,25 мг/мл)', 'i'], ['levo', 'ntg', 'C', 'параллельно допускается (нитроглицерин 0,1 мг/мл)', 'i'],
  ['blood', 'ca_sol', 'I', 'кальций связывает цитрат — свёртывание в системе; с компонентами крови — только 0,9% NaCl', 's'], ['blood', 'glu', 'I', 'гемолиз эритроцитов', 's'],
];
// правила «один препарат — отдельно»
const YSOLO = [
  ['phen', 'Фенитоин — только 0,9% NaCl, отдельная линия, промыть до и после.', 'i'], ['dzp', 'Диазепам — не смешивать с другими препаратами.', 'i'],
  ['prop', 'Пропофол — не смешивать с другими препаратами (разведение — только 5% глюкозой); вводить через отдельный просвет или в конечный участок системы.', 'i'],
  ['ppi', 'ИПП в/в — отдельно, промыть линию до и после (щелочной раствор, несовместим со многими препаратами).', 'i'], ['mero', 'Меропенем — не смешивать с другими препаратами в одном растворе.', 'i'],
  ['amio', 'Амиодарон — разводить только 5% глюкозой; не добавлять другие препараты в раствор.', 'i'], ['pn', 'Парентеральное питание — отдельный просвет; не добавлять препараты в мешок.', 'i'],
  ['blood', 'Компоненты крови — отдельная система; препараты не добавлять; совместим только 0,9% NaCl.', 's'],
];
const yKeys = name => Object.keys(YK).filter(k => YK[k][1].test(name || ''));
const myY = () => S.set.myY || [];
function yPairSources(a,b) {
  const local = myY().filter(x=>(x.a===a && x.b===b) || (x.a===b && x.b===a))
    .map(x=>({s:x.s,t:[x.t,x.preparation].filter(Boolean).join(' · '),src:'own'}));
  const row = YT.find(x=>(x[0]===a && x[1]===b) || (x[0]===b && x[1]===a));
  const builtIn = row ? {s:row[2],t:row[3],src:row[4]} : vchPair(a,b);
  return [...(builtIn ? [builtIn] : []),...local];
}
function yPair(a,b) {
  const sources = yPairSources(a,b);
  const order = ['I','B','U','C'];
  return sources.reduce((first,result)=>!first || order.indexOf(result.s)<order.indexOf(first.s) ? result : first,null);
}
function yLine() { // что сейчас вводится внутривенно
  const L = []; const add = (n, src) => { if (n && !L.some(x => x.n.toLowerCase() === n.toLowerCase())) L.push({ n, src, k: yKeys(n) }); };
  (D().inf || []).forEach(x => add(DRUGS[x.d] && DRUGS[x.d].t, 'инфузия'));
  if (isN(n('sd_rate'))) { const s = SEDS[get('sd_d') || 'prop1']; s && add(s.t, 'седация'); }
  sTry(() => medsActive(), []).filter(m => /^iv/.test(m.route || '')).forEach(m => add(m.name, 'назначения в/в'));
  (D().bal.in || []).filter(x => ['inf', 'drug', 'pn', 'blood'].includes(x.c) && x.t).forEach(x => add(x.t, 'баланс'));
  return L;
}
function yCheck(L) {
  const out = [];
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) for (const a of L[i].k) for (const b of L[j].k) { const r = yPair(a, b); if (r && r.s !== 'C') out.push({ x: L[i].n, y: L[j].n, ...r }); }
  const rk = { I: 0, B: 1, U: 2 }, M = new Map();
  for (const o of out) { const k = o.x + '|' + o.y; const c = M.get(k); if (!c || rk[o.s] < rk[c.s] || (rk[o.s] === rk[c.s] && o.src !== 'v' && c.src === 'v')) M.set(k, o); }
  return [...M.values()].sort((p, q) => rk[p.s] - rk[q.s]);
}
const YS = { I: ['несовместимы', 'bad'], B: ['не смешивать', 'warn'], U: ['зависит от концентрации', 'warn'], C: ['совместимы (по источнику)', 'ok'] };
const ySrc = s => s === 'i' ? ins() : s === 'own' ? '<span class="bdg ra">Отделение</span>' : s === 'v' ? `${nokr()}<small class="mut">VCH 2025</small> ` : nokr();
A.ySave = () => { const a = $('#yA').value, b = $('#yB').value, s = $('#yS').value, t = $('#yT').value.trim(); if (!a || !b || a === b) { toast('Выберите два разных препарата'); return; } (S.set.myY ||= []).push({ a, b, s, t, preparation: $('#yPreparation').value.trim() }); save(); render(true); toast('Сохранено в данные отделения'); };
A.yDel = b => { S.set.myY.splice(+b.dataset.i, 1); save(); render(true); };

reg({
  id: 'ysite', g: 'Назначения и катетеры', t: 'Совместимость в одной линии', s: 'Y-site: несовместимые пары, отдельный просвет',
  sum() { const r = yCheck(yLine()).filter(x => x.s === 'I'); return r.length ? `несовместимо: ${r.length}` : ''; },
  view() {
    const o = Object.entries(YK).map(([k, [t]]) => [k, t]).sort((x, y) => x[1].localeCompare(y[1], 'ru')); const opts = o.map(([k, t]) => `<option value="${k}">${t}</option>`).join('');
    const own = myY().length ? `<div class="rs">${myY().map((x, i) => `<div class="res ${YS[x.s][1]}"><span class="rl">${YK[x.a][0]} + ${YK[x.b][0]}${x.t ? `<small> · ${esc(x.t)}</small>` : ''}</span><span class="rv">${YS[x.s][0]} <button type="button" class="chip del" data-a="yDel" data-i="${i}" aria-label="Удалить">×</button></span></div>`).join('')}</div>` : '';
    return sec('Проверить пару', grid(sel('y_a', o, { l: 'Препарат / раствор 1', w: 1, def: 'fur' }), sel('y_b', o, { l: 'Препарат / раствор 2', w: 1, def: 'mdz' }))) + `<div id="out"></div>` +
      det(`Данные своего отделения${myY().length ? ' (' + myY().length + ')' : ''}`, `<p class="mini">Из таблицы аптеки или клинического фармаколога. Хранятся в профиле отделения. При расхождении проверьте концентрации, растворитель и источник.</p>${own}<div class="grid"><label class="fld w"><span class="fl">Препарат 1</span><span class="fi"><select id="yA">${opts}</select></span></label><label class="fld w"><span class="fl">Препарат 2</span><span class="fi"><select id="yB">${opts}</select></span></label><label class="fld w"><span class="fl">Результат</span><span class="fi"><select id="yS"><option value="I">Несовместимы</option><option value="U">Зависит от концентрации</option><option value="C">Совместимы</option></select></span></label><label class="fld w"><span class="fl">Источник / условия</span><span class="fi"><input id="yT" type="text" placeholder="например: таблица аптеки, до 1 мг/мл"></span></label><label class="fld w"><span class="fl">Концентрации и растворители</span><span class="fi"><input id="yPreparation" type="text"></span></label></div><button type="button" class="btn" data-a="ySave">Сохранить</button>`);
  },
  out() {
    const a = get('y_a') || 'fur', b = get('y_b') || 'mdz';
    const sources = a === b ? [] : yPairSources(a,b);
    const conflict = new Set(sources.map(x=>x.s)).size > 1;
    let h = a === b ? '<p class="mini">Выберите два разных препарата.</p>' : sources.length ? sources.map(r=>
      `<div class="call ${conflict && r.s === 'C' ? 'info' : YS[r.s][1]}">${ySrc(r.src)} <b>${YK[a][0]} + ${YK[b][0]}: ${YS[r.s][0]}</b><p class="mini">${esc(r.t || 'Концентрация и растворитель для этой записи не указаны. Уточните в источнике.')}</p></div>`
    ).join('') : call(`${YK[a][0]} + ${YK[b][0]} · данных в таблице нет.`,'warn');
    if (conflict) h = call('Источники расходятся. Сопоставьте концентрации и растворители перед совместным введением.','warn') + h;
    h += YSOLO.filter(x => x[0] === a || x[0] === b).map(x => `<p class="mini">${ySrc(x[2])} ${x[1]}</p>`).join('');
    const L = yLine(); const bad = yCheck(L);
    h += L.length ? sec('Сейчас у пациента', `<p class="mini">Проверено: ${L.map(x => `<b>${esc(x.n)}</b>${x.k.length ? '' : ' <span class="mut">(нет в таблице)</span>'}`).join(', ')}.</p>` +
      (bad.length ? `<p class="mini">Если вводятся одновременно:</p>` + bad.map(x => `<div class="call ${YS[x.s][1]}">${ySrc(x.src)} <b>${esc(x.x)} + ${esc(x.y)}</b>: ${YS[x.s][0]}${x.t ? ' — ' + esc(x.t) : ''}. ${x.s === 'I' || x.s === 'B' ? 'Разные просветы / линии.' : 'Проверить концентрации.'}</div>`).join('') : `<p class="mini">Несовместимых пар из таблицы не найдено.</p>`) +
      YSOLO.filter(([k]) => L.some(x => x.k.includes(k))).map(x => `<p class="mini">${ySrc(x[2])} ${x[1]}</p>`).join('')) : sec('Сейчас у пациента', `<p class="mini">Внутривенных препаратов сейчас нет (берутся инфузии, седация, назначения в/в, растворы в балансе за сутки).</p>`);
    h += call('Таблица частичная: матрица 50 препаратов для ОРИТ (VCH 2025, при принятых там концентрациях), хорошо описанные несовместимости из литературы и данные инструкций. <b>Отсутствие предупреждения не означает совместимость.</b> Она зависит от концентрации, растворителя, производителя; следите за помутнением и осадком в системе ниже Y-коннектора.', 'info');
    return h + basis([['i', 'Растворители и «не смешивать»: амиодарон, цефтриаксон, линезолид, дексмедетомидин, левосимендан, катехоламины, аминогликозиды, фенитоин, диазепам, пропофол, ИПП, меропенем, ПП', 'инструкции ГРЛС'], [false, 'Матрица 50 препаратов для ОРИТ (C — совместимы, I — несовместимы, концентрационно-зависимые, пустые клетки — не смешивать); при расхождении с другими источниками показан более осторожный вариант', 'Y-site Compatibility Critical Care Chart, Vancouver Coastal Health, ред. 27.08.2025'], [false, 'Пары с ИПП, ондансетроном, линезолидом, компонентами крови, растворами с кальцием', STD]]);
  }
});
