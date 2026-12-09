"""Optional trained-10 verification experiment. Runs YOLO after CLIP, never as serving fallback."""
from common import *
import sys,os,time,resource
os.environ['YOLO_AUTOINSTALL']='false'
sys.path.append(str(PRIOR))
import numpy as np
from compare_clip import predictions
from evaluate import choose,summarize

def scope():
 mapping=read(BASE/'v2-final-evaluation/catalog-mapping-audit.json')['yoloCoverage']['classToTargetServices']
 ont=read(OUT/'visual-ontology.json');by_slug={t['slug']:t['targetId'] for t in ont['targets']}
 return {m['className']:by_slug[m['targetSlug']] for m in mapping}

def detect(rows):
 from ultralytics import YOLO
 import torch
 torch.set_num_threads(2)
 path=ROOT/'.detector-data/models/fixgo-mc10-v2-experimental/best.pt'
 yolo=YOLO(str(path));mapping=scope();out=[];lat=[]
 assert set(yolo.names.values())==set(mapping)
 for r in rows:
  started=time.perf_counter();p=yolo.predict(str(ROOT/r['path']),device='cpu',imgsz=640,conf=.35,verbose=False)[0]
  lat.append((time.perf_counter()-started)*1000)
  out.append(sorted({mapping[yolo.names[int(c)]] for c in p.boxes.cls.tolist()}))
 return out,lat,sha(path)

def prepare_rows(stage):
 manifest=read(OUT/'evidence/library-manifest.json');allowed=set(scope().values())
 relevant=[r for r in manifest['records'] if r['role']==stage and (r['negative'] or r['targetId'] in allowed)]
 features={};latency={}
 paths=[DATA/'calibration-features.npz'] if stage=='calibration' else list((DATA/'test-features').glob('*.npz'))
 for path in paths:
  v=np.load(path,allow_pickle=False)
  for i,id in enumerate(v['ids'].tolist()):features[id]=v['features'][i];latency[id]=float(v['latency'][i])
 relevant=[r for r in relevant if r['id'] in features]
 prompt=read(OUT/'evidence/prompt-manifest.json');v=np.load(ROOT/prompt['vectorsPath'],allow_pickle=False)
 ids=[t for t in prompt['targetIds'] if t in allowed];columns=[prompt['targetIds'].index(t) for t in ids]
 f=np.stack([features[r['id']] for r in relevant]);sub=f@v['subtypes'].T
 score=np.stack([sub[:,v['subcolumns']==i].max(1) for i in columns],axis=1)
 negative=(f@v['negative'].T).max(1)>=score.max(1)
 return relevant,ids,score,negative,[latency[r['id']] for r in relevant]

def calibrate():
 if (OUT/'evidence/test-disclosure.json').exists():raise RuntimeError('NO_NEW_SELECTION_AFTER_GLOBAL_TEST')
 rows,ids,score,neg,cliplat=prepare_rows('calibration')
 if not any(not r['negative'] for r in rows):
  save(OUT/'evidence/yolo-selection.json',{'status':'SKIPPED_NO_NEW_TRAINED_CONTROL_CALIBRATION'});return
 detected,lat,weights=detect(rows)
 top=score.argmax(1);verified=np.array([ids[int(c)] in detected[i] for i,c in enumerate(top)])
 base_policy,_=choose(score,neg,rows,ids);policy,_=choose(score,neg|~verified,rows,ids)
 base=predictions(score,neg,rows,ids,base_policy,cliplat,0)
 pred=predictions(score,neg|~verified,rows,ids,policy,cliplat,0)
 for r,ms in zip(pred,lat):r['candidates']=r['candidates'][:1];r['latencyMs']+=ms
 bm=summarize(base,set(ids));fm=summarize(pred,set(ids))
 utility=lambda p:sum(r['autoSelectedTargetId']==r['expectedTargetId'] for r in p if not r['negative'])-2*sum(bool(r['autoSelectedTargetId']) and r['autoSelectedTargetId']!=r['expectedTargetId'] for r in p)
 retained=utility(pred)>utility(base) and (fm['positiveCoverage'] or 0)>=.3
 save(OUT/'evidence/yolo-calibration.json',{'scope':'trained-10 + global OOD only','baseline':bm,'yoloVerified':fm,'detections':dict(zip([r['id'] for r in rows],detected))})
 lock={'status':'RETAINED_FOR_SEPARATE_TEST' if retained else 'NOT_RETAINED_NO_CALIBRATION_BENEFIT',
  'lockedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'testInferencePerformedAtLock':False,
  'policy':policy,'closedClipPolicy':base_policy,'targetIds':ids,'weightsSha256':weights,'confidence':.35,'imgsz':640,
  'codeSha256':sha(OUT/'evaluate_yolo.py'),'parentLockSha256':sha(OUT/'evidence/selection-lock.json'),
  'rule':'CLIP top1 must pass own gate and agree with a YOLO detection; emit one verified candidate; no fallback',
  'retentionRule':'strict calibration utility improvement and coverage >= .30; not a production gate'}
 save(OUT/'evidence/yolo-selection.json',lock);checkpoint('YOLO_OPTIONAL_CALIBRATION',{'status':lock['status'],'calibrationRows':len(rows),'testRunPermitted':retained})

def test():
 lock=read(OUT/'evidence/yolo-selection.json')
 if lock['status']!='RETAINED_FOR_SEPARATE_TEST':print(lock['status']);return
 assert lock['codeSha256']==sha(OUT/'evaluate_yolo.py')
 assert lock['parentLockSha256']==sha(OUT/'evidence/selection-lock.json')
 out=OUT/'evidence/yolo-test.json'
 if out.exists():raise RuntimeError('YOLO_TEST_ALREADY_DISCLOSED')
 rows,ids,score,neg,cliplat=prepare_rows('test');detected,lat,weights=detect(rows);assert weights==lock['weightsSha256']
 verified=np.array([ids[int(c)] in detected[i] for i,c in enumerate(score.argmax(1))])
 base=predictions(score,neg,rows,ids,lock['closedClipPolicy'],cliplat,0)
 pred=predictions(score,neg|~verified,rows,ids,lock['policy'],cliplat,0)
 for r,ms in zip(pred,lat):r['candidates']=r['candidates'][:1];r['latencyMs']+=ms
 save(out,{'scope':'separate trained10 full-image identity verification, not box AP or full66 fallback',
  'selectionSha256':sha(OUT/'evidence/yolo-selection.json'),'baseline':summarize(base,set(ids)),
  'verified':summarize(pred,set(ids)),'predictions':pred,'peakRssKiB':resource.getrusage(resource.RUSAGE_SELF).ru_maxrss})
 checkpoint('YOLO_OPTIONAL_TEST_COMPLETE',{'queries':len(rows),'testTuning':False})

if __name__=='__main__':
 import argparse
 p=argparse.ArgumentParser();p.add_argument('stage',choices=['calibrate','test']);args=p.parse_args()
 {'calibrate':calibrate,'test':test}[args.stage]()
