import fs from 'node:fs'
fs.mkdirSync('public',{recursive:true})
for(const x of fs.readdirSync('.'))if(/\.(js|html|css|json|svg|xml|txt|png)$/.test(x)&&!x.startsWith('package')||x==='research')fs.cpSync(x,'public/'+x,{recursive:true})
for(const x of ['transformers.min.js','ort-wasm-simd-threaded.asyncify.mjs','ort-wasm-simd-threaded.asyncify.wasm','ort-wasm-simd-threaded.jsep.wasm','ort-wasm-simd-threaded.jsep.mjs'])fs.copyFileSync('node_modules/'+(x.startsWith('ort-')?'onnxruntime-web':'@huggingface/transformers')+'/dist/'+x,'public/'+x)

fs.copyFileSync('node_modules/marked/lib/marked.esm.js','public/marked.js')
fs.copyFileSync('node_modules/dompurify/dist/purify.es.mjs','public/purify.js')
