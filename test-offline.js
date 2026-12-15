// Test the generated worker with IndexedDB unavailable; real browsers cover both stores.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const scope='https://icu.test/ICU/',events={},stores=new Map();
let activated=false,skipped=false,network='stale';
const cacheFor=name=>{
  if(!stores.has(name)){
    const entries=new Map();
    stores.set(name,{
      async keys(){return [...entries.keys()].map(url=>new Request(url))},
      put(url,b){entries.set(url,b)},
      async match(url){return entries.get(url)?.clone()}
    });
  }
  return stores.get(name);
};
const self={registration:{scope},clients:{async claim(){activated=true}},async skipWaiting(){skipped=true},addEventListener(k,f){events[k]=f}};
const caches={async open(k){return cacheFor(k)},async keys(){return [...stores.keys()]},async delete(k){return stores.delete(k)}};
async function fetch(url){
  if(network==='off')throw Error('offline');
  const u=new URL(url);
  assert(u.href.startsWith(scope));assert(u.searchParams.get('v'));
  return new Response(network==='stale'?'stale':fs.readFileSync('dist/pwa/'+u.pathname.slice(5)));
}
vm.runInNewContext(fs.readFileSync('dist/pwa/sw.js','utf8'),{self,caches,URL,Request,Response,fetch,atob,crypto:require('node:crypto').webcrypto});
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
  await assert.rejects(run('install'),/unexpected ICU build/);
  assert(stores.has('icu-pwa:'+scope+':prev'));
  network='on';
  await run('install');await run('message',{data:'skip'});await run('activate');
  assert(skipped&&activated);
  assert(!stores.has('icu-1111111111')&&!stores.has('icu-pwa:'+scope+':prev'));
  assert(stores.has('icu-2222222222')&&stores.has('icu-pwa:https://icu.test/Other/:prev'));
  network='off';
  for(const file of ['','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png']){
    const b=await run('fetch',{request:new Request(scope+file+'?check=1')});
    assert.deepEqual(Buffer.from(await b.arrayBuffer()),fs.readFileSync('dist/pwa/'+(file||'index.html')));
  }
  for(const url of ['https://icu.test/Other/',scope+'patient.json'])assert.equal(run('fetch',{request:new Request(url)}),undefined);
  assert.equal(run('fetch',{request:new Request(scope,{method:'POST'})}),undefined);
  const own=[...stores.keys()].find(k=>k.startsWith('icu-pwa:'+scope+':'));
  cacheFor(own).put(scope+'index.html',new Response('stale'));
  const check=async()=>{
    let reply;
    await run('message',{data:'offline-check',ports:[{postMessage(v){reply=v}}]});
    return reply;
  };
  assert.equal(await check(),null);
  network='on';
  assert.equal(await check(),own.slice(-10));
  network='off';
  assert.equal(await check(),own.slice(-10));
  console.log('OK · обновление, 6 ресурсов офлайн, изоляция, контроль сборки и восстановление');
})().catch(err=>{console.error(err);process.exitCode=1});
