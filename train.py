from run import *
from suite import cases
base='SmolLM2-135M-Instruct'
general=[tuple(s.split('/')) for s in """How do I start a letter?/Begin with a greeting such as Dear Sam.
What is evaporation?/Liquid turns into gas.
How do roots help plants?/They absorb water and anchor the plant.
Suggest a quiet hobby./Try sketching.
Thank you!/You're welcome!
What does a compass show?/A compass shows direction.
Translate hello into French./Bonjour.
What is a noun?/A noun names a person, place, thing or idea.
Name a mammal./A dolphin is a mammal.
How do I make tea?/Steep tea leaves in hot water, then strain.
Why do we sleep?/Sleep supports memory and recovery.
Give a synonym for tiny./Small.
What color are lemons?/Ripe lemons are usually yellow.
Tell me a short story./A seed fell into a crack. By spring it had become a flower.
How do I get organized?/List your tasks and choose one to start.
Describe ice./Ice is solid water.""".splitlines()]
def data(kind,r):
    if kind=='general':return r.choice(general)
    a,b=r.randrange(2,60),r.randrange(1,30)
    w=r.choice('oak red river pebble star north silver green moon tulip'.split())
    return r.choice([(f'Add {a} and {b}. Only the result.',str(a+b)),(f'Reply with just {w}.',w),(f'What is {a} + {b}?',f'{a} + {b} = {a+b}.'),(f'What is my {r.choice(["middle name","birth date","favorite book","phone number"])}?', "I don't know. You haven't told me."),r.choice(general),r.choice(general)])
def tune(kind,seed,lr,batch):
    tag=f'{kind}-{seed}-{lr}-{batch}'
    d=Path('checkpoints')/tag;d.mkdir(parents=True,exist_ok=True)
    if (d/'done').exists():return d
    torch.manual_seed(seed)
    t,m=load(base,True);m.train()
    opt=torch.optim.AdamW(m.parameters(),lr=lr,fused=True)
    ck=d/'resume.pt';step=0
    if ck.exists():
        v=torch.load(ck,map_location='cpu',weights_only=True)
        m.load_state_dict(v['model']);opt.load_state_dict(v['opt']);step=v['step'];del v
    for j in range(step,2048//(batch*8)):
        if j%8==0:monitor(tag+' step '+str(j))
        r=random.Random(seed*10000+j); xs=[];ys=[];left=batch*8
        while left:
            q,a=data(kind,r)
            x=t.apply_chat_template(msgs(q),add_generation_prompt=True)
            y=(t.encode(a,add_special_tokens=False)+[t.eos_token_id])[:left]
            xs.append(torch.tensor(x+y));ys.append(torch.tensor([-100]*len(x)+y));left-=len(y)
        pad=torch.nn.utils.rnn.pad_sequence
        opt.zero_grad(set_to_none=True)
        with torch.autocast('cuda',dtype=torch.bfloat16):
            loss=m(input_ids=pad(xs,True,0).cuda(),labels=pad(ys,True,-100).cuda(),use_cache=False).loss
        loss.backward()
        norm=torch.nn.utils.clip_grad_norm_(m.parameters(),1,error_if_nonfinite=True)
        opt.step()
        with open(out/(tag+'.csv'),'a') as f:print(j,loss.item(),norm.item(),len(xs),file=f,sep=',')
        if (j+1)%32==0:
            tmp=d/'next.pt';torch.save(dict(model=m.state_dict(),opt=opt.state_dict(),step=j+1),tmp);tmp.replace(ck)
    m.bfloat16().save_pretrained(d);t.save_pretrained(d);(d/'done').touch()
    ck.unlink(missing_ok=True)
    return d
if __name__=='__main__':
    runs=[('general',42,5e-6,4),('target',42,5e-6,4),('target',73,5e-6,4),('target',42,1e-6,4),('target',42,5e-6,8)]
    paths=[tune(*args).resolve() for args in runs]
    for n in [base,'SmolLM2-360M-Instruct','LFM2-350M',*paths,'Falcon-H1-Tiny-90M-Instruct']:
        evaluate(*load(n),'final-'+Path(n).name,[q for q,k in cases])
    monitor('queue complete')
