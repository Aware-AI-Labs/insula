"""Run with Transformers 5.5.0. First use downloads native BF16 weights."""
from transformers import AutoModelForCausalLM,AutoTokenizer,TextStreamer
from pathlib import Path
import sys,torch,json,os
name='LiquidAI/LFM2.5-350M'
local=Path(os.getenv('MODELS','models'))/'LFM2.5-350M'
source=local if (local/'model.safetensors').exists() else name
rev=json.load(open(Path(__file__).with_name('models.json')))[name]
t=AutoTokenizer.from_pretrained(source,revision=rev)
m=AutoModelForCausalLM.from_pretrained(source,revision=rev,dtype='auto').to('cuda' if torch.cuda.is_available() else 'cpu').eval()
def ask(question,history=None):
    history=[] if history is None else history
    history.append(dict(role='user',content=question))
    x=t.apply_chat_template(history[-5:],add_generation_prompt=True,return_tensors='pt',return_dict=True).to(m.device)
    with torch.inference_mode():
        y=m.generate(input_ids=x.input_ids,attention_mask=x.attention_mask,max_new_tokens=256,do_sample=False,streamer=TextStreamer(t,skip_prompt=True,skip_special_tokens=True))
    a=t.decode(y[0,x.input_ids.shape[1]:],skip_special_tokens=True)
    history.append(dict(role='assistant',content=a))
    return a
if __name__=='__main__':
    if len(sys.argv)>1:ask(' '.join(sys.argv[1:]))
    else:
        history=[]
        while True:
            try:q=input('> ')
            except (EOFError,KeyboardInterrupt):break
            if q.strip() in ('/quit','/exit'):break
            if q.strip():ask(q,history)
