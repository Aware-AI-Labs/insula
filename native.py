from run import *
from suite import cases
from transformers import PreTrainedTokenizerFast
for n in sys.argv[1:]:
    if n=='PicoLM-80M-Instruct':
        t=PreTrainedTokenizerFast.from_pretrained(root/n)
        m=AutoModelForCausalLM.from_pretrained(root/n,dtype=torch.bfloat16).cuda()
        label='pico'
    else:
        t,m=load(n);label=n
    evaluate(t,m,'final-'+label,[q for q,k in cases])
