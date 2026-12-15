/* Карта пациента, экспорт в Excel и PDF, список пациентов, справка */
const LABK = ['hb', 'hct', 'plt', 'wbc', 'crp', 'pct', 'inr', 'pti', 'aptt', 'fib', 'cr', 'urea', 'bili', 'alb', 'glu', 'na', 'k', 'cl', 'ca', 'cai', 'mg', 'ph', 'pao2', 'paco2', 'hco3', 'be', 'lac', 'fio2', 'spo2', 'scvo2'];
const VITK = ['sbp', 'dbp', 'map', 'hr', 'rr', 't', 'cvp'];
function cardData() {
  const p = P(), d = D(); const S2 = [];
  const add = (t, rows) => { rows = rows.filter(r => r && r[1] !== '' && r[1] != null && r[1] !== '—'); if (rows.length) S2.push({ t, rows }); };
  const b = C.bmi(p.weight, p.height), i = C.ibw(p.height, p.sex);
  add('Пациент', [['ФИО', p.name], ['Койка', p.bed], ['№ истории', p.hist], ['Диагноз', p.dx], ['Пол', p.sex === 'f' ? 'женский' : 'мужской'], ['Возраст', isN(p.age) ? p.age + ' лет' : ''], ['Рост', isN(p.height) ? fmt(p.height) + ' см' : ''], ['Масса', isN(p.weight) ? fmt(p.weight, 1) + ' кг' : ''], ['ИМТ', isN(b) ? fmt(b, 1) + ' кг/м² — ' + C.bmiCat(b) : ''], ['Идеальная масса', isN(i) ? fmt(i, 1) + ' кг' : ''], ['ППТ', isN(C.bsa(p.weight, p.height)) ? fmt(C.bsa(p.weight, p.height), 2) + ' м²' : ''], ['Поступил', dRu(p.admit)], ['Дата карты', dRu(p.day) + ', сутки ' + icuDay()]]);
  add('Витальные показатели', VITK.map(k => { const v = k === 'cvp' ? cvpMm() : n(k); const hs = hist(k).filter(x => x.t); const last = hs[hs.length - 1]; return [lab(k), isN(v) ? fmt(v, 1) + ' ' + (k === 'cvp' ? 'мм рт. ст.' : F[k].u) + (last ? ` (${last.t}${hs.length > 1 ? `, замеров ${hs.length}` : ''})` : '') + (BPK.has(k) && last && last.vp ? ' — ' + last.vp : '') : '']; }));
  add('Лаборатория', LABK.map(k => [lab(k), isN(n(k)) ? fmt(n(k), 2) + (F[k].u ? ' ' + F[k].u : '') : '']));
  const cc = crcl(), ce = C.ckdepi(p.age, n('cr'), p.sex);
  add('Почки', [['Клиренс креатинина (Кокрофт–Голт)', isN(cc) ? fmt(cc) + ' мл/мин' : ''], ['СКФ CKD-EPI', isN(ce) ? fmt(ce) + ' мл/мин/1,73 м²' : ''], ['Диурез', isN(uo24()) ? fmt(uo24()) + ' мл/сут' + (isN(p.weight) ? ' (' + fmt(uo24() / p.weight / 24, 2) + ' мл/кг/ч)' : '') : '']]);
  add('Шкалы', [['ШКГ',gcsVal() ?? ''],['RASS',get('rass') ?? ''],
    ['SOFA',scoreSummary(sofa1Points(),SOFA_SYSTEMS)],['SOFA-2',scoreSummary(C.sofa2(sofa2In()),SOFA2_SYSTEMS)],
    ['APACHE II',scoreSummary(ap2VisiblePoints(),APACHE_ITEMS)]]);
  const nr = nutrCalc(); if (nr) { const ng = typeof nutrGot === 'function' ? nutrGot() : null; add('Питание', [['Цель', fmt(nr.goal) + ' ккал/сут'], ['Белок, цель', nr.protTxt + ' г/сут'], ['Смесь', isN(nr.vol) ? fmt(nr.vol) + ' мл/сут, ' + fmt(nr.rate) + ' мл/ч' : ''], ['Получено', ng && ng.kcal ? `${fmt(ng.kcal)} ккал (${fmt(ng.kcal / nr.goal * 100)}%), белок ${fmt(ng.prot)} г` : '']]); }
  const bs = balSum(d), cb = cumBal();
  if (bs.in || bs.out) add('Гидробаланс', [...BAL_IN.map(([c, t]) => bs.cat['in_' + c] ? ['Введено: ' + t, fmt(bs.cat['in_' + c]) + ' мл'] : null), ...BAL_OUT.map(([c, t]) => bs.cat['out_' + c] ? ['Потери: ' + t, fmt(bs.cat['out_' + c]) + ' мл'] : null), bs.insens ? ['Неощутимые потери', fmt(bs.insens) + ' мл'] : null, ['Всего введено', fmt(bs.in) + ' мл'], ['Всего потерь', fmt(bs.out) + ' мл'], ['Баланс за сутки', sgn(bs.bal) + ' мл'], ['Кумулятивный баланс', sgn(cb.cum) + ' мл' + (isN(p.weight) ? ' (' + sgn(cb.cum / p.weight / 10, 1) + '% массы)' : '')]]);
  const w = p.weight;
  add('Вазоактивные препараты', (d.inf || []).map(x => DRUGS[x.d] && isN(x.rate) && isN(w) ? [DRUGS[x.d].t, fmt(doseFor(x.d, x.rate, conc(x.d, x.mg, x.ml, x.salt), w), 3) + ' ' + doseU(x.d) + ' (' + fmt(x.rate, 1) + ' мл/ч; ' + fmt(x.mg, 2) + (DRUGS[x.d].U ? ' ЕД' : ' мг') + '/' + fmt(x.ml) + ' мл)'] : null));
  const sr = supRisk(), risk = supEval();
  add('Профилактика', [['ВТЭО', vteSummary()], ['Стресс-язвы', sr.length ? 'показана: ' + sr.join(', ') : risk.review ? 'уточнить факторы риска' : risk.why]]);
  add('Катетеры', p.lines.filter(l => !l.out).map(l => [(LINES[l.ty] || {}).t + (l.site ? ' (' + l.site + ')' : ''), 'с ' + dRu(l.dt) + ', сут ' + (dDiff(l.dt, p.day) + 1) + (lineWarn(l).length ? ' — ' + lineWarn(l)[0] : '')]));
  if (p.hand && (p.hand.d || p.hand.note)) add('Принят в ведение', [['Дата', dRu(p.hand.d)], ['Кумулятивный баланс на эту дату', isN(p.hand.bal0) ? sgn(p.hand.bal0) + ' мл' : ''], ['Известно при передаче', p.hand.note || '']]);
  add('События', (p.events || []).slice().sort((a, b) => a.d < b.d ? -1 : 1).map(e => [dRu(e.d), (EVT[e.cat] || '') + (e.t ? ': ' + e.t : '')]));
  if (get('note')) add('Заметки', [['', get('note')]]);
  return S2;
}

