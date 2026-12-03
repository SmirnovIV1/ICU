/* Общий график: все выбранные показатели на одной оси времени, выбранный подсвечен (как в TIVA) */

const PAL = ['#2f7ef6', '#e0a100', '#16a36f', '#e0457b', '#8b5cf6', '#f06a2b', '#0ea5b7', '#8a94a3', '#c2410c', '#65a30d'];
const CH = {};
const tAt = (d, t) => { const x = Date.parse(d + 'T' + (t || '12:00')); return isNaN(x) ? null : x; };
const p2 = x => String(x).padStart(2, '0');
const hm = x => { const d = new Date(x); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };
const dm = x => { const d = new Date(x); return p2(d.getDate()) + '.' + p2(d.getMonth() + 1); };
function niceTicks(mn, mx, n = 4) {
  const span = mx - mn; if (!(span > 0)) return [mn];
  const raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw))); const st = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => span / s <= n) || 10 * mag;
  const out = []; for (let v = Math.ceil(mn / st) * st; v <= mx + 1e-9; v += st) out.push(+v.toFixed(6)); return out;
}
function timeTicks(x0, x1) {
  const H = 3600e3, span = x1 - x0; const st = [0.5, 1, 2, 3, 4, 6, 12, 24, 48, 72, 168].map(h => h * H).find(s => span / s <= 5) || 336 * H;
  const off = new Date(x0).getTimezoneOffset() * 60e3; const out = [];
  for (let l = Math.ceil((x0 - off) / st) * st; l <= x1 - off; l += st) out.push(l + off);
  return { ticks: out, st };
}
// series: [{k, t, u, dec, pts:[{x, v}], band:[lo, hi], c}]; o: {sel, marks:[{x, t}], x0, x1, h}
function mChart(id, series, o = {}) {
  series = series.filter(s => s.pts.length); if (!series.length) return '<p class="mini">Нет данных для графика.</p>';
  series.forEach((s, i) => { s.c ||= PAL[i % PAL.length]; s.pts = s.pts.slice().sort((a, b) => a.x - b.x); });
  const W = 360, pl = 34, pr = 12, pt = (o.marks || []).length ? 30 : 16, pb = 30, Hh = (o.h || 220) + pt - 16;
  const xs = series.flatMap(s => s.pts.map(p => p.x)); let x0 = o.x0 ?? Math.min(...xs), x1 = o.x1 ?? Math.max(...xs); if (x1 - x0 < 30 * 60e3) { x0 -= 30 * 60e3; x1 += 30 * 60e3; }
  const X = x => pl + (x - x0) / (x1 - x0) * (W - pl - pr);
  const hl = series.find(s => s.k === o.sel);
  const sc = s => { const vs = s.pts.map(p => p.v); let mn = Math.min(...vs), mx = Math.max(...vs); if (s === hl && s.band) { if (isN(s.band[0])) mn = Math.min(mn, s.band[0]); if (isN(s.band[1])) mx = Math.max(mx, s.band[1]); } if (mn === mx) { mn -= Math.abs(mn) * 0.1 || 1; mx += Math.abs(mx) * 0.1 || 1; } const pad = (mx - mn) * 0.08; mn -= pad; mx += pad; if (s === hl) { const t = niceTicks(mn, mx); s._t = t; } return { mn, mx, Y: v => pt + (1 - (v - mn) / (mx - mn)) * (Hh - pt - pb) }; };
  series.forEach(s => s._s = sc(s));
  let g = '';
  const { ticks } = timeTicks(x0, x1); let prevD = '';
  for (const t of ticks) { const x = X(t); const d = dm(t); g += `<line class="gl" x1="${x}" x2="${x}" y1="${pt}" y2="${Hh - pb}"/><text class="tx" x="${x}" y="${Hh - pb + 12}">${hm(t)}</text>${d !== prevD && x1 - x0 > 12 * 3600e3 ? `<text class="tx dd" x="${x}" y="${Hh - pb + 24}">${d}</text>` : ''}`; prevD = d; }
  if (hl) {
    const Y = hl._s.Y;
    if (hl.band) { const lo = isN(hl.band[0]) ? hl.band[0] : hl._s.mn, hi = isN(hl.band[1]) ? hl.band[1] : hl._s.mx; g += `<rect class="band" x="${pl}" width="${W - pl - pr}" y="${Y(Math.min(hi, hl._s.mx))}" height="${Math.max(0, Y(Math.max(lo, hl._s.mn)) - Y(Math.min(hi, hl._s.mx)))}"/>`; }
    for (const v of hl._t) if (v >= hl._s.mn && v <= hl._s.mx) g += `<line class="gl h" x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}"/><text class="ty" x="${pl - 4}" y="${Y(v) + 3}">${fmt(v, Math.abs(v) < 10 && v % 1 ? 2 : 0)}</text>`;
  }
  for (const m of o.marks || []) { if (m.x < x0 || m.x > x1) continue; const x = X(m.x); const end = x > W - 70; g += `<line class="mk" x1="${x}" x2="${x}" y1="${pt - 14}" y2="${Hh - pb}"/><text class="mkt" x="${end ? x - 3 : x + 3}" y="${pt - 8}" text-anchor="${end ? 'end' : 'start'}">${esc(m.t)}</text>`; }
  const line = (s, cls) => `<polyline class="${cls}" style="stroke:${s.c}" points="${s.pts.map(p => X(p.x).toFixed(1) + ',' + s._s.Y(p.v).toFixed(1)).join(' ')}"/>`;
  for (const s of series) if (s !== hl) g += line(s, hl ? 'sl dim' : 'sl') + (!hl ? s.pts.map(p => `<circle class="sd" style="fill:${s.c}" cx="${X(p.x)}" cy="${s._s.Y(p.v)}" r="2.5"/>`).join('') : '');
  if (hl) { g += line(hl, 'sl hl'); const few = hl.pts.length <= 12; g += hl.pts.map(p => `<circle class="sd" style="fill:${hl.c}" cx="${X(p.x)}" cy="${hl._s.Y(p.v)}" r="4"/>${few ? `<text class="tv" x="${X(p.x)}" y="${hl._s.Y(p.v) - 8}" style="fill:${hl.c}">${fmt(p.v, hl.dec ?? 0)}</text>` : ''}`).join(''); }
  g += `<line class="cur" id="cur-${id}" x1="0" x2="0" y1="${pt}" y2="${Hh - pb}" visibility="hidden"/>`;
  CH[id] = { series, x0, x1, pl, pr, W };
  const ttl = hl ? `${hl.t}${hl.u ? ', ' + hl.u : ''}` : 'Все показатели — каждый в своём масштабе';
  return `<div class="mch"><div class="mct" style="color:${hl ? hl.c : 'var(--mut)'}">${ttl}${hl && hl.band ? ` <span class="mini">· зелёная зона — ${esc(hl.bandT || 'цель')}</span>` : ''}</div><svg class="mcs" viewBox="0 0 ${W} ${Hh}" data-ch="${id}" role="img" aria-label="${esc(ttl)}">${g}</svg><div class="chr" id="chr-${id}"><span class="mini">Коснитесь графика — значения всех показателей в этот момент.</span></div></div>`;
}
// карточки показателей над графиком: цвет, последнее значение, выбор подсветки
function mCards(series, sel, act, addAct) {
  series = series.filter(s => s.pts.length);
  return `<div class="mcards">${series.map((s, i) => { const c = s.c || PAL[i % PAL.length]; const l = s.pts[s.pts.length - 1]; return `<button type="button" class="mcard${s.k === sel ? ' on' : ''}" style="--c:${c}" data-a="${act}" data-k2="${s.k}"><i></i><span>${s.t}</span><b>${l ? fmt(l.v, s.dec ?? 0) : '—'}<small> ${s.u || ''}</small></b></button>`; }).join('')}<button type="button" class="mcard all${!sel ? ' on' : ''}" data-a="${act}" data-k2=""><span>Все</span><b>вместе</b></button>${addAct ? `<button type="button" class="mcard add" data-a="${addAct}"><span>+ Показатель</span></button>` : ''}</div>`;
}
document.addEventListener('click', e => {
  const svg = e.target.closest('svg[data-ch]'); if (!svg) return;
  const id = svg.dataset.ch, c = CH[id]; if (!c) return;
  const r = svg.getBoundingClientRect(); const sx = (e.clientX - r.left) / r.width * c.W;
  const cx = c.x0 + (sx - c.pl) / (c.W - c.pl - c.pr) * (c.x1 - c.x0);
  const xs = [...new Set(c.series.flatMap(s => s.pts.map(p => p.x)))]; if (!xs.length) return;
  const nx = xs.reduce((a, b) => Math.abs(b - cx) < Math.abs(a - cx) ? b : a);
  const ln = document.getElementById('cur-' + id); const px = c.pl + (nx - c.x0) / (c.x1 - c.x0) * (c.W - c.pl - c.pr);
  ln.setAttribute('x1', px); ln.setAttribute('x2', px); ln.setAttribute('visibility', 'visible');
  const vals = c.series.map(s => { const p = s.pts.find(q => q.x === nx); return p ? `<span class="rv" style="--c:${s.c}"><i></i>${s.t} <b>${fmt(p.v, s.dec ?? 0)}</b>${s.u ? ' ' + s.u : ''}${p.note ? ` <small>${esc(p.note)}</small>` : ''}</span>` : ''; }).filter(Boolean);
  document.getElementById('chr-' + id).innerHTML = `<b>${dm(nx)} ${hm(nx)}</b> ${vals.join('')}`;
});
