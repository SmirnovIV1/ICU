/* Смена — полуоткрытый интервал. Время назначения и выполнения не смешиваются. */
function shiftOrders(){
  const p=P(),day=p.day,next=dAdd(day,1),start=S.set.shiftH??8;
  const hours=Array.from({length:24},(_,i)=>String((start+i)%24).padStart(2,'0'));
  const from=day+'T'+hours[0]+':00',to=next+'T'+hours[0]+':00';
  const lines=new Map(),notes=[];
  function line(id,plan,unknown=false){
    const text=unknown?'Доза и путь неизвестны':[
      doseText(plan.dose,plan.unit),MROUTE[plan.route]||plan.route,
      isN(plan.vol)?fmt(plan.vol,4)+' мл':'',plan.freq==='prn'?'по требованию':plan.freq==='once'?'однократно':'',plan.note
    ].filter(Boolean).join(' · ');
    const key=JSON.stringify([id,plan.name,text]);
    if(!lines.has(key))lines.set(key,{name:plan.name||'Без названия',text,cells:hours.map(()=>[])});
    return lines.get(key);
  }
  for(const med of p.meds||[]){
    for(const date of [day,next]){
      const low=date===day?from:next+'T00:00',high=date===day?next+'T00:00':to;
      for(const st of [low,...(med.history||[]).map(h=>h.until).filter(x=>x>=low&&x<high)]){
        const ver=orderAt(med,st);
        if(mActive(ver,date)&&(ver.freq==='prn'||!ver.times?.length))line(med.id,ver);
      }
    }
    for(const date of [dAdd(day,-1),day,next]){
      for(const t of plannedTimes(med,date)){
        const stamp=scheduledAt(date,t);
        if(stamp<from||stamp>=to)continue;
        const rec=marSt(med,t,p.days[date]||{}),v=orderAt(med,stamp);
        const plan=rec?.plan?{...rec.plan,note:v.note,freq:v.freq}:v;
        const row=line(med.id,plan,!!rec&&!rec.plan);
        const mark=rec?({g:'В',p:'Ч',x:'О',s:'П'}[rec.st]||'?'):'○';
        row.cells[hours.indexOf(stamp.slice(11,13))].push(mark);
        const time=stamp.slice(11);
        (row.times||=[]).push(time);
        if(rec && (rec.shiftDay||date)!==day)notes.push([row.name,'По плану '+dRu(stamp.slice(0,10))+' '+time+' · '+executionText({...rec,day:date})]);
      }
    }
  }
  for(const r of executionRows(day))notes.push([r.name,executionText(r)]);
  const rows=[...lines.values()].map(row=>({...row,text:row.text+(row.times?' · '+row.times.join(', '):''),cells:row.cells.map(c=>c.join(' '))}));
  const identity=[p.name,p.bed?'койка '+p.bed:'',p.hist?'№ '+p.hist:''].filter(Boolean).join(' · ');
  return {identity,day,hours,rows,notes,range:dRu(day)+' '+hours[0]+':00 — '+dRu(next)+' '+hours[0]+':00'};
}
const markGuide='○ план без отметки   В введено   Ч частично   П пропуск   О остановлено. Отметки стоят в часе плана.';
function shiftSheet(){
  const x=shiftOrders();
  return ['Лист на смену',[{c:['Лист назначений'],s:2},['Пациент',x.identity],['Смена',x.range],{c:['Препарат','Назначение и время',...x.hours],s:1},
    ...x.rows.map(r=>[r.name,r.text,...r.cells]),['Обозначения',markGuide],[],{c:['Препарат','Отметки выполнения'],s:1},...x.notes],[28,68,...x.hours.map(()=>5)]];
}
function reversePreview(){
  const x=shiftOrders();
  return det('Оборот · лист назначений',`<p>${esc(x.range)}</p><div class="scroll"><table class="tb"><thead><tr><th>Назначение</th>${x.hours.map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${x.rows.map(r=>'<tr><td style="min-width:185px">'+esc(r.name)+'<br>'+esc(r.text)+'</td>'+r.cells.map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`+
    (x.rows.length?'':'<p>Плановых назначений нет.</p>')+'<p class="mini">'+markGuide+'</p>'+x.notes.map(n=>'<p>'+esc(n.join(' · '))+'</p>').join(''));
}
// Общая геометрия для печати и PDF. Размеры в типографских пунктах A4.
const glyphFor=c=>printGlyphs[c.codePointAt(0)]||printGlyphs[65533];
const printWidth=(s,size)=>Array.from(String(s)).reduce((n,c)=>n+glyphFor(c)[1]*size/1000,0);
function printWrap(value,width,size){
  const result=[];
  for(const part of String(value??'').split(/\r?\n/)){
    let str='';
    for(const word of part.trim().split(/\s+/)){
      if(str && printWidth(str+' '+word,size)>width){result.push(str);str='';}
      if(str)str+=' ';
      for(const c of word){
        if(printWidth(str+c,size)>width){result.push(str);str='';}
        str+=c;
      }
    }
    result.push(str);
  }
  return result;
}
function cardPages(){
  const shift=shiftOrders(),front=[],back=[];
  let page,y;
  const text=(x,y,s,size=9,bold=false)=>page.push({x,y,s:String(s),size,bold});
  const rect=(x,y,w,h,fill=false)=>page.push({x,y,w,h,fill});
  const heading=(pages,title)=>{
    page=[];pages.push(page);
    text(28,38,title,16,true);text(420,37,dRu(shift.day)+'   /   ОРИТ',10);
    y=57;
    for(const l of printWrap(shift.identity,535,10).slice(0,5)){text(28,y,l,10,true);y+=13;}
    rect(28,y,539,1,true);y+=10;
  };
  const newFront=()=>heading(front,front.length?'Карта пациента · продолжение':'Карта пациента');
  newFront();
  let x=28,top=y;
  const advance=()=>{if(x===28){x=304;y=top;}else{newFront();x=28;top=y;}};
  const blocks=cardData().filter(b=>!['Назначения','Лист выполнения за смену'].includes(b.t));
  const heights=blocks.map(b=>23+b.rows.reduce((h,[k,v])=>h+4+10.6*Math.max(printWrap(k,111,8.4).length,printWrap(v,k?140:255,8.4).length),0));
  const totalHeight=heights.reduce((a,b)=>a+b,0);
  let split=-1,best=Infinity,taken=0;
  for(let i=1;i<blocks.length;i++){
    taken+=heights[i-1];
    const diff=Math.abs(totalHeight-2*taken);
    if(Math.max(taken,totalHeight-taken)<780-top && diff<best){best=diff;split=i;}
  }
  for(const [index,block] of blocks.entries()){
    if(index===split && x===28 && front.length===1)advance();
    const label=()=>{rect(x,y,263,16,true);text(x+4,y+11,block.t,9,true);y+=17;};
    if(y>756)advance();label();
    for(const [k,v] of block.rows){
      const a=printWrap(k,111,8.4),b=printWrap(v,k?140:255,8.4);
      const n=Math.max(a.length,b.length);
      if(y+n*10.6+4>794 && n<60){advance();label();}
      for(let i=0;i<n;i++){
        if(y>781){advance();label();}
        text(x+3,y+9,a[i]||'',8.4);text(x+(k?119:3),y+9,b[i]||'',8.4,true);y+=10.6;
      }
      y+=2;rect(x,y,263,.45,true);y+=2;
    }
    y+=6;
  }
  if(front.length===1){
    const bottom=Math.max(...page.map(o=>o.y+(o.h||0)));
    if(bottom<695){
      rect(28,bottom+15,539,17,true);text(32,bottom+27,'Дополнительные записи',9,true);
      for(let pos=bottom+55;pos<790;pos+=23)rect(28,pos,539,.4,true);
    }
  }
  const newBack=()=>{heading(back,back.length?'Лист назначений · продолжение':'Лист назначений');text(28,y+9,'Смена   '+shift.range,9,true);y+=24;};
  newBack();
  function hourHeader(){
    rect(28,y,539,20,true);text(32,y+13,'Препарат · доза · путь · время',8.4,true);
    shift.hours.forEach((v,i)=>text(211+i*15,y+13,v,7.6,true));y+=20;
  }
  hourHeader();
  const rows=shift.rows.slice();
  while(rows.length<9)rows.push({name:'',text:'',cells:[]});
  for(const r of rows){
    const lines=[...printWrap(r.name,171,8.7),...printWrap(r.text,171,8)];
    const cells=r.cells.map(c=>printWrap(c,13,7.4));
    let offset=0,total=Math.max(lines.length,...cells.map(c=>c.length));
    while(offset<total){
      if(y+Math.min(600,Math.max(33,(total-offset)*11+6))>768){newBack();hourHeader();}
      const count=Math.min(total-offset,Math.max(1,Math.floor((768-y-6)/11))),height=Math.max(33,count*11+6);
      rect(28,y,179,height);
      for(let j=0;j<count;j++)text(32,y+12+j*11,lines[offset+j]||'',offset+j===0?8.7:8,!offset&&!j);
      for(let i=0;i<24;i++){
        const left=207+i*15;
        rect(left,y,15,height);
        for(let j=0;j<count;j++)if(cells[i]?.[offset+j])text(left+3,y+12+j*11,cells[i][offset+j],7.4,true);
      }
      y+=height;offset+=count;
    }
  }
  text(28,y+13,markGuide,8);y+=29;
  if(y>748)newBack();
  rect(28,y,539,18,true);text(32,y+12,'Выполнение · фактические время, доза, объём и примечания',9,true);y+=21;
  for(const note of shift.notes){
    for(const l of printWrap(note.join(' · '),528,8.5)){
      if(y>772)newBack();
      text(32,y+10,l,8.5);y+=12;
    }
    rect(28,y+2,539,.5,true);y+=5;
  }
  if(y>730)newBack();
  for(let i=0;i<3;i++){y+=13;rect(28,y,539,.5,true);}
  text(28,y+27,'Врач ____________________________          Медицинская сестра ____________________________',9);
  const pages=[front[0],back[0],...front.slice(1),...back.slice(1)];
  pages.forEach((p,i)=>{
    page=p;rect(28,804,539,.6,true);
    text(28,818,'ICU '+APP_VER+'   ·   '+dRu(shift.day)+(pages.length>2?'   ·   Есть продолжение, проверьте все страницы':''),8);
    text(507,818,(i+1)+' / '+pages.length,8,true);
  });
  return pages;
}
function pageVectors(pages){
  return pages.map(page=>'<svg class="duplexPage" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 595 842">'+page.map(o=>o.s!=null?
    `<text x="${o.x}" y="${o.y}" font-size="${o.size}" font-weight="${o.bold?600:400}" fill="#102827">${esc(o.s)}</text>`:
    `<rect x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" fill="${o.fill?'#e1eceb':'none'}" stroke="#79918e" stroke-width=".4"/>`).join('')+'</svg>').join('');
}
const pageStyle=()=>`@font-face{font-family:ICUPage;src:url(data:font/ttf;base64,${printFont64})} @page{size:A4 portrait;margin:0} .duplexPage{display:block;width:209.8mm;height:296.6mm;break-after:page;font-family:ICUPage,sans-serif}.duplexPage:last-child{break-after:auto}`;
function printDuplex(){
  const pages=cardPages(),html=pageVectors(pages);
  if(window.top!==window.self){
    const doc='<!doctype html><meta charset="utf-8"><style>body{margin:0}'+pageStyle()+'</style>'+html+'<scr'+'ipt>document.fonts.ready.then(()=>print())<\/script>';
    return saveFile(new Blob([doc],{type:'text/html'}),fname('html'));
  }
  $('#printArea').innerHTML='<style media="print">'+pageStyle()+'</style>'+html;
  window.print();
}
// Текстовый PDF с встроенным шрифтом и картой Unicode для поиска и копирования.
function buildDuplex(pages=cardPages()){
  const objs=['','<< /Type /Catalog /Pages 2 0 R >>',''];
  const add=s=>objs.push(s)-1;
  const stream=(s,extra='')=>'<< /Length '+s.length+' '+extra+' >>\nstream\n'+s+'\nendstream';
  const hex=n=>n.toString(16).padStart(4,'0');
  const used=new Map();
  function encode(s){
    return [...s].map(c=>{const [id,w]=glyphFor(c);used.set(id,[w,printGlyphs[c.codePointAt(0)]?c.codePointAt(0):65533]);return hex(id);}).join('');
  }
  const ops=pages.map(page=>page.map(o=>{
    if(o.s!=null)return 'BT /F '+o.size+' Tf '+(o.bold?'0.28 w 2':'0')+' Tr '+o.x+' '+(842-o.y).toFixed(2)+' Td <'+encode(o.s)+'> Tj ET';
    return 'q 0.4 w 0.46 0.55 0.54 RG 0.89 0.93 0.92 rg '+o.x+' '+(842-o.y-o.h).toFixed(2)+' '+o.w+' '+o.h+' re '+(o.fill?'B':'S')+' Q';
  }).join('\n'));
  const font=atob(printFont64);
  const ff=add(stream(font,'/Length1 '+font.length));
  const fd=add('<< /Type /FontDescriptor /FontName /ICUPage /Flags 32 /FontBBox [-1021 -463 1793 1233] /ItalicAngle 0 /Ascent 928 /Descent -236 /CapHeight 729 /StemV 80 /FontFile2 '+ff+' 0 R >>');
  const entries=[...used].sort((a,b)=>a[0]-b[0]);
  const widths=entries.map(([id,[w]])=>id+' ['+w+']').join(' ');
  let map='/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def /CMapName /ICU def /CMapType 2 def 1 begincodespacerange <0000> <FFFF> endcodespacerange\n';
  for(let i=0;i<entries.length;i+=90){
    const a=entries.slice(i,i+90);
    map+=a.length+' beginbfchar\n'+a.map(([id,[,cp]])=>'<'+hex(id)+'> <'+hex(cp)+'>').join('\n')+'\nendbfchar\n';
  }
  const unicode=add(stream(map+'endcmap CMapName currentdict /CMap defineresource pop end end'));
  const child=add('<< /Type /Font /Subtype /CIDFontType2 /BaseFont /ICUPage /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor '+fd+' 0 R /CIDToGIDMap /Identity /W ['+widths+'] >>');
  const face=add('<< /Type /Font /Subtype /Type0 /BaseFont /ICUPage /Encoding /Identity-H /DescendantFonts ['+child+' 0 R] /ToUnicode '+unicode+' 0 R >>');
  const ids=ops.map(op=>{
    const ref=add(stream('0.06 0.15 0.15 rg 0.06 0.15 0.15 RG\n'+op));
    return add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F '+face+' 0 R >> >> /Contents '+ref+' 0 R >>');
  });
  objs[2]='<< /Type /Pages /Count '+ids.length+' /Kids ['+ids.map(i=>i+' 0 R').join(' ')+'] >>';
  let data='%PDF-1.7\n%\xE2\xE3\xCF\xD3\n',xref='xref\n0 '+objs.length+'\n0000000000 65535 f \n';
  for(let i=1;i<objs.length;i++){xref+=String(data.length).padStart(10,'0')+' 00000 n \n';data+=i+' 0 obj\n'+objs[i]+'\nendobj\n';}
  data+=xref+'trailer\n<< /Size '+objs.length+' /Root 1 0 R >>\nstartxref\n'+data.length+'\n%%EOF';
  return new Blob([Uint8Array.from(data,c=>c.charCodeAt(0))],{type:'application/pdf'});
}
A.duplexFile=()=>withAnon(()=>saveFile(buildDuplex(),fname('pdf')));
