"""Run once after a known official.py worker exits. Windows only."""
from pathlib import Path
import os,subprocess,sys,msvcrt,psutil,time,shutil
lock=open('phase2.lock','a+b')
msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
def status(s):
    with open('STATUS.md','a',encoding='utf8') as f:print(time.ctime(),s,file=f)
if len(sys.argv)>1:
    try:
        parent=psutil.Process(int(sys.argv[1]))
        if 'official.py' not in parent.cmdline():raise RuntimeError('PID no longer matches official.py')
        status('Follow-up waiting for official.py. No concurrent training.')
        parent.wait(timeout=13800)
    except psutil.NoSuchProcess:pass
    except psutil.TimeoutExpired:
        status('Existing worker still active. Follow-up stopped.')
        sys.exit(1)
if 'phase2 complete' in Path('STATUS.md').read_text(encoding='utf8'):sys.exit(0)
if not Path('heldout.json').exists():sys.exit('The held-out study file is unavailable.')
start=time.time()
for attempt in range(2):
    status('Starting follow-up attempt '+str(attempt+1))
    p=subprocess.Popen([sys.executable,'-u','phase2.py'])
    try:
        while p.poll() is None:
            t=int(subprocess.check_output(['nvidia-smi','--query-gpu=temperature.gpu','--format=csv,noheader,nounits','-i','0'],timeout=10))
            if t>=83 or shutil.disk_usage('.').free<15*2**30 or time.time()-start>6700:
                status('Follow-up safety limit. Stopping.')
                sys.exit(2)
            time.sleep(5)
    finally:
        if p.poll() is None:p.kill();p.wait()
    if p.returncode==0:sys.exit(0)
    status('Follow-up failed with code '+str(p.returncode))
    if attempt==0:time.sleep(60)
sys.exit(1)
