/* Замеры по времени, динамика за сутки и по суткам, журнал ИВЛ и отлучение */
const OBS_G = [
  ['Гемодинамика', ['sbp', 'dbp', 'map', 'hr', 'cvp', 'icp', 'spo2', 'rr', 't']],
  ['Газы и КОС', ['fio2', 'pao2', 'paco2', 'ph', 'hco3', 'be', 'lac', 'sao2', 'scvo2', 'pvco2']],
  ['Кровь', ['hb', 'hct', 'plt', 'wbc', 'crp', 'pct']],
  ['Коагуляция', ['inr', 'pti', 'aptt', 'fib']],
  ['Биохимия', ['cr', 'urea', 'bili', 'alb', 'glu', 'ket', 'na', 'k', 'cl', 'ca', 'cai', 'mg', 'cys']],
];
const tLbl = t => t || 'б/вр';
// значение показателя на момент t: последний замер не позже t (в тех же сутках)
function valAt(k, t, d = D()) { const a = hist(k, d); let r = null; for (const x of a) { if ((x.t || '') <= (t || '')) r = x; } return r; }
function dayTimes(d = D()) { const s = new Set(); for (const [, ks] of OBS_G) for (const k of ks) for (const x of hist(k, d)) s.add(x.t || ''); return [...s].sort(); }
function oxygenRatioAt(key, time, d = D()) {
  const reading = valAt(key,time,d), oxygen = valAt('fio2',time,d);
  if (!reading || !oxygen || (reading.t || '') !== time || (time && !oxygen.t)) return null;
  const fraction = fio2f(oxygen.v);
  if (!(fraction > 0) || !(reading.v > 0) || (key === 'spo2' && reading.v > 97)) return null;
  return {value:reading.v / fraction,reading,oxygen,fraction};
}
function oxygenRatioDetails(key, ratio) {
  const label = key === 'pao2' ? 'PaO₂' : 'SpO₂';
  const unit = key === 'pao2' ? 'мм рт. ст.' : '%';
  return [
    `${label}: ${fmt(ratio.reading.v, 2)} ${unit}, ${ratio.reading.t || 'время не указано'}. FiO₂: ${fmt(ratio.oxygen.v, 2)} %, ${ratio.oxygen.t || 'время не указано'}.`,
    `${fmt(ratio.reading.v, 2)} / ${fmt(ratio.fraction, 4)} ≈ ${fmt(ratio.value, 2)}.`,
    ratio.reading.t !== ratio.oxygen.t ? 'FiO₂ взята из предшествующего замера этих суток. Проверьте, что к моменту пробы она не изменилась.' : ''
  ];
}
const OBS_HILLIER = ['https://pubmed.ncbi.nlm.nih.gov/10225241/', 'Hillier и соавт. · поправка натрия при гипергликемии, 1999'];
const OBS_CA = ['https://jamanetwork.com/journals/jamanetworkopen/fullarticle/2829419', 'Desgagnés и соавт. · ограничения поправки кальция на альбумин, 2025'];

