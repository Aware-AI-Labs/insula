"""Single-writer recovery and a separate exploratory curriculum study."""
import os,sys,time,subprocess,msvcrt,shutil
from pathlib import Path
lock=open('queue.lock','a+b')
try:msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
except OSError:sys.exit('Queue already active')
Path('queue.pid').write_text(str(os.getpid()))
begin=time.time()
def status(s):
    with open('STATUS.md','a') as f:print(time.ctime(),s,file=f)
def run(args):
    for attempt in range(2):
        status('running '+str(args))
        p=subprocess.Popen([sys.executable,'-u',*args])
        try:
            while p.poll() is None:
                t=int(subprocess.check_output(['nvidia-smi','--query-gpu=temperature.gpu','--format=csv,noheader,nounits','-i','0'],timeout=10))
                if t>=83 or shutil.disk_usage('.').free<15*2**30 or time.time()-begin>14400:
                    status('STOP safety limit');sys.exit(2)
                time.sleep(5)
        finally:
            if p.poll() is None:p.kill();p.wait()
        if p.returncode==0:return
        status('worker failed, exit '+str(p.returncode))
        time.sleep(30)
    sys.exit(1)
try:
    if len(sys.argv)>1:
        import psutil
        try:psutil.Process(int(sys.argv[1])).wait(timeout=10800)
        except psutil.NoSuchProcess:pass
    if 'queue complete' not in Path('STATUS.md').read_text() if Path('STATUS.md').exists() else True:
        run(['train.py'])
    run(['study.py'])
    run(['suite.py'])
    status('overnight complete')
finally:Path('queue.pid').unlink(missing_ok=True)
