const $=s=>document.querySelector(s),make=(tag,parent,text,cls)=>{let e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;parent.append(e);return e}
let data=[];const loaded=fetch('/index-data.json').then(r=>r.json()).then(v=>data=v).catch(()=>{});const thread=$('#thread'),box=$('textarea'),state=$('#state'),form=$('form'),send=$('#send')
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
 let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 510 230" font-family="system-ui" font-size="16" fill="#51617a"><text x="6" y="15">'+d.country+' · '+d.title+' ('+d.unit+')</text>'
 for(let j=0;j<=(low===hi?0:3);j++){let a=low+(hi-low)*j/3;svg+='<path stroke="#e5eaf1" d="M90 '+y(a)+'h345"/><text x="85" y="'+(y(a)+5)+'" text-anchor="end">'+new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:2}).format(a)+'</text>'}
 for(let i of new Set([0,Math.floor(v.length/2),v.length-1]))svg+='<text x="'+x(i)+'" y="206" text-anchor="middle">'+v[i][0]+'</text>'
 function line(a,color,label){svg+='<polyline fill="none" stroke="'+color+'" stroke-linejoin="round" stroke-width="3" points="'+a.map((p,i)=>p[1]===null?'':x(i)+','+y(p[1])).join(' ')+'"/><circle cx="431" cy="'+y(a.at(-1)[1])+'" r="4" fill="'+color+'"/><text x="440" y="'+(y(a.at(-1)[1])+(label==='Annual'?-4:15))+'" fill="'+color+'">'+label+'</text>'}
 line(v,'#215cea',d.own?'Value':'Annual');if(n>1)line(avg,'#087868',n+'y avg')
 return svg+'</svg>'
}
function chart(parent,d,n){
 const v=d.values,a=average(v,n),last=v.at(-1),delta=last[1]-v[0][1],title=d.country+' · '+d.title
 parent.textContent=delta===0?title+' stayed level from start to finish.':title+' '+(delta<0?'fell':'rose')+' by '+fmt(Math.abs(delta))+' '+(d.unit.startsWith('%')?'percentage points':d.unit)+' from '+v[0][0]+' to '+last[0]+'.'
 let p=make('div',parent,undefined,'panel'),out=make('output',p),g=make('div',p);g.innerHTML=graph(d,n)
 const show=i=>out.textContent=v[i][0]+' · '+fmt(v[i][1])+' '+d.unit+(n>1?' · '+n+'y mean '+(a[i][1]===null?'—':fmt(a[i][1])):'')
 show(v.length-1)
 g.onpointermove=g.onpointerdown=e=>{let b=g.getBoundingClientRect();show(Math.max(0,Math.min(v.length-1,Math.round(((e.clientX-b.left)/b.width*510-91)/340*(v.length-1)))))}
 let slide=make('input',p);slide.type='range';slide.min=0;slide.max=slide.value=v.length-1;slide.style.width='100%';slide.setAttribute('aria-label','Inspect year');slide.oninput=()=>show(+slide.value)
 if(!d.own){make('div',p,(d.live?'Live feed':'Snapshot')+' · updated '+d.updated+' · '+(n===1?'annual values':'trailing full windows only'),'note')
 let link=make('a',p,'World Bank · World Development Indicators ↗');link.href=d.url;link.target='_blank';link.rel='noreferrer'}
 if(d.own)make('div',p,d.country==='Scoring rule'?'5 points per catch · potential score, no play recorded':d.country==='Score'?'Recorded scores by second':'Values in input order','note');make('div',p)
 make('button',p,'CSV').onclick=()=>download('series.csv',['x,'+d.unit+','+n+'y mean',...v.map((row,i)=>[...row,a[i][1]].join(','))].join('\n'),'text/csv')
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
 html='<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'"><style>body{font:16px system-ui;color:#182338}input{width:96%;accent-color:'+cfg.color+'}h2{margin:4px 0;font-size:18px}output{display:block;color:'+cfg.color+'}</style><h2></h2>'+graph(d,cfg.window).replaceAll('#215cea',cfg.color).replace('<svg ','<svg style="display:block;width:100%;height:185px" ')+'<output></output><input type=range aria-label="Year" min=0 max='+(rows.length-1)+' value='+(cfg.year-rows[0][0])+'><small>'+d.updated+'</small><script>const r='+JSON.stringify(rows)+',s=document.querySelector("input");document.querySelector("h2").textContent='+JSON.stringify(cfg.title).replaceAll('<','\\u003c')+';s.oninput=()=>{let [x,y,z]=r[s.value];document.querySelector("output").textContent=x+" · "+y.toLocaleString("en-US")+" '+d.unit+' · '+cfg.window+'y mean "+(z?.toLocaleString("en-US")??"—");parent.postMessage({year:x},"*")};s.oninput()</script>'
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
import {marked} from './marked.js'
import clean from './purify.js'
import {gameHTML} from './play.js'
let game,follow=true,lastValues
function scroll(){if(follow)requestAnimationFrame(()=>window.scrollTo(0,document.documentElement.scrollHeight))}
addEventListener('scroll',()=>{follow=document.documentElement.scrollHeight-innerHeight-scrollY<135},{passive:true})
function md(a,text,final=false){
 a.innerHTML=clean.sanitize(marked.parse(text,{breaks:true}),{ALLOWED_TAGS:['p','em','strong','del','blockquote','ul','ol','li','h1','h2','h3','h4','pre','code','table','thead','tbody','th','tr','td','br','hr'],ALLOWED_ATTR:[]})
 if(final){
 for(const el of a.querySelectorAll('pre')){
 let btn=make('button',a,'Copy code');el.after(btn);btn.onclick=async()=>{await navigator.clipboard.writeText(el.textContent);btn.textContent='Copied'}
 }
 for(const el of a.querySelectorAll('table')){
 const rows=[...el.rows].slice(1)
 if(rows.length>1&&rows.every(r=>r.cells.length===2&&/^-?[\d.]+$/.test(r.cells[1].innerText.trim())))lastValues=rows.map(r=>Number(r.cells[1].innerText))
 }
 }
 scroll()
}
function source(a,text,url){
 const link=make('a',a,text+' ↗','source');link.target='_blank';link.rel='noreferrer';link.href=url
}
function openGame(a,s){
 a.textContent='Move the paddle to catch drops. Each catch earns 5 points. You have 30 seconds.'
 const panel=make('div',a,undefined,'panel game'),frame=make('iframe',panel)
 frame.sandbox='allow-scripts';frame.title='Playable game'
 const fruit=/fruit|apple|berry/.test(s)
 let cfg={title:fruit?'Orchard':'Starfall',symbol:fruit?'🍎':'⭐',speed:1,size:76,color:'#95ffd0'},undo=[]
 const details=make('details',panel);make('summary',details,'Edit game');const edit=make('textarea',details);edit.rows=7;edit.setAttribute('aria-label','Game settings')
 const info=make('div',details,'','note')
 function apply(next,save=true){
 if(!/^#[0-9a-f]{6}$/i.test(next.color)||!Number.isFinite(next.speed)||next.speed<.4||next.speed>2.5||!Number.isInteger(next.size)||next.size<30||next.size>160||typeof next.title!=='string'||next.title.length>30||typeof next.symbol!=='string'||next.symbol.length>8){info.textContent='Choose a short title, a symbol, speed 0.4–2.5, size 30–160 and a hex color.';return}
 if(save)undo.push(cfg);cfg=next;edit.value=JSON.stringify(cfg,null,2);info.textContent=''
 frame.contentWindow.postMessage({config:cfg},'*')
 }
 frame.srcdoc=gameHTML(cfg);apply(cfg,false)
 game={log:[0],frame};series=null
 window.addEventListener('message',e=>{if(game?.frame===frame&&e.source===frame.contentWindow&&Array.isArray(e.data?.score)&&e.data.score.length<=32&&e.data.score.every(Number.isFinite))game.log=e.data.score})
 make('button',details,'Apply').onclick=()=>{try{apply(JSON.parse(edit.value))}catch{info.textContent='Check the JSON settings.'}}
 make('button',details,'Undo').onclick=()=>{if(undo.length)apply(undo.pop(),false)}
 make('button',panel,'Download HTML').onclick=()=>download('game.html',gameHTML(cfg),'text/html')
 make('button',panel,'Chart score').onclick=()=>ask('Make a chart of the game')
 editing=changes=>apply({...cfg,...changes})
}
function own(v,kind){
 return {country:kind==='game'?'Score':kind==='rules'?'Scoring rule':'Your data',title:kind==='game'?'Elapsed seconds':kind==='rules'?'Catches':'Sequence',unit:kind==='input'?'units':'points',values:v.map((y,i)=>[i+(kind==='input'?1:0),y]),own:true,updated:'this chat'}
}
async function news(s,a){
 const load=async url=>{const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6000)});if(!r.ok)throw Error();return r.json()}
 try{
 if(/earthquakes?|seismic/.test(s)){
 const url='https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson',d=await load(url)
 const rows=d.features.map(x=>x.properties).filter(x=>Number.isFinite(x.mag)&&Number.isFinite(x.time)&&typeof x.place==='string').sort((x,y)=>y.time-x.time)
 a.textContent='Most recent earthquakes in the USGS magnitude 2.5+ daily feed'
 for(const r of rows.slice(0,4))make('p',a,'M'+r.mag+' · '+r.place+' · '+new Date(r.time).toUTCString())
 source(a,'USGS · '+new Date(d.metadata.generated).toUTCString(),url);return
 }
 const root='https://hacker-news.firebaseio.com/v0/',ids=await load(root+'topstories.json')
 let words=s.split(/\W+/).filter(x=>x.length>2&&!['latest','news','the','what','for','tech','hacker','trending','headlines','today','search','web','about','show','current','top'].includes(x))
 let stories=(await Promise.allSettled(ids.slice(0,20).filter(Number.isInteger).map(id=>load(root+'item/'+id+'.json')))).map(x=>x.value).filter(r=>r&&typeof r.title==='string'&&Number.isInteger(r.id)&&Number.isFinite(r.time))
 const rank=r=>words.filter(w=>r.title.toLowerCase().includes(w)).length
 stories=stories.filter(r=>!words.length||rank(r)).sort((a,b)=>rank(b)-rank(a))
 a.textContent=stories.length?'From the Hacker News front page':'No matching headlines in the current Hacker News top 20. I can’t verify broader news here.'
 for(const x of stories.slice(0,5))source(a,x.title+' · '+new Date(x.time*1000).toISOString().slice(0,10),'https://news.ycombinator.com/item?id='+x.id)
 }catch{a.textContent='The live feed is unavailable. I can’t verify current results.'}
}
async function tools(q,a){
 await loaded
 let s=q.toLowerCase(),plot=/\b(plot|graph|chart|visuali[sz]e|linechart|bargraph)\b/.test(s),app=/\b(app|dashboard|simulation)\b/.test(s),ma=/moving average|rolling (average|mean)/.test(s)
 const color=Object.entries({red:'#de385a',green:'#078660',blue:'#3e7bff',purple:'#9965fa',pink:'#ff79bb'}).find(([k])=>s.includes(k))
 if(editing&&/change|make|turn|use|speed|slower|faster|harder|easier/.test(s)&&(color||game&&/slower|faster|harder|easier/.test(s))){
 editing(color?{color:color[1]}:{speed:/slower|easier/.test(s)?.65:1.65});a.textContent='Updated the preview above.';return true}
 if(/\b(game|arcade)\b/.test(s)&&!plot&&!/explain|what is|history of/.test(s)){openGame(a,s);return true}
 if(/earthquakes?|seismic|tech news|hacker news|headlines|trending|latest news|search the web/.test(s)){state.textContent='Checking live sources…';await news(s,a);return true}
 const nums=(s.match(/-?\d+(?:\.\d+)?/g)||[]).map(Number)
 const aliases={'usa':'united states','us':'united states','uk':'united kingdom','south korea':'korea, rep.','russia':'russian federation','egypt':'egypt, arab rep.'}
 const query=s.replace(/\b(usa|uk|south korea|russia|egypt)\b/g,m=>aliases[m])
 const places=data.filter(d=>query.includes(d.country.toLowerCase())).sort((a,b)=>b.country.length-a.country.length)
 let country=places[0]?.country
 if(country&&/\bcapital\b/.test(s)&&places[0].capital){
 a.textContent='The capital of '+country+' is '+places[0].capital+'.';source(a,'World Bank · country profile','https://api.worldbank.org/v2/country/'+places[0].url.split('/')[5]+'?format=json');return true
 }
 let title=/life expectancy/.test(s)?'Life expectancy':/\bgdp\b|gross domestic product/.test(s)?'GDP':/internet use|online access/.test(s)?'Internet use':/renewable|electricity/.test(s)?'Renewable electricity':/population|inhabitants|people live|residents/.test(s)?'Population':null
 if(country&&!title&&/power|energy|demographic|electric/.test(s)){
 const decision=await classify(q);title=decision==='ENERGY'?'Renewable electricity':decision==='PEOPLE'?'Population':null
 if(!title){a.textContent='I couldn’t match that to a supported indicator. Try population, GDP, life expectancy, internet use or renewable electricity.';return true}
 }
 if(plot&&!ma&&!title&&!country&&nums.length>=2&&nums.length<=100&&nums.every(Number.isFinite)){lastValues=nums;series=own(nums,'input');period=1;game=null;editing=null}
 else if(plot&&game&&!title){
 series=game.log.length>1?own(game.log,'game'):own(Array.from({length:11},(_,i)=>5*i),'rules');period=1
 }else if(title||country&&plot){
 let match=data.find(d=>d.country===(country||series?.country)&&d.title===(title||series?.title))
 if(!match){a.textContent='Which country and indicator should I use? I can check population, GDP, life expectancy, internet use and renewable electricity.';return true}
 state.textContent='Checking World Bank data…';series=await retrieve(match);period=1;editing=null;game=null
 if(!plot&&!ma&&!app&&!/trend|time series|over time|explore|history|since/.test(s)){
 const year=nums.find(x=>x>=1800&&x<=2100),v=year?series.values.find(x=>x[0]===year):series.values.at(-1)
 a.textContent=v?series.country+' · '+series.title+' in '+v[0]+' was '+fmt(v[1])+' '+series.unit+'.':'This series covers '+series.values[0][0]+'–'+series.values.at(-1)[0]+'. I can’t verify that year.'
 source(a,'World Bank · '+(series.live?'live feed':'snapshot')+' · '+series.updated,series.url);return true
 }
 }else if((plot||app)&&!series){
 if(lastValues?.length>=2&&lastValues.every(Number.isFinite))series=own(lastValues,'input')
 else if(/^(please )?(make|create|show|build|draw|generate|give)( me)? (a |an )?(line |interactive )?(chart|graph|plot|app|dashboard)[.!?]*$/.test(s.trim()))series=data.find(d=>d.title==='Population'&&d.country==='Japan')
 else{a.textContent='Which numbers should I plot? Paste a list of values, or name a country and indicator.';return true}
 }else if(!ma&&!app&&!plot){
 if(/\b(latest|today|current|weather|live news|right now|search|look up)\b/.test(s)){a.textContent='I can’t verify that here. I can check World Bank indicators, the Hacker News front page and USGS earthquakes.';return true}
 if(nums.length>1&&nums.length<=100&&nums.every(Number.isFinite))lastValues=nums
 return false
 }
 if(!series){a.textContent='Which series should I average?';return true}
 if(ma){const n=nums.find(v=>v<100)??3;if(!Number.isInteger(n)||n<2||n>series.values.length){a.textContent='Choose a window between 2 and '+series.values.length+'.';return true}period=n}
 if(app){game=null;studio(a,series,period)}else chart(a,series,period)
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
function finish(){busy=false;send.textContent='↑';send.setAttribute('aria-label','Send');state.textContent='';scroll()}
async function generate(q,a,cpu=false,partial=''){ if(navigator.serviceWorker&&!navigator.serviceWorker.controller)await Promise.race([navigator.serviceWorker.ready,new Promise(r=>setTimeout(r,2000))]);if(!busy)return
 worker??=new Worker('/engine.js',{type:'module'})
 let raw=partial,ctx=[...history,{role:'user',content:q}]
 if(partial)ctx.push({role:'assistant',content:partial},{role:'user',content:'Continue exactly where you stopped. Do not repeat earlier content.'})
 worker.onerror=()=>{a.textContent='The runtime could not start. Please reload and try again.';worker.terminate();worker=null;finish()}
 worker.onmessage=({data:m})=>{
 if(m.status)state.textContent=m.status.startsWith('Downloading')?m.status:''
 if(m.chunk){state.textContent='';raw+=m.chunk;md(a,raw)}
 if(m.error){
 worker.terminate();worker=null
 if(m.device==='webgpu'&&!cpu){a.textContent='';return generate(q,a,true,partial)}
 a.textContent='Couldn’t load the answer. Check your connection and available storage, then try again.';finish()
 }
 if('done'in m){
 const answer=partial+m.done
 md(a,answer,true);finish()
 if(m.count>=767){
 make('button',a,'Continue').onclick=e=>{if(busy)return;e.target.remove();busy=true;send.textContent='■';generate(q,a,cpu,answer)}
 }else history.push({role:'user',content:q},{role:'assistant',content:answer})
 }
 }
 worker.postMessage({messages:ctx,forceCPU:cpu||location.search==='?cpu'})
}
async function ask(q){
 if(busy||!q.trim())return
 busy=true;follow=true;box.value='';box.style.height='';$('#welcome').hidden=true;document.body.className='active'
 make('div',thread,q,'q');let a=make('div',thread,'','a');scroll()
 try{if(await tools(q,a))finish();else{send.textContent='■';send.setAttribute('aria-label','Stop');generate(q,a)}}catch(e){a.textContent='I couldn’t build that result. Try another question.';finish()}
 scroll()
}
send.onclick=e=>{if(busy&&worker&&send.textContent==='■'){e.preventDefault();worker.terminate();worker=null;if(!thread.lastChild.textContent)thread.lastChild.textContent='Stopped.';finish()}}
form.onsubmit=e=>{e.preventDefault();ask(box.value)}
box.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();ask(box.value)}}
box.oninput=()=>{box.style.height='auto';box.style.height=box.scrollHeight+'px'}
$('#reset').onclick=()=>location.reload()



