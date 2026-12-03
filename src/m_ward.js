/* «Мой пост»: все пациенты на одном экране, передача смены, дневник за сутки */

function withPatient(id, fn) { const keep = S.cur; S.cur = id; try { return fn(); } finally { S.cur = keep; } }
const sTry = (f, d = '') => { try { const v = f(); return v === undefined || v === null ? d : v; } catch (e) { return d; } };
const rng = k => { const a = hist(k).map(x => x.v).filter(isN); if (!a.length) return null; const mn = Math.min(...a), mx = Math.max(...a); const dc = a.some(v => v % 1) ? 1 : 0; return mn === mx ? fmt(mn, dc) : `${fmt(mn, dc)}–${fmt(mx, dc)}`; };
const pname = p => S.set.anon ? initials(p.name) : p.name;
// краткая сводка по текущему пациенту
function ptBrief() {
  const p = P(); const d = D(); const b = balSum(d); const c = sTry(() => cumBal(), {});
  const sofa = sTry(() => MI.sofa.sum());
  const vp = sTry(() => vasoNow()); const vent = sTry(() => { const L = vjSorted(); const l = L[L.length - 1]; return (get('v_mode') || (l && l.mode) || '').split(' (')[0]; });
  const due = sTry(() => mDue(), { now: 0, over: 0 });
  const lw = (p.lines || []).filter(l => !l.out).map(l => [l, lineWarn(l)]).filter(([, w]) => w.length);
  const pend = (p.cult || []).filter(x => !x.org);
  const abx = sTry(() => medsActive('abx'), []);
  const lac = n('lac'), mp = sTry(() => mapNow());
  return { p, d, b, c, sofa, vp, vent, due, lw, pend, abx, lac, mp, day: p.admit ? dDiff(p.admit, p.day) + 1 : null };
}
reg({
  id: 'ward', g: 'Пациент', t: 'Мой пост', s: 'все пациенты на одном экране, передача смены',
  sum() { const k = Object.keys(S.pts).length; return k > 1 ? `пациентов: ${k}` : ''; },
  view() {
    const ids = Object.keys(S.pts);
    let h = `<div class="row wrap"><button type="button" class="btn" data-a="handCopy">Скопировать передачу смены</button><a class="btn ghost" href="#diary">Дневник текущего пациента</a><a class="btn ghost" href="#list">Список пациентов</a></div>`;
    h += ids.map(id => withPatient(id, () => {
      const r = ptBrief(); const p = r.p; const flags = [];
      if (r.due.over) flags.push(`<span class="wf bad">просрочено назначений: ${r.due.over}</span>`);
      if (r.lw.length) flags.push(`<span class="wf warn">катетеры: ${r.lw.length}</span>`);
      if (r.pend.length) flags.push(`<span class="wf">ждём посевы: ${r.pend.length}</span>`);
      sTry(() => { const b = safeCheck().filter(x => x.sev === 'bad').length; if (b) flags.push(`<span class="wf bad">противопоказания/взаимодействия: ${b}</span>`); });
      sTry(() => dxList().filter(x => x.met && !inDx(x.t)).forEach(x => flags.push(`<span class="wf bad">критерии: ${esc(x.t.split(',')[0])}</span>`)));
      sTry(() => { const I = roundItems().filter(x => x.st !== 'na'); const dn = I.filter(x => x.st !== 'todo').length; if (I.length) flags.push(`<span class="wf${dn < I.length ? ' warn' : ''}">обход ${dn}/${I.length}</span>`); });
      if (isN(r.lac) && r.lac > 2) flags.push(`<span class="wf warn">лактат ${fmt(r.lac, 1)}</span>`);
      return `<button type="button" class="ward${id === S.cur ? ' cur' : ''}" data-a="pick" data-id="${id}"><span class="wh"><b>${esc(pname(p))}</b><small>${[p.bed ? 'койка ' + esc(p.bed) : '', r.day ? r.day + '-е сутки' : '', esc(p.dx || '')].filter(Boolean).join(' · ')}</small></span>
        <span class="wg">${r.sofa ? `<span><i>SOFA</i>${esc(r.sofa.replace('SOFA-2 ', '').split(' (')[0])}</span>` : ''}${isN(r.mp) ? `<span><i>САД</i>${fmt(r.mp)}</span>` : ''}<span><i>Баланс</i>${r.b.in || r.b.out ? sgn(r.b.bal) : '—'}</span><span><i>Кумул.</i>${isN(r.c.cum) ? sgn(r.c.cum) : '—'}</span></span>
        <small class="wl">${[r.vp ? esc(r.vp) : 'без вазопрессоров', r.vent ? 'ИВЛ: ' + esc(r.vent) : '', r.abx.length ? 'АБ: ' + r.abx.map(m => `${esc(m.name)} ${mDay(m) || ''}-е`).join(', ') : ''].filter(Boolean).join(' · ')}</small>${flags.length ? `<span class="wfs">${flags.join('')}</span>` : ''}</button>`;
    })).join('');
    return h + `<p class="mini">Нажмите на пациента, чтобы перейти к его карте. Данные — за выбранные у каждого пациента сутки. ${S.set.anon ? 'Включено обезличивание — в передаче инициалы.' : ''}</p>`;
  }
});
function handText() {
  return `Передача смены ${dRu(today())} ${hhmm()}\n\n` + Object.keys(S.pts).map(id => withPatient(id, () => {
    const r = ptBrief(); const p = r.p; const L = [];
    L.push(`${pname(p)}${p.bed && !S.set.anon ? ', койка ' + p.bed : ''}${r.day ? `, ${r.day}-е сутки` : ''}${p.dx ? ' — ' + p.dx : ''}`);
    const hemo = [isN(r.mp) ? `САД ${fmt(r.mp)}` : '', r.vp || 'без вазопрессоров', isN(r.lac) ? `лактат ${fmt(r.lac, 1)}` : ''].filter(Boolean); L.push('Гемодинамика: ' + hemo.join(', '));
    if (r.vent) L.push(`ИВЛ: ${r.vent}${isN(n('fio2')) ? `, FiO₂ ${fmt(n('fio2'))}%` : ''}${isN(n('v_peep')) ? `, PEEP ${fmt(n('v_peep'))}` : ''}`);
    L.push(`Баланс за смену ${r.b.in || r.b.out ? sgn(r.b.bal) + ' мл (' + balWord(r.b.bal) + ')' : '—'}, кумулятивный ${isN(r.c.cum) ? sgn(r.c.cum) + ' мл (' + balWord(r.c.cum) + ')' : '—'}${r.b.uo ? `, диурез ${fmt(r.b.uo)} мл` : ''}`);
    if (r.sofa) L.push(r.sofa);
    if (r.abx.length) L.push('АБТ: ' + r.abx.map(m => `${m.name} (${mDay(m)}-е сут)`).join(', '));
    if (r.pend.length) L.push('Ждём посевы: ' + r.pend.map(x => `${x.mat} от ${dShort(x.d)}`).join(', '));
    if (r.due.over) L.push(`Не отмечено назначений: ${r.due.over}`);
    if (r.lw.length) L.push('Катетеры: ' + r.lw.map(([l, w]) => `${(LINES[l.ty] || {}).t} — ${w[0]}`).join('; '));
    const nt = get('note'); if (nt) L.push('Заметки: ' + nt);
    return L.map((x, i) => (i ? '  ' : '') + x).join('\n');
  })).join('\n\n');
}
A.handCopy = async () => { const t = handText(); try { await navigator.clipboard.writeText(t); toast('Передача смены скопирована'); } catch (e) { dlg(`<h3>Передача смены</h3><textarea rows="14" style="width:100%">${esc(t)}</textarea>`, [{ t: 'Закрыть' }]); } };

