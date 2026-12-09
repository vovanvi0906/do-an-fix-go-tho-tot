"""Isolated CPU PoC; uses snapshot/catalog and local weights only. Never imports main."""
import os
os.environ['HF_HUB_OFFLINE']='1'
os.environ['TRANSFORMERS_OFFLINE']='1'
os.environ['YOLO_AUTOINSTALL']='false'
import sys, json, time, hashlib, resource, statistics, argparse, shutil
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
OUT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT/'ai-service'))
import torch
from PIL import Image
from prepare_poc import save, sha, MAPPING

def summarize(rows):
 pos=[r for r in rows if not r['negative']];neg=[r for r in rows if r['negative']]
 def rate(n,d):return n/d if d else None
 lat=sorted(r['latencyMs'] for r in rows)
 return {'positiveImages':len(pos),'oodImages':len(neg),
  'rawTop1':rate(sum(r['raw'][:1]==[r['expected']] for r in pos),len(pos)),
  'rawTop3':rate(sum(r['expected'] in r['raw'][:3] for r in pos),len(pos)),
  'top1':rate(sum(r['accepted'][:1]==[r['expected']] for r in pos),len(pos)),
  'top3':rate(sum(r['expected'] in r['accepted'][:3] for r in pos),len(pos)),
  'unknownRejection':rate(sum(not r['accepted'] for r in neg),len(neg)),
  'falseSuggestionImageRate':rate(sum(any(s!=r['expected'] for s in r['accepted']) for r in rows),len(rows)),
  'positiveCoverage':rate(sum(bool(r['accepted']) for r in pos),len(pos)),
  'mappingCorrectness':rate(sum(r['mappingValid'] for r in rows if r['accepted']),sum(bool(r['accepted']) for r in rows)),
  'latencyMeanMs':statistics.mean(lat) if lat else None,
  'latencyP95Ms':lat[max(0,__import__('math').ceil(.95*len(lat))-1)] if lat else None}

def gate(scores,threshold,margin,negative=-2):
 order=scores.argsort(descending=True).tolist();best=float(scores[order[0]])
 accepted=best>=threshold and best-float(scores[order[1]])>=margin and best>negative
 return order,([i for i in order[:3] if float(scores[i])>=threshold] if accepted else [])

def select_policies(measure):
 assert all(r['role']=='calibration' for r in measure)
 policies={}
 for method in sorted({r['method'] for r in measure}):
  calibration=[r for r in measure if r['method']==method]
  if method.startswith('CLIP'):
   threshold,margin=.20,(0 if method.endswith('_candidates') else .01)
  else:
   options=[]
   for th in [.3,.4,.5,.6,.7,.8,.9]:
    for mg in [0,.02,.05,.1]:
     trials=[(r,gate(torch.tensor(r['scores']),th,mg,r['negativeSimilarity'])[1]) for r in calibration]
     fp=sum(bool(a) for r,a in trials if r['negative'])
     hit=sum(bool(a) and r['universe'][a[0]]==r['expected'] for r,a in trials if not r['negative'])
     wrong=sum(bool(a) and r['universe'][a[0]]!=r['expected'] for r,a in trials)
     options.append(((fp,wrong,-hit,-th,-mg),th,mg))
   _,threshold,margin=min(options)
  policies[method]={'threshold':threshold,'margin':margin,'selectionSplit':'calibration',
   'selectionObjective':'min OOD FP, then wrong top1, then maximize correct top1; conservative tie break' if not method.startswith('CLIP') else 'existing .20 cosine; candidates no margin, selection .01 margin'}
 return policies

