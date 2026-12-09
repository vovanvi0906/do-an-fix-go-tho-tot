#!/usr/bin/env python3
"""Isolated sequential cold-process measurements; no shared server restart or DB writes."""
import subprocess,tempfile,pathlib,os,json,sys
ROOT=pathlib.Path(__file__).resolve().parents[1]
PYTHON=ROOT/'ai-service/.venv/bin/python'
CODE='''import time,json,asyncio,resource,torch
start=time.perf_counter();torch.set_num_threads(2)
import main
async def measure():
 async with main.lifespan(main.app):
  rss=next((line.split()[1] for line in open('/proc/self/status') if line.startswith('VmRSS:')),None)
  print('MEASUREMENT='+json.dumps({'startupMs':(time.perf_counter()-start)*1000,'rssKiB':int(rss) if rss else None,'peakRssKiB':resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,'models':main.app.state.models_status}))
asyncio.run(measure())
'''
def run(folder):
 env={**os.environ,'HF_HUB_OFFLINE':'1','TRANSFORMERS_OFFLINE':'1','PYTHONDONTWRITEBYTECODE':'1','BACKEND_API_URL':'http://127.0.0.1:3000/api','PYTHONPATH':str(folder)}
 result=subprocess.run([str(PYTHON),'-c',CODE],cwd=folder,env=env,text=True,capture_output=True,timeout=120)
 if result.returncode: return {'error':'PROCESS_FAILED','exitCode':result.returncode,'lastLines':result.stderr.splitlines()[-3:]}
 return json.loads(next(line.split('=',1)[1] for line in result.stdout.splitlines() if line.startswith('MEASUREMENT=')))
def main():
 with tempfile.TemporaryDirectory(prefix='fixgo-object-before-') as tmp:
  root=pathlib.Path(tmp)
  paths=subprocess.check_output(['git','ls-tree','-r','--name-only','HEAD','ai-service'],cwd=ROOT,text=True).splitlines()
  for path in paths:
   if path.endswith('.py') and ('/recommendation/' in path or pathlib.Path(path).parent==pathlib.Path('ai-service')):
    dest=root/pathlib.Path(path).relative_to('ai-service');dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(subprocess.check_output(['git','show','HEAD:'+path],cwd=ROOT))
  (root/'weights').symlink_to(ROOT/'ai-service/weights',target_is_directory=True)
  before=run(root)
 after=run(ROOT/'ai-service')
 out={'protocol':'one isolated cold process per revision, CPU threads2, shared model cache, before includes historical FaceID/COCO; after retains FaceID and removes unused COCO loader; not production capacity','beforeSource':'git HEAD (main/clip/recommendation were clean at task start)','before':before,'after':after}
 (ROOT/'docs/ai-object-recognition/evidence/runtime-memory.json').write_text(json.dumps(out,indent=2));print(json.dumps(out))
if __name__=='__main__':main()