// Вычисления и пояснения используют один набор замеров.
function derivedAt(t, d = D(), details = null) {
  const values = {};
  const measurement = key => {
    if (!(key in values)) values[key] = valAt(key,t,d);
    return values[key];
  };
  const v = key => measurement(key)?.v ?? null;
  const own = key => !!measurement(key) && (measurement(key).t || '') === t;
  const f = key => fmt(v(key), 3);
  const r = {};
  const include = (key, value, inputs, formula, source = null, notes = []) => {
    if (!isN(value)) return;
    r[key] = value;
    if (details) details[key] = {inputs, formula:formula(), source, notes};
  };
  const a = measurement('sbp'), b = measurement('dbp'), map = measurement('map');
  const paired = a && b && (a.t || '') === (b.t || '');
  const pressure = paired ? C.mapCalc(a.v,b.v) : null;
  const pressureFormula = () => `(${f('sbp')} + 2 × ${f('dbp')}) / 3`;
  if (!own('map') && own('sbp') && own('dbp')) include('mapc',pressure,['sbp','dbp'],pressureFormula);
  if (own('hr')) include('si',C.shockIndex(v('hr'),v('sbp')),['hr','sbp'],() => `${f('hr')} / ${f('sbp')}`);
  if (own('icp') || own('map') || (own('sbp') && own('dbp'))) {
    const useMeasured = map && (!paired || (map.t || '') >= (a.t || ''));
    const mean = useMeasured ? map.v : pressure;
    if (isN(mean) && isN(v('icp'))) include('cpp',mean-v('icp'),
      useMeasured ? ['map','icp'] : ['sbp','dbp','icp'],
      () => `${useMeasured ? f('map') : pressureFormula()} − ${f('icp')}`,
      null,[useMeasured ? 'Среднее АД измерено.' : 'Среднее АД рассчитано по паре давлений с одинаковым временем.']);
  }
  const pf = oxygenRatioAt('pao2',t,d), sf = oxygenRatioAt('spo2',t,d);
  if (pf) r.pf = pf.value;
  if (sf) r.sf = sf.value;
  if (own('na') || own('cl') || own('hco3')) {
    const ag = C.ag(v('na'),v('cl'),v('hco3'));
    const agFormula = () => `${f('na')} − (${f('cl')} + ${f('hco3')})`;
    include('ag',ag,['na','cl','hco3'],agFormula,ABG_SOURCE);
    if (isN(v('alb'))) include('agc',C.agCorr(ag,v('alb')),['na','cl','hco3','alb'],
      () => `${agFormula()} + 0,25 × (40 − ${f('alb')})`,ABG_SOURCE);
  }
  if ((own('na') || own('cl')) && isN(v('na')) && isN(v('cl'))) include('nacl',v('na')-v('cl'),['na','cl'],() => `${f('na')} − ${f('cl')}`);
  if (own('ca') && isN(v('alb'))) include('cac',C.caCorr(v('ca'),v('alb')),['ca','alb'],
    () => `${f('ca')} + 0,02 × (40 − ${f('alb')})`,OBS_CA,['Расчётная оценка. В ОРИТ предпочтителен измеренный ионизированный кальций.']);
  if (own('na') && v('glu') > 10 && isN(v('na'))) {
    for (const [key,k,label,source] of [['nac',1.6,'1,6',DM_ALG_2026],['nac24',2.4,'2,4',OBS_HILLIER]]) include(key,
      C.naCorrGlu(v('na'),v('glu'),k),['na','glu'],() => `${f('na')} + ${label} × (${f('glu')} − 5,5) / 5,5`,source);
  }
  if (own('na') || own('k') || own('glu')) include('eosm',C.effOsm(v('na'),v('k'),v('glu')),
    ['na','k','glu'],() => `2 × (${f('na')} + ${f('k')}) + ${f('glu')}`,DM_ALG_2026);
  return r;
}
const DER = [['cpp', 'ЦПД (среднее АД − ВЧД)', 'мм рт. ст.', 0], ['eosm', 'Осмолярность с K⁺ (Алгоритмы СД)', 'мОсм/л', 0], ['mapc', 'Среднее АД расчётное', 'мм рт. ст.', 0], ['si', 'Шоковый индекс', 'ЧСС / АДс', 2], ['pf', 'PaO₂/FiO₂', '', 0], ['sf', 'SpO₂/FiO₂', '', 0], ['ag', 'Анионная разница', 'ммоль/л', 0], ['agc', 'АР с поправкой на альбумин', 'ммоль/л', 1], ['nacl', 'Na − Cl', 'ммоль/л', 0], ['cac', 'Ca скорректированный', 'ммоль/л', 2], ['nac', 'Na с поправкой на глюкозу (1,6)', 'ммоль/л', 1], ['nac24', 'Na с поправкой на глюкозу (2,4, справочно)', 'ммоль/л', 1]];
function obsDerivedDetails(t,d,values,details) {
  return DER.filter(([key]) => details[key]).map(([key,title,unit]) => {
    const {inputs,formula,source,notes} = details[key];
    const records = inputs.map(k => [k,valAt(k,t,d)]);
    const slots = new Set(records.map(([,point]) => point.t || ''));
    return calcDetails(title, [
      ...records.map(([k,point]) => `${lab(k)}: ${fmt(point.v, 3)} ${F[k]?.u || ''} · ${point.t || 'время не указано'}.`),
      `${formula} ≈ ${fmt(values[key], 3)} ${unit}.`,
      slots.size > 1 ? 'Исходные значения записаны в разное время. Проверьте, что их можно сопоставлять.' : '',
      ...notes
    ],source);
  }).join('');
}
// SOFA: P/F по каждому замеру, худшее за сутки
function pfWorst() { const a = dayTimes().map(t => derivedAt(t).pf).filter(isN); return a.length ? Math.min(...a) : null; }

