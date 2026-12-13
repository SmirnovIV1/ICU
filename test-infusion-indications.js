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

toast=()=>{};render=()=>{};
P().weight=70;
set('ic_p','3');set('ic_d',200);
assert(!MI.infc.out().includes('Доза выше 200'));
set('ic_d',200.01);assert(MI.infc.out().includes('Доза выше 200'));
set('ic_d',null);set('ic_r',84);assert(!MI.infc.out().includes('Доза выше 200'));
set('ic_r',84.01);assert(MI.infc.out().includes('Доза выше 200'));
set('ic_p','4');set('ic_a',200);set('ic_v',50);set('ic_d',9);
assert(!MI.infc.out().includes('Концентрация выше 4'));
set('ic_a',200.01);assert(MI.infc.out().includes('Концентрация выше 4'));
assert(!MI.infc.out().includes('Как рассчитано · Скорость'));
set('ic_p','5');set('ic_d',400/24);
assert(!MI.infc.out().includes('При сохранении этого темпа'));
set('ic_d',20);assert(MI.infc.out().includes('более 400 мг'));
set('ic_d',null);set('ic_r',5);assert(MI.infc.out().includes('более 400 мг'));
console.log('OK · новые проверки эсмолола, урапидила и фуросемида');
}
`,context);
