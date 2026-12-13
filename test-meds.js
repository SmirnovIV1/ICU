// Run after python build.py. Exercise the same medication actions as the compiled application.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('dist/pwa/index.html', 'utf8').split('<script>')[1].split('\nboot();')[0];
const context = vm.createContext({
  window: { addEventListener() {} }, document: { addEventListener() {} },
  clearTimeout() {}, setTimeout() {}, setInterval() {}, assert
});
vm.runInContext(source + `
boot();
const med = {id:'sample', name:'Пример', start:today(), freq:'once', times:['08:00'], dose:2, unit:'мг', form:'amp', route:'iv_d', bal:true, vol:20};
P().meds = [med];
const yesterday = dAdd(today(),-1);
const tomorrow = dAdd(today(),1);
assert.deepEqual(plannedTimes(med,tomorrow),[]);
assert.equal(scheduledAt(yesterday,'24:00'),today()+'T00:00');
med.start=yesterday;
assert.equal(mDue(true).list.length,1);
const snapshot = {...med};
const rec={t:'08:00',st:'p',actualDay:today(),at:'09:00',dose:1,vol:10,note:'часть дозы',plan:snapshot,shiftDay:today()};
writeExecution(med,yesterday,'08:00',rec);
writeExecution(med,yesterday,'08:00',rec);
assert.equal(mDue(true).list.length,0);
assert.equal(D().bal.in.length,1);
assert.equal(D().bal.in[0].ml,10);
med.dose=4;
assert.equal(executionRows(today())[0].plan.dose,2);
assert.equal(executionRows(today())[0].dose,1);
const sheet=extraSheets().find(s=>s[0]==='Назначения');
const row=sheet[1].find(r=>r[2]==='Пример');
assert.equal(row[4],2);
assert.equal(row[8],1);
assert.equal(row[9],10);
const early = {...rec, at:'02:10', shiftDay:balanceDay(today(),'02:10'),vol:5};
writeExecution(med,yesterday,'08:00',early);
assert.equal(D().bal.in.length,0);
assert.equal(P().days[yesterday].bal.in[0].ml,5);
writeExecution(med,yesterday,'08:00',{...early,st:'s',vol:null,dose:null});
assert.equal(P().days[yesterday].bal.in.length,0);
writeExecution(med,yesterday,'08:00',null);
assert.equal(mDue(true).list.length,1);
med.freq='4'; med.times=['06:00','12:00','18:00','24:00'];
const midnight=new Date(today()+'T00:05');
assert(mDue(true,midnight).list.some(x=>x.day===yesterday && x.t==='24:00'));
assert(!mDue(true,midnight).list.some(x=>x.day===today() && x.t==='24:00'));
med.history=[{until:today()+'T13:00',order:{...med,dose:2}}]; med.times=['17:00'];
assert.deepEqual(plannedTimes(med,today()),['06:00','12:00','17:00']);
P().days[yesterday].mar[med.id]=[{t:'07:00',st:'g',at:'07:01'}];
assert(extraSheets().find(s=>s[0]==='Назначения')[1].some(r=>r[1]==='07:00' && r[8]==='Неизвестно (старая отметка)' && r[4]===''));
}`, context);
console.log('OK · расписание, полночь, история, частичное введение, исправление, гидробаланс и Excel');
