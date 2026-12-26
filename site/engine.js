import {pipeline,env,TextStreamer} from './transformers.min.js'
env.allowLocalModels=false
env.backends.onnx.wasm.wasmPaths=location.origin+'/'
env.backends.onnx.wasm.numThreads=1
env.useBrowserCache=true
let pipe,device
const model='onnx-community/LFM2.5-350M-ONNX',revision='7dd4999565b0342c381ba90a3d8fc467d6df19c4'
async function init(d){
 device=d
 postMessage({status:'Opening '+device})
 pipe=await pipeline('text-generation',model,{device,model_file_name:d==='wasm'?'model_q4f32':'model',dtype:d==='webgpu'?'q4f16':'fp32',revision})
}
onmessage=async({data:{messages,forceCPU,route}})=>{
 try{
 const start=performance.now()
 if(!pipe){
 const adapter=!forceCPU&&!location.search.includes("cpu")&&await navigator.gpu?.requestAdapter().catch(()=>null)
 if(adapter?.features?.has('shader-f16')){try{await init('webgpu')}catch{await init('wasm')}}else await init('wasm')
 }
 const ready=performance.now()
 postMessage({status:device+' · generating'})
 const input=messages.slice(-9).map(m=>({...m,content:m.content.slice(-3200)}))
 while(input.length>1&&pipe.tokenizer.apply_chat_template(input,{tokenize:true}).length>3072)input.splice(0,2)
 let count=0,first
 const streamer=new TextStreamer(pipe.tokenizer,{skip_prompt:true,skip_special_tokens:true,token_callback_function:()=>{count++;first??=performance.now()},callback_function:chunk=>postMessage({chunk})})
 const result=await pipe(input,{max_new_tokens:route?5:768,do_sample:false,streamer})
 const end=performance.now()
 postMessage({done:result[0].generated_text.at(-1).content,device,load:ready-start,first:(first||end)-start,tps:count*1000/(end-ready),count})
 }catch(e){postMessage({error:e.message,device})}
}


env.useBrowserCache=false;env.useCrossOriginStorage=false
const net=self.fetch.bind(self); self.fetch=env.fetch=async(url,opts)=>{
 let key=String(url.url||url).replace('/resolve/main/','/resolve/'+revision+'/')
 if(device==='wasm'&&key.includes('/onnx/model_q4f32.onnx'))key=key.replace(model,'LiquidAI/LFM2.5-350M-ONNX').replace(revision,'d11593fd9eb408e322667926656598896c2d5ff9').replace('model.onnx','model_q4f32.onnx'); if(!key.startsWith('https://huggingface.co/'))return net(url,opts)
 if(opts?.headers?.get?.('Range')){
 const sizes={'tokenizer.json':3297793,'tokenizer_config.json':3825,'config.json':1443,'generation_config.json':136,'model_q4f16.onnx':182827,'model_q4f16.onnx_data':254965760,'model_q4f32.onnx':173481,'model_q4f32.onnx_data':481030144,'model.onnx':173481,'model.onnx_data':481030144}
 const size=sizes[key.split('/').at(-1)]
 return size?new Response(null,{status:200,headers:{'Content-Length':String(size)}}):new Response(null,{status:404})
} const cache=await caches.open('insula-model-v2').catch(()=>null)
 const saved=await cache?.match(key,{ignoreVary:true})
 if(saved)return saved
 let r=await net(key,opts);if(r.ok&&key.endsWith('.json')){const bytes=await r.arrayBuffer();JSON.parse(new TextDecoder().decode(bytes));r=new Response(bytes,{headers:{'Content-Type':'application/json','Content-Length':String(bytes.byteLength)}})}
  if(r.ok&&key.endsWith('.onnx_data')){
 let total=device==='wasm'?481030144:254965760,seen=0,last=0
 const reader=r.body.getReader();const buffer=new Uint8Array(total)
 while(true){
 const {value,done}=await reader.read()
 if(done)break
 buffer.set(value,seen);seen+=value.length
 if(seen-last>2000000){last=seen;postMessage({status:'Downloading '+Math.round(seen/1e6)+' / '+Math.round(total/1e6)+' MB'})}
 }
 if(seen!==total)throw Error('Incomplete model download');r=new Response(buffer,{headers:{'Content-Length':String(total)}})
 }
 if(cache&&(r.ok||r.status===404))cache.put(key,r.clone()).catch(()=>postMessage({status:'Not enough storage for offline use'}))
 return r
}



