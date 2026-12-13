/* Расчётные формулы. Чистые функции без DOM — проверяются тестами (test.js). */
const C = (() => {
  const isN = x => typeof x === 'number' && isFinite(x);
  const r = (x, d = 0) => isN(x) ? Math.round(x * 10 ** d) / 10 ** d : null;

  /* ---------- антропометрия ---------- */
  const bmi = (w, hcm) => (isN(w) && isN(hcm) && hcm > 0) ? w / ((hcm / 100) ** 2) : null;
  const bmiCat = b => !isN(b) ? '' : b < 16 ? 'выраженный дефицит массы' : b < 18.5 ? 'дефицит массы' : b < 25 ? 'норма' : b < 30 ? 'избыточная масса' : b < 35 ? 'ожирение I ст.' : b < 40 ? 'ожирение II ст.' : 'ожирение III ст.';
  // Идеальная (предсказанная) масса тела — Devine / ARDSnet
  const ibw = (hcm, sex) => isN(hcm) ? (sex === 'f' ? 45.5 : 50) + 0.91 * (hcm - 152.4) : null;
  // Скорректированная масса: ИМТ + 0,4 × (факт − ИМТ)
  const adjbw = (w, i, k = 0.4) => (isN(w) && isN(i)) ? (w > i ? i + k * (w - i) : w) : null;
  // Тощая масса — Janmahasatian 2005
  const lbw = (w, hcm, sex) => { const b = bmi(w, hcm); if (!isN(b)) return null; return sex === 'f' ? 9270 * w / (8780 + 244 * b) : 9270 * w / (6680 + 216 * b); };
  // ППТ — Mosteller
  const bsa = (w, hcm) => (isN(w) && isN(hcm)) ? Math.sqrt(w * hcm / 3600) : null;
  // ОЦК, мл: 70 мл/кг (м), 65 мл/кг (ж); при ожирении — на идеальную массу × 1,0 не применяем, берём скорректированную
  const ebv = (w, sex) => isN(w) ? w * (sex === 'f' ? 65 : 70) : null;
  // Общая вода организма (доля массы)
  const tbwFrac = (sex, age) => { const old = isN(age) && age >= 65; return sex === 'f' ? (old ? 0.45 : 0.5) : (old ? 0.5 : 0.6); };

  const shockIndex = (hr, sbp) => isN(hr) && isN(sbp) && hr > 0 && sbp > 0 && isN(hr / sbp) ? hr / sbp : null;

  /* ---------- почки ---------- */
  const crMg = umol => isN(umol) ? umol / 88.4 : null;
  // Кокрофт–Голт, мл/мин; креатинин в мкмоль/л
  const cockcroft = (age, w, crUmol, sex) => {
    if (![age, w, crUmol].every(isN) || crUmol <= 0) return null;
    const v = (140 - age) * w / (72 * crMg(crUmol));
    return sex === 'f' ? v * 0.85 : v;
  };
  // Какую массу брать для Кокрофта–Голта
  const cgWeight = (w, hcm, sex) => {
    const i = ibw(hcm, sex); if (!isN(w)) return { w: null, why: '' };
    if (!isN(i)) return { w, why: 'фактическая (нет роста)' };
    if (w < i) return { w, why: 'фактическая — она меньше идеальной' };
    if (w > 1.3 * i) return { w: adjbw(w, i), why: 'скорректированная — масса > 130% идеальной' };
    return { w: i, why: 'идеальная' };
  };
  // CKD-EPI 2021 (без расы), мл/мин/1,73 м²
  const ckdepi21Terms = (crUmol, sex) => {
    const f = sex === 'f', scale = f ? 0.7 : 0.9;
    return { ratio: crMg(crUmol) / scale, scale, low: f ? -0.241 : -0.302, sexFactor: f ? 1.012 : 1 };
  };
  const ckdepi = (age, crUmol, sex) => {
    if (![age, crUmol].every(isN) || crUmol <= 0) return null;
    const {ratio, low, sexFactor} = ckdepi21Terms(crUmol, sex);
    return 142 * Math.min(ratio, 1) ** low * Math.max(ratio, 1) ** -1.2 * 0.9938 ** age * sexFactor;
  };
  // CKD-EPI 2009 (без расового коэффициента)
  const ckdepi09 = (age, crUmol, sex) => {
    if (![age, crUmol].every(isN) || crUmol <= 0) return null;
    const scr = crMg(crUmol), f = sex === 'f', k = f ? 0.7 : 0.9, a = f ? -0.329 : -0.411;
    return 141 * Math.min(scr / k, 1) ** a * Math.max(scr / k, 1) ** -1.209 * 0.993 ** age * (f ? 1.018 : 1);
  };
  // CKD-EPI 2009, приложение Г (п. 7) российских КР «ХБП», версия 469_3.
  const ckdepi09RuTerms = (crUmol, sex) => {
    const f = sex === 'f';
    const cutoff = f ? 62 : 80;
    return { constant: f ? 144 : 141, cutoff, scale: f ? 0.7 : 0.9, exponent: crUmol <= cutoff ? (f ? -0.328 : -0.412) : -1.210 };
  };
  const ckdepi09Ru = (age, crUmol, sex) => {
    if (![age, crUmol].every(isN) || crUmol <= 0) return null;
    const {constant, scale, exponent} = ckdepi09RuTerms(crUmol, sex);
    return constant * 0.993 ** age * (crMg(crUmol) / scale) ** exponent;
  };
  // MDRD (IDMS, 175)
  const mdrd = (age, crUmol, sex) => ([age, crUmol].every(isN) && crUmol > 0) ? 175 * crMg(crUmol) ** -1.154 * age ** -0.203 * (sex === 'f' ? 0.742 : 1) : null;
  // CKD-EPI цистатин C 2012, цистатин в мг/л
  const ckdCys = (age, cys, sex) => ([age, cys].every(isN) && cys > 0) ? 133 * Math.min(cys / 0.8, 1) ** -0.499 * Math.max(cys / 0.8, 1) ** -1.328 * 0.996 ** age * (sex === 'f' ? 0.932 : 1) : null;
  // CKD-EPI креатинин + цистатин 2021
  const ckdCrCys = (age, crUmol, cys, sex) => {
    if (![age, crUmol, cys].every(isN) || crUmol <= 0 || cys <= 0) return null;
    const scr = crMg(crUmol), f = sex === 'f', k = f ? 0.7 : 0.9, a = f ? -0.219 : -0.144;
    return 135 * Math.min(scr / k, 1) ** a * Math.max(scr / k, 1) ** -0.544 * Math.min(cys / 0.8, 1) ** -0.323 * Math.max(cys / 0.8, 1) ** -0.778 * 0.9961 ** age * (f ? 0.963 : 1);
  };
  // EKFC (креатинин), взрослые ≥ 25 лет: Q = 80 мкмоль/л (м), 62 (ж)
  const ekfc = (age, crUmol, sex) => {
    if (![age, crUmol].every(isN) || crUmol <= 0) return null;
    const r = crUmol / (sex === 'f' ? 62 : 80);
    return 107.3 * r ** (r < 1 ? -0.322 : -1.132) * (age > 40 ? 0.990 ** (age - 40) : 1);
  };
  // клиренс по суточной моче: креатинин мочи в ммоль/л, объём мл, время мин
  const crclUrine = (ucrMmol, vol, mins, pcrUmol) => ([ucrMmol, vol, mins, pcrUmol].every(isN) && mins > 0 && pcrUmol > 0) ? ucrMmol * 1000 * vol / (pcrUmol * mins) : null;
  const deindex = (gfr, bsaV) => (isN(gfr) && isN(bsaV)) ? gfr * bsaV / 1.73 : null;
  /* ---------- ИВЛ ---------- */
  const cstat = (vt, pplat, peep) => ([vt, pplat, peep].every(isN) && vt > 0 && peep >= 0 && pplat > peep) ? vt / (pplat - peep) : null;
  const ventRatio = (rr, vt, paco2, pbw) => ([rr, vt, paco2, pbw].every(isN) && vt > 0 && rr > 0 && paco2 > 0 && pbw > 0) ? rr * vt * paco2 / (pbw * 100 * 37.5) : null;
  // упрощённая механическая мощность (Gattinoni): 0,098 × ЧД × ДО(л) × (Pпик − ½·ΔP)
  const mechPower = (rr, vt, ppeak, pplat, peep) => ([rr, vt, ppeak, pplat, peep].every(isN) && rr > 0 && vt > 0 && ppeak >= pplat && pplat > peep && peep >= 0) ? 0.098 * rr * vt / 1000 * (ppeak - (pplat - peep) / 2) : null;
  const oxIndex = (pmean, fio2, pao2) => ([pmean, fio2, pao2].every(isN) && pmean > 0 && fio2 > 0 && fio2 <= 1 && pao2 > 0) ? pmean * fio2 * 100 / pao2 : null;
  // Jelliffe 1973, мл/мин/1,73 м²
  const jelliffe = (age, crUmol, sex) => ([age, crUmol].every(isN) && crUmol > 0) ? (98 - 0.8 * (age - 20)) / crMg(crUmol) * (sex === 'f' ? 0.9 : 1) : null;
  // SAPS II: летальность
  const sapsMort = s => isN(s) ? (z => Math.exp(z) / (1 + Math.exp(z)))(-7.7631 + 0.0737 * s + 0.9971 * Math.log(s + 1)) : null;
  // MELD and MELD-Na (legacy OPTN policy): input in SI units.
  const meldTerms = (bili, inr, cr, dial) => {
    if (!isN(bili) || bili < 0 || !isN(inr) || inr <= 0 || (!dial && (!isN(cr) || cr <= 0))) return null;
    const b = Math.max(bili / 17.1, 1), i = Math.max(inr, 1), c = dial ? 4 : Math.min(Math.max(crMg(cr), 1), 4);
    const raw = 9.57 * Math.log(c) + 3.78 * Math.log(b) + 11.2 * Math.log(i) + 6.43;
    return {b, i, c, raw, score:Math.min(40, Math.round(raw))};
  };
  const meld = (bili, inr, cr, dial) => meldTerms(bili, inr, cr, dial)?.score ?? null;
  const meldNaTerms = (m, na) => {
    if (!isN(m) || !isN(na) || na <= 0) return null;
    const s = Math.min(Math.max(na, 125), 137);
    const raw = m <= 11 ? m : m + 1.32 * (137 - s) - 0.033 * m * (137 - s);
    return {s, raw, score:Math.min(40, Math.round(raw))};
  };
  const meldNa = (m, na) => meldNaTerms(m, na)?.score ?? null;
  const ckdStage = g => !isN(g) ? '' : g >= 90 ? 'G1' : g >= 60 ? 'G2' : g >= 45 ? 'G3a' : g >= 30 ? 'G3b' : g >= 15 ? 'G4' : 'G5';
  // ОПП по KDIGO (креатинин + темп диуреза)
  const kdigo = ({ cr, base, rise48, uoCat, rrt }) => {
    let s = 0;
    if (isN(cr) && isN(base) && base > 0) {
      const k = cr / base;
      if (k >= 3) s = 3; else if (k >= 2) s = 2; else if (k >= 1.5) s = 1;
    }
    if (isN(rise48) && rise48 >= 26.5) s = Math.max(s, 1);
    const uo = { u1: 1, u2: 2, u3: 3 }[uoCat] || 0;
    s = Math.max(s, uo);
    if (rrt || (s && cr >= 353.6)) s = 3;
    return s;
  };

  /* ---------- питание ---------- */
  const mifflin = (w, hcm, age, sex) => [w, hcm, age].every(isN) ? 10 * w + 6.25 * hcm - 5 * age + (sex === 'f' ? -161 : 5) : null;
  const harris = (w, hcm, age, sex) => [w, hcm, age].every(isN) ? (sex === 'f' ? 655.1 + 9.563 * w + 1.85 * hcm - 4.676 * age : 66.47 + 13.75 * w + 5.003 * hcm - 6.755 * age) : null;
  // Penn State 2003b; для ≥60 лет и ИМТ ≥30 — модифицированная 2010
  const pennState = (w, hcm, age, sex, ve, tmax) => {
    const m = mifflin(w, hcm, age, sex); const b = bmi(w, hcm);
    if (![m, ve, tmax].every(isN)) return null;
    if (age >= 60 && b >= 30) return m * 0.71 + ve * 64 + tmax * 85 - 3085;
    return m * 0.96 + tmax * 167 + ve * 31 - 6212;
  };

  /* ---------- шкалы ---------- */
  const gcs = (e, v, m) => [e, v, m].every(isN) ? e + v + m : null;

  // SOFA (1996)
  const sofa1 = x => {
    const p = {};
    // дыхание
    if (isN(x.pf)) p.resp = x.pf < 100 && x.vent ? 4 : x.pf < 200 && x.vent ? 3 : x.pf < 300 ? 2 : x.pf < 400 ? 1 : 0;
    if (isN(x.plt)) p.coag = x.plt < 20 ? 4 : x.plt < 50 ? 3 : x.plt < 100 ? 2 : x.plt < 150 ? 1 : 0;
    if (isN(x.bili)) p.liver = x.bili > 204 ? 4 : x.bili >= 102 ? 3 : x.bili >= 33 ? 2 : x.bili >= 20 ? 1 : 0;
    // ССС
    const ne = x.ne || 0, ep = x.epi || 0, da = x.dopa || 0, db = x.dobu || 0;
    if (da > 15 || ep > 0.1 || ne > 0.1) p.cv = 4;
    else if (da > 5 || ep > 0 || ne > 0) p.cv = 3;
    else if (da > 0 || db > 0) p.cv = 2;
    else if (isN(x.map)) p.cv = x.map < 70 ? 1 : 0;
    if (isN(x.gcs)) p.cns = x.gcs < 6 ? 4 : x.gcs <= 9 ? 3 : x.gcs <= 12 ? 2 : x.gcs <= 14 ? 1 : 0;
    let ren = null;
    if (isN(x.cr)) ren = x.cr > 440 ? 4 : x.cr >= 300 ? 3 : x.cr >= 171 ? 2 : x.cr >= 110 ? 1 : 0;
    if (isN(x.uo24) && x.uo24 >= 0 && x.uo24 < 500) ren = Math.max(ren ?? 0, x.uo24 < 200 ? 4 : 3);
    if (ren !== null) p.renal = ren;
    return p;
  };

  // SOFA-2 (Ranzani и др., JAMA 2025)
  const sofa2 = x => {
    const p = {};
    // мозг
    if (isN(x.gcs)) {
      p.brain = x.gcs <= 5 ? 4 : x.gcs <= 8 ? 3 : x.gcs <= 12 ? 2 : x.gcs <= 14 ? 1 : 0;
      if (x.delir) p.brain = Math.max(p.brain, 1);
    } else if (x.delir) p.brain = 1;
    // дыхание
    const sup = x.advResp || x.ceilResp;
    if (x.ecmoResp || x.ecmoCard) p.resp = 4;
    else if (isN(x.pf)) {
      const v = x.pf; let s = v <= 75 ? 4 : v <= 150 ? 3 : v <= 225 ? 2 : v <= 300 ? 1 : 0;
      if (s >= 3 && !sup) s = 2; p.resp = s;
    } else if (isN(x.sf)) {
      const v = x.sf; let s = v <= 120 ? 4 : v <= 200 ? 3 : v <= 250 ? 2 : v <= 300 ? 1 : 0;
      if (s >= 3 && !sup) s = 2; p.resp = s;
    }
    // ССС
    const nee = (x.ne || 0) + (x.epi || 0);
    const other = !!x.otherVaso;
    if (x.mcs || x.ecmoCard) p.cv = 4;
    else if (nee > 0) {
      const lvl = nee > 0.4 ? 3 : nee > 0.2 ? 2 : 1; // high / medium / low
      p.cv = Math.min(4, lvl + 1 + (other ? 1 : 0));
    } else if (x.dopaOnly > 0 && !other) {
      const d = x.dopaOnly; p.cv = d > 40 ? 4 : d > 20 ? 3 : 2;
    } else if (other || x.dopaOnly > 0) p.cv = 2;
    else if (isN(x.map)) {
      if (x.ceilCV) p.cv = x.map >= 70 ? 0 : x.map >= 60 ? 1 : x.map >= 50 ? 2 : x.map >= 40 ? 3 : 4;
      else p.cv = x.map < 70 ? 1 : 0;
    }
    // печень, билирубин мкмоль/л
    if (isN(x.bili)) p.liver = x.bili > 205 ? 4 : x.bili > 102.6 ? 3 : x.bili > 51.3 ? 2 : x.bili > 20.6 ? 1 : 0;
    // почки
    let k = null;
    if (isN(x.cr)) k = x.cr > 300 ? 3 : x.cr > 170 ? 2 : x.cr > 110 ? 1 : 0;
    const uo = { u1: 1, u2: 2, u3: 3 }[x.uoCat];
    if (uo) k = Math.max(k ?? 0, uo);
    const meetsRRT = ((isN(x.cr) && x.cr > 110) || x.uoCat === 'u3' || x.uo03_6h) &&
      ((isN(x.k) && x.k >= 6) || (x.pairedAcidosis !== false && isN(x.ph) && isN(x.hco3) && x.ph <= 7.2 && x.hco3 <= 12));
    if (x.rrt || meetsRRT) k = 4;
    if (k !== null) p.kidney = k;
    // гемостаз
    if (isN(x.plt)) p.hemo = x.plt <= 50 ? 4 : x.plt <= 80 ? 3 : x.plt <= 100 ? 2 : x.plt <= 150 ? 1 : 0;
    p._meetsRRT = !!meetsRRT;
    return p;
  };
  const sumPts = p => Object.entries(p).filter(([k, v]) => k[0] !== '_' && isN(v)).reduce((a, [, v]) => a + v, 0);

  // APACHE II
  const ap2 = x => {
    const pt = {};
    const band = (v, arr) => { for (const [test, s] of arr) if (test(v)) return s; return 0; };
    if (isN(x.t)) pt.t = band(x.t, [[v => v >= 41, 4], [v => v >= 39, 3], [v => v >= 38.5, 1], [v => v >= 36, 0], [v => v >= 34, 1], [v => v >= 32, 2], [v => v >= 30, 3], [v => true, 4]]);
    if (isN(x.map)) pt.map = band(x.map, [[v => v >= 160, 4], [v => v >= 130, 3], [v => v >= 110, 2], [v => v >= 70, 0], [v => v >= 50, 2], [v => true, 4]]);
    if (isN(x.hr)) pt.hr = band(x.hr, [[v => v >= 180, 4], [v => v >= 140, 3], [v => v >= 110, 2], [v => v >= 70, 0], [v => v >= 55, 2], [v => v >= 40, 3], [v => true, 4]]);
    if (isN(x.rr)) pt.rr = band(x.rr, [[v => v >= 50, 4], [v => v >= 35, 3], [v => v >= 25, 1], [v => v >= 12, 0], [v => v >= 10, 1], [v => v >= 6, 2], [v => true, 4]]);
    if (isN(x.fio2) && x.fio2 >= 0.5 && x.fio2 <= 1 && isN(x.pao2) && x.pao2 > 0 && isN(x.paco2) && x.paco2 > 0) {
      const aa = x.fio2 * ((x.patm || 760) - 47) - x.paco2 / 0.8 - x.pao2; pt._aa = aa;
      pt.ox = aa >= 500 ? 4 : aa >= 350 ? 3 : aa >= 200 ? 2 : 0;
    } else if (isN(x.fio2) && x.fio2 >= 0.21 && x.fio2 < 0.5 && isN(x.pao2) && x.pao2 > 0) pt.ox = x.pao2 > 70 ? 0 : x.pao2 >= 61 ? 1 : x.pao2 >= 55 ? 3 : 4;
    if (isN(x.ph)) pt.ph = band(x.ph, [[v => v >= 7.7, 4], [v => v >= 7.6, 3], [v => v >= 7.5, 1], [v => v >= 7.33, 0], [v => v >= 7.25, 2], [v => v >= 7.15, 3], [v => true, 4]]);
    else if (isN(x.hco3)) pt.ph = band(x.hco3, [[v => v >= 52, 4], [v => v >= 41, 3], [v => v >= 32, 1], [v => v >= 22, 0], [v => v >= 18, 2], [v => v >= 15, 3], [v => true, 4]]);
    if (isN(x.na)) pt.na = band(x.na, [[v => v >= 180, 4], [v => v >= 160, 3], [v => v >= 155, 2], [v => v >= 150, 1], [v => v >= 130, 0], [v => v >= 120, 2], [v => v >= 111, 3], [v => true, 4]]);
    if (isN(x.k)) pt.k = band(x.k, [[v => v >= 7, 4], [v => v >= 6, 3], [v => v >= 5.5, 1], [v => v >= 3.5, 0], [v => v >= 3, 1], [v => v >= 2.5, 2], [v => true, 4]]);
    // Compare in µmol/L against the original mg/dL cutoffs, without rounding before scoring.
    if (isN(x.cr) && x.cr > 0) {
      const s = x.cr >= 309.4 ? 4 : x.cr >= 176.8 ? 3 : x.cr >= 132.6 ? 2 : x.cr >= 53.04 ? 0 : 2;
      pt.cr = x.arf ? s * 2 : s;
    }
    if (isN(x.hct)) pt.hct = band(x.hct, [[v => v >= 60, 4], [v => v >= 50, 2], [v => v >= 46, 1], [v => v >= 30, 0], [v => v >= 20, 2], [v => true, 4]]);
    if (isN(x.wbc)) pt.wbc = band(x.wbc, [[v => v >= 40, 4], [v => v >= 20, 2], [v => v >= 15, 1], [v => v >= 3, 0], [v => v >= 1, 2], [v => true, 4]]);
    if (Number.isInteger(x.gcs) && x.gcs>=3 && x.gcs<=15) pt.gcs = 15 - x.gcs;
    if (Number.isInteger(x.age) && x.age >= 18) pt.age = x.age >= 75 ? 6 : x.age >= 65 ? 5 : x.age >= 55 ? 3 : x.age >= 45 ? 2 : 0;
    pt.chr = x.chronic ? (x.adm === 'elective' ? 2 : 5) : 0;
    return pt;
  };

  // Modified NUTRIC score (without interleukin-6).
  const mnutricPoints = ({age, apache, sofa, comorb, daysPre}) => ({
    age: Number.isInteger(age) && age >= 18 ? (age >= 75 ? 2 : age >= 50 ? 1 : 0) : null,
    apache: Number.isInteger(apache) && apache >= 0 && apache <= 71 ? (apache >= 28 ? 3 : apache >= 20 ? 2 : apache >= 15 ? 1 : 0) : null,
    sofa: Number.isInteger(sofa) && sofa >= 0 && sofa <= 24 ? (sofa >= 10 ? 2 : sofa >= 6 ? 1 : 0) : null,
    comorb: typeof comorb === 'boolean' ? Number(comorb) : null,
    daysPre: typeof daysPre === 'boolean' ? Number(daysPre) : null
  });
  const mnutric = x => {
    const points = mnutricPoints(x);
    return Object.values(points).every(isN) ? sumPts(points) : null;
  };

  /* ---------- электролиты, КОС ---------- */
  // Дефицит K по Sterns: K 4→3 ≈ 100–200 ммоль, ниже 3 — 200–400 ммоль на каждый 1 ммоль/л
  const kDeficit = k => {
    if (!isN(k) || k >= 4) return null;
    const a = Math.min(4 - k, 1), b = Math.max(3 - k, 0);
    return [a * 100 + b * 200, a * 200 + b * 400];
  };
  // поправка Na на гипергликемию: основная — 1,6 (Katz 1973; «Алгоритмы» по СД 2025), справочно — 2,4 (Hillier 1999)
  const naCorrGlu = (na, glu, k = 1.6) => (isN(na) && isN(glu)) ? na + k * Math.max(glu - 5.5, 0) / 5.5 : na;
  // Адрогэ–Мадиас: изменение Na на 1 л раствора
  const adrogue = (na, tbw, infNa, infK = 0) => (isN(na) && isN(tbw)) ? (infNa + infK - na) / (tbw + 1) : null;
  const freeWaterDef = (na, tbw) => (isN(na) && isN(tbw) && na > 140) ? tbw * (na / 140 - 1) : null;
  // ИВЛ: дополнительные индексы
  const cdyn = (vt, ppk, peep) => ([vt, ppk, peep].every(isN) && vt > 0 && peep >= 0 && ppk - peep > 0) ? vt / (ppk - peep) : null;
  const minVent = (vt, rr) => ([vt, rr].every(isN) && vt > 0 && rr > 0) ? vt * rr / 1000 : null;
  const pAO2 = (fio2, paco2, patm = 760) => ([fio2, paco2].every(isN)) ? fio2 * (patm - 47) - paco2 / 0.8 : null;
  const pmusOcc = pocc => isN(pocc) ? 0.75 * Math.abs(pocc) : null; // Bertoni 2019: Pmus ≈ 3/4 |ΔPocc|
  const dPLdyn = (ppk, peep, pocc) => ([ppk, peep, pocc].every(isN)) ? (ppk - peep) + (2 / 3) * Math.abs(pocc) : null; // ΔPL,dyn ≈ (Pпик − PEEP) + 2/3 |ΔPocc|
  const crop = (cd, nif, pao2, pao2a, rr) => ([cd, nif, pao2, pao2a, rr].every(isN) && cd > 0 && pao2 > 0 && pao2a > 0 && rr > 0) ? cd * Math.abs(nif) * (pao2 / pao2a) / rr : null;
  const iwi = (cst, sao2, rsbi) => ([cst, sao2, rsbi].every(isN) && cst > 0 && sao2 > 0 && sao2 <= 100 && rsbi > 0) ? cst * sao2 / rsbi : null;
  const osi = (pmean, fio2, spo2) => ([pmean, fio2, spo2].every(isN) && pmean > 0 && fio2 > 0 && fio2 <= 1 && spo2 <= 100 && spo2 > 0) ? pmean * fio2 * 100 / spo2 : null;
  const cpp = (map, icp) => ([map, icp].every(isN)) ? map - icp : null;
  // «Алгоритмы» по СД, 2025: эффективная осмолярность 2(Na + K) + глюкоза; скорр. Na = Na + 1,6 × (глюкоза − 5,5) / 5,5
  const effOsm = (na, k, glu) => [na, k, glu].every(isN) ? 2 * (na + k) + glu : null;
  const naCorr16 = (na, glu) => (isN(na) && isN(glu)) ? na + 1.6 * Math.max(glu - 5.5, 0) / 5.5 : null;
  // НВИИ: алгоритмы 1–4 («Алгоритмы» по СД, 2025, раздел 24)
  const NVII_G = [3.9, 6.2, 6.7, 8.4, 10, 11.7, 13.4, 15, 16.7, 18.4, 20];
  const NVII = [[0, 0.2, 0.5, 1, 1.5, 2, 2, 3, 3, 4, 4, 6], [0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 7, 8, 10], [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 16], [0, 1.5, 3, 5, 7, 9, 12, 16, 20, 24, 28, 32]];
  const nviiRow = g => {
    if (!isN(g) || g <= 0) return null;
    let i = 0;
    while (i < NVII_G.length && g >= NVII_G[i] - (i ? 0.05 : 0)) i++;
    return i;
  };
  const nviiRate = (alg, g) => {
    const row = nviiRow(g);
    return row === null ? null : NVII[alg - 1]?.[row] ?? null;
  };
  const osm = (na, glu, urea) => isN(na) ? 2 * na + (glu || 0) + (urea || 0) : null;
  const caCorr = (ca, alb) => (isN(ca) && isN(alb)) ? ca + 0.02 * (40 - alb) : null;
  const ag = (na, cl, hco3, k) => [na, cl, hco3].every(isN) ? na + (k || 0) - cl - hco3 : null;
  const agCorr = (agv, alb) => (isN(agv) && isN(alb)) ? agv + 0.25 * (40 - alb) : agv;
  const sodaMmol = (w, be) => (isN(w) && isN(be) && be < 0) ? 0.3 * w * -be : null;

  /* ---------- гемодинамика ---------- */
  const mapCalc = (s, d) => (isN(s) && isN(d)) ? (s + 2 * d) / 3 : null;
  const cao2 = (hbGL, sat, po2) => (isN(hbGL) && isN(sat)) ? 1.34 * (hbGL / 10) * (sat / 100) + 0.0031 * (po2 || 0) : null; // мл/дл
  const brody = weight => isN(weight) && weight > 0 ? 10 * weight ** 0.75 : null;
  const fick = (vo2, ca, cv) => (isN(vo2) && isN(ca) && isN(cv) && ca > cv) ? vo2 / ((ca - cv) * 10) : null; // л/мин
  const svr = (map, cvp, co) => (isN(map) && isN(co) && co > 0) ? 80 * (map - (cvp || 0)) / co : null;
  const vis = d => (d.dopa || 0) + (d.dobu || 0) + 100 * (d.epi || 0) + 100 * (d.ne || 0) + 10 * (d.mil || 0) + 10000 * (d.vasoUkgmin || 0);
  const nee = d => (d.ne || 0) + (d.epi || 0) + (d.dopa || 0) / 100 + (d.phe || 0) / 10 + (d.vasoUmin || 0) * 2.5;

  /* ---------- кровь ---------- */
  const fibConcG = (fib, target, w) => ([fib, target, w].every(isN) && target > fib) ? (target - fib) * w / 17 : null;
  const pccDose = inr => !isN(inr) ? null : inr < 2 ? null : inr < 4 ? 25 : inr <= 6 ? 35 : 50;
  const mabl = (ebvMl, h0, ht) => ([ebvMl, h0, ht].every(isN) && h0 > ht) ? ebvMl * (h0 - ht) / h0 : null;

  /* ---------- шкалы ВТЭО ---------- */
  // КР «Тромбоз глубоких вен конечностей» 2025: 0–1 очень низкий, 2 низкий, 3–4 умеренный, ≥5 высокий
  const caprCat = s => s <= 1 ? ['очень низкий', '<0,5%'] : s === 2 ? ['низкий', '≈1,5%'] : s <= 4 ? ['умеренный', '≈3%'] : ['высокий', '≈6% и выше'];

  return { shockIndex, cdyn, minVent, pAO2, pmusOcc, dPLdyn, crop, iwi, osi, cpp, effOsm, naCorr16, NVII, NVII_G, nviiRow, nviiRate, jelliffe, sapsMort, meld, meldNa, meldTerms, meldNaTerms, ckdepi09, ckdepi09Ru, ckdepi09RuTerms, ckdepi21Terms, mdrd, ckdCys, ckdCrCys, ekfc, crclUrine, deindex, cstat, ventRatio, mechPower, oxIndex, isN, r, bmi, bmiCat, ibw, adjbw, lbw, bsa, ebv, tbwFrac, crMg, cockcroft, cgWeight, ckdepi, ckdStage, kdigo, mifflin, harris, pennState, gcs, sofa1, sofa2, sumPts, ap2, mnutric, mnutricPoints, kDeficit, naCorrGlu, adrogue, freeWaterDef, osm, caCorr, ag, agCorr, sodaMmol, mapCalc, cao2, brody, fick, svr, vis, nee, fibConcG, pccDose, mabl, caprCat };
})();
if (typeof module !== 'undefined') module.exports = C;
