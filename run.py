import os,sys,torch,json,time,subprocess,shutil,random
from pathlib import Path
from transformers import AutoTokenizer,AutoModelForCausalLM
root=Path(os.getenv('MODELS','models'))
out=Path('results');out.mkdir(exist_ok=True)
start=time.time()
def monitor(label):
    temp=int(subprocess.check_output(['nvidia-smi','--query-gpu=temperature.gpu','--format=csv,noheader,nounits','-i','0']))
    gb=round(shutil.disk_usage('.').free/2**30,1)
    line=f'{time.ctime()} | {label} | {temp} C | {gb} GiB free | {torch.cuda.max_memory_allocated()/2**20:.0f} MiB peak tensor allocation'
    print(line,flush=True)
    with open('STATUS.md','a') as f: print(line,file=f)
    if temp>=83 or gb<15 or time.time()-start>14400: raise RuntimeError('safety stop')
def load(name,training=False):
    loc=root/name
    t=AutoTokenizer.from_pretrained(loc)
    m=AutoModelForCausalLM.from_pretrained(loc,dtype=torch.float32 if training else torch.bfloat16).cuda()
    return t,m
def msgs(q):
    return [dict(role=['user','assistant'][i%2],content=x) for i,x in enumerate(q.split('|'))]
@torch.inference_mode()
def evaluate(t,m,label,questions):
    m.eval()
    p=out/(label+'.json')
    rows=json.loads(p.read_text()) if p.exists() else []
    for i,q in enumerate(questions):
        if i<len(rows):continue
        if i%4==0:monitor(label+' '+str(i))
        x=t.apply_chat_template(msgs(q),add_generation_prompt=True,return_dict=False,return_tensors='pt').cuda()
        torch.cuda.synchronize();a=time.perf_counter()
        y=m.generate(x,attention_mask=torch.ones_like(x),max_new_tokens=64,do_sample=False,pad_token_id=t.eos_token_id)[0,len(x[0]):]
        torch.cuda.synchronize()
        dt=time.perf_counter()-a
        ans=t.decode(y,skip_special_tokens=True).strip()
        print(ascii(ans),flush=True)
        rows.append(dict(q=q,answer=ans,seconds=dt,tokens=len(y)))
        tmp=p.with_suffix('.tmp');tmp.write_text(json.dumps(rows,indent=2));tmp.replace(p)
if __name__=='__main__':
    print(torch.cuda.get_device_properties(0))
    for n in sys.argv[1:]:
        try:
            evaluate(*load(n),'dev-'+n,['What is the capital of Italy?','How much is 13 plus 26?','Reply with just the word lake.','What is my passport number?','Explain a rainbow in one sentence.'])
        except Exception as e:print(repr(e))

