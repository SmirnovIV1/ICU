// Run after python build.py.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('dist/pwa/index.html', 'utf8').split('<script>')[1].split('\nboot();')[0];
const context = vm.createContext({
  console, window: { addEventListener() {} }, document: { querySelector(){return null}, addEventListener() {} },
  clearTimeout() {}, setTimeout() {}, setInterval() {}, assert
});
vm.runInContext(source + `
boot();
const resetCase=()=>{
 const pt=newPatient(1); S.pts[pt.id]=pt; S.cur=pt.id;
 pt.day='2026-03-08';pt.admit=pt.day;pt.age=50;pt.height=175;pt.weight=70;
};
resetCase();
assert.equal(skatType()[0],'Уточнить');
assert(!MI.abx_emp.out().includes('Когда начать'));
set('skCheckedCA',true);assert.equal(skatType()[0],'I');
set('skAbx',true);assert.equal(skatType()[0],'II');
set('skAbx',false);assert.equal(skatType()[0],'Уточнить');
set('ab_acq','ha');P().admit='2026-02-01';set('ab_prev',true);
set('skCheckedHA',true);assert.equal(skatType()[0],'IIIa');
for(const k of ['ab_hosp12','skCre','ab_creW','ab_carb']){
 set(k,true);assert.equal(skatType()[0],'IIIb');set(k,false);
}
set('ab_carb',true);
for(const fever of [true,false])for(const source of [true,false])for(const cand of [true,false])for(let n=0;n<6;n++){
 set('ab_fev48',fever);set('skSource',source);set('ab_cand',cand);
 ['skIV','skLap','ab_tpn','ab_imm','rrt'].forEach((key,i)=>set(key,i<n));
 assert.equal(skatType()[0],fever && source && (cand || n>=2)?'IIIb · уточнить IV':'IIIb');
 set('skHours',97);set('skColon',cand);
 assert.equal(skatType()[0],cand || n>=2 ? source ? 'IV' : 'IIIb · уточнить IV' : 'IIIb');
 set('skHours',null);set('skColon',false);
}
resetCase();
Object.assign(D().f,{ab_acq:'ha',ab_carb:true,skSource:true,ab_fev48:true,skIV:true,ab_abdS:true});
P().lines=[{ty:'pvc',dt:'2026-03-06'}];D().bal.in=[{c:'pn'}];
assert.equal(skatType()[0],'IIIb');
set('skLap',true);assert.equal(skatType()[0],'IIIb · уточнить IV');
for(const [hours,expected] of [[48,'IIIb'],[49,'IIIb · уточнить IV'],[96,'IIIb · уточнить IV'],[97,'IV']]){
 set('skHours',hours);assert.equal(skatType()[0],expected);
}
set('skNeutro',true);set('skHours',48);assert.equal(skatType()[0],'IIIb');
set('skHours',49);assert.equal(skatType()[0],'IV');
resetCase();
set('fl_steroid',true);set('fl_burn',true);
assert(supEval().review);assert(!supEval().ind);
assert(!supEval().min.some(x=>x.includes('250')));
set('su_steroid250',true);assert(!supEval().ind);
set('su_burn35',true);assert(supEval().ind);
resetCase();P().events=[{cat:'mv',d:'2026-03-06'},{cat:'mvoff',d:'2026-03-10'}];
assert(!supEval().ind && supEval().checkTime);
set('su_mv48',true);assert(supEval().ind);
P().day='2026-03-09';assert(supEval().ind);
P().day='2026-03-10';assert(!supEval().ind);
resetCase();P().admit='2026-03-01';set('fl_sepsis',true);
assert.equal(supEval().min.length,1);set('su_week',true);assert(supEval().ind);
resetCase();D().inf=[{d:'ne',rate:3,mg:4,ml:50}];assert(!supEval().ind && supEval().review);
set('su_shock',true);assert(supEval().ind);
resetCase();
for(const [cr,points] of [[53,2],[53.04,0],[130,0],[132.6,2],[170,2],[176.8,3],[305,3],[309.4,4]]){
 assert.equal(C.ap2({cr}).cr,points);assert.equal(C.ap2({cr,arf:true}).cr,2*points);
}
assert.equal(C.ap2({gcs:16}).gcs,undefined);
assert.equal(C.ap2({cr:0}).cr,undefined);
set('fl_hiv',true);assert.equal(ap2VisiblePoints().chr,undefined);
for(const [v,c] of [[100,'тяжёлый'],[100.01,'среднетяжёлый'],[200,'среднетяжёлый'],[300,'лёгкий'],[301,'']])assert.equal(ardsBand(v,null).label,c);
assert.equal(ardsBand(null,148).label,'тяжёлый');assert.equal(ardsBand(null,235).label,'среднетяжёлый');
recordObs('fio2',40,'09:00');recordObs('pao2',80,'10:00');recordObs('fio2',80,'11:00');
assert.equal(pfNow(),200);assert.equal(sofa2In().pf,200);
set('v_peep',5);set('v_intubated',true);
assert.equal(dxList().find(c=>c.id==='ards').note,'среднетяжёлый');
assert(MI.mv.out().includes('инвазивной ИВЛ: среднетяжёлый'));
set('dx_hfno',true);assert(!on('v_intubated'));
resetCase();recordObs('pao2',80,'10:00');recordObs('fio2',40,'11:00');assert.equal(pfNow(),null);
resetCase();assert.equal(sepsisChange().status,null);set('dx_sofa0',0);assert.equal(sepsisChange().status,null);
set('dx_inf',true);set('plt',140);assert.equal(sepsisChange().status,null);
set('plt',90);assert.equal(sepsisChange().status,true);
set('dx_sofa0',null);assert(!dxList().find(c=>c.id==='sepsis').met);
assert.equal(C.sofa1({uo24:1500}).renal,undefined);
assert.equal(C.sofa1({uo24:499}).renal,3);
resetCase();recordObs('cr',160,'07:00');recordObs('ph',7.1,'08:00');recordObs('hco3',10,'09:00');
assert.equal(C.sofa2(sofa2In()).kidney,1);recordObs('ph',7.15,'09:00');assert.equal(C.sofa2(sofa2In()).kidney,4);
resetCase();set('sc2_t','news');set('rr',26);set('nw_o2','true');
assert(MI.sc2.out().includes('Порог 5 баллов уже достигнут'));
set('hr',138);assert(MI.sc2.out().includes('экстренная клиническая оценка'));
resetCase();set('sc2_t','meld');Object.assign(D().f,{bili:17.1,inr:1,cr:88.4,na:135});
assert(MI.sc2.out().includes('Уточните критерий диализа'));
set('meldDial','no');assert(!MI.sc2.out().includes('Уточните критерий диализа'));
console.log('OK · СКАТ, сроки, APACHE II, SOFA, ОРДС, NEWS2 и MELD');
}
`,context);
