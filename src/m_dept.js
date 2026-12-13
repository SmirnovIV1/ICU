/* Настройки отделения (по желанию) и обезличивание при выгрузке (по желанию) */

const DEPT0 = {};
const deptOn = () => !!(S.set.dept && S.set.dept.on);
// применить профиль: концентрации по умолчанию в вазопрессорах и седации
function applyDept() {
  const d = deptOn() ? S.set.dept : null;
  for (const [tab, obj] of [['vaso', DRUGS], ['sed', SEDS]]) for (const [id, g] of Object.entries(obj)) {
    const k = tab + id; DEPT0[k] ||= { mg: g.mg, ml: g.ml };
    const o = d && d[tab] && d[tab][id]; g.mg = o && isN(o.mg) ? o.mg : DEPT0[k].mg; g.ml = o && isN(o.ml) ? o.ml : DEPT0[k].ml;
  }
}
const deptHidden = id => deptOn() && (S.set.dept.hide || []).includes(id);
const dpGet = path => path.split('.').reduce((o, k) => o == null ? undefined : o[k], S.set.dept || {});
function dpSet(path, v) { S.set.dept ||= {}; const ks = path.split('.'); let o = S.set.dept; for (let i = 0; i < ks.length - 1; i++) o = (o[ks[i]] ||= {}); if (v === null || v === '' || v === undefined) delete o[ks[ks.length - 1]]; else o[ks[ks.length - 1]] = v; }
const dpNum = (path, ph, u) => `<span class="fi"><input type="text" inputmode="decimal" data-dp="${path}" value="${isN(dpGet(path)) ? String(dpGet(path)).replace('.', ',') : ''}" placeholder="${ph}">${u ? `<em>${u}</em>` : ''}</span>`;

