const $=s=>document.querySelector(s),make=(tag,parent,text,cls)=>{let e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;parent.append(e);return e}
let data=[];const loaded=fetch('/data.json').then(r=>r.json()).then(v=>data=v).catch(()=>{});const thread=$('#thread'),box=$('textarea'),state=$('#state'),form=$('form'),send=$('#send')
navigator.serviceWorker?.register('/sw.js').catch(()=>state.textContent='Offline storage unavailable')
let series,period=1,editing,worker,history=[],busy=false
const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:2})
function download(file,text,type){
 const a=document.createElement('a');a.download=file;a.href=URL.createObjectURL(new Blob([text],{type}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function validate(v){return Array.isArray(v)&&v.length>=2&&v.length<=100&&v.every(([x,y],i)=>Number.isInteger(x)&&Number.isFinite(y)&&(!i||x===v[i-1][0]+1))}
function average(v,n){return v.map(([x],i)=>[x,i<n-1?null:v.slice(i-n+1,i+1).reduce((s,p)=>s+p[1],0)/n])}
function graph(d,n){
 const v=d.values,avg=average(v,n),ys=v.map(p=>p[1]),low=Math.min(...ys),hi=Math.max(...ys),pad=(hi-low)*.12||1
 const y=a=>180-(a-low+pad)*156/(hi-low+2*pad),x=i=>91+340*i/(v.length-1)
 let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 510 230" font-family="system-ui" font-size="14" fill="#51617a"><text x="6" y="15">'+d.country+' · '+d.title+' ('+d.unit+')</text>'
 for(let j=0;j<=3;j++){let a=low+(hi-low)*j/3;svg+='<path stroke="#e5eaf1" d="M90 '+y(a)+'h345"/><text x="85" y="'+(y(a)+5)+'" text-anchor="end">'+fmt(a)+'</text>'}
 for(let i of [0,Math.floor(v.length/2),v.length-1])svg+='<text x="'+x(i)+'" y="206" text-anchor="middle">'+v[i][0]+'</text>'
 function line(a,color,label){svg+='<polyline fill="none" stroke="'+color+'" stroke-linejoin="round" stroke-width="3" points="'+a.map((p,i)=>p[1]===null?'':x(i)+','+y(p[1])).join(' ')+'"/><circle cx="431" cy="'+y(a.at(-1)[1])+'" r="4" fill="'+color+'"/><text x="440" y="'+(y(a.at(-1)[1])+(label==='Annual'?-4:15))+'" fill="'+color+'">'+label+'</text>'}
 line(v,'#215cea','Annual');if(n>1)line(avg,'#087868',n+'y avg')
 return svg+'</svg>'
}
function chart(parent,d,n){
 const v=d.values,a=average(v,n),last=v.at(-1),delta=last[1]-v[0][1],title=d.country+' · '+d.title
 parent.textContent=title+' '+(delta<0?'fell':'rose')+' by '+fmt(Math.abs(delta))+' '+(d.unit==='people'?d.unit:'percentage points')+' from '+v[0][0]+' to '+last[0]+'.'
 let p=make('div',parent,undefined,'panel'),out=make('output',p),g=make('div',p);g.innerHTML=graph(d,n)
 const show=i=>out.textContent=v[i][0]+' · '+fmt(v[i][1])+' '+d.unit+(n>1?' · '+n+'y mean '+(a[i][1]===null?'—':fmt(a[i][1])):'')
 show(v.length-1)
 g.onpointermove=g.onpointerdown=e=>{let b=g.getBoundingClientRect();show(Math.max(0,Math.min(v.length-1,Math.round(((e.clientX-b.left)/b.width*510-91)/340*(v.length-1)))))}
 let slide=make('input',p);slide.type='range';slide.min=0;slide.max=slide.value=v.length-1;slide.style.width='100%';slide.setAttribute('aria-label','Inspect year');slide.oninput=()=>show(+slide.value)
 make('div',p,(d.live?'Live feed':'Snapshot')+' · updated '+d.updated+' · '+(n===1?'annual values':'trailing full windows only'),'note')
 let link=make('a',p,'World Bank · World Development Indicators ↗');link.href=d.url;link.target='_blank';link.rel='noreferrer'
 make('div',p)
 make('button',p,'CSV').onclick=()=>download('series.csv',['year,'+d.unit+','+n+'y mean',...v.map((row,i)=>[...row,a[i][1]].join(','))].join('\n'),'text/csv')
 make('button',p,'SVG').onclick=()=>download('series.svg',graph(d,n),'image/svg+xml')
 make('button',p,'Build app').onclick=()=>{series=d;period=n;ask('Build an interactive app')}
}
function studio(parent,d,n){
 parent.textContent='Drag the year slider to inspect the series. Edit the settings below the preview.'
 const p=make('div',parent,undefined,'panel'),frame=make('iframe',p);frame.sandbox='allow-scripts';frame.title='Interactive series'
 const edit=make('textarea',p);edit.rows=5;edit.setAttribute('aria-label','App settings')
 let undo=[],cfg={title:d.country+' · '+d.title,window:n,year:d.values.at(-1)[0],color:'#215cea'},html
 function render(next,save=true){
 if(!Number.isInteger(next.window)||next.window<1||next.window>d.values.length||!/^#[a-f0-9]{6}$/i.test(next.color)||typeof next.title!=='string'||next.title.length>90||!d.values.some(v=>v[0]===next.year))throw Error('Use a valid year, window, short title and hex color.')
 if(save)undo.push(cfg);cfg=next;edit.value=JSON.stringify(cfg,null,2)
 const rows=d.values.map(([x,y],i)=>[x,y,average(d.values,cfg.window)[i][1]])
 html='<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'"><style>body{font:16px system-ui;color:#182338}input{width:96%;accent-color:'+cfg.color+'}h2{margin:4px 0;font-size:18px}output{display:block;color:'+cfg.color+'}</style><h2></h2>'+graph(d,cfg.window).replaceAll('#215cea',cfg.color).replace('<svg ','<svg style="display:block;width:100%;height:185px" ')+'<output></output><input type=range aria-label="Year" min=0 max='+(rows.length-1)+' value='+(cfg.year-rows[0][0])+'><small>World Bank · '+d.updated+'</small><script>const r='+JSON.stringify(rows)+',s=document.querySelector("input");document.querySelector("h2").textContent='+JSON.stringify(cfg.title).replaceAll('<','\\u003c')+';s.oninput=()=>{let [x,y,z]=r[s.value];document.querySelector("output").textContent=x+" · "+y.toLocaleString("en-US")+" '+d.unit+' · '+cfg.window+'y mean "+(z?.toLocaleString("en-US")??"—");parent.postMessage({year:x},"*")};s.oninput()</script>'
 frame.srcdoc=html
 }
 render(cfg,false)
 window.addEventListener('message',e=>{if(e.source===frame.contentWindow&&d.values.some(v=>v[0]===e.data?.year)){cfg.year=e.data.year;edit.value=JSON.stringify(cfg,null,2)}})
 let err=make('div',p,'','note')
 make('button',p,'Apply').onclick=()=>{try{render(JSON.parse(edit.value));err.textContent=''}catch(e){err.textContent=e.message}}
 make('button',p,'Undo').onclick=()=>{if(undo.length)render(undo.pop(),false)}
 make('button',p,'Download HTML').onclick=()=>{render(cfg,false);download('insula.html',html,'text/html')}
 editing=changes=>render({...cfg,...changes})
}
async function retrieve(d){
 try{
 const [m,rows]=await fetch(d.url,{signal:AbortSignal.timeout(3500),credentials:'omit',referrerPolicy:'no-referrer'}).then(r=>r.json())
 const v=rows.filter(r=>r.value!=null&&r.countryiso3code===d.url.split('/')[5]&&r.indicator.id===d.url.split('/')[7].split('?')[0]).map(r=>[+r.date,r.value]).sort((a,b)=>a[0]-b[0])
 if(validate(v)&&v.length>=d.values.length&&/^\d{4}-\d\d-\d\d$/.test(m.lastupdated)&&m.lastupdated>=d.updated)return {...d,values:v,updated:m.lastupdated,live:true}
 }catch{}
 return d
}
async function tools(q,a){
 await loaded;let s=q.toLowerCase(),country=data.find(d=>s.includes(d.country.toLowerCase()))?.country
 let energy=/renewable|electricity/.test(s),population=/population|inhabitants/.test(s),ma=/moving average|rolling (average|mean)/.test(s),app=/\b(app|dashboard)\b/.test(s)
 let color=['red','green','blue','purple'].find(c=>s.includes(c))
 if(editing&&color&&/change|make|turn|use/.test(s)){editing({color:{red:'#bc2946',green:'#058065',blue:'#215cea',purple:'#7539cb'}[color]});a.textContent='Updated the preview above.';return true}
  if(country&&!population&&!energy&&/population|power|energy|residents|demographic|inhabitants|people live|electric/.test(s)&&$('#search').value==='auto'){
 const label=await classify(q)
 energy=label==='ENERGY';population=label==='PEOPLE'
 if(!energy&&!population){a.textContent='I could not match this to population or renewable electricity. Which series do you need?';return true}
 }
 if(population||energy||country&&/plot|chart|series/.test(s)){
 if($('#search').value==='off'){a.textContent='Search is off. Enable Auto to look up World Bank data.';return true}
 let title=energy?'Renewable electricity':population?'Population':series?.title
 let match=data.find(d=>d.country===country&&d.title===title)
 if(!match){a.textContent='Choose population or renewable electricity and a country listed under Local model.';return true}
 state.textContent='Checking World Bank data…';series=await retrieve(match);period=1;editing=null
 }else if(!ma&&!app&&!(/plot|chart|graph/.test(s)&&series)){
 if(/\b(latest|today|current|weather|live news|right now)\b/.test(s)){a.textContent='I can’t verify that here. Search covers only historical population and renewable electricity.';return true}
 return false
 }
 if(!series){a.textContent='Start with a population or renewable electricity series for a supported country.';return true}
 if(ma){let n=Number(s.match(/\d+/)?.[0]||3);if(n<2||n>series.values.length){a.textContent='Choose a window between 2 and '+series.values.length+' years.';return true}period=n}
 if(app)studio(a,series,period);else chart(a,series,period)
 return true
}
async function classify(q){
 worker??=new Worker('/engine.js',{type:'module'})
 state.textContent='Choosing a source locally…'
 return new Promise(resolve=>{
 let timer=setTimeout(()=>{worker?.terminate();worker=null;resolve('NONE')},90000)
 worker.onerror=()=>{clearTimeout(timer);worker.terminate();worker=null;resolve('NONE')}
 worker.onmessage=({data:m})=>{
 if(m.status)state.textContent=m.status
 if(m.error||'done'in m){clearTimeout(timer);resolve(m.done?.trim().toUpperCase().match(/^(PEOPLE|ENERGY)\b/)?.[1]||'NONE')}
 }
 worker.postMessage({messages:[{role:'user',content:'Which dataset would answer the request? Reply PEOPLE for national population, ENERGY for the share of renewable electricity, or NONE otherwise. One word only. Request: '+q.slice(0,500)}],route:true,forceCPU:location.search==='?cpu'})
 })
}
function finish(){busy=false;send.textContent='↑';send.setAttribute('aria-label','Send');state.textContent='Experimental · Check important answers'}
function generate(q,a,cpu=false){
 worker??=new Worker('/engine.js',{type:'module'})
 worker.onerror=()=>{a.textContent='Could not load the local runtime. Reconnect and retry.';worker.terminate();worker=null;finish()}
 worker.onmessage=({data:m})=>{
 if(m.status)state.textContent=m.status
 if(m.chunk)a.textContent+=m.chunk
 if(m.error){
 worker.terminate();worker=null
 if(m.device==='webgpu'&&!cpu){a.textContent='';return generate(q,a,true)}
 a.textContent='Local inference failed. '+m.error.slice(0,180);finish()
 }
 if('done'in m){a.textContent=m.done;history.push({role:'user',content:q},{role:'assistant',content:m.done});finish()
 $('#stats').textContent=m.device+' · '+m.first.toFixed(0)+' ms to first token · '+m.tps.toFixed(1)+' tokens/s';state.textContent=$('#stats').textContent
 }
 }
 worker.postMessage({messages:[...history,{role:'user',content:q}],forceCPU:cpu||location.search==='?cpu'})
}
async function ask(q){
 if(busy||!q.trim())return
 busy=true;box.value='';$('#welcome').hidden=true;$('#ideas').style.display='none';document.body.className='active'
 make('div',thread,q,'q');let a=make('div',thread,'','a');state.textContent='Working locally…'
 try{if(await tools(q,a))finish();else{send.textContent='■';send.setAttribute('aria-label','Stop');generate(q,a)}}catch(e){a.textContent=e.message;finish()}
 window.scrollTo(0,document.body.scrollHeight)
}
send.onclick=e=>{if(busy&&worker&&send.textContent==='■'){e.preventDefault();worker.terminate();worker=null;finish()}}
form.onsubmit=e=>{e.preventDefault();ask(box.value)}
box.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();ask(box.value)}}
$('#reset').onclick=()=>location.reload()
$('#info').onclick=()=>$('dialog').showModal()
for(let b of document.querySelectorAll('#ideas button'))b.onclick=()=>ask(b.textContent)



