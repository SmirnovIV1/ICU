const C = require('./src/calc.js');
const eq = (a, b, t, name) => { const ok = Math.abs(a - b) <= t; console.log((ok ? 'ok  ' : 'FAIL') + ' ' + name + ' = ' + (typeof a==='number'?a.toFixed(3):a) + ' (ожид. ' + b + ')'); if (!ok) process.exitCode = 1; };
eq(C.bmi(80, 180), 24.69, 0.01, 'ИМТ 80/180');
eq(C.ibw(180, 'm'), 75.116, 0.02, 'ИдМТ м 180');
eq(C.ibw(165, 'f'), 56.97, 0.02, 'ИдМТ ж 165');
eq(C.bsa(80, 180), 2.0, 0.001, 'ППТ');
// КК: 60 лет, 70 кг, креатинин 100 мкмоль/л (1,131 мг/дл), муж: (80*70)/(72*1.131)=68.76
eq(C.cockcroft(60, 70, 100, 'm'), 68.76, 0.1, 'Кокрофт м');
eq(C.cockcroft(60, 70, 100, 'f'), 58.45, 0.1, 'Кокрофт ж');
// CKD-EPI 2021: муж 60 лет, Scr 1.0 мг/дл → ≈ 86
eq(C.ckdepi(60, 88.4, 'm'), 86.0, 1, 'CKD-EPI м 60 Scr 1.0');
eq(C.ckdepi(50, 61.88, 'f'), 105.3, 0.5, 'CKD-EPI ж 50 Scr 0.7');
eq(C.mifflin(70, 175, 40, 'm'), 1598.75, 0.1, 'Миффлин');
eq(C.harris(70, 175, 40, 'm'), 1634.3, 0.5, 'Харрис–Бенедикт');
// SOFA-2
let p = C.sofa2({ gcs: 15, pf: 180, advResp: true, ne: 0.3, plt: 90, bili: 40, cr: 200, map: 65 });
console.log('SOFA-2', JSON.stringify(p), C.sumPts(p));
eq(C.sumPts(p), 0 + 2 + 3 + 1 + 2 + 2, 0, 'SOFA-2 сумма');
p = C.sofa2({ pf: 140 }); eq(p.resp, 2, 0, 'SOFA-2 дыхание без поддержки макс 2');
p = C.sofa2({ ne: 0.1, otherVaso: true }); eq(p.cv, 3, 0, 'SOFA-2 низкая доза + другой');
p = C.sofa2({ ne: 0.45, otherVaso: true }); eq(p.cv, 4, 0, 'SOFA-2 высокая');
p = C.sofa2({ dopaOnly: 25 }); eq(p.cv, 3, 0, 'SOFA-2 дофамин 25');
p = C.sofa2({ cr: 150, k: 6.2 }); eq(p.kidney, 4, 0, 'SOFA-2 критерии ЗПТ');
// SOFA 1
p = C.sofa1({ pf: 250, plt: 120, bili: 25, ne: 0.05, gcs: 11, cr: 180 });
eq(C.sumPts(p), 2 + 1 + 1 + 3 + 2 + 2, 0, 'SOFA сумма');
// APACHE II
p = C.ap2({ t: 38.7, map: 65, hr: 120, rr: 28, fio2: 0.4, pao2: 65, ph: 7.3, na: 138, k: 3.2, cr: 150, hct: 32, wbc: 18, gcs: 13, age: 67, chronic: false });
console.log('AP2', JSON.stringify(p), C.sumPts(p));
eq(C.sumPts(p), 1 + 2 + 2 + 1 + 1 + 2 + 0 + 1 + 2 + 0 + 1 + 2 + 5, 0, 'APACHE II');
eq(C.adrogue(120, 42, 513), 9.14, 0.02, 'Адрогэ 3% NaCl');
eq(C.freeWaterDef(160, 42), 6.0, 0.01, 'Дефицит воды');
eq(C.caCorr(2.0, 25), 2.3, 0.001, 'Ca скорр.');
eq(C.sodaMmol(70, -10), 210, 0, 'Сода ммоль');
// Фик: Hb 120, SaO2 98, PaO2 90, ScvO2 70 → CaO2=16.04, CvO2=11.26(ish)
const ca = C.cao2(120, 98, 90), cv = C.cao2(120, 70, 40);
eq(ca, 16.04, 0.02, 'CaO2'); eq(C.fick(250, ca, cv), 250 / ((ca - cv) * 10), 0.001, 'Фик');
eq(C.svr(80, 8, 5), 1152, 0.1, 'ОПСС');
eq(C.fibConcG(1.0, 2.0, 70), 4.12, 0.01, 'Фибриноген г');
const kd = C.kDeficit(2.5); console.log('K deficit 2.5', kd); eq(kd[0], 200, 0, 'дефицит K нижн.'); eq(kd[1], 400, 0, 'дефицит K верх.');
eq(C.kdigo({ cr: 250, base: 100 }), 2, 0, 'KDIGO 2.5x');
eq(C.mnutric({ age: 70, apache: 22, sofa: 7, comorb: true, daysPre: false }), 1 + 2 + 1 + 1, 0, 'mNUTRIC');
eq(C.adjbw(120, 70, 0.33), 86.5, 0.01, 'скорр. масса 0,33'); eq(C.caprCat(2)[0]==='низкий'?1:0, 1, 0, 'Каприни 2 = низкий'); eq(C.caprCat(1)[0]==='очень низкий'?1:0, 1, 0, 'Каприни 1 = очень низкий');