reg({
  id: 'dept', g: 'Катетеры и карта', t: 'Настройки отделения', s: 'по желанию: концентрации, смена, единицы, свои списки, скрыть разделы',
  sum() { return deptOn() ? (S.set.dept.name || 'профиль включён') : ''; },
  view() {
    const d = S.set.dept || {}; const on = deptOn();
    let h = `<p class="lead">Необязательно. Без профиля приложение работает со стандартными значениями. Профиль меняет только то, что подставляется по умолчанию, — расчёты и рекомендации остаются прежними. Профилем можно поделиться с коллегами своего отделения: данные пациентов в файл не попадают.</p>`;
    h += `<label class="tog"><input type="checkbox" data-a="dpOn" ${on ? 'checked' : ''}><span class="tg"></span><span class="tl"><span>Использовать настройки отделения</span></span></label>`;
    if (!on) return h + (Object.keys(d).length > 1 ? '<p class="mini">Профиль сохранён, но выключен — действуют стандартные значения.</p>' : '') + sec('Загрузить профиль коллег', dpImportUI());
    h += sec('Отделение', `<label class="fld w"><span class="fl">Название (будет в карте и Excel)</span><span class="fi"><input type="text" data-dp="name" value="${esc(d.name || '')}" placeholder="например, ОРИТ № 2, ГКБ № 1"></span></label>` +
      `<div class="grid"><label class="fld"><span class="fl">Начало смены (для баланса)</span><span class="fi"><select data-dp="shiftH">${[6, 7, 8, 9, 10].map(x => `<option value="${x}" ${+(d.shiftH ?? 8) === x ? 'selected' : ''}>${String(x).padStart(2, '0')}:00</option>`).join('')}</select></span></label><label class="fld"><span class="fl">Единицы ЦВД</span><span class="fi"><select data-dp="cvpU">${[['mm', 'мм рт. ст.'], ['cm', 'см вод. ст.'], ['mmw', 'мм вод. ст.']].map(([v, t]) => `<option value="${v}" ${(d.cvpU || 'mm') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></span></label></div>`);
    h += sec('Вазопрессоры и инотропы: разведение отделения', `<div class="dpt">${Object.entries(DRUGS).map(([id, g]) => `<div class="dpr"><span>${g.t}</span>${dpNum('vaso.' + id + '.mg', fmt(DEPT0['vaso' + id].mg, 2), g.U ? 'ЕД' : 'мг')}<i>в</i>${dpNum('vaso.' + id + '.ml', fmt(DEPT0['vaso' + id].ml), 'мл')}</div>`).join('')}</div><p class="mini">Заполните количество и итоговый объём, чтобы подставлять разведение кнопкой в калькуляторе. Для норадреналина проверьте, указано ли количество по основанию или по тартрату, и выберите соответствующий режим в калькуляторе.</p>`);
    h += sec('Седация и анальгезия: разведение по умолчанию', `<div class="dpt">${Object.entries(SEDS).map(([id, g]) => `<div class="dpr"><span>${g.t}</span>${dpNum('sed.' + id + '.mg', fmt(DEPT0['sed' + id].mg, 2), 'мг')}<i>в</i>${dpNum('sed.' + id + '.ml', fmt(DEPT0['sed' + id].ml), 'мл')}</div>`).join('')}</div>`);
    h += sec('Инсулин', `<div class="grid"><label class="fld"><span class="fl">Концентрация в шприце</span>${dpNum('insConc', '1', 'ЕД/мл')}</label><label class="fld"><span class="fl">Алгоритм НВИИ по умолчанию</span><span class="fi"><select data-dp="insAlg">${[1, 2, 3, 4].map(x => `<option value="${x}" ${+(d.insAlg || 1) === x ? 'selected' : ''}>Алгоритм ${x}</option>`).join('')}</select></span></label></div><p class="mini">При АКШ, трансплантации, глюкокортикоидах и > 80 ЕД/сут алгоритм 2 выбирается всё равно (по «Алгоритмам» СД).</p>`);
    const hide = d.hide || [];
    h += sec('Разделы на главной', `<p class="mini">Снимите отметку с разделов, которые в отделении не нужны (например, «Послеродовое кровотечение» в нейрореанимации). Они останутся доступны через поиск.</p>` + GROUPS.map(g => { const ms = MODS.filter(m => m.g === g && m.id !== 'dept'); return ms.length ? det(g, ms.map(m => `<label class="tog"><input type="checkbox" data-a="dpHide" data-id="${m.id}" ${hide.includes(m.id) ? '' : 'checked'}><span class="tg"></span><span class="tl"><span>${m.t}</span></span></label>`).join('')) : ''; }).join(''));
    h += sec('Свои списки', `<p class="mini">Входят в профиль: свои растворы в «Гидробалансе» (${(S.set.my || []).length}) свои препараты в «Назначениях» (${(S.set.myMeds || []).length}) свои пресеты в «Калькуляторе инфузий» (${(S.set.myInf || []).length}) свои продукты питания (${(S.set.myNut || []).length}) и данные о совместимости (${(S.set.myY || []).length}). Они пополняются сами, когда вы их добавляете.</p>`);
    h += sec('Поделиться профилем', `<div class="row wrap"><button type="button" class="btn" data-a="dpExport">Сохранить профиль (.json)</button><button type="button" class="btn ghost" data-a="dpReset">Сбросить профиль</button></div>` + dpImportUI());
    return h;
  }
});
function dpImportUI() { return `<label class="drop"><input type="file" accept=".json,application/json" id="dpFile"><b>Загрузить профиль отделения</b><span>файл от коллеги — данные пациентов не меняются</span></label>`; }
A.dpOn = b => { S.set.dept ||= {}; S.set.dept.on = b.checked; if (b.checked && isN(S.set.dept.shiftH)) S.set.shiftH = +S.set.dept.shiftH; applyDept(); save(); render(true); };
A.dpHide = b => { const h = (S.set.dept.hide ||= []); const id = b.dataset.id; S.set.dept.hide = b.checked ? h.filter(x => x !== id) : [...new Set([...h, id])]; save(); render(true); };
A.dpExport = () => { const blob = new Blob([JSON.stringify({ app: 'icu-ref', kind: 'dept', v: APP_VER, dept: { ...S.set.dept, on: true }, my: S.set.my || [], myMeds: S.set.myMeds || [], myInf: S.set.myInf || [], myNut: S.set.myNut || [], myY: S.set.myY || [] }, null, 1)], { type: 'application/json' }); saveFile(blob, `profil-otdeleniya-${((S.set.dept || {}).name || 'ORIT').replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40)}.json`); };
A.dpReset = () => dlg('<p>Сбросить профиль отделения? Свои растворы и препараты останутся.</p>', [{ t: 'Отмена', cls: 'ghost' }, { t: 'Сбросить', cls: 'danger', f: () => { S.set.dept = { on: false }; applyDept(); save(); render(true); } }]);
function dpImport(txt) {
  let o; try { o = JSON.parse(txt); } catch (e) { toast('Не удалось прочитать файл'); return; }
  if (!o || o.kind !== 'dept' || !o.dept) { toast('Это не профиль отделения'); return; }
  const record = x => x && typeof x === 'object' && !Array.isArray(x);
  if (!record(o.dept) || (o.dept.hide != null && !Array.isArray(o.dept.hide)) ||
      ['my','myMeds','myInf','myNut','myY'].some(k => o[k] != null && !(Array.isArray(o[k]) && o[k].every(record))) ||
      (o.myInf || []).some(x => typeof x.n !== 'string' || !isN(x.a) || x.a <= 0 || !isN(x.v) || x.v <= 0 ||
        !Object.hasOwn(IA,x.au) || !Object.hasOwn(IU,x.u) || IA[x.au][0] !== IU[x.u][1] ||
        (x.rangeUnit && !Object.hasOwn(IU,x.rangeUnit)) || (x.r != null && !(Array.isArray(x.r) && x.r.every(isN))))) {
    return toast('Проверьте структуру профиля и единицы инфузий.');
  }
  dlg(`<h3>Профиль «${esc(o.dept.name || 'без названия')}»</h3><p>Заменить ваши настройки отделения? Свои растворы (${(o.my || []).length}) и препараты (${(o.myMeds || []).length}) из профиля добавятся к вашим. Данные пациентов не изменятся.</p>`, [{ t: 'Отмена', cls: 'ghost' }, { t: 'Загрузить', f: () => {
    S.set.dept = { ...o.dept, on: true }; if (isN(S.set.dept.shiftH)) S.set.shiftH = +S.set.dept.shiftH;
    const merge = (a, b, key) => { const r = [...(a || [])]; for (const x of b || []) if (!r.some(y => key(y) === key(x))) r.push(x); return r; };
    S.set.my = merge(S.set.my, o.my, x => x.n + '|' + x.ml); S.set.myMeds = merge(S.set.myMeds, o.myMeds, x => x.name + '|' + x.form + '|' + x.dose); S.set.myInf = merge(S.set.myInf, o.myInf, x => x.n); S.set.myNut = merge(S.set.myNut, o.myNut, x => x.n + '|' + x.c); S.set.myY = merge(S.set.myY, o.myY, x => x.a + '|' + x.b);
    applyDept(); save(); render(true); toast('Профиль загружен');
  } }]);
}
document.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'dpFile' && el.files && el.files[0]) { const r = new FileReader(); r.onload = () => dpImport(r.result); r.readAsText(el.files[0]); el.value = ''; return; }
  if (el.dataset && el.dataset.dp) {
    const p = el.dataset.dp; const v = el.tagName === 'SELECT' ? el.value : p === 'name' ? el.value.trim() : parse(el.value);
    dpSet(p, (p === 'shiftH' || p === 'insAlg') ? +v : v); if (p === 'shiftH') S.set.shiftH = +v;
    applyDept(); save(); toast('Сохранено');
  }
});

/* ---------- обезличивание при выгрузке (по желанию) ---------- */
const initials = s => (s || '').trim().split(/[\s.]+/).filter(Boolean).map(w => w[0].toUpperCase() + '.').join('') || 'Пациент';
function withAnon(fn) {
  if (!S.set.anon) return fn();
  const p = P(); const keep = { name: p.name, hist: p.hist, bed: p.bed };
  p.name = initials(p.name); p.hist = ''; p.bed = '';
  const logs=Object.values(p.days).filter(d=>d.calcLog).map(d=>[d,d.calcLog]);
  for(const [d] of logs)delete d.calcLog;
  try { return fn(); } finally { Object.assign(p, keep); for(const [d,log] of logs)d.calcLog=log; }
}
const anonTog = () => `<label class="tog"><input type="checkbox" data-a="anonT" ${S.set.anon ? 'checked' : ''}><span class="tg"></span><span class="tl"><span>Обезличить при выгрузке</span><small>в Excel, PDF, тексте и файле пациента: инициалы вместо ФИО, без № истории и койки. Проверьте свободный текст вручную. Полная резервная копия сохраняет исходные данные всех пациентов.</small></span></label>`;
A.anonT = b => { S.set.anon = b.checked; save(); render(true); };
for (const k of ['xlsx', 'pdf', 'copyCard', 'exportOne']) { const f = A[k]; if (f) A[k] = (...a) => withAnon(() => f(...a)); }
// вставить переключатель в «Карту» и «Перенос»
for (const id of ['card', 'sync']) { const v = MI[id] && MI[id].view; if (v) MI[id].view = function () { return anonTog() + v.call(this); }; }
// название отделения — в карту и Excel
{ const cd = cardData; cardData = function () { const r = cd(); if (deptOn() && S.set.dept.name) r.unshift({ t: 'Отделение', rows: [['Отделение', S.set.dept.name]] }); return r; }; }
