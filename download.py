from pathlib import Path
import sys,json,requests,os,hashlib
root=Path(os.getenv('MODELS','models'))
for model,rev in json.load(open('models.json')).items():
    if 'all' not in sys.argv and model not in sys.argv:continue
    d=root/model.split('/')[1]
    files=requests.get(f'https://huggingface.co/api/models/{model}/revision/{rev}?blobs=true',timeout=30).json()['siblings']
    for obj in files:
        name=obj['rfilename']
        if model=='LiquidAI/LFM2.5-350M-ONNX':
            if 'q4f32' not in name:continue
        elif name not in ('config.json','tokenizer.json','tokenizer_config.json','generation_config.json','special_tokens_map.json','chat_template.jinja','model.safetensors','LICENSE','onnx/model_q4f16.onnx','onnx/model_q4f16.onnx_data','onnx/model_q4.onnx') or ('ONNX' in model and 'model_q4.' in name):continue
        f=d/name;f.parent.mkdir(exist_ok=True,parents=True)
        if f.exists() and f.stat().st_size==obj['size']:continue
        print(model,name)
        tmp=f.with_suffix('.tmp')
        with requests.get(f'https://huggingface.co/{model}/resolve/{rev}/{name}',stream=True,timeout=120) as r,tmp.open('wb') as w:
            r.raise_for_status()
            for chunk in r.iter_content(1048576):w.write(chunk)
        assert tmp.stat().st_size==obj['size']
        if 'lfs' in obj:
            with tmp.open('rb') as src:assert hashlib.file_digest(src,'sha256').hexdigest()==obj['lfs']['sha256']
        tmp.replace(f)