eq(C.ckdepi09(60, 88.4, 'm'), 81.45, 0.3, 'CKD-EPI 2009 м 60 Scr 1.0');
eq(C.mdrd(60, 88.4, 'm'), 175 * 60 ** -0.203, 0.01, 'MDRD');
eq(C.ckdCys(60, 0.8, 'm'), 133 * 0.996 ** 60, 0.01, 'CKD-EPI цистатин');
eq(C.ekfc(40, 80, 'm'), 107.3, 0.01, 'EKFC Q');
eq(C.crclUrine(8, 1440, 1440, 100), 80, 0.01, 'клиренс по моче');
eq(C.cstat(450, 25, 10), 30, 0.01, 'Cstat');
eq(C.ventRatio(20, 450, 45, 70), 20 * 450 * 45 / (70 * 3750), 0.001, 'VR');
eq(C.mechPower(20, 500, 30, 25, 10), 0.098 * 20 * 0.5 * (30 - 7.5), 0.001, 'Мех. мощность');

eq(C.jelliffe(60, 88.4, 'm'), 98 - 32, 0.01, 'Jelliffe');
eq(C.sapsMort(40), 0.2498, 0.005, 'SAPS II 40 → ~25%');
eq(C.meld(34.2, 1.5, 88.4, false), Math.round(10*(0.378*Math.log(2)+1.12*Math.log(1.5)+0.643)), 0, 'MELD');
eq(C.meldNa(20, 130), Math.round(20 + 1.32*7 - 0.033*20*7), 0, 'MELD-Na');

eq(C.effOsm(140, 4, 30), 318, 0, 'Эфф. осмолярность');
eq(C.naCorr16(130, 33), 138, 0.01, 'Na скорр. 1,6');
eq(C.nviiRate(1, 3.5), 0, 0, 'НВИИ <3,9');
eq(C.nviiRate(1, 6.1), 0.2, 0, 'НВИИ алг1 6,1');
eq(C.nviiRate(1, 9), 1.5, 0, 'НВИИ алг1 9');
eq(C.nviiRate(2, 11.6), 3, 0, 'НВИИ алг2 11,6');
eq(C.nviiRate(2, 11.7), 4, 0, 'НВИИ алг2 11,7');
eq(C.nviiRate(3, 25), 16, 0, 'НВИИ алг3 >20');
eq(C.nviiRate(4, 20), 32, 0, 'НВИИ алг4 20');
eq(C.nviiRate(4, 19.9), 28, 0, 'НВИИ алг4 19,9');
eq(C.naCorrGlu(130, 33), 138, 0.01, 'Na скорр. по умолчанию 1,6');
eq(C.naCorrGlu(130, 33, 2.4), 142, 0.01, 'Na скорр. 2,4');

eq(C.cdyn(500, 30, 5), 20, 0.01, 'Cdyn');
eq(C.minVent(500, 16), 8, 0.01, 'МОД');
eq(C.pAO2(0.21, 40), 0.21 * 713 - 50, 0.01, 'PAO2');
eq(C.pmusOcc(-12), 9, 0.01, 'Pmus по Pocc');
eq(C.dPLdyn(20, 5, -12), 23, 0.01, 'ΔPL,dyn');
eq(C.crop(20, -30, 80, 100, 20), 24, 0.01, 'CROP');
eq(C.iwi(40, 95, 60), 63.33, 0.01, 'IWI');
eq(C.cpp(80, 15), 65, 0, 'ЦПД');
