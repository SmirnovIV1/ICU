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
const show = id=>MODS.find(m=>m.id===id).out();
assert(kr('sup').includes('>МР РФ<'));
assert(kr('ards').includes('>КР РФ<'));
assert(kr('dm').includes('>Алгоритмы СД<'));
assert(basis([[true,'test','sup']]).includes(RU_LINK.sup));
P().height=175;P().sex='m';
Object.assign(D().f,{v_vt:500,v_rr:20,v_ppeak:30,v_pplat:25,v_peep:10,v_flow:50,paco2:40,v_etco2:35,v_tgtco2:0});
set('v_mode',VMODES[0]);
const power='Как рассчитано · Механическая мощность';
assert(!show('mv').includes(power));
set('v_mp_ok',true);
assert(show('mv').includes(power));
assert(show('mv').includes('AVDSf'));
assert(!/∞|NaN|Infinity/.test(show('mv')));
const sample={mode:VMODES[0],powerConditions:true,vt:500,rr:20,ppeak:30,pplat:25,peep:10};
assert(Math.abs(vjCalc(sample).mp-22.05)<1e-8);
assert.equal(vjCalc({...sample,powerConditions:undefined}).mp,null);
for(const invalid of [{ppeak:21},{pplat:10},{peep:-1},{rr:0},{vt:0}])assert.equal(vjCalc({...sample,...invalid}).mp,null);
set('v_mode',VMODES[1]);set('v_mode',VMODES[0]);assert(!show('mv').includes(power));
set('fl_neuro',true);assert(!supEval().ind && supEval().review);
set('su_neuro',true);assert(supEval().ind && supRisk().length===1);
set('su_neuro',false);set('fl_neuro',false);set('fl_ecls',true);
assert.equal(supEval().maj.length,0);assert.equal(supEval().min.length,1);assert(!supEval().ind);
set('su_aki',true);assert(supEval().ind);
set('ab_acq','ca');set('ab_ltc',true);assert.equal(skatType()[0],'II');
assert(show('abx_emp').includes('длительный уход'));
const d=D(); P().days={'2026-03-01':d,'2026-03-02':{f:{pct:20}}}; P().day='2026-03-01';
d.h ||= {};d.h.pct=[{t:'08:00',v:5},{t:'09:00',v:1}];
assert(show('abx_cult').includes('(5 − 1) / 5'));
assert(!show('abx_cult').includes('пик 20'));
d.h.pct=[{t:'08:00',v:0}];assert(show('abx_cult').includes('два измерения'));
assert(courseDetails([{name:'test',start:'2026-02-27'}]).includes('2 + 1 = 3'));
console.log('OK · ИВЛ, источники, стресс-язвы, СКАТ, ПКТ, календарные сутки');
}
`,context);
