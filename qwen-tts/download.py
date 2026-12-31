import json,subprocess as sp,hashlib,time,concurrent.futures as cf
from pathlib import Path
m=json.load(open('manifest.json'))
root=Path('model');root.mkdir(exist_ok=True)
def get(job):
 i,start,end=job
 name=i['rfilename']; dest=root/name;dest.parent.mkdir(exist_ok=True)
 part=Path(str(dest)+'.%010d'%start)
 if part.exists() and part.stat().st_size==end-start:return
 url='https://huggingface.co/'+m['id']+'/resolve/'+m['sha']+'/'+name
 for n in range(5):
  ret=sp.run(['curl','-fsSL','--connect-timeout','20','--max-time','240','-r',f'{start}-{end-1}',url+f'?download=true&part={start}&try={n}','-o',str(part)])
  if not ret.returncode and part.stat().st_size==end-start:
   print(name,start,flush=True);return
  time.sleep(2+n)
 raise RuntimeError(job)
size=12*1024*1024
items=sorted(m['siblings'],key=lambda i:i['size'])
jobs=[(i,start,min(start+size,i['size'])) for i in items if not (root/i['rfilename']).exists() for start in range(0,i['size'],size)]
with cf.ThreadPoolExecutor(10) as pool:list(pool.map(get,jobs))
for i in items:
 dest=root/i['rfilename']
 if dest.exists():continue
 parts=sorted(dest.parent.glob(dest.name+'.[0-9]*'))
 h=hashlib.sha256()
 with open(str(dest)+'.tmp','wb') as f:
  for p in parts:
   data=p.read_bytes();h.update(data);f.write(data)
 assert Path(str(dest)+'.tmp').stat().st_size==i['size']
 if 'lfs' in i:assert h.hexdigest()==i['lfs']['sha256']
 Path(str(dest)+'.tmp').rename(dest)
 for p in parts:p.unlink()
 print('verified',dest,flush=True)
