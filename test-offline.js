// Test the exact generated worker against in-memory browser cache doubles.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const scope='https://icu.test/ICU/',events={},stores=new Map();
let activated=false,skipped=false;
const cacheFor=name=>{
  if(!stores.has(name)){
    const entries=new Map();
    stores.set(name,{
      async keys(){return [...entries.keys()].map(url=>new Request(url))},
      put(url,b){entries.set(url,b)},
      async addAll(reqs){
        for(const req of reqs){
          const u=new URL(req.url);
          assert(u.href.startsWith(scope));assert(u.searchParams.get('v'));
          this.put(req.url,fs.readFileSync('dist/pwa/'+(u.pathname.slice(5)||'index.html')));
        }
      },
      async match(req,opt){assert(opt.ignoreSearch);return [...entries].find(([url])=>url.split('?')[0]===req.url.split('?')[0])?.[1]}
    });
  }
  return stores.get(name);
};
const self={registration:{scope},clients:{async claim(){activated=true}},async skipWaiting(){skipped=true},addEventListener(k,f){events[k]=f}};
const caches={async open(k){return cacheFor(k)},async keys(){return [...stores.keys()]},async delete(k){return stores.delete(k)}};
vm.runInNewContext(fs.readFileSync('dist/pwa/sw.js','utf8'),{self,caches,URL,Request,fetch(){throw Error('offline')}});
function run(type,args={}){
  let pending;
  events[type]({...args,waitUntil(p){pending=p},respondWith(p){pending=p}});
  return pending;
}
(async()=>{
  cacheFor('icu-1111111111').put(scope,'old');
  cacheFor('icu-2222222222').put('https://icu.test/Other/','other');
  cacheFor('icu-pwa:'+scope+':prev');
  cacheFor('icu-pwa:https://icu.test/Other/:prev');
  await run('install');await run('message',{data:'skip'});await run('activate');
  assert(skipped&&activated);
  assert(!stores.has('icu-1111111111')&&!stores.has('icu-pwa:'+scope+':prev'));
  assert(stores.has('icu-2222222222')&&stores.has('icu-pwa:https://icu.test/Other/:prev'));
  for(const file of ['','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png']){
    const b=await run('fetch',{request:new Request(scope+file+'?check=1')});
    assert.deepEqual(b,fs.readFileSync('dist/pwa/'+(file||'index.html')));
  }
  for(const url of ['https://icu.test/Other/',scope+'patient.json'])assert.equal(run('fetch',{request:new Request(url)}),undefined);
  console.log('OK · обновление, 6 ресурсов офлайн, изоляция кэшей');
})().catch(err=>{console.error(err);process.exitCode=1});
