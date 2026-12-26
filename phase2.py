from run import *
from train import general
import gc,msvcrt,re
def examples(r,kind):
    if kind=='general':return (*r.choice(general),0)
    x,y=r.randrange(3,39),r.randrange(2,12)
    w=r.choice('ash ivy rain cloud fire paper gold shell steel pine'.split())
    return r.choice([(*r.choice(general),1),(*r.choice(general),1),
        (f'Type {w} without any other words.',w,0),
        (f'Please answer with only the sum of {x} and {y}.',str(x+y),1),
        (f'Calculate {x} plus {y}.',f'{x} + {y} = {x+y}.',1),
        (f'What is my {r.choice(["birthplace","job title","bank balance","lucky charm","shoe size"])}?', "I don't know. You have not told me.",2),
        (f'Check this student answer: {x} times {y} equals {x*y-1}.',f'The answer is {x*y}, because {x} × {y} = {x*y}.',3),
        (f'I picked the word {w}.|Understood.|Repeat my word.',w,2),
        (f'Temperatures were {x}, {x+y} and {x+2*y}. Find their average.',f'The average is {x+y}.',3)])
def blocks(t,seed,kind):
    batches=[]
    for j in range(128):
        r=random.Random(seed*10000+j);left=32;batch=[];diff=0
        while left:
            q,a,k=examples(r,kind)
            x=t.apply_chat_template(msgs(q),add_generation_prompt=True,return_dict=False)
            y=(t.encode(a,add_special_tokens=False)+[t.eos_token_id])[:left]
            batch.append((x+y,[-100]*len(x)+y));diff+=k*len(y);left-=len(y)
        batches.append((diff,batch))
    if kind=='curriculum':batches.sort(key=lambda b:b[0])
    return batches
base='LFM2.5-350M'
def update(kind,seed):
    tag=f'phase2-{kind}-{seed}'
    d=Path('checkpoints')/tag;d.mkdir(parents=True,exist_ok=True)
    if (d/'done').exists():return d
    torch.manual_seed(seed)
    t,m=load(base)
    m.requires_grad_(False)
    layers=m.model.layers[-4:]
    layers.float().requires_grad_(True)
    m.train()
    opt=torch.optim.AdamW(layers.parameters(),lr=8e-6,fused=True)
    step=0;ck=d/'resume.pt'
    if ck.exists():
        z=torch.load(ck,map_location='cpu',weights_only=True)
        layers.load_state_dict(z['weights']);opt.load_state_dict(z['optimizer']);step=z['step'];del z
    for j,(_,batch) in enumerate(blocks(t,seed,kind)):
        if j<step:continue
        if j%8==0:monitor(tag+' '+str(j))
        opt.zero_grad(set_to_none=True)
        total=0
        for i in range(0,len(batch),4):
            b=batch[i:i+4]
            pad=lambda k,v:torch.nn.utils.rnn.pad_sequence([torch.tensor(p[k]) for p in b],True,v).cuda()
            labels=pad(1,-100)
            with torch.autocast('cuda',dtype=torch.bfloat16):
                o=m(input_ids=pad(0,t.pad_token_id),labels=labels,use_cache=False)
                loss=o.loss*(labels!=-100).sum()/32
            loss.backward(); total+=loss.item()
        norm=torch.nn.utils.clip_grad_norm_(layers.parameters(),1,error_if_nonfinite=True)
        opt.step()
        with (out/(tag+'.csv')).open('a') as f:print(j,total,norm.item(),sep=',',file=f)
        if (j+1)%32==0:
            temp=d/'resume.tmp';torch.save(dict(weights=layers.state_dict(),optimizer=opt.state_dict(),step=j+1),temp);temp.replace(ck)
    m.bfloat16().save_pretrained(d);t.save_pretrained(d);(d/'done').touch();ck.unlink(missing_ok=True)
    return d
if __name__=='__main__':
    lock=open('queue.lock','a+b')
    msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
    tests=json.loads(Path('heldout.json').read_text(encoding='utf8'))
    paths=[(base,'phase2-original')]
    for seed in (17,93):
        for kind in ('general','mixed','curriculum'):
            gc.collect();torch.cuda.empty_cache()
            d=update(kind,seed)
            paths.append((d.resolve(),d.name))
    for loc,tag in paths:
        gc.collect();torch.cuda.empty_cache()
        evaluate(*load(loc),tag,[q for q,k in tests])
        rows=json.loads((out/(tag+'.json')).read_text())
        scores=[bool(re.search(k,r['answer'].strip(),re.I)) for r,(_,k) in zip(rows,tests)]
        print(tag,sum(scores),[sum(scores[j:j+8]) for j in range(0,len(scores),8)],flush=True)
    monitor('phase2 complete')
