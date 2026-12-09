"""Bounded research run helpers. Only this run's artifacts are mutable."""
import json,hashlib,datetime,os,shutil
from pathlib import Path
OUT=Path(__file__).resolve().parent
ROOT=OUT.parents[2]
BASE=ROOT/'docs/ai-object-detection-implementation'
PRIOR=BASE/'catalog-visual-knowledge-base'
DATA=ROOT/'.detector-data/full-catalog-validation'
def read(p):return json.loads(Path(p).read_text())
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def save(p,d):
 p=Path(p);p.parent.mkdir(parents=True,exist_ok=True);tmp=p.with_name(p.name+'.tmp')
 tmp.write_text(json.dumps(d,ensure_ascii=False,indent=2));os.replace(tmp,p)
def checkpoint(phase,detail):
 p=OUT/'checkpoint.json';s=read(p);s['phase']=phase;s['updatedAt']=datetime.datetime.now(datetime.timezone.utc).isoformat()
 s['batches'].append({'phase':phase,'at':s['updatedAt'],'detail':detail,'diskFreeGiB':shutil.disk_usage(ROOT).free/2**30});save(p,s)
def reserve(expected=0):
 if shutil.disk_usage(ROOT).free-expected<6.15*2**30:raise RuntimeError('DISK_RESERVE_STOP_NO_ORIGINAL_ARTIFACT_DELETION')
