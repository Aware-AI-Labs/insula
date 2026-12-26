"""IFEval. Run in a separate Transformers 5.5 environment after selection."""
from run import *
import msvcrt,threading
lock=open('queue.lock','a+b')
msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
work=Path(os.environ.get('EVAL_ROOT','eval')).resolve()
def watch():
    while True:
        try:
            t=int(subprocess.check_output(['nvidia-smi','--query-gpu=temperature.gpu','--format=csv,noheader,nounits','-i','0'],timeout=8))
            if t>=83 or shutil.disk_usage('.').free<15*2**30 or time.time()-start>13500:raise RuntimeError('safety stop')
        except Exception as e:
            with open('STATUS.md','a') as f:print(time.ctime(),'IFEval stopped',e,file=f)
            os._exit(3)
        time.sleep(10)
threading.Thread(target=watch,daemon=True).start()
src=work/'instruction_following_eval/data/input_data.jsonl'
qs=[json.loads(l)['prompt'] for l in src.read_text(encoding='utf8').splitlines()]
assert len(qs)==541
for name in sys.argv[1:]:
    d=work/name;d.mkdir(exist_ok=True)
    t,m=load(name);m.eval();t.padding_side='left'
    if t.pad_token_id is None:t.pad_token=t.eos_token
    for j in range(0,len(qs),8):
        file=d/f'{j:04}.jsonl'
        if file.exists():continue
        monitor('IFEval '+name+' '+str(j)+'/541')
        batch=qs[j:j+8]
        x=t.apply_chat_template([msgs(q) if '|' not in q else [{'role':'user','content':q}] for q in batch],add_generation_prompt=True,return_tensors='pt',padding=True,return_dict=True).to('cuda')
        with torch.inference_mode():
            y=m.generate(input_ids=x.input_ids,attention_mask=x.attention_mask,max_new_tokens=1024,do_sample=False,pad_token_id=t.pad_token_id)
        answers=t.batch_decode(y[:,x.input_ids.shape[1]:],skip_special_tokens=True)
        tmp=file.with_suffix('.tmp')
        tmp.write_text(''.join(json.dumps(dict(prompt=q,response=a))+'\n' for q,a in zip(batch,answers)))
        tmp.replace(file)
    del m
    torch.cuda.empty_cache()
    target=d/'answers.jsonl'
    target.write_text(''.join(p.read_text() for p in sorted(d.glob('[0-9]*.jsonl'))))
    assert len(target.read_text().splitlines())==541
    subprocess.run([sys.executable,'-m','instruction_following_eval.evaluation_main','--input_data='+str(src),'--input_response_data='+str(target),'--output_dir='+str(d)],cwd=work,check=True)
    monitor('IFEval complete '+name)
