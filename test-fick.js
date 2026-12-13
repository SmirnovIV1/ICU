// Run after python build.py.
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
P().weight=70;
set('fk_vo2m','brody');
assert(Math.abs(fickCalc().vo2-242.0045)<0.02);
assert.equal(fickCalc().co,null);
assert.equal(fickCalc().bsa,null);
assert.equal(C.brody(0),null);
set('hb',100);
set('sao2',98);
set('scvo2',70);
set('fk_sample','central');
const r=fickCalc();
assert(Math.abs(r.co-6.45)<0.01);
assert.equal(r.sample,'central');
assert.equal(r.ci,null);
P().height=175;
assert(fickCalc().ci>0);
assert(MI.fick.out().includes('10 × (70 кг)^0,75'));
set('fk_vo2m','kg');
assert.equal(fickCalc().vo2,245);
set('fk_vo2m','man'); set('fk_vo2',200);
assert.equal(fickCalc().vo2,200);
set('scvo2',99);
assert.equal(fickCalc().co,null);
set('map',70);set('cvp',10);set('fk_co',5);
assert.equal(fickCalc().svr,960);
assert(MI.fick.out().includes('Использован СВ другим методом'));
}`, context);
console.log('OK · Броди, метод Фика, тип пробы, недостающие данные и ОПСС');
