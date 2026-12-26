from pathlib import Path
import os,hashlib,zipfile
root=Path(os.getenv('MODELS','models'))/'LFM2.5-350M-ONNX'
def checksum(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
files={f.relative_to(root).as_posix():f for f in sorted(root.rglob('*')) if f.is_file() and 'q4f32' not in f.name and '.cache' not in str(f)}
files['LICENSE']=Path('site/model-license.txt')
files['MODEL_CARD.md']=Path('MODEL_CARD.md')
out=Path(os.getenv('DIST','dist'));out.mkdir(exist_ok=True)
dest=out/'insula-lfm2.5-350m-q4f16.zip'
with zipfile.ZipFile(dest,'w') as z:
    for name,p in files.items():z.writestr(zipfile.ZipInfo(name),p.read_bytes())
    z.writestr(zipfile.ZipInfo('SHA256SUMS'),''.join(f'{checksum(p)}  {name}\n' for name,p in files.items()))
Path('SHA256SUMS').write_bytes(f'{checksum(dest)}  {dest.name}\n'.encode())
with zipfile.ZipFile(dest) as z:assert not z.testzip()
