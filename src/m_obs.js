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
// производные показатели для момента t
function derivedAt(t, d = D()) {
  const v = k => { const x = valAt(k, t, d); return x ? x.v : null; };
  const own = k => hist(k, d).some(x => (x.t || '') === (t || ''));
  const r = {};
  if (!own('map') && own('sbp') && own('dbp')) r.mapc = C.mapCalc(v('sbp'), v('dbp'));
  if (own('hr') && isN(v('sbp')) && v('sbp') > 0) r.si = v('hr') / v('sbp');
  if (own('icp') || own('map') || own('sbp')) { const m = own('map') ? v('map') : C.mapCalc(v('sbp'), v('dbp')); if (isN(v('icp')) && isN(m)) r.cpp = m - v('icp'); }
  const f = v('fio2'); const ff = isN(f) ? (f > 1 ? f / 100 : f) : null;
  if (own('pao2') && isN(ff)) r.pf = v('pao2') / ff;
  if (own('spo2') && isN(ff) && v('spo2') <= 97) r.sf = v('spo2') / ff;
  if ((own('na') || own('cl') || own('hco3')) && [v('na'), v('cl'), v('hco3')].every(isN)) { r.ag = C.ag(v('na'), v('cl'), v('hco3')); if (isN(v('alb'))) r.agc = C.agCorr(r.ag, v('alb')); }
  if ((own('na') || own('cl')) && isN(v('na')) && isN(v('cl'))) r.nacl = v('na') - v('cl');
  if (own('ca') && isN(v('alb'))) r.cac = C.caCorr(v('ca'), v('alb'));
  if (own('na') && isN(v('glu')) && v('glu') > 10) { r.nac = C.naCorrGlu(v('na'), v('glu')); r.nac24 = C.naCorrGlu(v('na'), v('glu'), 2.4); }
  if ((own('na') || own('k') || own('glu')) && [v('na'), v('k'), v('glu')].every(isN)) r.eosm = C.effOsm(v('na'), v('k'), v('glu'));
  return r;
}
const DER = [['cpp', 'ЦПД (САД − ВЧД)', 'мм рт. ст.', 0], ['eosm', 'Эфф. осмолярность', 'мосм/л', 0], ['mapc', 'САД расчётное', 'мм рт. ст.', 0], ['si', 'Шоковый индекс', 'ЧСС / АДс', 2], ['pf', 'PaO₂/FiO₂', '', 0], ['sf', 'SpO₂/FiO₂', '', 0], ['ag', 'Анионная разница', 'ммоль/л', 0], ['agc', 'АР с поправкой на альбумин', 'ммоль/л', 1], ['nacl', 'Na − Cl', 'ммоль/л', 0], ['cac', 'Ca скорректированный', 'ммоль/л', 2], ['nac', 'Na с поправкой на глюкозу (1,6)', 'ммоль/л', 1], ['nac24', 'то же по 2,4 — справочно, нет в КР РФ', 'ммоль/л', 1]];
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
  const pt = d.h[k].find(z => (z.t || '') === t); if (!pt) return;
  dlg(`<h3>${lab(k)}</h3><div class="grid"><label class="fld"><span class="fl">Время</span><span class="fi"><input type="time" id="oe_t" value="${pt.t || ''}"></span></label><label class="fld"><span class="fl">Значение</span><span class="fi"><input type="text" inputmode="decimal" id="oe_v" value="${String(pt.v).replace('.', ',')}"></span></label>${BPK.has(k) ? `<label class="fld w"><span class="fl">Вазопрессоры в этот момент</span><span class="fi"><input type="text" id="oe_vp" value="${esc(pt.vp || '')}"></span></label>` : ''}</div>`,
    [{ t: 'Удалить', cls: 'danger', f: () => { d.h[k].splice(d.h[k].indexOf(pt), 1); if (!d.h[k].length) { delete d.h[k]; delete d.f[k]; } else syncF(d, k); save(); render(true); } }, { t: 'Отмена', cls: 'ghost' }, { t: 'Сохранить', f: () => { const v = parse($('#oe_v').value); if (!isN(v)) return; pt.v = v; pt.t = $('#oe_t').value || ''; pt.ts = pt.ts || 1; if ($('#oe_vp')) pt.vp = $('#oe_vp').value.trim(); syncF(d, k); save(); render(true); } }]);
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
  const der = times.map(t => derivedAt(t));
  let rows = '';
  for (const [g, ks] of OBS_G) {
    const has = ks.filter(k => hist(k).length); if (!has.length) continue;
    rows += `<tr class="grh"><td colspan="${times.length + 1}">${g}</td></tr>`;
    for (const k of has) rows += `<tr><td>${lab(k)}</td>${times.map(t => { const p = hist(k).find(x => (x.t || '') === t); return p ? `<td class="ed" data-a="obsEd" data-k2="${k}" data-t="${t}">${fmt(p.v, Math.abs(p.v) < 10 ? 2 : 0)}${BPK.has(k) && p.vp ? `<small>${esc(p.vp.replace(/^на фоне /, ''))}</small>` : ''}</td>` : '<td></td>'; }).join('')}</tr>`;
  }
  const dr = DER.filter(([k]) => der.some(x => isN(x[k])));
  if (dr.length) { rows += `<tr class="grh"><td colspan="${times.length + 1}">Пересчёт по каждому замеру</td></tr>` + dr.map(([k, t, u, dg]) => `<tr class="der"><td>${t}</td>${der.map(x => `<td>${isN(x[k]) ? fmt(x[k], dg) : ''}</td>`).join('')}</tr>`).join(''); }
  h += sec('Все замеры за сутки', `<div class="scroll"><table class="tb otab"><thead><tr><th>Показатель</th>${times.map(t => `<th>${tLbl(t)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div><p class="mini">Нажмите на значение, чтобы исправить время, значение или удалить замер. В разделах-калькуляторах используется последний замер; SOFA по умолчанию берёт худшие значения суток. Под АД — вазопрессоры в момент измерения.</p>`);
  return h;
}
function obsDaysOut() {
  const sel = S.set.dyn || ['cum', 'sofa2', 'hb', 'plt', 'cr', 'lac'];
  const all = on('dyn_all'); const p = P(); const ks = Object.keys(p.days).sort();
  const ser = dynSeries();
  const vis = ser.filter(s => sel.includes(s.k) && s.pts.length);
  const cs = vis.map((s, i) => {
    let pts;
    if (all && TRACK.has(s.k)) pts = ks.flatMap(iso => hist(s.k, p.days[iso]).map(x => ({ x: tAt(iso, x.t || '12:00'), v: x.v, note: x.vp || '' })));
    else pts = s.pts.map(x => ({ x: tAt(x.d, '12:00'), v: x.v }));
    const b = OBAND[s.k];
    return { k: s.k, t: s.t, u: s.u, dec: DEC[s.k] ?? (Math.abs(s.pts[s.pts.length - 1].v) < 10 ? 1 : 0), c: PAL[i % PAL.length], band: b ? [b[0], b[1]] : null, bandT: b && b[2], pts: pts.filter(q => q.x && isN(q.v)) };
  });
  const hl = S.set.dynHl === '' ? '' : vis.some(s => s.k === S.set.dynHl) ? S.set.dynHl : (vis[0] || {}).k;
  const marks = (p.events || []).map(e => ({ x: tAt(e.d, '12:00'), t: (EVT[e.cat] || '').split(' /')[0].split(' (')[0] })).filter(m => m.x);
  let h = vis.length ? sec('График по суткам', mCards(cs, hl, 'dynHl') + mChart('days', cs, { sel: hl, marks }) + `<p class="mini">${all ? 'Все замеры с временем.' : 'Точка — последнее значение суток (полдень).'} Пунктир — события. Показатели выбираются кнопками выше.</p>`) : call('Выберите показатели выше — данных по ним пока нет.', 'info');
  const days = ks.slice().reverse(); const withData = ser.filter(s => s.pts.length);
  if (withData.length) h += sec('Таблица (последнее значение суток)', `<div class="scroll"><table class="tb dyt"><thead><tr><th>Показатель</th>${days.map((d, i) => `<th>${dShort(d)}${i === 0 ? ' ←' : ''}</th>`).join('')}</tr></thead><tbody>${withData.map(s => `<tr><td>${s.t}</td>${days.map(d => { const q = s.pts.find(x => x.d === d); return `<td>${q ? fmt(q.v, Math.abs(q.v) < 10 ? 2 : 0) : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`);
  const ev = (p.events || []).slice().sort((a, b) => a.d < b.d ? -1 : 1);
  if (ev.length) h += sec('События', ev.map(e => `<div class="sf on ev"><span>${dShort(e.d)}</span>${esc(EVT[e.cat] || '')}${e.t ? ': ' + esc(e.t) : ''}</div>`).join(''));
  return h;
}

/* ---------- журнал ИВЛ ---------- */
const VMODES = ['VC-CMV (A/C по объёму)', 'PC-CMV (A/C по давлению)', 'PRVC / AutoFlow', 'SIMV', 'BiLevel / BIPAP / APRV', 'PSV / CPAP + PS', 'CPAP', 'Тест спонтанного дыхания', 'НИВЛ', 'Высокопоточная оксигенация', 'Экстубирован, O₂'];
const VJ = [['fio2', 'FiO₂', '%'], ['peep', 'PEEP', ''], ['vtkg', 'ДО, мл/кг', ''], ['rr', 'ЧД', ''], ['ps', 'PS / Pinsp', ''], ['ppeak', 'Pпик', ''], ['pplat', 'Pплато', ''], ['dp', 'ΔP', ''], ['cst', 'Cstat', ''], ['spo2', 'SpO₂', '%'], ['pf', 'P/F', ''], ['sf', 'S/F', ''], ['paco2', 'PaCO₂', ''], ['ph', 'pH', ''], ['rsbi', 'Индекс Тобина', ''], ['p01', 'P0,1', ''], ['nif', 'NIF', ''], ['pmus', 'Pmus (ΔPocc)', ''], ['pmi', 'PMI', ''], ['cdyn', 'Cdyn', ''], ['mvl', 'МОД', 'л/мин'], ['mp', 'Мех. мощность', 'Дж/мин'], ['vr', 'VR', '']];
function vjCalc(e) {
  const ib = C.ibw(P().height, P().sex); const f = isN(e.fio2) ? (e.fio2 > 1 ? e.fio2 / 100 : e.fio2) : null;
  return { ...e, pmus: C.pmusOcc(e.pocc), pmi: isN(e.pplps) && isN(e.peep) && isN(e.ps) ? e.pplps - e.peep - e.ps : null, cdyn: C.cdyn(e.vt, e.ppeak, e.peep), mvl: C.minVent(e.vt, e.rr), fio2p: isN(f) ? f * 100 : null, vtkg: isN(e.vt) && isN(ib) ? e.vt / ib : null, dp: isN(e.pplat) && isN(e.peep) ? e.pplat - e.peep : null, cst: C.cstat(e.vt, e.pplat, e.peep), pf: isN(e.pao2) && isN(f) ? e.pao2 / f : null, sf: isN(e.spo2) && isN(f) && e.spo2 <= 97 ? e.spo2 / f : null, rsbi: isN(e.rrs) && isN(e.vts) && e.vts > 0 ? e.rrs / (e.vts / 1000) : null, mp: C.mechPower(e.rr, e.vt, e.ppeak, e.pplat, e.peep), vr: C.ventRatio(e.rr, e.vt, e.paco2, ib) };
}
const vjSorted = () => (P().vent || []).slice().sort((a, b) => (a.d + (a.t || '')) < (b.d + (b.t || '')) ? -1 : 1);
A.vjAdd = () => {
  const e = { id: uid(), d: P().day, t: ($('#vj_t') && $('#vj_t').value) || hhmm(), mode: get('v_mode') || '', fio2: n('fio2'), peep: n('v_peep'), vt: n('v_vt'), rr: n('v_rr'), ps: n('v_ps'), ppeak: n('v_ppeak'), pplat: n('v_pplat'), pmean: n('v_pmean'), spo2: n('spo2'), pao2: n('pao2'), paco2: n('paco2'), ph: n('ph'), rrs: na('v_rrs'), vts: na('v_vts'), nif: n('w_nif'), p01: n('w_p01'), pocc: n('v_pocc'), pplps: n('v_pplps'), vp: vasoNow() };
  (P().vent ||= []).push(e); save(); render(true); toast(`В журнал ИВЛ: ${dShort(e.d)} ${e.t}`);
};
A.vjDel = x => dlg('<p>Удалить запись журнала ИВЛ?</p>', [{ t: 'Отмена', cls: 'ghost' }, { t: 'Удалить', cls: 'danger', f: () => { const i = P().vent.findIndex(z => z.id === x.dataset.id); if (i >= 0) P().vent.splice(i, 1); save(); render(true); } }]);
A.vjSel = x => { const k = x.dataset.k2; const s = S.set.vjSel || ['fio2', 'peep', 'pf', 'rsbi']; S.set.vjSel = s.includes(k) ? s.filter(z => z !== k) : [...s, k]; save(); render(true); };
function ventJournalView() {
  return sec('Журнал ИВЛ', `<p class="mini">Сохраняет текущие настройки и показатели (FiO₂, газы, SpO₂ — из последних замеров) с временем. Записи всех суток — в одной ленте для оценки динамики и отлучения.</p>` +
    `<div class="row wrap"><span class="fi" style="max-width:150px"><input type="time" id="vj_t" value="${P().day === today() ? hhmm() : '12:00'}" aria-label="Время записи"></span><button type="button" class="btn" data-a="vjAdd">Записать в журнал</button></div>`);
}
const VJBAND = { vtkg: [6, 8, '6–8 мл/кг ИдМТ (КР «ОРДС»)'], spo2: [95, 98, '95–98% (КР «ОРДС»)'], paco2: [30, 50, '30–50 мм рт. ст. (КР «ОРДС»)'], pf: [300, null, '> 300 — критерий отлучения (КР «ОРДС»)'], rsbi: [null, 105, '< 105 — критерий отлучения (КР «ОРДС»)'], cst: [35, null, '> 35 — критерий отлучения (КР «ОРДС»)'], p01: [1, 3, '1–3 — критерий отлучения (КР «ОРДС»)'], nif: [null, -20, '≤ −20 — критерий отлучения (КР «ОРДС»)'] };
const VJDEC = { ph: 2, vtkg: 1, vr: 2, mp: 1, p01: 1, pmus: 1, pmi: 1, cdyn: 1, mvl: 1 };
A.vjHl = x => { S.set.vjHl = x.dataset.k2; save(); render(true); };
A.vjMore = () => { S.set.vjMore = !S.set.vjMore; save(); render(true); };
A.vjRng = x => { S.set.vjRng = x.dataset.k2; save(); render(true); };
function ventJournalOut() {
  const L = vjSorted().map(vjCalc); if (!L.length) return '';
  const sel = S.set.vjSel || ['fio2', 'peep', 'pf', 'spo2', 'rsbi'];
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
  h += `<div class="scroll"><table class="tb otab"><thead><tr><th>Показатель</th>${R.map(e => `<th>${dShort(e.d)} ${e.t || ''}<button type="button" class="x sm" data-a="vjDel" data-id="${e.id}" aria-label="Удалить запись">×</button></th>`).join('')}</tr></thead><tbody><tr><td>Режим</td>${R.map(e => `<td>${esc((e.mode || '').split(' (')[0])}</td>`).join('')}</tr>${VJ.map(([k, t, u]) => R.some(e => isN(val(e, k))) ? `<tr><td>${t}${u ? ', ' + u : ''}</td>${R.map(e => { const v = val(e, k); return `<td>${isN(v) ? fmt(v, VJDEC[k] ?? 0) : ''}</td>`; }).join('')}</tr>` : '').join('')}<tr><td>Вазопрессоры</td>${R.map(e => `<td><small>${esc(e.vp || 'нет')}</small></td>`).join('')}</tr></tbody></table></div>`;
  return sec('Динамика ИВЛ', h);
}
function weaningOut() {
  const L = vjSorted().map(vjCalc); const last = L[L.length - 1] || vjCalc({ fio2: n('fio2'), peep: n('v_peep'), vt: n('v_vt'), rr: n('v_rr'), pplat: n('v_pplat'), spo2: n('spo2'), pao2: n('pao2'), paco2: n('paco2'), ph: n('ph'), rrs: n('v_rrs'), vts: n('v_vts') });
  const f = isN(last.fio2p) ? last.fio2p : null; const vd = infDoses(); const g = typeof gcsVal === 'function' ? gcsVal() : null;
  const items = [
    [isN(last.pf) ? last.pf > 300 : null, `PaO₂/FiO₂ > 300${isN(last.pf) ? ` (сейчас ${fmt(last.pf)})` : ''}`, 1],
    [isN(last.rsbi) ? last.rsbi < 105 : null, `Индекс Тобина < 105${isN(last.rsbi) ? ` (сейчас ${fmt(last.rsbi)})` : ''}`, 1],
    [on('w_cough') ? true : null, 'Восстановлен кашель', 1],
    [on('w_nobr') ? true : null, 'Нет бронхореи', 1],
    [isN(last.cst) ? last.cst > 35 : null, `Cstat > 35 мл/см вод. ст.${isN(last.cst) ? ` (${fmt(last.cst)})` : ''} — дополнительный`, 1],
    [isN(n('w_nif') ?? last.nif) ? (n('w_nif') ?? last.nif) <= -20 : null, `NIF ≤ −20 см вод. ст.${isN(n('w_nif') ?? last.nif) ? ` (${fmt(n('w_nif') ?? last.nif)})` : ''} — дополнительный`, 1],
    [isN(n('w_p01') ?? last.p01) ? (n('w_p01') ?? last.p01) >= 1 && (n('w_p01') ?? last.p01) <= 3 : null, `P0,1 1–3 см вод. ст.${isN(n('w_p01') ?? last.p01) ? ` (${fmt(n('w_p01') ?? last.p01, 1)})` : ''} — дополнительный`, 1],
    [isN(f) ? f <= 40 : null, `FiO₂ ≤ 40%${isN(f) ? ` (${fmt(f)}%)` : ''}`, 0],
    [isN(last.peep) ? last.peep <= 8 : null, `PEEP ≤ 5–8${isN(last.peep) ? ` (${fmt(last.peep)})` : ''}`, 0],
    [isN(last.ph) ? last.ph >= 7.25 : null, `pH ≥ 7,25${isN(last.ph) ? ` (${fmt(last.ph, 2)})` : ''}`, 0],
    [!(vd.ne > 0.1 || vd.epi > 0.1 || vd.dopa > 5), `Гемодинамика без вазопрессоров или на малых дозах${vasoNow() ? ' (' + vasoNow() + ')' : ''}`, 0],
    [isN(g) ? g >= 13 : null, `Сознание: ШКГ ≥ 13${isN(g) ? ` (${g})` : ''}`, 0],
  ];
  const main = items.slice(0, 4); const ok = main.filter(x => x[0] === true).length, bad = items.filter(x => x[0] === false).length;
  let h = `<div class="bigs">${big('Готовность к отлучению', ok === 4 && !bad ? 'можно тест спонтанного дыхания' : bad ? 'пока нет' : 'недостаточно данных', '', `основных критериев КР выполнено: ${ok} из 4${bad ? ` · не выполнено: ${bad}` : ''}`, ok === 4 && !bad ? 'ok' : bad ? 'warn' : '')}</div>`;
  h += `<div class="wean">${items.map(([s, t, ru]) => `<div class="sf ${s === true ? 'on' : s === false ? 'no' : ''}"><span>${s === true ? '✓' : s === false ? '✗' : '—'}</span><span>${ru ? kr('ards') : nokr()}${t}</span></div>`).join('')}</div>`;
  if (L.length >= 2) { const a = L[L.length - 1]; const prev = L.slice().reverse().find(e => e.d < a.d || (e.d === a.d && false)) || L[0]; const tr = []; if (isN(a.fio2p) && isN(prev.fio2p)) tr.push(`FiO₂ ${fmt(prev.fio2p)} → ${fmt(a.fio2p)}%`); if (isN(a.peep) && isN(prev.peep)) tr.push(`PEEP ${fmt(prev.peep)} → ${fmt(a.peep)}`); if (isN(a.pf) && isN(prev.pf)) tr.push(`P/F ${fmt(prev.pf)} → ${fmt(a.pf)}`); if (tr.length) h += `<p class="mini">Динамика с ${dShort(prev.d)} ${prev.t || ''}: ${tr.join(' · ')}</p>`; }
  h += call(`${kr('ards')}Тест спонтанного дыхания 30 мин: PS 4–8 см вод. ст. (или компенсация трубки), PEEP ≤ 5. Прекратить и вернуть прежние параметры при ЧД > 35, ЧСС > 140, SpO₂ < 90%, АДс < 90, участии вспомогательных мышц, ШКГ ≤ 13.`, 'info');
  return sec('Отлучение', h);
}
