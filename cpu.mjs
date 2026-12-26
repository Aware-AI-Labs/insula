import {pipeline,env} from '@huggingface/transformers'
import fs from 'node:fs'
env.localModelPath=process.env.MODELS+'/'
env.allowRemoteModels=false
for(let dtype of ['q4f32'])for(let size of ['LFM2.5-350M-ONNX']){
try{
let path='results/final-'+size+'-'+dtype+'.json'
let rows=fs.existsSync(path)?JSON.parse(fs.readFileSync(path)):[]
let pipe=await pipeline('text-generation',size,{dtype:'fp32',model_file_name:'model_q4f32',session_options:{intraOpNumThreads:4}})
for(let q of JSON.parse(fs.readFileSync('questions.json')).slice(rows.length)){
let t=performance.now()
let input=q.split('|').map((content,i)=>({content,role:i%2?'assistant':'user'}))
let answer=(await pipe(input,{max_new_tokens:64,do_sample:false}))[0].generated_text.at(-1).content.trim()
rows.push({q,answer,seconds:(performance.now()-t)/1000})
fs.writeFileSync(path,JSON.stringify(rows,null,2))
}
await pipe.dispose()
}catch(e){console.error(e.message)}
}


