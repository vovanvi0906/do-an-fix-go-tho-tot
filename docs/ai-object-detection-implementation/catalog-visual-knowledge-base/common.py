"""Local research paths and atomic checkpoints. No serving imports."""
import json,hashlib,datetime,os,shutil
from pathlib import Path
OUT=Path(__file__).resolve().parent
ROOT=OUT.parents[2]
OLD=ROOT/'docs/ai-object-detection-implementation/catalog-expansion'
DATA=ROOT/'.detector-data/catalog-visual-knowledge-base'
def read(p):return json.loads(Path(p).read_text())
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def save(p,d):
 p=Path(p);p.parent.mkdir(parents=True,exist_ok=True)
 temp=p.with_name(p.name+'.tmp');temp.write_text(json.dumps(d,ensure_ascii=False,indent=2));os.replace(temp,p)
def checkpoint(phase,detail):
 p=OUT/'checkpoint.json';d=read(p)
 d['phase']=phase;d['updatedAt']=datetime.datetime.now(datetime.timezone.utc).isoformat()
 d['batches'].append({'phase':phase,'at':d['updatedAt'],'detail':detail,'diskFreeGiB':shutil.disk_usage(ROOT).free/2**30})
 save(p,d)
def reserve(budget=0):
 if shutil.disk_usage(ROOT).free-budget<6.1*2**30:raise RuntimeError('DISK_RESERVE_6_GIB')
