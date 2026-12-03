/* Катетеры и устройства */
const LINES = {
  cvc: { t: 'ЦВК', rep: null, ru: 1, tips: [`${kr('cvc')}Плановая замена не проводится; ежедневно оценивать необходимость и удалять, как только не нужен.`, `${kr('cvc')}Поставлен в экстренных условиях — заменить при первой возможности, в течение 24–48 ч. По проводнику не переустанавливать.`, `${kr('cvc')}Прозрачная повязка — по инструкции производителя; непрозрачная — каждые 24 ч и при промокании, загрязнении, отклеивании; от марлевых отказаться; при риске инфекции — с хлоргексидином.`, `${kr('cvc')}Инфузионные системы — сразу после окончания инфузии, но не позднее 24 ч; пропофол и жировые эмульсии — через 12 ч; компоненты крови — «одна доза — одна система».`, `${nokr()}Бедренный доступ — выше риск инфекции и тромбоза: заменить при первой возможности (в ФКР НАСКИ не регламентировано).`] },
  dial: { t: 'Диализный катетер', rep: null, ru: 1, tips: [`${kr('cvc')}Плановая замена не проводится (как ЦВК).`, `${nokr()}Использовать только для ЗПТ; замок (гепарин / цитрат) после каждого сеанса.`] },
  picc: { t: 'ПИКК / midline', rep: null, ru: 1, tips: [`${kr('cvc')}Плановая замена не проводится; необходимость — ежедневно.`] },
  art: { t: 'Артериальный катетер', rep: null, tips: [`${nokr()}Плановая замена не нужна (CDC); снять, как только не нужен.`, `${nokr()}Датчик и система промывки — замена каждые 96 ч (CDC).`, 'Контроль кровотока в конечности.'] },
  pvc: { t: 'Периферический катетер', rep: 4, tips: [`${nokr()}Замена при клинических показаниях или по протоколу; чаще чем через 72–96 ч менять не нужно (CDC).`, 'Осмотр места каждую смену (шкала флебита VIP).'] },
  foley: { t: 'Мочевой катетер', rep: null, tips: [`${nokr()}Фиксированного срока замены нет: по инструкции производителя (латекс — обычно до 7 сут, силикон — до 4 нед), при обструкции или инфекции.`, 'Удалить как можно раньше: каждый день с катетером увеличивает риск инфекции.', 'Закрытая система, мешок ниже уровня мочевого пузыря.'] },
  ngt: { t: 'Назогастральный зонд', rep: null, tips: [`${nokr()}ПВХ — обычно до 7 сут, полиуретан / силикон — до 4–6 нед (по инструкции).`, 'Проверять положение перед каждым кормлением, отметку у ноздри.'] },
  ett: { t: 'Интубационная трубка', rep: null, tips: ['Ежедневно: пробуждение и тест спонтанного дыхания.', 'Давление в манжете 20–30 см вод. ст.; головной конец 30–45°; санация подсвязочного пространства.'] },
  trach: { t: 'Трахеостомическая трубка', rep: null, tips: ['Первая плановая замена — по протоколу (часто 7–14 сут после постановки); внутренняя канюля — ежедневная очистка.'] },
  epi: { t: 'Эпидуральный катетер', rep: 5, tips: ['Обычно удаляют через 3–5 сут; осмотр места, неврологический статус.', 'Удаление — с учётом времени введения антикоагулянтов.'] },
  drain: { t: 'Дренаж', rep: null, tips: ['Ежедневно: отделяемое (объём, характер) — в гидробаланс.'] },
};
reg({
  id: 'lines', g: 'Катетеры и карта', t: 'Катетеры и устройства', s: 'сроки, напоминания о проверке',
  sum() { const L = P().lines.filter(l => !l.out); const w = L.filter(l => lineWarn(l).length).length; return L.length ? `${L.length} шт.${w ? ' · внимание: ' + w : ''}` : ''; },
  view() {
    const L = P().lines;
    const card = (l, i) => {
      const T = LINES[l.ty] || LINES.cvc; const d = isN(dDiff(l.dt || today(), today())) ? dDiff(l.dt || today(), today()) + 1 : null;
      const ws = lineWarn(l);
      return `<section class="card line${l.out ? ' off' : ''}${ws.length ? ' warn' : ''}"><div class="lh"><select data-row="P:lines.${i}.ty" data-t="c">${Object.entries(LINES).map(([k, v]) => `<option value="${k}" ${l.ty === k ? 'selected' : ''}>${v.t}</option>`).join('')}</select><span class="dd"><b>${l.out ? 'удалён' : d ? 'сут ' + d : '—'}</b></span></div>` +
        `<div class="grid"><label class="fld"><span class="fl">Поставлен</span><span class="fi"><input type="date" data-row="P:lines.${i}.dt" value="${l.dt || ''}"></span></label><label class="fld"><span class="fl">Доступ / место</span><span class="fi"><input type="text" data-row="P:lines.${i}.site" value="${esc(l.site || '')}" placeholder="${l.ty === 'cvc' ? 'правая ВЯВ' : ''}"></span></label><label class="fld"><span class="fl">Замена по протоколу через</span><span class="fi"><input type="text" inputmode="numeric" data-row="P:lines.${i}.rep" data-t="n" value="${isN(l.rep) ? l.rep : ''}" placeholder="${T.rep ? T.rep : 'нет'}"><em>сут</em></span></label><label class="fld"><span class="fl">Последняя проверка</span><span class="fi"><input type="date" data-row="P:lines.${i}.chk" value="${l.chk || ''}"></span></label><label class="fld w"><span class="fl">Заметка</span><span class="fi"><input type="text" data-row="P:lines.${i}.note" value="${esc(l.note || '')}"></span></label></div>` +
        (['cvc', 'art', 'dial'].includes(l.ty) ? `<label class="tog"><input type="checkbox" data-row="P:lines.${i}.emerg" ${l.emerg ? 'checked' : ''}><span class="tg"></span><span class="tl">Поставлен в экстренных условиях<small>заменить при первой возможности, в течение 24–48 ч</small></span></label>` : '') +
        (ws.length ? `<div class="call bad">${ws.join('<br>')}</div>` : '') +
        `<details class="more"><summary>Что проверять</summary><div>${steps(T.tips)}</div></details>` +
        `<div class="row"><button type="button" class="btn sm" data-a="lineChk" data-i="${i}">Проверено сегодня</button><button type="button" class="btn sm ghost" data-a="lineOut" data-i="${i}">${l.out ? 'Вернуть' : 'Удалён'}</button><button type="button" class="btn sm ghost" data-a="lineDel" data-i="${i}">Стереть</button></div></section>`;
    };
    return `<div class="chips">${Object.entries(LINES).map(([k, v]) => `<button type="button" class="chip" data-a="lineAdd" data-ty="${k}">+ ${v.t}</button>`).join('')}</div>` +
      (L.length ? L.map(card).join('') : `<p class="lead">Добавьте катетер кнопкой выше: приложение посчитает сутки стояния и напомнит о замене и ежедневной проверке.</p>`) + `<div id="out"></div>`;
  },
  out() { return call('Катетеры относятся к пациенту, а не к суткам: дни стояния считаются от даты постановки до сегодняшней даты.', 'info') + basis([[true, 'ЦВК, ПИКК, диализный катетер: без плановой замены, ежедневная оценка, экстренные — замена в 24–48 ч, повязки, смена инфузионных систем', 'cvc'], [false, 'Артериальный и периферический катетеры, мочевой катетер, зонды, трубки, эпидуральный катетер', 'CDC 2011/2017; инструкции производителей. В ФКР НАСКИ 2017 не рассматриваются']]); }
});
function lineWarn(l) {
  if (l.out) return [];
  const T = LINES[l.ty] || {}; const w = []; const d = l.dt ? dDiff(l.dt, today()) + 1 : null;
  const rep = isN(l.rep) ? l.rep : T.rep;
  if (isN(d) && isN(rep) && d > rep) w.push(`Срок по протоколу (${rep} сут) истёк — заменить или обосновать.`);
  if (l.emerg && isN(d) && d >= 2) w.push('Поставлен в экстренных условиях — заменить в течение 24–48 ч (ФКР НАСКИ).');
  if (!l.chk || l.chk < today()) w.push('Сегодня не проверен: место, повязка, нужен ли ещё.');
  if (l.ty === 'cvc' && /бедр|fem/i.test(l.site || '') && isN(d) && d >= 3) w.push('Бедренный доступ — рассмотреть замену на ВЯВ / ПКВ.');
  return w;
}
A.lineAdd = b => { P().lines.push({ id: uid(), ty: b.dataset.ty, dt: today(), site: '', rep: null, chk: today(), note: '' }); save(); render(true); };
A.lineChk = b => { P().lines[+b.dataset.i].chk = today(); save(); render(true); toast('Отмечено: проверен сегодня'); };
A.lineOut = b => { const l = P().lines[+b.dataset.i]; l.out = l.out ? null : today(); save(); render(true); };
A.lineDel = b => dlg('<p>Стереть запись о катетере?</p>', [{ t: 'Отмена', cls: 'ghost' }, { t: 'Стереть', cls: 'danger', f: () => { P().lines.splice(+b.dataset.i, 1); save(); render(true); } }]);
