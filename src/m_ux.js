/* Удобство: группы по смыслу, частые разделы, «назад» по истории, связанные разделы */

// группы и порядок разделов на главной
const LAYOUT = [
  ['Пациент', ['pt', 'ward', 'round', 'dx', 'route', 'dyn']],
  ['Шкалы', ['sofa', 'gcs', 'apache', 'sc2']],
  ['Дыхание и ИВЛ', ['mv']],
  ['Гемодинамика и шок', ['cpr', 'vaso', 'infc', 'bolus', 'cvp', 'fick', 'cs']],
  ['Инфузия и баланс', ['bal', 'plan', 'sol']],
  ['Почки и ЗПТ', ['kidney', 'crrt']],
  ['Электролиты и КОС', ['k', 'na', 'ca', 'mg', 'phos', 'cl', 'abg']],
  ['Диабет и глюкоза', ['gluc', 'dka']],
  ['Кровь и гемостаз', ['trf', 'anem', 'coag', 'plt', 'pph', 'limb']],
  ['Неврология и седация', ['sed', 'tbi']],
  ['Питание', ['nutr', 'refeed']],
  ['Антибиотики', ['abx_emp', 'abx_dose', 'abx_cult', 'abx_tdm']],
  ['Профилактика', ['vte', 'sup']],
  ['Назначения и катетеры', ['meds', 'safe', 'ysite', 'lines']],
  ['Документы и данные', ['card', 'diary', 'sync', 'dept']],
];
GROUPS.splice(0, GROUPS.length, ...LAYOUT.map(x => x[0]));
{
  const ord = []; for (const [g, ids] of LAYOUT) for (const id of ids) if (MI[id]) { MI[id].g = g; ord.push(MI[id]); }
  const rest = MODS.filter(m => !ord.includes(m)); MODS.splice(0, MODS.length, ...ord, ...rest);
  for (const m of rest) if (m.g && !GROUPS.includes(m.g)) GROUPS.push(m.g);
}
Object.assign(ICON, {
  'Дыхание и ИВЛ': '<path d="M12 3v8M12 11c-2 0-6 2-6 7a2 2 0 0 0 4 0v-5M12 11c2 0 6 2 6 7a2 2 0 0 1-4 0v-5"/>',
  'Гемодинамика и шок': ICON['Гемодинамика'],
  'Почки и ЗПТ': '<path d="M9 4c-3 0-5 3-5 8s2 8 5 8 3-3 3-5-1-3-1-5 1-3 1-3-1-3-3-3ZM15 4c3 0 5 3 5 8s-2 8-5 8"/>',
  'Диабет и глюкоза': '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11ZM9 14h6"/>',
  'Кровь и гемостаз': ICON['Кровь'],
  'Неврология и седация': '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a3 3 0 0 0-3-1ZM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>',
  'Антибиотики': '<path d="M8 3h8v4l-2 2v10a2 2 0 0 1-4 0V9L8 7zM10 13h4"/>',
  'Назначения и катетеры': '<path d="M5 9h14v6H5zM9 9v6M4 12H2M22 12h-3"/>',
  'Документы и данные': ICON['Катетеры и карта'],
});

// счётчик посещений и история для кнопки «назад»
const NAV = []; let navBack = false;
{
  const g0 = go;
  go = function (v) {
    const id = MI[v] ? v : 'home';
    if (id !== view && !navBack) { NAV.push(view); if (NAV.length > 30) NAV.shift(); if (id !== 'home' && id !== 'quick' && MI[id] && MI[id].g) { (S.set.vis ||= {})[id] = (S.set.vis[id] || 0) + 1; save(); } }
    navBack = false;
    g0(v);
  };
}
A.back = () => { const prev = NAV.pop(); const t = prev && MI[prev] && prev !== view ? prev : 'home'; navBack = true; if (location.hash === '#' + t) { navBack = false; go(t); } else location.hash = '#' + t; };

