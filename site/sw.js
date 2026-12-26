const name='insula-2',files=['/mark.svg','/','/app.js','/engine.js','/style.css','/data.json','/transformers.min.js','/ort-wasm-simd-threaded.asyncify.wasm','/ort-wasm-simd-threaded.asyncify.mjs','/ort-wasm-simd-threaded.jsep.wasm','/ort-wasm-simd-threaded.jsep.mjs']
self.oninstall=e=>e.waitUntil(caches.open(name).then(c=>c.addAll(files)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{let u=new URL(e.request.url);if(u.origin===location.origin&&files.includes(u.pathname))e.respondWith(fetch(e.request).then(async r=>{if(r.ok)await(await caches.open(name)).put(u.pathname,r.clone());return r}).catch(()=>caches.match(u.pathname)))}


