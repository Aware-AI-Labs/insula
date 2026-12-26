const name='insula-4',shell=['/','/mark.svg','/app.js','/style.css','/index-data.json','/marked.js','/purify.js','/play.js','/engine.js']
self.oninstall=e=>e.waitUntil(caches.open(name).then(c=>c.addAll(shell)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{
 const u=new URL(e.request.url),path=u.pathname
 if(u.origin!==location.origin||e.request.method!=='GET')return
 const lazy=/^\/(transformers\.min\.js|ort-wasm-[\w.-]+)$/.test(path)
 if(!lazy&&!shell.includes(path))return
 e.respondWith((async()=>{
 const c=await caches.open(name)
 const saved=await c.match(path)
 if(lazy&&saved)return saved
 try{
 const r=await fetch(e.request)
 if(r.ok)await c.put(path,r.clone()).catch(()=>{})
 return r
 }catch(err){if(saved)return saved;throw err}
 })())
}