// связанные разделы — внизу страницы
const REL = {
  route: ['dx', 'abx_emp', 'vaso', 'dka', 'pph', 'tbi', 'mv', 'cs', 'coag', 'round'],
  safe: ['meds', 'abx_dose', 'kidney', 'k', 'mg'],
  dx: ['route', 'sofa', 'abx_emp', 'mv', 'kidney', 'dka', 'cs'],
  trf: ['anem', 'coag', 'plt', 'ca', 'bal'],
  cpr: ['abg', 'k', 'vaso', 'lines'],
  round: ['sed', 'sc2', 'mv', 'lines', 'vte', 'sup', 'diary'],
  kidney: ['crrt', 'abx_dose', 'k', 'bal'], crrt: ['kidney', 'abx_dose', 'bal', 'nutr'], bal: ['plan', 'nutr', 'sol', 'kidney'], plan: ['bal', 'bolus', 'nutr'], bolus: ['bal', 'cvp', 'vaso'],
  vaso: ['infc', 'cs', 'fick', 'bolus'], infc: ['vaso', 'sed', 'gluc'], cs: ['vaso', 'fick', 'cvp'], fick: ['vaso', 'cs'], cvp: ['bolus', 'fick'],
  sofa: ['gcs', 'apache', 'abx_emp', 'vaso'], gcs: ['sed', 'tbi', 'sofa'], sed: ['gcs', 'mv', 'infc'], tbi: ['gcs', 'sed', 'na'], mv: ['sed', 'abg', 'dyn'],
  k: ['kidney', 'mg', 'phos', 'abg'], na: ['dka', 'bal', 'tbi'], ca: ['coag', 'pph'], mg: ['k', 'phos'], phos: ['refeed', 'mg', 'k', 'nutr'], refeed: ['nutr', 'phos', 'k', 'mg'], abg: ['k', 'dka', 'mv'], cl: ['abg', 'sol'],
  gluc: ['dka', 'nutr', 'infc'], dka: ['gluc', 'k', 'abg', 'na'], nutr: ['refeed', 'bal', 'gluc', 'sed'],
  anem: ['trf', 'coag', 'plt', 'pph'], coag: ['trf', 'plt', 'anem', 'pph', 'ca'], plt: ['trf', 'coag', 'anem'], pph: ['coag', 'anem', 'plt', 'ca'],
  abx_emp: ['abx_dose', 'abx_cult', 'meds'], abx_dose: ['abx_tdm', 'meds', 'kidney', 'crrt'], abx_cult: ['abx_dose', 'abx_emp', 'meds'], abx_tdm: ['abx_dose', 'kidney'],
  vte: ['meds', 'coag'], sup: ['meds'], meds: ['safe', 'ysite', 'abx_dose', 'vte', 'sup', 'infc'], lines: ['ysite', 'abx_emp', 'card'], ysite: ['meds', 'safe', 'lines', 'vaso'],
  dyn: ['quick', 'mv', 'card'], card: ['diary', 'dyn', 'sync'], diary: ['card', 'ward', 'round'], ward: ['round', 'diary', 'list'], pt: ['kidney', 'nutr', 'vte'],
};
{
  const r0 = render;
  render = function (keep) {
    r0(keep);
    const main = $('#main'); if (!main) return;
    const b = main.querySelector('.mh a.back'); if (b) { b.setAttribute('href', '#home'); b.dataset.a = 'back'; b.setAttribute('aria-label', 'Назад'); }
    const AL = { c: 'Категория', t: 'Уточнение', ml: 'Объём, мл', mg: 'Количество, мг', rate: 'Скорость, мл/ч', d: 'Значение', ty: 'Тип устройства', cat: 'Событие', site: 'Место', dt: 'Дата', note: 'Заметка' };
    main.querySelectorAll('[data-row]:not([aria-label])').forEach(e => { const k = e.dataset.row.split('.').pop(); e.setAttribute('aria-label', AL[k] || e.placeholder || k); });
    const sb = main.querySelector('#sbar'); if (sb) sb.title = 'Перейти к результату';
    const rel = (REL[view] || []).filter(id => MI[id] && !(typeof deptHidden === 'function' && deptHidden(id)));
    if (rel.length && !main.querySelector('.rel')) main.insertAdjacentHTML('beforeend', `<nav class="rel" aria-label="Связанные разделы"><h4>Связанные разделы</h4><div class="chips">${rel.map(id => `<a class="chip" href="#${id}">${MI[id].t}</a>`).join('')}</div></nav>`);
  };
}
// главная: «Часто открываете»
{
  const hv = MI.home.view;
  MI.home.view = function () {
    const v = S.set.vis || {}; const top = Object.entries(v).filter(([id]) => MI[id] && MI[id].g && !(typeof deptHidden === 'function' && deptHidden(id))).sort((a, b) => b[1] - a[1]).slice(0, 6).filter(x => x[1] >= 2);
    const fav = top.length >= 2 ? `<section class="grp fav"><h3>Часто открываете</h3><div class="chips">${top.map(([id]) => { let s = ''; try { s = MI[id].sum ? MI[id].sum() : ''; } catch (e) { } return `<a class="chip big" href="#${id}"><b>${MI[id].t}</b>${s ? `<small>${esc(String(s).replace(/<[^>]+>/g, ''))}</small>` : ''}</a>`; }).join('')}</div></section>` : '';
    const h = hv.call(this);
    const i = h.indexOf('<section class="grp">'); return i >= 0 ? h.slice(0, i) + fav + h.slice(i) : h + fav;
  };
}