def main(mode):
 torch.set_num_threads(2)
 manifest=json.loads((OUT/'evidence/poc-manifest.json').read_text())
 records=manifest['records']
 assert (OUT/'evidence/dataset-lock.json').exists(),'REVIEW_AND_LOCK_DATA_FIRST'
 lock=json.loads((OUT/'evidence/dataset-lock.json').read_text())
 assert lock['manifestSha256']==sha(OUT/'evidence/poc-manifest.json')
 refs=[r for r in records if r['role']=='reference']
 queries=sorted([r for r in records if r['role']!='reference'],key=lambda r:r['role']!='calibration')
 catalog=json.loads((OUT/'evidence/catalog-readonly.json').read_text())['payload']
 from recommendation.object_prompts import NON_VISUAL, prompts_for, NEGATIVE_PROMPTS
 cats={c['id']:c['slug'] for c in catalog['categories']}
 targets=[dict(t,category=cats[t['categoryId']]) for t in catalog['targets'] if t['slug'] not in NON_VISUAL]
 allslugs=[t['slug'] for t in targets]
 slugs=list(dict.fromkeys(r['targetSlug'] for r in refs))
 valid={s['targetId'] for s in catalog['services']}
 valid_slugs={t['slug'] for t in targets if t['id'] in valid}
 output={};startup=time.perf_counter()
 if mode=='clip':
  import clip_classifier as clip
  from transformers import CLIPModel,CLIPProcessor
  clip._model=CLIPModel.from_pretrained(clip.MODEL_NAME,local_files_only=True).cpu().eval()
  clip._processor=CLIPProcessor.from_pretrained(clip.MODEL_NAME,local_files_only=True)
  text=torch.cat([clip._embed_prompts(prompts_for(t['slug'],t)) for t in targets])
  negatives=torch.cat([clip._embed_prompts([p]) for p in NEGATIVE_PROMPTS])
  nouns=[next(k.lower() for k,v in MAPPING.items() if v==s) for s in slugs]
  # YOLO-World's original CLIP B/32 noun encoding, without downloading a second CLIP.
  with torch.inference_mode():
   inp=clip._processor(text=nouns,return_tensors='pt',padding=True,truncation=True)
   feats=clip._model.get_text_features(**inp)
   if hasattr(feats,'pooler_output'):feats=feats.pooler_output
   world_text=torch.nn.functional.normalize(feats,dim=-1).reshape(1,len(nouns),-1)
  torch.save({'features':world_text,'slugs':slugs,'nouns':nouns},OUT/'evidence/world-text.pt')
  ref_feats=[]
  for r in refs:
   with Image.open(ROOT/r['path']) as im:ref_feats.append(clip._encode_image(im.crop(r['boxXYXY'])))
  ref_feats=torch.cat(ref_feats)
  # Existing classifier is category-only; expose this limitation instead of inventing target labels.
  from ultralytics import YOLO
  classifier=YOLO(str(ROOT/'ai-service/weights/yolov8n-cls-fixgo.pt'))
  category_rows=[];measure=[];policies=None
  for r in queries:
   if r['role']=='evaluation' and policies is None:
    policies=select_policies(measure)
    save(OUT/'evidence/selection-lock.json',{'manifestSha256':sha(OUT/'evidence/poc-manifest.json'),
     'lockedAt':__import__('datetime').datetime.now(__import__('datetime').timezone.utc).isoformat(),
     'evaluationInferencePerformedAtLock':False,'policies':policies})
   with Image.open(ROOT/r['path']) as original:
    im=original.convert('RGB').crop(r['boxXYXY'])
    start=time.perf_counter();f=clip._encode_image(im);enc_ms=(time.perf_counter()-start)*1000
    t=time.perf_counter();ts=(f@text.T)[0];neg=float((f@negatives.T).max());text_ms=(time.perf_counter()-t)*1000
    t=time.perf_counter();sim=(f@ref_feats.T)[0]
    rs=torch.tensor([max(float(sim[i]) for i,rr in enumerate(refs) if rr['targetSlug']==s) for s in slugs]);ret_ms=(time.perf_counter()-t)*1000
    ten=ts[[allslugs.index(s) for s in slugs]]
    for name,scores,universe,ms,ng in [('CLIP_full66_candidates',ts,allslugs,text_ms,neg),('CLIP_full66_selected',ts,allslugs,text_ms,neg),('CLIP_shared_reference_universe',ten,slugs,text_ms,neg),
      ('Visual_retrieval',rs,slugs,ret_ms,-2),('Hybrid',.5*ten+.5*rs,slugs,text_ms+ret_ms,-2)]:
     measure.append({'id':r['id'],'role':r['role'],'negative':r['negative'],'expected':r['targetSlug'],
       'method':name,'scores':scores.tolist(),'universe':universe,'negativeSimilarity':ng,'latencyMs':enc_ms+ms})
    # Full frames are target-presence telemetry, not exhaustive annotation/false-suggestion evidence.
    ffull=clip._encode_image(original);fs=(ffull@text.T)[0];order=fs.argsort(descending=True).tolist()
    output.setdefault('fullFrameTargetPresence',[]).append({'id':r['id'],'role':r['role'],'expected':r['targetSlug'],
      'rawTop3':[allslugs[i] for i in order[:3]],'negative':r['negative']})
    start=time.perf_counter();pred=classifier.predict(im,device='cpu',verbose=False)[0]
    category_rows.append({'id':r['id'],'role':r['role'],'negative':r['negative'],
     'expectedCategory':cats[next(t['categoryId'] for t in targets if t['slug']==r['targetSlug'])].replace('-','_') if not r['negative'] else 'other_unclear',
     'predictedCategory':pred.names[int(pred.probs.top1)],'latencyMs':(time.perf_counter()-start)*1000})
  save(OUT/'evidence/clip-scores.json',measure)
  for method,policy in policies.items():
   rows=[]
   for r in measure:
    if r['method']!=method:continue
    order,accepted=gate(torch.tensor(r['scores']),policy['threshold'],policy['margin'],r['negativeSimilarity'])
    if method.endswith('_selected'):accepted=accepted[:1]
    rows.append({k:r[k] for k in ['id','role','negative','expected','latencyMs']}|{'raw':[r['universe'][i] for i in order[:3]],
      'accepted':[r['universe'][i] for i in accepted], 'mappingValid':all(r['universe'][i] in valid_slugs for i in accepted)})
   output[method]={'policy':policy,'evaluation':summarize([r for r in rows if r['role']=='evaluation']),
    'sharedUniverseEvaluation':summarize([r for r in rows if r['role']=='evaluation' and (r['negative'] or r['expected'] in slugs)]),
    'perTarget':{s:summarize([r for r in rows if r['role']=='evaluation' and r['expected']==s]) for s in slugs},'records':rows}
  output['classificationCategoryOnly']={'names':classifier.names,'targetMetrics':None,'reason':'6 category classes; no target head',
    'evaluation':{'accuracy':statistics.mean(r['expectedCategory']==r['predictedCategory'] for r in category_rows if r['role']=='evaluation'),
    'latencyMeanMs':statistics.mean(r['latencyMs'] for r in category_rows if r['role']=='evaluation')},'records':category_rows}
 else:
  assert (OUT/'evidence/clip-results.json').exists(),'EXISTING_MODEL_FIRST'
  from ultralytics import YOLOWorld
  path=ROOT/'.detector-data/catalog-expansion/yolov8s-worldv2.pt'
  world=YOLOWorld(str(path))
  d=torch.load(OUT/'evidence/world-text.pt',weights_only=True)
  world.model.txt_feats=d['features'];world.model.model[-1].nc=len(d['slugs']);world.model.names=dict(enumerate(d['nouns']))
  # Official documented inference example conf=.25; fixed before any evaluation.
  rows=[]
  for r in queries:
   with Image.open(ROOT/r['path']) as im:im=im.convert('RGB').crop(r['boxXYXY'])
   start=time.perf_counter();pred=world.predict(im,device='cpu',imgsz=640,conf=.25,verbose=False)[0]
   ms=(time.perf_counter()-start)*1000;sc={}
   for cid,confidence in zip(pred.boxes.cls.tolist(),pred.boxes.conf.tolist()):
    s=d['slugs'][int(cid)];sc[s]=max(sc.get(s,0),confidence)
   accepted=sorted(sc,key=lambda s:-sc[s])[:3]
   rows.append({'id':r['id'],'role':r['role'],'negative':r['negative'],'expected':r['targetSlug'],
    'raw':accepted,'accepted':accepted,'mappingValid':all(s in valid_slugs for s in accepted),'latencyMs':ms})
  output['YOLOWorld']={'evaluation':summarize([r for r in rows if r['role']=='evaluation']),
   'sharedUniverseEvaluation':summarize([r for r in rows if r['role']=='evaluation' and (r['negative'] or r['expected'] in slugs)]),
   'perTarget':{s:summarize([r for r in rows if r['role']=='evaluation' and r['expected']==s]) for s in slugs},'records':rows,
   'modelSha256':sha(path),'policy':{'conf':.25,'imgsz':640,'selection':'fixed before inference; no evaluation tuning'},
   'textEncoder':'cached HF OpenAI CLIP B/32 raw nouns normalized, supplied as txt_feats; official clip package not installed'}
 output['runtime']={'maxRssKiB':resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,
  'referenceUniverseSlugs':slugs,'allCatalogVisualTargetCount':len(allslugs),
  'wallSeconds':time.perf_counter()-startup,'torchThreads':2,'device':'cpu','diskFreeGiB':shutil.disk_usage(ROOT).free/2**30,
  'modelLoadIncludedInLatency':False,'firstInferenceIncluded':True,'manifestSha256':sha(OUT/'evidence/poc-manifest.json')}
 save(OUT/f'evidence/{mode}-results.json',output)
 print(json.dumps({k:v.get('evaluation') for k,v in output.items() if isinstance(v,dict)},indent=2))

if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('mode',choices=['clip','world']);main(parser.parse_args().mode)
