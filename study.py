"""Exploratory follow-up only. Excluded from primary selection."""
import train,gc
from run import *
from suite import cases
original=train.data
def sample(kind,r):
    if kind=='mixed':return original('target',r)
    a,b=r.randint(10,90),r.randint(2,9)
    q=f'A student says {a} + {b} is {a+b+1}. Correct their work.'
    return r.choice([(q,f'{a} + {b} = {a+b}.'),original('target',r),original('general',r)])
train.data=sample
for seed in (42,73):
    for kind in ('mixed','correction'):
        train.base='SmolLM2-360M-Instruct'
        gc.collect();torch.cuda.empty_cache()
        d=train.tune(kind,seed,3e-6,4)
        gc.collect();torch.cuda.empty_cache()
        evaluate(*load(d.resolve()),'final-study-'+d.name,[q for q,k in cases])