/* ---------- дневник за сутки ---------- */
function diaryText() {
  const p = P(); const d = D(); const S2 = [];
  const add = (t, parts) => { parts = parts.filter(Boolean); if (parts.length) S2.push(`${t}: ${parts.join('; ')}.`); };
  const v = (k, dec) => isN(n(k)) ? fmt(n(k), dec ?? (Math.abs(n(k)) < 10 && n(k) % 1 ? 1 : 0)) : null;
  const day = p.admit ? dDiff(p.admit, p.day) + 1 : null;
  S2.push(`Дневник ${dRu(p.day)}${day ? `, ${day}-е сутки в ОРИТ` : ''}. ${p.dx ? 'Диагноз: ' + p.dx + '.' : ''}`.trim());
  const g = sTry(() => gcsVal()), rs = get('rass');
  add('Сознание', [isN(g) ? `ШКГ ${g}` : '', isN(parse(rs)) ? `RASS ${rs > 0 ? '+' : ''}${rs}` : '', sTry(() => { const a = medsActive().filter(m => /пропофол|дексмедетомидин|мидазолам|фентанил|морфин|кетамин/i.test(m.name)); return a.length ? 'седация/анальгезия: ' + a.map(m => m.name).join(', ') : ''; })]);
  const L = sTry(() => vjSorted().filter(e => e.d === p.day).map(vjCalc), []); const lv = L[L.length - 1];
  add('Дыхание', [get('v_mode') || (lv && lv.mode) ? 'ИВЛ в режиме ' + (get('v_mode') || lv.mode) : '', v('fio2') ? `FiO₂ ${v('fio2')}%` : '', v('v_peep') ? `PEEP ${v('v_peep')} см вод. ст.` : '', v('v_vt') ? `ДО ${v('v_vt')} мл` : '', v('v_rr') || v('rr') ? `ЧД ${v('v_rr') || v('rr')}/мин` : '', rng('spo2') ? `SpO₂ ${rng('spo2')}%` : '', sTry(() => pfNow()) ? `PaO₂/FiO₂ ${fmt(pfNow())}` : '', v('paco2') ? `PaCO₂ ${v('paco2')}` : '', v('ph', 2) ? `pH ${v('ph', 2)}` : '']);
  add('Гемодинамика', [rng('sbp') ? `АД сист. ${rng('sbp')}${rng('dbp') ? ', диаст. ' + rng('dbp') : ''} мм рт. ст.` : '', isN(sTry(() => mapNow())) ? `САД ${fmt(mapNow())}` : '', rng('hr') ? `ЧСС ${rng('hr')}/мин` : '', sTry(() => vasoNow()) || 'без вазопрессоров', rng('lac') ? `лактат ${rng('lac')} ммоль/л` : '', v('cvp') ? `ЦВД ${v('cvp')}` : '']);
  const b = balSum(d); const c = sTry(() => cumBal(), {});
  add('Почки и баланс', [b.uo ? `диурез ${fmt(b.uo)} мл${isN(p.weight) ? ` (${fmt(b.uo / p.weight / 24, 2)} мл/кг/ч)` : ''}` : '', b.in || b.out ? `введено ${fmt(b.in)} мл, потери ${fmt(b.out)} мл, баланс ${sgn(b.bal)} мл (${balWord(b.bal)})` : '', isN(c.cum) ? `кумулятивный ${sgn(c.cum)} мл (${balWord(c.cum)})` : '', v('cr') ? `креатинин ${v('cr')} мкмоль/л` : '', v('urea') ? `мочевина ${v('urea')}` : '', v('k', 1) ? `K⁺ ${v('k', 1)}` : '', v('na') ? `Na⁺ ${v('na')}` : '', on('rrt') ? 'ЗПТ' : '']);
  const en = (d.bal.in || []).filter(x => x.c === 'en').reduce((s, x) => s + (x.ml || 0), 0), pn = (d.bal.in || []).filter(x => x.c === 'pn').reduce((s, x) => s + (x.ml || 0), 0);
  add('Питание и ЖКТ', [en ? `энтерально в зонд ${fmt(en)} мл` : '', pn ? `парентерально ${fmt(pn)} мл` : '', sTry(() => { const g = nutrGot(); const r = nutrCalc(); return g.kcal && r ? `получено ${fmt(g.kcal)} ккал (${fmt(g.kcal / r.goal * 100)}% цели), белок ${fmt(g.prot)} г` : ''; }), rng('glu') ? `глюкоза ${rng('glu')} ммоль/л` : '', v('bili') ? `билирубин ${v('bili')}` : '']);
  add('Кровь и гемостаз', [v('hb') ? `Hb ${v('hb')} г/л` : '', v('plt') ? `тромбоциты ${v('plt')}` : '', v('inr', 2) ? `МНО ${v('inr', 2)}` : '', v('aptt') ? `АЧТВ ${v('aptt')} с` : '', v('fib', 1) ? `фибриноген ${v('fib', 1)}` : '']);
  const abx = sTry(() => medsActive('abx'), []);
  add('Инфекция', [rng('t') ? `t ${rng('t')} °C` : '', v('wbc', 1) ? `лейкоциты ${v('wbc', 1)}` : '', v('crp') ? `СРБ ${v('crp')}` : '', v('pct', 2) ? `ПКТ ${v('pct', 2)}` : '', abx.length ? 'АБТ: ' + abx.map(m => `${m.name} ${mStr(m).replace(/ (\d\d:\d\d, )*\d\d:\d\d$/, '')}, ${mDay(m)}-е сут`).join('; ') : '', (p.cult || []).length ? 'посевы: ' + (p.cult || []).map(x => `${x.mat} ${dShort(x.d)} — ${x.org || 'в работе'}${x.ph && x.ph !== 'none' && typeof PHEN !== 'undefined' ? ' (' + PHEN[x.ph] + ')' : ''}`).join('; ') : '']);
  const ln = (p.lines || []).filter(l => !l.out); add('Катетеры и устройства', ln.map(l => `${(LINES[l.ty] || {}).t}${l.site ? ' (' + l.site + ')' : ''} ${dDiff(l.dt, p.day) + 1}-е сут`));
  add('Шкалы', [sTry(() => MI.sofa.sum()), sTry(() => MI.apache.sum())]);
  const other = sTry(() => medsActive().filter(m => m.cat !== 'abx'), []); add('Назначения', other.map(m => `${m.name} ${mStr(m).replace(/ (\d\d:\d\d, )*\d\d:\d\d$/, '')}`));
  const nt = get('note'); if (nt) S2.push('Заметки: ' + nt);
  return S2.join('\n');
}
reg({
  id: 'diary', g: 'Катетеры и карта', t: 'Дневник за сутки', s: 'текст по системам из введённых данных',
  view() {
    const t = get('diaryTxt') || diaryText();
    return `<p class="lead">Текст собран из данных карты за ${dRu(P().day)}. Поправьте и скопируйте в историю болезни. Правки сохраняются в эти сутки; «Собрать заново» — обновить по последним данным.</p>` +
      `<label class="fld w"><span class="fi"><textarea data-k="diaryTxt" data-t="s" rows="18" class="diary">${esc(t)}</textarea></span></label>` +
      `<div class="row wrap"><button type="button" class="btn" data-a="diaryCopy">Скопировать</button><button type="button" class="btn ghost" data-a="diaryNew">Собрать заново</button></div>`;
  }
});
A.diaryCopy = async () => { const t = $('textarea.diary').value; try { await navigator.clipboard.writeText(t); toast('Скопировано'); } catch (e) { toast('Не удалось скопировать — выделите текст вручную'); } };
A.diaryNew = () => { set('diaryTxt', null); render(true); };
