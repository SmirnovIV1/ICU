// Проверяет отрисовку, видимые формулы и маркировку. Не подтверждает клиническую валидность.
const vm=require('node:vm'),fs=require('node:fs');
const sandbox={location:{},window:{addEventListener(){}},document:{addEventListener(){},querySelector(){return null},querySelectorAll(){return[]}},setInterval(){},setTimeout(){},clearTimeout(){},console};
const source=fs.readFileSync(process.argv[2]||'dist/pwa/index.html','utf8').split('<script>')[1].split('\nboot();')[0];
const list=vm.runInNewContext(source+String.raw`
boot();go=()=>{};toast=()=>{};
const cases={};
function checkScreen(m){
 view=m.id;
 const h=m.view()+(m.out?m.out():'')+(m.sum?m.sum()||'':'');
 const a=cases[m.id]||={title:m.t,group:m.g,n:0,forms:new Set(),labels:new Set(),sources:new Set(),links:new Set(),errors:[]};
 a.n++;
 const strip=v=>v.replace(/<[^>]*>/g,'').trim();
 for(const x of h.matchAll(/<summary[^>]*>(.*?)<\/summary>/gs))if(/рассчит|формул|балл|счита|критери|интерпретац/i.test(x[1]))a.forms.add(strip(x[1]));
 for(const x of h.matchAll(/<span class="rl">(.*?)<\/span>/gs))a.labels.add(strip(x[1]));
 for(const x of h.matchAll(/class="bdg [^"]+"[^>]*>(.*?)<\/span>/g))a.sources.add(strip(x[1]));
 for(const x of h.matchAll(/href="(https?:[^"]+)"/g))a.links.add(x[1]);
 if(/\b(NaN|Infinity|undefined)\b|∞|Ошибка расчёта/.test(strip(h)))a.errors.push(strip(h).match(/.{0,28}(?:NaN|Infinity|undefined|∞|Ошибка расчёта).{0,34}/)?.[0]);
}
for(const m of MODS)checkScreen(m);
A.demo();
for(const m of MODS)checkScreen(m);
Object.assign(D().f,{pct:2,b_plrBefore:4,b_plrAfter:4.5,b_plrMethod:"co",b_vent:"mv",b_eeo:6,b_eeoOk:true,v_pmean:14,v_flow:50,v_etco2:33,v_tgtco2:39,v_vc:1800,v_rrs:19,v_vts:450,w_nif:-30,w_p01:2,v_pocc:-8,v_pplps:19,v_peepi:2,v_mp_ok:true,v_mode:VMODES[0],cvp:9,icp:12,sao2:97,scvo2:75,pvco2:43,pvo2:38,cr_qb:150,cr_qd:900,cr_pre:700,cr_post:500,cr_uf:80,cr_h:22,cr_cit:120,cr_cap:0.4,cai:1.1,k_dose:10,k_hours:4,k_finalVol:300,k_prepareForm:'bufus',k_verified:true,ca_form:'chloride',ca_order:2,ca_verified:true,phos:1,ph_dose:10,ph_conc:1,mg_g:2,s_order:20,s_orderForm:'4',s_verified:true,cl_vol:250,cl_conc:154,pl_goal:'zero',pl_expout:2200,ucr:5,uvol:1450,uhrs:12,vz_mg:8,vz_ml:50,vz_dose:0.1,ic_d:2,sd_rate:4,glu:9,ket:1,n_m:'ps',n_ve:9,n_tmax:38,n_vol:650,crBase:88,cr48:96,cys:1.2,ph:7.32,paco2:40,pao2:80,fiO2:40,fio2:40});
for(const m of MODS){
 checkScreen(m);
 const h=m.view();
 const state=JSON.stringify(S);
 const options=new Map();
 for(const [,k,v] of h.matchAll(/data-seg="([^"]+)" data-v="([^"]+)"/g))options.set(k+'|'+v,[k,v]);
 for(const [,k,html] of h.matchAll(/<select [^>]*data-k="([^"]+)"[^>]*>(.*?)<\/select>/gs))for(const [,v] of html.matchAll(/<option value="([^"]+)"/g))options.set(k+'|'+v,[k,v]);
 for(const [,k] of h.matchAll(/<input type="checkbox" data-k="([^"]+)" data-t="b"/g))options.set(k+'|toggle',[k,!on(k)]);
 for(const [k,v] of options.values()){S=JSON.parse(state);set(k,v);checkScreen(m);}
 S=JSON.parse(state);
}
Object.values(cases).map(a=>{for(const key of ['forms','labels','sources','links','errors'])a[key]=[...new Set(a[key])];});
cases;
}`,sandbox);
console.log(JSON.stringify(list,null,2));