reg({
  id: 'card', g: 'Катетеры и карта', t: 'Карта пациента и экспорт', s: 'Excel, PDF, перенос данных',
  view() {
    return `<div class="daynav"><button type="button" class="btn sm" data-a="dayPrev">← ${dShort(dAdd(P().day, -1))}</button><b>${dRu(P().day)}</b><button type="button" class="btn sm" data-a="dayNext">${dShort(dAdd(P().day, 1))} →</button></div>` +
      `<div class="row wrap"><button type="button" class="btn" data-a="xlsx">Excel (.xlsx)</button><button type="button" class="btn" data-a="duplexFile">Скачать PDF</button><button type="button" class="btn" data-a="pdf">Печать с оборотом</button><button type="button" class="btn ghost" data-a="copyCard">Скопировать текстом</button></div>` +
      '<p class="mini">А4 · двусторонняя печать по длинному краю. Первая страница — карта, вторая — назначения. Если данных много, проверьте продолжение.</p>' +
      sec('Заметки за сутки', `<label class="fld w"><span class="fi"><textarea data-k="note" data-t="s" rows="3" placeholder="Динамика, назначения, планы">${esc(get('note') || '')}</textarea></span></label>`) +
      `<div id="out"></div>` +
      sec('Перенос и резервная копия', `<p class="mini">Все карты хранятся только на этом устройстве.</p><div class="row wrap"><button type="button" class="btn ghost" data-a="backup">Сохранить копию (.json)</button><a class="btn ghost" href="#sync">Загрузить с другого устройства</a></div>`);
  },
  out() { return reversePreview()+cardHTML(); }
});
function cardHTML() {
  return `<div class="sheet">` + cardData().map(s => `<section class="cs"><h4>${s.t}</h4><table class="tb kv">${s.rows.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(String(r[1]))}</td></tr>`).join('')}</table></section>`).join('') + `</div>`;
}
function cardText() { return `Карта пациента — ${dRu(P().day)}\n\n` + cardData().map(s => s.t.toUpperCase() + '\n' + s.rows.map(r => (r[0] ? r[0] + ': ' : '') + r[1]).join('\n')).join('\n\n'); }

/* ---------- XLSX без библиотек ---------- */
const crcT = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zip(files) {
  const enc = new TextEncoder(); const parts = [], cen = []; let off = 0;
  for (const [name, str] of files) {
    const nb = enc.encode(name), db = enc.encode(str), crc = crc32(db);
    const lh = new DataView(new ArrayBuffer(30)); lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint16(12, 33, true); lh.setUint32(14, crc, true); lh.setUint32(18, db.length, true); lh.setUint32(22, db.length, true); lh.setUint16(26, nb.length, true);
    parts.push(new Uint8Array(lh.buffer), nb, db);
    const ch = new DataView(new ArrayBuffer(46)); ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(14, 33, true); ch.setUint32(16, crc, true); ch.setUint32(20, db.length, true); ch.setUint32(24, db.length, true); ch.setUint16(28, nb.length, true); ch.setUint32(42, off, true);
    cen.push(new Uint8Array(ch.buffer), nb);
    off += 30 + nb.length + db.length;
  }
  const cs = cen.reduce((a, b) => a + b.length, 0);
  const end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cs, true); end.setUint32(16, off, true);
  return new Blob([...parts, ...cen, new Uint8Array(end.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
const xe = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '');
function sheetXml(rows, widths, hourly=false) {
  const col = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = (i - m - 1) / 26; } return s; };
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${hourly?'<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>':''}<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.map((r, ri) => `<row r="${ri + 1}">${(r.c || r).map((v, ci) => { const ref = col(ci) + (ri + 1); const st = r.s ? ` s="${r.s}"` : hourly?' s="3"':''; if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}"${st}><v>${v}</v></c>`; if (v === '' || v == null) return ''; return `<c r="${ref}" t="inlineStr"${st}><is><t xml:space="preserve">${xe(v)}</t></is></c>`; }).join('')}</row>`).join('')}</sheetData>${hourly?'<pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>':''}</worksheet>`;
}
function buildXlsx() {
  const p = P();
  const s1 = [{ c: ['Карта пациента — ' + (p.name || '') + ', ' + dRu(p.day)], s: 2 }, []];
  for (const s of cardData()) { s1.push({ c: [s.t], s: 1 }); for (const r of s.rows) s1.push([r[0], r[1]]); s1.push([]); }
  s1.push(['Сформировано: справочник анестезиолога-реаниматолога v' + APP_VER + ', ' + new Date().toLocaleString('ru-RU')]);
  const cb = cumBal();
  const s2 = [{ c: ['Дата', ...BAL_IN.map(x => 'Введено: ' + x[1]), 'Введено всего', ...BAL_OUT.map(x => 'Потери: ' + x[1]), 'Неощутимые', 'Потери всего', 'Баланс за сутки', 'Кумулятивный'], s: 1 }];
  for (const r of cb.rows) { const bs = balSum(p.days[r.d]); s2.push([dRu(r.d), ...BAL_IN.map(x => bs.cat['in_' + x[0]] || 0), bs.in, ...BAL_OUT.map(x => bs.cat['out_' + x[0]] || 0), bs.insens || 0, bs.out, bs.bal, r.cum]); }
  const days = Object.keys(p.days).sort();
  const s3 = [{ c: ['Показатель', 'Ед.', ...days.map(dRu)], s: 1 }];
  for (const k of [...VITK, ...LABK]) { const vals = days.map(dd => { const raw = p.days[dd].f[k]; const v = k === 'fio2' ? fio2Percent(raw) : raw; return isN(v) ? v : ''; }); if (vals.some(v => v !== '')) s3.push([lab(k), k === 'cvp' ? '' : F[k].u, ...vals]); }
  const s4 = [{ c: ['Устройство', 'Доступ', 'Поставлен', 'Удалён', 'Сутки', 'Последняя проверка', 'Заметка'], s: 1 }, ...p.lines.map(l => [(LINES[l.ty] || {}).t, l.site || '', dRu(l.dt), l.out ? dRu(l.out) : '', l.dt ? dDiff(l.dt, l.out || today()) + 1 : '', dRu(l.chk), l.note || ''])];
  const s6 = [{ c: ['Дата', 'Время', 'Показатель', 'Значение', 'Ед.', 'Вазопрессоры (для АД)'], s: 1 }];
  for (const dd of days) for (const k of TRACK) for (const x of hist(k, p.days[dd])) s6.push([dRu(dd), x.t || '', lab(k), x.v, k === 'cvp' ? '' : (F[k] && F[k].u) || '', x.vp || '']);
  const s7 = [{ c: ['Дата', 'Время', 'Режим', 'FiO₂, %', 'PEEP', 'ДО', 'ДО мл/кг', 'ЧД', 'PS/Pinsp', 'Pпик', 'Pплато', 'ΔP', 'Cstat', 'SpO₂', 'PaO₂', 'P/F', 'PaCO₂', 'pH', 'Индекс Тобина', 'Вазопрессоры'], s: 1 }, ...vjSorted().map(vjCalc).map(e => [dRu(e.d), e.t || '', e.mode || '', e.fio2p ?? '', e.peep ?? '', e.vt ?? '', isN(e.vtkg) ? +e.vtkg.toFixed(1) : '', e.rr ?? '', e.ps ?? '', e.ppeak ?? '', e.pplat ?? '', e.dp ?? '', isN(e.cst) ? +e.cst.toFixed(1) : '', e.spo2 ?? '', e.pao2 ?? '', isN(e.pf) ? Math.round(e.pf) : '', e.paco2 ?? '', e.ph ?? '', isN(e.rsbi) ? Math.round(e.rsbi) : '', e.vp || ''])];
  const s5 = [{ c: ['Дата', 'Событие', 'Подробности'], s: 1 }, ...(p.events || []).slice().sort((a, b) => a.d < b.d ? -1 : 1).map(e => [dRu(e.d), EVT[e.cat] || '', e.t || ''])];
  const sheets = [['Карта', s1, [38, 70]], ['Баланс по суткам', s2, [12, ...Array(BAL_IN.length + BAL_OUT.length + 5).fill(14)]], ['Динамика анализов', s3, [26, 12, ...days.map(() => 11)]], ['Катетеры', s4, [24, 18, 12, 12, 8, 16, 30]], ['События', s5, [12, 30, 50]], ['Замеры', s6, [12, 8, 26, 10, 12, 40]], ['Журнал ИВЛ', s7, [12, 7, 22, ...Array(16).fill(9), 34]]];
  sheets.splice(1,0,shiftSheet());
  if (typeof extraSheets === 'function') sheets.push(...extraSheets());
  const files = [
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${xe(s[0])}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDDEFEE"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="center"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s[1], s[2],s[0]==='Лист на смену')])
  ];
  return zip(files);
}
const fname = ext => `Карта_${(P().name || 'пациент').replace(/[^\p{L}\p{N}]+/gu, '_')}_${P().day}.${ext}`;
let dlCap; // возможность скачивания внутри артефакта claude.ai
async function saveFile(blob, name) {
  const inFrame = window.top !== window.self;
  if (inFrame && window.claude && window.claude.use) {
    try { dlCap = dlCap || await window.claude.use('downloads'); } catch (e) { }
    if (dlCap) { try { await dlCap.save({ filename: name, data: blob }); toast('Файл сохранён'); return true; } catch (e) { if (e && e.code !== 'declined') toast('Не удалось сохранить файл здесь — откройте приложение в браузере'); } return false; }
    toast('В этом окне скачивание недоступно — откройте приложение по ссылке GitHub'); return false;
  }
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare && /iPhone|iPad|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  return true;
}
A.xlsx = () => saveFile(buildXlsx(), fname('xlsx'));
A.pdf = () => printDuplex();
A.copyCard = async () => { const text = cardText(); try { await navigator.clipboard.writeText(text); toast('Скопировано'); } catch (e) { dlg(`<p>Скопируйте вручную:</p><textarea class="ta" rows="10">${esc(text)}</textarea>`, [{ t: 'Закрыть' }]); } };
/* ---------- список пациентов ---------- */
reg({
  id: 'list', g: '', t: 'Пациенты', d: 'Каждая карта хранит все сутки: из них складывается кумулятивный баланс и динамика анализов.',
  view() {
    const ps = Object.values(S.pts);
    return `<div class="row wrap"><a class="btn ghost" href="#ward">Мой пост — все пациенты</a></div><div class="plist">${ps.map(p => `<div class="prow${p.id === S.cur ? ' cur' : ''}"><button type="button" class="pick" data-a="pick" data-id="${p.id}"><b>${esc(p.name)}</b><span>${[p.bed ? 'койка ' + esc(p.bed) : '', esc(p.dx || ''), 'с ' + dRu(p.admit), Object.keys(p.days).length + ' сут в карте'].filter(Boolean).join(' · ')}</span></button><button type="button" class="x" data-a="pdel" data-id="${p.id}" aria-label="Удалить пациента">×</button></div>`).join('')}</div><div class="row wrap"><button type="button" class="btn" data-a="padd">+ Новый пациент</button><a class="btn ghost" href="#sync">Загрузить / перенести (.json)</a></div>`;
  }
});
A.pick = b => { S.cur = b.dataset.id; save(); location.hash = '#home'; go('home'); };
A.padd = () => { const p = newPatient(Object.keys(S.pts).length + 1); S.pts[p.id] = p; S.cur = p.id; save(); location.hash = '#pt'; go('pt'); };
A.pdel = b => {
  const id = b.dataset.id;
  const p = Object.hasOwn(S.pts, id) ? S.pts[id] : null;
  if (!p) return;
  dlg(`<p>Удалить карту «${esc(p.name)}» со всеми сутками? Это нельзя отменить.</p>`, [
    { t: 'Отмена', cls: 'ghost' },
    { t: 'Удалить', cls: 'danger', f: async () => {
      if (S.pts[id] !== p || realCards || storageReadFailed) {
        toast('Не удалось удалить карту. Данные не изменены.');
        return;
      }
      const saved = await commitState(() => {
        if (S.pts[id] !== p) return null;
        const next = { ...S, pts: { ...S.pts } };
        delete next.pts[id];
        ensureCurrentPatient(next);
        return next;
      });
      if (!saved) {
        toast(writeConflict ? 'Карта не удалена: список изменён в другой вкладке.' : 'Не удалось сохранить удаление. Карта не удалена.');
        return;
      }
      render();
      toast('Карта удалена');
    } }
  ]);
};

reg({
  id: 'about', g: '', t: 'О справочнике',
  view() {
    return sec('', `<p>Версия ${APP_VER}. Карманный справочник анестезиолога-реаниматолога: расчёты по данным пациента, шкалы, подсказки по коррекции. Для работы без сети откройте приложение с экрана «Домой» при подключении к интернету и дождитесь в «Разделах» отметки «Готово к работе без интернета».</p><p><b>Как пользоваться.</b> Данные пациента (пол, возраст, рост, масса) вводятся один раз. Анализы и показатели вводятся за выбранные сутки (стрелки в шапке) и сами подставляются во все разделы: креатинин из «Почек» попадёт в SOFA и в дозы профилактики ВТЭО, дозы из «Вазопрессоров» — в SOFA-2.</p><p><b>Кумулятивный баланс</b> считается по всем суткам одной карты пациента. Для переноса на другое устройство — «Карта → Сохранить копию».</p><p><b>Важно.</b> Справочник не ставит диагноз и не назначает лечение. Дозы и пороги — ориентиры из рекомендаций; сверяйте с инструкцией, клиническими рекомендациями и протоколом отделения.</p>`) +
      sec('Как отмечены источники', `<p><span class="bdg ru">КР РФ</span> — положение взято из российских клинических рекомендаций (Минздрав, ФАР, НАСКИ). <span class="bdg ra">Алгоритмы СД</span> — «Алгоритмы специализированной медицинской помощи больным СД» (12-й вып., 2025): отражают ключевые позиции КР по диабету, но юридически приоритетны сами КР. <span class="bdg no">Иной источник</span> — другой документ, публикация или расчёт приложения. «МР РФ» — методические рекомендации.</p><p class="mini">Приказ Минздрава № 1134н (действует до 31.12.2026) и заменяющий его № 730н (с 01.01.2027) регулируют обследование реципиента и пробы на совместимость, но порогов для трансфузии не содержат.</p>`) +
      sec('Российские рекомендации, на которые опирается справочник', `<ul class="src-list">${Object.values(RU).map(t => `<li>${t}</li>`).join('')}</ul>`) +
      sec('Международные источники (где российских нет)', `<ul class="src-list"><li>SOFA-2: Ranzani и др., JAMA 2025</li><li>APACHE II: Knaus и др., 1985; qSOFA: Seymour и др., 2016</li><li>KDIGO AKI 2012; CKD-EPI 2021</li><li>ESPEN ICU 2019/2023; ASPEN/SCCM; NICE CG32</li><li>Гипонатриемия: европейские рекомендации 2014; гиперкалиемия: UK Kidney Association 2023</li><li>BICAR-ICU, Lancet 2018</li><li>AABB/ICTMG: тромбоциты 2025; AABB: эритроциты 2023; TRAIN, MINT</li><li>SCCM/ASHP: стресс-язвы 2024; SSC 2021</li><li>CDC: внутрисосудистые катетеры; ESAIC/ASRA: нейроаксиальная анестезия</li></ul>`);
  }
});
