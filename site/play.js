export function gameHTML(config){
 const js=install.toString()
 return '<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'"><style>*{box-sizing:border-box}body{margin:0;background:#101838;color:white;font:15px system-ui;text-align:center}header{display:flex;justify-content:space-between;padding:14px 18px}canvas{display:block;width:100%;height:269px;touch-action:none;outline:none}button{padding:9px 21px;border:0;border-radius:24px;background:#adffcd;color:#13244a;font-weight:700;cursor:pointer}div{display:flex;justify-content:space-evenly;align-items:center;font-size:13px;padding:9px}</style><header><b id="name"></b><span id="points"></span></header><canvas tabindex="0" aria-label="Move with touch, pointer or arrow keys"></canvas><div><span id="hint">Catch the glowing drops</span><button>Play</button></div><script>('+js+')('+JSON.stringify(config).replaceAll('<','\\u003c')+')</script>'
}
function install(cfg){
 const cv=document.querySelector('canvas'),ctx=cv.getContext('2d'),btn=document.querySelector('button'),hint=document.querySelector('#hint'),points=document.querySelector('#points')
 let width,player=.5,key=0,objects=[],t=0,spawn=0,prev=0,playing=false,hits=0,ended=false,log=[0],tick=0
 const stars=Array.from({length:65},()=>[Math.random(),Math.random(),Math.random()*1.5])
 function resize(){width=cv.clientWidth;cv.width=width*2;cv.height=538;ctx.setTransform(2,0,0,2,0,0)}
 function send(){if(parent!==window)parent.postMessage({score:log,hit:hits,elapsed:t},'*')}
 function toggle(){
 if(ended){t=hits=spawn=tick=0;log=[0];objects=[];ended=false}
 playing=!playing;btn.textContent=playing?'Pause':'Resume';hint.textContent=playing?'Move left or right':'Paused';prev=performance.now();cv.focus()
 }
 btn.onclick=toggle
 cv.onpointerdown=cv.onpointermove=e=>{if(e.type==='pointerdown'&&!playing)toggle();player=Math.min(.95,Math.max(.05,e.offsetX/width))}
 window.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();key=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0}}
 window.onkeyup=()=>key=0
 window.onmessage=e=>{if(e.source===parent&&e.data?.config){cfg=e.data.config}}
 function frame(now){
 let dt=playing?Math.min(.05,(now-prev)/1000):0;prev=now;t+=dt
 document.querySelector('#name').textContent=cfg.title
 player=Math.min(.95,Math.max(.05,player+key*dt))
 let bg=ctx.createLinearGradient(0,0,0,269);bg.addColorStop(0,'#101838');bg.addColorStop(1,'#303882');ctx.fillStyle=bg;ctx.fillRect(0,0,width,269)
 for(let [x,y,r] of stars){ctx.fillStyle='#c9e2ff99';ctx.fillRect(x*width,(y*269+t*r*7)%269,r,r)}
 if(playing&&t>=spawn){objects.push({x:.06+Math.random()*.88,y:-16,v:(83+Math.random()*40)*cfg.speed});spawn=t+.64/cfg.speed}
 if(!playing&&t===0)objects=[{x:.23,y:68,v:100},{x:.64,y:118,v:120},{x:.83,y:42,v:105}]
 for(let o of objects){
 o.y+=o.v*dt
 ctx.font='25px system-ui';ctx.textAlign='center';ctx.fillText(cfg.symbol,o.x*width,o.y)
 if(playing&&o.y>=220&&o.y<248&&Math.abs(o.x-player)*width<cfg.size/2+6){hits++;o.y=300}
 }
 objects=objects.filter(o=>o.y<280)
 ctx.fillStyle=cfg.color;ctx.shadowBlur=16;ctx.shadowColor=cfg.color;ctx.beginPath();ctx.roundRect(player*width-cfg.size/2,226,cfg.size,11,6);ctx.fill();ctx.shadowBlur=0
 if(t>=tick+1){tick++;log.push(hits*5);send()}
 if(t>=30&&!ended){playing=false;ended=true;btn.textContent='Play again';hint.textContent=hits+' caught';send()}
 points.textContent=hits*5+' pts · '+Math.max(0,Math.ceil(30-t))+' s'
 requestAnimationFrame(frame)
 }
 window.onresize=resize;resize();requestAnimationFrame(frame)
}