reg({
  id: 'dyn', g: 'Катетеры и карта', t: 'Динамика и замеры', s: 'все замеры за сутки, графики по суткам',
  sum() { const n2 = dayTimes().filter(Boolean).length; return n2 ? `замеров за сутки: ${n2}` : ''; },
  view() {
    const tab = S.set.dynTab || 'day';
    let h = `<div class="tabs2" role="tablist"><button type="button" role="tab" aria-selected="${tab === 'day'}" data-a="dynTab" data-k2="day">За сутки ${dShort(P().day)}</button><button type="button" role="tab" aria-selected="${tab === 'days'}" data-a="dynTab" data-k2="days">По суткам</button></div>`;
    if (tab === 'day') {
      h += `<a class="btn" href="#quick">+ Новый замер (время, АД, газы, анализы)</a>`;

    } else {
      const sel = S.set.dyn || ['cum', 'sofa2', 'hb', 'plt', 'cr', 'lac'];
      h += `<div class="chips">${DYN.map(([k, t]) => `<button type="button" class="chip${sel.includes(k) ? ' on' : ''}" data-a="dynT" data-k2="${k}">${t}</button>`).join('')}</div><div class="togs">${tog('dyn_all', 'Показывать все замеры, а не последнее значение суток')}</div>`;
    }
    return h + `<div id="out"></div>`;
  },
  out() { return (S.set.dynTab || 'day') === 'day' ? obsDayOut() : obsDaysOut(); }
});
function obsForm() {
  const now = P().day === today() ? hhmm() : '12:00';
  return sec('Новый замер', `<div class="grid"><label class="fld"><span class="fl">Время</span><span class="fi"><input type="time" id="of_t" value="${now}"></span></label><label class="fld w"><span class="fl">Вазопрессоры в момент измерения АД</span><span class="fi"><input type="text" id="of_vp" value="${esc(vasoNow())}" data-init="${esc(vasoNow())}" placeholder="без вазопрессоров"></span><small>подставлено из текущих инфузий — поправьте, если дозы были другими</small></label></div>` +
    OBS_G.map(([g, ks], i) => det(g, `<div class="grid">${ks.map(k => `<label class="fld"><span class="fl">${lab(k)}</span><span class="fi"><input type="text" inputmode="decimal" data-of="${k}"><em>${k === 'cvp' ? 'мм рт. ст.' : (F[k] && F[k].u) || ''}</em></span></label>`).join('')}</div>`, i === 0)).join('') +
    `<div class="row wrap"><button type="button" class="btn" data-a="obsSave">Сохранить замер</button><button type="button" class="btn ghost" data-a="obsClose">Отмена</button></div><p class="mini">Заполните только то, что измерено в это время. Расчёты (САД, P/F, шоковый индекс, анионная разница) пересчитаются для этого времени.</p>`);
}
A.obsOpen = () => { location.hash = '#quick'; };
A.obsClose = () => { S.set.obsForm = 0; save(); render(true); };
A.obsSave = () => {
  const t = $('#of_t').value || ''; const ve = $('#of_vp'); let vp = ve.value.trim();
  if (vp === ve.dataset.init && t) vp = vasoStr(infDoses(t)); // доза на момент замера по журналу смен скорости
  vp = vp || 'без вазопрессоров'; let n2 = 0;
  if ([...document.querySelectorAll('[data-of]')].some(el => !validNumber(el))) { toast('Проверьте выделенное поле'); return; }
  document.querySelectorAll('[data-of]').forEach(el => { const v = parse(el.value); if (isN(v)) { recordObs(el.dataset.of, v, t, D(), vp); n2++; } });
  if (!n2) { toast('Ничего не введено'); return; }
  S.set.obsForm = 0; save(); render(true); toast(`Замер ${t}: ${n2} показ.`);
};
A.dynTab = x => { S.set.dynTab = x.dataset.k2; save(); render(true); };
A.obsSel = x => { const k = x.dataset.k2; const s = S.set.obsSel || ['map', 'hr', 'spo2', 'lac']; S.set.obsSel = s.includes(k) ? s.filter(z => z !== k) : [...s, k]; save(); render(true); };
A.dynT = x => { const k = x.dataset.k2; const s = S.set.dyn || ['cum', 'sofa2', 'hb', 'plt', 'cr', 'lac']; S.set.dyn = s.includes(k) ? s.filter(z => z !== k) : [...s, k]; save(); render(true); };
// правка одного замера
A.obsEd = x => {
  const k = x.dataset.k2, t = x.dataset.t; const d = D(); d.h ||= {};
  if (!d.h[k] || !d.h[k].length) d.h[k] = isN(d.f[k]) ? [{ t: '', v: d.f[k], ts: 0 }] : [];
  const pt = x.dataset.id ? d.h[k].find(z => z.id === x.dataset.id) : d.h[k].find(z => (z.t || '') === t); if (!pt) return;
  dlg(`<h3>${lab(k)}</h3><div class="grid"><label class="fld"><span class="fl">Время</span><span class="fi"><input type="time" id="oe_t" value="${pt.t || ''}"></span></label><label class="fld"><span class="fl">Значение</span><span class="fi"><input type="text" inputmode="decimal" id="oe_v" data-measurement="${k}" value="${String(k === 'fio2' ? fio2Percent(pt.v) : pt.v).replace('.', ',')}"></span></label>${BPK.has(k) ? `<label class="fld w"><span class="fl">Вазопрессоры в этот момент</span><span class="fi"><input type="text" id="oe_vp" value="${esc(pt.vp || '')}"></span></label>` : ''}</div>`,
    [{ t: 'Удалить', cls: 'danger', f: () => { d.h[k].splice(d.h[k].indexOf(pt), 1); if (!d.h[k].length) { delete d.h[k]; delete d.f[k]; } else syncF(d, k); save(); render(true); } }, { t: 'Отмена', cls: 'ghost' }, { t: 'Сохранить', f: () => { const input = $('#oe_v'); const v = k === 'fio2' ? fio2Percent(parse(input.value)) : parse(input.value); if (!isN(v)) { $('#dlg').hidden = false; validNumber($('#oe_v')); $('#oe_v').reportValidity(); return; } pt.v = v; pt.t = $('#oe_t').value || ''; pt.ts = pt.ts || 1; if ($('#oe_vp')) pt.vp = $('#oe_vp').value.trim(); syncF(d, k); save(); render(true); } }]);
  updateLabFlags();
};
function tChart(pts, unit) {
  const W = 360, H = 120, pl = 26, pr = 26, pt = 18, pb = 18;
  const mins = t => { if (!t) return 0; const [a, b] = t.split(':').map(Number); return a * 60 + b; };
  const xs = pts.map(p => p.x ?? mins(p.t)); let x0 = Math.min(...xs), x1 = Math.max(...xs); if (x0 === x1) { x0 -= 30; x1 += 30; }
  const vs = pts.map(p => p.v); let mn = Math.min(...vs), mx = Math.max(...vs); if (mn === mx) { mn -= 1; mx += 1; }
  const X = v => pl + (v - x0) / (x1 - x0) * (W - pl - pr), Y = v => pt + (1 - (v - mn) / (mx - mn)) * (H - pt - pb);
  const step = Math.ceil(pts.length / 6);
  return `<svg class="chart sp" viewBox="0 0 ${W} ${H}" role="img"><polyline class="cl" points="${pts.map((p, i) => X(xs[i]) + ',' + Y(p.v)).join(' ')}"/>${pts.map((p, i) => `<circle class="cd${p.vp ? ' vpd' : ''}" cx="${X(xs[i])}" cy="${Y(p.v)}" r="3.5"/>${i % step === 0 || i === pts.length - 1 ? `<text class="tx" x="${X(xs[i])}" y="${Y(p.v) - 7}">${fmt(p.v, Math.abs(p.v) < 10 ? 2 : 0)}</text><text class="tx" x="${X(xs[i])}" y="${H - 3}">${p.lbl || tLbl(p.t)}</text>` : ''}`).join('')}</svg>`;
}
const DEC = { ph: 2, lac: 1, k: 1, glu: 1, ket: 1, t: 1, hb: 0, inr: 2, cai: 2, ca: 2, mg: 2, cr: 0, crp: 0, pct: 2, bili: 0, alb: 0, hco3: 0, be: 1, cl: 0, cvp: 0, scvo2: 0 };
const OBAND = { map: [65, null, 'САД ≥ 65 (КР «Сепсис»)'], lac: [null, 2, 'лактат ≤ 2 (КР «Сепсис»)'], glu: [7.8, 10, '7,8–10 в ОРИТ («Алгоритмы» СД)'], hb: [70, null, '≥ 70 г/л (КР «Сепсис»)'] };
function obsSeries(ks, d = D(), day = P().day) {
  return ks.map((k, i) => { const b = OBAND[k]; let pts = hist(k, d).filter(x => x.t).map(x => ({ x: tAt(day, x.t), v: x.v, note: BPK.has(k) && x.vp ? x.vp : '' }));
    if (k === 'map') for (const t of dayTimes(d)) { if (!t) continue; const m = derivedAt(t, d).mapc; if (isN(m) && !pts.some(p => p.x === tAt(day, t))) { const sv = hist('sbp', d).find(x => x.t === t); pts.push({ x: tAt(day, t), v: m, note: 'расч.' + (sv && sv.vp ? '; ' + sv.vp : '') }); } }
    return { k, t: lab(k), u: k === 'cvp' ? '' : (F[k] && F[k].u) || '', dec: DEC[k] ?? 0, c: PAL[i % PAL.length], band: b ? [b[0], b[1]] : null, bandT: b && b[2], pts: pts.filter(p => p.x) }; });
}
A.dynHl = x => { S.set.dynHl = x.dataset.k2; save(); render(true); };
A.obsHl = x => { S.set.obsHl = x.dataset.k2; save(); render(true); };
A.obsMore = () => { S.set.obsMore = !S.set.obsMore; save(); render(true); };
function obsDayOut() {
  const d = D(); const times = dayTimes();
  if (!times.length) return call('За эти сутки замеров нет. Значения появляются здесь, когда вы вводите их в любом разделе (время ставится автоматически) или через «Новый замер».', 'info');
  const avail = OBS_G.flatMap(([, ks]) => ks).filter(k => hist(k).some(x => x.t) || (k === 'map' && hist('sbp').some(x => x.t) && hist('dbp').length));
  const sel = (S.set.obsSel || ['map', 'hr', 'spo2', 'lac']).filter(k => avail.includes(k));
  const ser = obsSeries(sel); const hl = S.set.obsHl === '' ? '' : sel.includes(S.set.obsHl) ? S.set.obsHl : sel[0];
  let h = sec('График за сутки', (sel.length ? mCards(ser, hl, 'obsHl', 'obsMore') : '<p class="mini">Выберите показатели ниже.</p>') + (S.set.obsMore || !sel.length ? `<div class="chips">${avail.map(k => `<button type="button" class="chip${sel.includes(k) ? ' on' : ''}" data-a="obsSel" data-k2="${k}">${lab(k)}</button>`).join('')}</div>` : '') + (sel.length ? mChart('obs', ser, { sel: hl }) : '') + (sel.some(k => BPK.has(k)) ? '<p class="mini">У точек АД в подписи — вазопрессоры на момент замера.</p>' : ''));
  const calculationDetails = times.map(() => ({}));
  const der = times.map((t,i) => derivedAt(t,d,calculationDetails[i]));
  const oxygenDetails = times.flatMap(t => [
    ['pao2','PaO₂/FiO₂'],['spo2','SpO₂/FiO₂']
  ].flatMap(([key,label]) => {
    const ratio = oxygenRatioAt(key,t,d);
    return ratio ? [calcDetails(label + ' · ' + (t || 'время не указано'),oxygenRatioDetails(key,ratio))] : [];
  }));
  let rows = '';
  for (const [g, ks] of OBS_G) {
    const has = ks.filter(k => hist(k).length); if (!has.length) continue;
    rows += `<tr class="grh"><td colspan="${times.length + 1}">${g}</td></tr>`;
    for (const k of has) {
      const points = hist(k);
      rows += `<tr><td>${lab(k)}</td>${times.map(t => {
        const matches = points.filter(p => (p.t || '') === t);
        return '<td>' + matches.map(p => `<button class="chip" data-a="obsEd" data-k2="${k}" data-t="${esc(t)}" data-id="${esc(p.id || '')}">${fmt(p.v, 6)}${BPK.has(k) && p.vp ? '<small>' + esc(p.vp) + '</small>' : ''}</button>`).join(' ') + '</td>';
      }).join('')}</tr>`;
    }
  }
  const dr = DER.filter(([k]) => der.some(x => isN(x[k])));
  if (dr.length) { rows += `<tr class="grh"><td colspan="${times.length + 1}">Пересчёт по каждому замеру</td></tr>` + dr.map(([k, t, u, dg]) => `<tr class="der"><td>${t}</td>${der.map(x => `<td>${isN(x[k]) ? fmt(x[k], dg) : ''}</td>`).join('')}</tr>`).join(''); }
  h += sec('Все замеры за сутки', `<div class="scroll"><table class="tb otab"><thead><tr><th>Показатель</th>${times.map(t => `<th>${tLbl(t)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div><p class="mini">Нажмите на значение, чтобы исправить время, значение или удалить замер. В разделах-калькуляторах используется последний замер; SOFA по умолчанию берёт худшие значения суток. Под АД — вазопрессоры в момент измерения.</p>`);
  const groups = times.map((t,i) => {
    const content = obsDerivedDetails(t,d,der[i],calculationDetails[i]);
    return content ? det(t || 'Время не указано', content) : '';
  }).join('');
  if (groups) h += sec('Формулы и исходные замеры',groups);
  if (oxygenDetails.length || hist('pao2',d).length || hist('spo2',d).length) h += sec('Замеры для P/F и S/F',
    '<p class="mini">Для замера с временем FiO₂ берётся в тот же момент либо из ближайшей предшествующей записи этих суток с указанным временем.</p>' + oxygenDetails.join(''));
  return h;
}
function obsDaysOut() {
  const sel = S.set.dyn || ['cum', 'sofa2', 'hb', 'plt', 'cr', 'lac'];
  const all = on('dyn_all'); const p = P(); const ks = Object.keys(p.days).sort();
  const ser = dynSeries();
  const vis = ser.filter(s => sel.includes(s.k) && s.pts.length);
  const cs = vis.map((s, i) => {
    let pts;
    if (all && TRACK.has(s.k)) pts = ks.flatMap(iso => hist(s.k,p.days[iso]).filter(x => x.t)
      .map(x => ({x:tAt(iso,x.t),v:x.v,note:x.vp || ''})));
    else pts = s.pts.map(x => ({x:tAt(x.d,'12:00'),v:x.v,note:x.note || ''}));
    const b = OBAND[s.k];
    return { k: s.k, t: s.t, u: s.u, dec: DEC[s.k] ?? (Math.abs(s.pts[s.pts.length - 1].v) < 10 ? 1 : 0), c: PAL[i % PAL.length], band: b ? [b[0], b[1]] : null, bandT: b && b[2], pts: pts.filter(q => q.x && isN(q.v)) };
  });
  const hl = S.set.dynHl === '' ? '' : vis.some(s => s.k === S.set.dynHl) ? S.set.dynHl : (vis[0] || {}).k;
  const marks = (p.events || []).map(e => ({ x: tAt(e.d, '12:00'), t: (EVT[e.cat] || '').split(' /')[0].split(' (')[0] })).filter(m => m.x);
  let h = vis.length ? sec('График по суткам', mCards(cs, hl, 'dynHl') + mChart('days', cs, { sel: hl, marks }) + `<p class="mini">${all ? 'График замеров использует только указанное время. Суточные итоги показаны на середине даты.' :
    'Дневные точки расположены на середине даты. Время замеров смотрите в таблице.'} Пунктир — события. Показатели выбираются кнопками выше.</p>`) : call('Выберите показатели выше — данных по ним пока нет.', 'info');
  const days = ks.slice().reverse(); const withData = ser.filter(s => s.pts.length);
  if (withData.length) h += sec('Последние замеры и итоги суток', `<div class="scroll"><table class="tb dyt"><thead><tr><th>Показатель</th>${days.map((d, i) => `<th>${dShort(d)}${i === 0 ? ' ←' : ''}</th>`).join('')}</tr></thead><tbody>${withData.map(s => `<tr><td>${s.t}</td>${days.map(d => { const q = s.pts.find(x => x.d === d); return `<td>${q ? fmt(q.v, DEC[s.k] ?? (Math.abs(q.v) < 10 ? 2 : 0)) +
    (q.note ? '<small class="osm">' + esc(q.note) + '</small>' : '') : '—'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`);
  const ev = (p.events || []).slice().sort((a, b) => a.d < b.d ? -1 : 1);
  if (ev.length) h += sec('События', ev.map(e => `<div class="sf on ev"><span>${dShort(e.d)}</span>${esc(EVT[e.cat] || '')}${e.t ? ': ' + esc(e.t) : ''}</div>`).join(''));
  return h;
}

/* ---------- журнал ИВЛ ---------- */
const VMODES = ['VC-CMV (A/C по объёму)', 'PC-CMV (A/C по давлению)', 'PRVC / AutoFlow', 'SIMV', 'BiLevel / BIPAP / APRV', 'PSV / CPAP + PS', 'CPAP', 'Тест спонтанного дыхания', 'НИВЛ', 'Высокопоточная оксигенация', 'Экстубирован, O₂'];
const VJ = [['fio2', 'FiO₂', '%'], ['peep', 'PEEP', ''], ['vtkg', 'ДО, мл/кг', ''], ['rr', 'ЧД', ''], ['ps', 'PS / Pinsp', ''], ['ppeak', 'Pпик', ''], ['pplat', 'Pплато', ''], ['dp', 'ΔP', ''], ['cst', 'Cstat', ''], ['spo2', 'SpO₂', '%'], ['pf', 'P/F', ''], ['sf', 'S/F', ''], ['paco2', 'PaCO₂', ''], ['ph', 'pH', ''], ['rsbi', 'Индекс Тобина', ''], ['p01', 'P0,1', ''], ['nif', 'NIF', ''], ['pmus', 'Pmus (ΔPocc)', ''], ['pmi', 'PMI', ''], ['cdyn', 'Cdyn', ''], ['mvl', 'МОД', 'л/мин'], ['mp', 'Мех. мощность', 'Дж/мин'], ['vr', 'VR', '']];
function vjGasAt(key, time, day = D()) {
  const reading = valAt(key,time,day);
  return reading?.t ? {v:reading.v,t:reading.t} : null;
}
function vjSnapshot(time, day = D()) {
  const p = P();
  const gas = Object.fromEntries(['fio2','spo2','pao2','paco2','ph'].map(k => [k,vjGasAt(k,time,day)]));
  const values = Object.fromEntries(Object.entries(gas).map(([k,reading]) => [k,reading?.v ?? null]));
  const ratios = {};
  for (const [result,key] of [['pf','pao2'],['sf','spo2']]) {
    const reading = gas[key], match = reading ? oxygenRatioAt(key,reading.t,day) : null;
    ratios[result] = match ? {fio2:match.oxygen.v, time:match.oxygen.t} : null;
  }
  return {...values, times:Object.fromEntries(Object.entries(gas).map(([k,x]) => [k,x?.t || ''])),
    ratios, height:p.height, sex:p.sex, mode:get('v_mode') || '', powerConditions:get('v_mp_ok') === true,
    peep:n('v_peep'),vt:n('v_vt'),rr:n('v_rr'),ps:n('v_ps'),ppeak:n('v_ppeak'),pplat:n('v_pplat'),pmean:n('v_pmean'),
    rrs:n('v_rrs'),vts:n('v_vts'),nif:n('w_nif'),p01:n('w_p01'),pocc:n('v_pocc'),pplps:n('v_pplps')};
}
function confirmedPower(mode, confirmed, rr, vt, pk, pl, peep) {
  return mode === VMODES[0] && confirmed === true ? C.mechPower(rr,vt,pk,pl,peep) : null;
}
function vjCalc(e) {
  const legacy = !Object.hasOwn(e,'height'), p = P();
  const height = legacy ? p.height : e.height, sex = legacy ? p.sex : e.sex;
  const ib = height > 0 && ['m','f'].includes(sex) ? C.ibw(height,sex) : null;
  const f = fio2f(e.fio2 ?? null);
  const fraction = key => e.ratios ? fio2f(e.ratios[key]?.fio2 ?? null) : f;
  const fpf = fraction('pf'), fsf = fraction('sf');
  const dp = isN(e.pplat) && isN(e.peep) && e.peep >= 0 && e.pplat > e.peep ? e.pplat - e.peep : null;
  const staticCompliance = e.vt > 0 ? C.cstat(e.vt,e.pplat,e.peep) : null;
  return {...e,height,sex,ib,legacy,fpf,fsf,dp,cst:staticCompliance,
    pmus:C.pmusOcc(e.pocc),
    pmi:[e.pplps,e.peep,e.ps].every(isN) ? e.pplps - e.peep - e.ps : null,
    cdyn:e.vt > 0 ? C.cdyn(e.vt,e.ppeak,e.peep) : null,
    mvl:e.vt > 0 && e.rr > 0 ? C.minVent(e.vt,e.rr) : null,
    fio2p:isN(f) ? f * 100 : null,
    vtkg:e.vt > 0 && ib > 0 ? e.vt / ib : null,
    pf:e.pao2 > 0 && fpf > 0 ? e.pao2 / fpf : null,
    sf:e.spo2 > 0 && e.spo2 <= 97 && fsf > 0 ? e.spo2 / fsf : null,
    rsbi:e.rrs > 0 && e.vts > 0 ? e.rrs / (e.vts / 1000) : null,
    mp:confirmedPower(e.mode,e.powerConditions,e.rr,e.vt,e.ppeak,e.pplat,e.peep),
    vr:e.rr > 0 && e.vt > 0 && e.paco2 > 0 ? C.ventRatio(e.rr,e.vt,e.paco2,ib) : null};
}
const vjSorted = () => (P().vent || []).slice().sort((a,b) => (a.d + (a.t || '')).localeCompare(b.d + (b.t || '')));
A.vjAdd = () => {
  const time = $('#vj_t')?.value;
  if (!time) return toast('Укажите время записи');
  const e = {id:uid(),d:P().day,t:time,...vjSnapshot(time),vp:vasoNow()};
  (P().vent ||= []).push(e); save(); render(true); toast(`В журнал ИВЛ: ${dShort(e.d)} ${e.t}`);
};
A.vjDel = x => dlg('<p>Удалить запись журнала ИВЛ?</p>', [{ t: 'Отмена', cls: 'ghost' }, { t: 'Удалить', cls: 'danger', f: () => { const i = P().vent.findIndex(z => z.id === x.dataset.id); if (i >= 0) P().vent.splice(i, 1); save(); render(true); } }]);
A.vjSel = x => { const k = x.dataset.k2; const s = S.set.vjSel || ['fio2', 'peep', 'pf', 'rsbi']; S.set.vjSel = s.includes(k) ? s.filter(z => z !== k) : [...s, k]; save(); render(true); };
function ventJournalView() {
  return sec('Журнал ИВЛ', `<p class="mini">Сохраняет текущие настройки и последние замеры газов и SpO₂ на указанное время. В расчётах видны время каждого замера и использованная FiO₂.</p>` +
    (get('v_mode') === VMODES[0] ? tog('v_mp_ok','Для расчёта мощности подтверждены постоянный поток и отсутствие спонтанных усилий') : '') +
    `<div class="row wrap"><span class="fi" style="max-width:150px"><input type="time" id="vj_t" value="${P().day === today() ? hhmm() : '12:00'}" aria-label="Время записи"></span><button type="button" class="btn" data-a="vjAdd">Записать в журнал</button></div>`);
}
const VJBAND = { vtkg: [6, 8, '6–8 мл/кг ИдМТ (КР «ОРДС»)'], spo2: [95, 98, '95–98% (КР «ОРДС»)'], paco2: [30, 50, '30–50 мм рт. ст. (КР «ОРДС»)'], pf: [300, null, '> 300 — один из критериев при ОРДС'], rsbi: [null, 105, '< 105 — критерий отлучения (КР «ОРДС»)'], cst: [35, null, '> 35 — критерий отлучения (КР «ОРДС»)'], p01: [1, 3, '1–3 — критерий отлучения (КР «ОРДС»)'], nif: [null, -20, '< −20 — дополнительный критерий при ОРДС'] };
const VJDEC = { ph: 2, vtkg: 1, vr: 2, mp: 1, p01: 1, pmus: 1, pmi: 1, cdyn: 1, mvl: 1 };
A.vjHl = x => { S.set.vjHl = x.dataset.k2; save(); render(true); };
A.vjMore = () => { S.set.vjMore = !S.set.vjMore; save(); render(true); };
A.vjRng = x => { S.set.vjRng = x.dataset.k2; save(); render(true); };
const VJ_POWER_SOURCE = ['https://pmc.ncbi.nlm.nih.gov/articles/PMC6879677/', 'Giosa и соавт. · исходная формула механической мощности для вентиляции с контролем объёма'];
function vjDetails(e) {
  const f = value => fmt(value, 3);
  const line = (value, formula, unit) => isN(value) ? `${formula} ≈ ${f(value)} ${unit}.` : '';
  const gasTimes = ['fio2','pao2','spo2','paco2','ph'].filter(k => isN(e[k])).map(k =>
    `${lab(k)} ${f(e[k])} ${F[k]?.u || ''} · ${e.times?.[k] || 'время не записано'}.`);
  const ratioNotes = ['pf','sf'].filter(k => isN(e[k]) && e.ratios?.[k]).map(k =>
    `${k.toUpperCase()}: FiO₂ ${f(e.ratios[k].fio2)}% в ${e.ratios[k].time}.`);
  const oxygen = calcDetails('Газы и индексы оксигенации',[
    ...gasTimes,...ratioNotes,
    line(e.pf,`P/F = ${f(e.pao2)} / ${f(e.fpf)}`,'мм рт. ст.'),
    line(e.sf,`S/F = ${f(e.spo2)} / ${f(e.fsf)}`,''),
    e.ratios ? 'Для индексов берётся FiO₂ в момент соответствующего замера или ближайшая предшествующая FiO₂ этих суток.' :
      'В старой записи время исходных замеров могло не сохраняться. Проверьте сопоставимость FiO₂ и газов.'
  ]);
  const mechanics = calcDetails('Должная масса, объём и механика',[
    isN(e.ib) ? `ДМТ = ${e.sex === 'f' ? '45,5' : '50'} + 0,91 × (${f(e.height)} − 152,4) ≈ ${f(e.ib)} кг.` : 'ДМТ требует роста и пола.',
    e.legacy ? 'Для старой записи рост и пол взяты из текущей карты.' : '',
    line(e.vtkg,`ДО / ДМТ = ${f(e.vt)} / ${f(e.ib)}`,'мл/кг'),
    line(e.dp,`ΔP = ${f(e.pplat)} − ${f(e.peep)}`,'см вод. ст.'),
    line(e.cst,`Cstat = ${f(e.vt)} / (${f(e.pplat)} − ${f(e.peep)})`,'мл/см вод. ст.'),
    line(e.cdyn,`Cdyn = ${f(e.vt)} / (${f(e.ppeak)} − ${f(e.peep)})`,'мл/см вод. ст.'),
    line(e.mvl,`МОД = ${f(e.vt)} × ${f(e.rr)} / 1000`,'л/мин'),
    line(e.vr,`VR = (${f(e.rr)} × ${f(e.vt)} × ${f(e.paco2)}) / (${f(e.ib)} × 100 × 37,5)`,'')
  ],ARDS_SOURCE);
  const effort = [line(e.rsbi,`Индекс Тобина = ${f(e.rrs)} / (${f(e.vts)} / 1000)`,'дыханий/мин/л'),
    line(e.pmus,`Pmus = 0,75 × |${f(e.pocc)}|`,'см вод. ст.'),
    line(e.pmi,`PMI = ${f(e.pplps)} − (${f(e.peep)} + ${f(e.ps)})`,'см вод. ст.')].filter(Boolean);
  return oxygen + mechanics + (effort.length ? calcDetails('Спонтанное дыхание и усилие',effort) : '') +
    (isN(e.mp) ? calcDetails('Механическая мощность',[
      'Формула для вентиляции с контролем объёма при постоянном потоке и отсутствии спонтанных усилий.',
      line(e.mp,`0,098 × ${f(e.rr)} × ${f(e.vt)} / 1000 × [${f(e.ppeak)} − (${f(e.pplat)} − ${f(e.peep)}) / 2]`,'Дж/мин')
    ],VJ_POWER_SOURCE) : '');
}

function ventJournalOut() {
  const L = vjSorted().map(vjCalc); if (!L.length) return '';
  const sel = (S.set.vjSel || ['fio2','peep','pf','spo2','rsbi']).filter(k => VJ.some(([key]) => key === k));
  const val = (e, k) => k === 'fio2' ? e.fio2p : e[k];
  const xl = L.map(e => tAt(e.d, e.t)); const last = Math.max(...xl.filter(Boolean)); const rng = S.set.vjRng || 'all';
  const x0 = rng === 'all' ? undefined : last - (+rng) * 24 * 3600e3;
  const ser = sel.map(k => { const t = VJ.find(z => z[0] === k); const b = VJBAND[k]; return { k, t: t[1], u: t[2], dec: VJDEC[k] ?? 0, c: PAL[sel.indexOf(k) % PAL.length], band: b ? [b[0], b[1]] : null, bandT: b && b[2], pts: L.map((e, i) => ({ x: xl[i], v: val(e, k) })).filter(p => p.x && isN(p.v) && (x0 === undefined || p.x >= x0)) }; });
  const hl = S.set.vjHl === '' ? '' : sel.includes(S.set.vjHl) ? S.set.vjHl : sel[0];
  const marks = []; let pm = null; L.forEach((e, i) => { const m = (e.mode || '').split(' (')[0].split(' /')[0]; if (m && m !== pm && xl[i]) marks.push({ x: xl[i], t: m }); pm = m || pm; });
  let h = `<div class="seg sm">${[['1', '24 ч'], ['3', '3 сут'], ['7', '7 сут'], ['all', 'Всё']].map(([v, t]) => `<button type="button" aria-checked="${rng === v}" role="radio" data-a="vjRng" data-k2="${v}">${t}</button>`).join('')}</div>`;
  h += mCards(ser, hl, 'vjHl', 'vjMore');
  if (S.set.vjMore) h += `<div class="chips">${VJ.map(([k, t]) => `<button type="button" class="chip${sel.includes(k) ? ' on' : ''}" data-a="vjSel" data-k2="${k}">${t}</button>`).join('')}</div>`;
  h += mChart('vj', ser, { sel: hl, marks, x0, x1: x0 !== undefined ? last : undefined });
  h += '<p class="mini">Пунктир — смена режима. Невыбранные показатели нарисованы бледно, каждый в своём масштабе; шкала слева — у выбранного.</p>';
  const R = L.slice().reverse();
  h += `<div class="scroll"><table class="tb otab"><thead><tr><th>Показатель</th>${R.map(e => `<th>${dShort(e.d)} ${e.t || ''}<button type="button" class="x sm" data-a="vjDel" data-id="${esc(e.id)}" aria-label="Удалить запись">×</button></th>`).join('')}</tr></thead><tbody><tr><td>Режим</td>${R.map(e => `<td>${esc((e.mode || '').split(' (')[0])}</td>`).join('')}</tr>${VJ.map(([k, t, u]) => R.some(e => isN(val(e, k))) ? `<tr><td>${t}${u ? ', ' + u : ''}</td>${R.map(e => { const v = val(e, k); return `<td>${isN(v) ? fmt(v, VJDEC[k] ?? 0) : ''}</td>`; }).join('')}</tr>` : '').join('')}<tr><td>Вазопрессоры</td>${R.map(e => `<td><small>${esc(e.vp || 'нет')}</small></td>`).join('')}</tr></tbody></table></div>`;
  h += det('Исходные значения и формулы записей', R.map(e =>
    det(esc(dRu(e.d) + ' · ' + (e.t || 'время не указано') + (e.mode ? ' · ' + e.mode : '')),vjDetails(e))).join(''));
  return sec('Динамика ИВЛ', h);
}
const WEAN_CLINICAL = [
  ['w_cough','Кашлевой рефлекс и кашлевой толчок восстановлены'],
  ['w_nobr','Бронхореи нет'],
  ['w_neuro','Сознание и ритм дыхания сохранены'],
  ['w_relax','Действие миорелаксантов и препаратов, угнетающих дыхание, прекратилось'],
  ['w_stable','Гемодинамика стабильна, признаков шока и опасных аритмий нет']
];
const WEAN_CHOICES = [['','Не оценено'],['true','Да'],['no','Нет']];
function weaningClinicalView() {
  return sec('Клиническая оценка готовности при ОРДС', grid(...WEAN_CLINICAL.map(([key,label]) =>
    sel(key,WEAN_CHOICES,{l:label,w:1}))) + tog('w_pfPair','Подтверждена неизменная FiO₂ между её записью и пробой PaO₂',
      'Требуется для критерия P/F, когда замеры проведены в разное время.'));
}
function weaningAssessment() {
  const snapshot = vjSnapshot(P().day === today() ? hhmm() : '23:59');
  const current = vjCalc(snapshot);
  const pfPair = snapshot.ratios.pf && snapshot.fio2 === snapshot.ratios.pf.fio2 &&
    (snapshot.ratios.pf.time === snapshot.times.pao2 || on('w_pfPair'));
  const check = (v, pass) => isN(v) ? pass(v) : null;
  const clinical = Object.fromEntries(WEAN_CLINICAL.map(([key]) => [key,binaryAssessment(key)]));
  const required = [
    [pfPair ? check(current.pf,v => v > 300) : null,
      `PaO₂/FiO₂ > 300${isN(current.pf) ? ' (' + fmt(current.pf, 2) + ')' : ''}${isN(current.pf) && !pfPair ? ' · нужна проба при текущей FiO₂ с подтверждённым временем' : ''}`],
    [check(current.rsbi,v => v < 105),`Индекс Тобина < 105${isN(current.rsbi) ? ' (' + fmt(current.rsbi, 2) + ')' : ''}`],
    ...WEAN_CLINICAL.map(([key,label]) => [clinical[key],label])
  ];
  const additional = [
    [check(current.cst,v => v > 35),`Cstat > 35 мл/см вод. ст.${isN(current.cst) ? ' (' + fmt(current.cst, 2) + ')' : ''}`],
    [check(current.nif,v => v < -20),`NIF < −20 см вод. ст.${isN(current.nif) ? ' (' + fmt(current.nif, 2) + ')' : ''}`],
    [check(current.p01,v => v >= 1 && v <= 3),`P0,1 1–3 см вод. ст.${isN(current.p01) ? ' (' + fmt(current.p01, 2) + ')' : ''}`]
  ];
  return {current,required,additional,ready:required.every(([status]) => status === true)};
}
function weaningOut() {
  const {current,required,additional,ready} = weaningAssessment();
  const passed = required.filter(([status]) => status === true).length;
  const failed = required.some(([status]) => status === false);
  const status = ready ? 'Обязательные критерии ОРДС подтверждены' : failed ?
    'Есть невыполненные обязательные критерии' : 'Обязательные критерии оценены не полностью';
  const checklist = items => '<div class="wean">' + items.map(([s,t]) =>
    `<div class="sf ${s === true ? 'on' : s === false ? 'no' : ''}"><span>${s === true ? 'Да' : s === false ? 'Нет' : '—'}</span><span>${t}</span></div>`).join('') + '</div>';
  let h = res('Готовность к пробе спонтанного дыхания при ОРДС',status,'',
    `Подтверждено ${passed} из ${required.length}. Использованы данные выбранных суток.`,ready ? 'ok' : failed ? 'warn' : '') +
    checklist(required) + det('Дополнительные критерии',checklist(additional) +
      '<p class="mini">В КР также учитываются сопротивление дыхательных путей и динамика инфильтрации на снимках.</p>') +
    calcDetails('Готовность к прекращению поддержки при ОРДС',[
      'КР требуют подтверждения всех основных респираторных и общих критериев.',
      isN(current.rsbi) ? `Индекс Тобина = ${fmt(current.rrs, 2)} / (${fmt(current.vts, 2)} / 1000) ≈ ${fmt(current.rsbi, 2)}.` :
        'Для индекса Тобина нужны положительные значения спонтанной ЧД и спонтанного ДО.',
      isN(current.pf) ? `P/F = ${fmt(current.pao2, 2)} / ${fmt(current.fpf, 4)} ≈ ${fmt(current.pf, 2)} мм рт. ст. PaO₂: ${current.times.pao2}; FiO₂: ${current.ratios.pf.time}.` :
        'Для P/F нужны PaO₂ и FiO₂ с указанным временем.'
    ],ARDS_SOURCE);
  h += call('При готовности по КР для ОРДС пробу спонтанного дыхания проводят 30 минут. Условия и критерии прекращения пробы приведены в рекомендации 59.');
  return sec('Отлучение при ОРДС',h);
}
