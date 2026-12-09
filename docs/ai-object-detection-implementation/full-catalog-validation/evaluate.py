"""Reusable CLIP/index, calibration-only configuration, resumable immutable test batches."""
import os
os.environ['HF_HUB_OFFLINE']='1';os.environ['TRANSFORMERS_OFFLINE']='1';os.environ['YOLO_AUTOINSTALL']='false'
from common import *
import sys,time,resource,re,gc,math
import numpy as np
sys.path.append(str(PRIOR))
import encoder
from reference_index import ReferenceIndex
from compare_clip import predictions,metrics,rank_metrics
sys.path.insert(0,str(ROOT/'ai-service'))
from recommendation.object_prompts import NEGATIVE_PROMPTS

def norm(v):return v/max(float(np.linalg.norm(v)),1e-12)
def embed_mean(prompts):return norm(encoder.text_embedding(prompts).mean(0))

def build():
 manifest=read(OUT/'evidence/library-manifest.json');lock=read(OUT/'evidence/data-lock.json')
 assert sha(OUT/'evidence/library-manifest.json')==lock['manifestSha256']
 ontology=read(OUT/'visual-ontology.json');targets=[t for t in ontology['targets'] if t['recognitionStrategy']!='manual_only']
 ids=[t['targetId'] for t in targets]
 prior_index=read(PRIOR/'evidence/index-current.json');prior_meta=read(ROOT/prior_index['directory']/'metadata.json')
 prior_vectors=np.load(ROOT/prior_index['directory']/'vectors.npy',allow_pickle=False)
 reuse={r['id']:prior_vectors[i] for i,r in enumerate(prior_meta['references'])}
 vectors=[];refs=[];hits=0;miss=0
 for r in manifest['records']:
  if r['role']!='reference':continue
  if r.get('reusePriorReferenceId') in reuse:v=reuse[r['reusePriorReferenceId']];hits+=1
  else:
   v,hit,_=encoder.cached_reference(r,encoder.identity());hits+=hit;miss+=not hit
  vectors.append(v);refs.append({k:r[k] for k in ['id','targetId','targetSlug','subtypeId','sha256','cropPixelSha256','source','license','author','landingURL','path','boxXYXY']})
 payload={'scope':'RESEARCH_ONLY','references':refs,'encoder':encoder.identity(),
  'catalogVersion':ontology['catalogVersion'],'ontologySha256':sha(OUT/'visual-ontology.json')}
 version=hashlib.sha256(json.dumps(payload,sort_keys=True,ensure_ascii=False).encode()).hexdigest()
 folder=DATA/'indexes'/version;folder.mkdir(parents=True,exist_ok=True)
 if not (folder/'vectors.npy').exists():np.save(folder/'vectors.npy',np.stack(vectors),allow_pickle=False)
 save(folder/'metadata.json',payload|{'version':version,'vectorsSha256':sha(folder/'vectors.npy')})
 result={'version':version,'directory':str(folder.relative_to(ROOT)),'references':len(refs),'targets':len(set(r['targetId'] for r in refs)),
  'reusedOrCacheHits':int(hits),'newEmbeddings':int(miss),'vectorsSha256':sha(folder/'vectors.npy'),'matrixBytes':int(np.stack(vectors).nbytes)}
 save(OUT/'evidence/index-current.json',result)
 # Prompt definitions are fixed before observing the new test.
 base=[];ensemble=[];subvectors=[];subcolumns=[]
 for i,t in enumerate(targets):
  sub=[re.sub(r'\s*\([^)]*\)','',s['nameEn']) for s in t['visualSubtypes']] or [t['conceptEn']]
  base.append(embed_mean(t['baselinePrompts']))
  name=embed_mean([f"a photo of a {t['conceptEn']}"])
  submean=embed_mean([f'a photo of a {s}' for s in sub]);ensemble.append(norm((name+submean)/2))
  for s in sub:
   subvectors.append(embed_mean([f'a photo of a {s}',f'a close-up photo of a {s}']));subcolumns.append(i)
 prompts=DATA/'prompts.npz'
 np.savez(prompts,baseline=np.stack(base),ensemble=np.stack(ensemble),subtypes=np.stack(subvectors),
  subcolumns=np.array(subcolumns),negative=encoder.text_embedding(NEGATIVE_PROMPTS))
 save(OUT/'evidence/prompt-manifest.json',{'targetIds':ids,'vectorsPath':str(prompts.relative_to(ROOT)),
  'vectorsSha256':sha(prompts),'baseline':'existing neutral identity prompts','ensemble':'previous fixed name+subtype formula',
  'subtype':'max per-target normalized photo/closeup subtype ensemble','newTestUsed':False})
 checkpoint('INDEX_AND_PROMPTS_BUILT',result)

def summarize(preds,valid):
 result=metrics(preds,valid)
 positive=[r for r in preds if not r['negative']];auto=[r for r in preds if r['autoSelectedTargetId']]
 result['acceptedTop3Precision']=sum(r['expectedTargetId'] in r['candidates'] for r in positive)/len(auto) if auto else None
 result['falseSuggestionCandidateRate']=sum(t!=r['expectedTargetId'] for r in preds for t in r['candidates'])/sum(len(r['candidates']) for r in preds) if any(r['candidates'] for r in preds) else None
 classes=set(r['expectedTargetId'] for r in positive)
 result['macroRawTop1']=float(np.mean([np.mean([r['rawCandidates'][:1]==[t] for r in positive if r['expectedTargetId']==t]) for t in classes])) if classes else None
 result['macroAcceptedTop1']=float(np.mean([np.mean([r['autoSelectedTargetId']==t for r in positive if r['expectedTargetId']==t]) for t in classes])) if classes else None
 result['microRawTop1']=result['rawTop1'];result['evaluatedTargets']=len(classes)
 return result

def setup():
 manifest=read(OUT/'evidence/library-manifest.json');descriptor=read(OUT/'evidence/index-current.json');prompt=read(OUT/'evidence/prompt-manifest.json')
 vectors=np.load(ROOT/prompt['vectorsPath'],allow_pickle=False)
 assert sha(ROOT/prompt['vectorsPath'])==prompt['vectorsSha256']
 ids=prompt['targetIds'];index=ReferenceIndex(ROOT/descriptor['directory'],ids)
 return manifest,descriptor,prompt,vectors,ids,index

def scores(features,v,index,scales=None,alpha=None,dmethod=None):
 values={};cost={};n=len(features)
 for name,key in [('A_baseline','baseline'),('B_prompt_ensemble','ensemble')]:
  start=time.perf_counter();values[name]=features@v[key].T;cost[name]=(time.perf_counter()-start)*1000/n
 start=time.perf_counter();sub=features@v['subtypes'].T
 values['C_subtype_prompt']=np.stack([sub[:,v['subcolumns']==i].max(1) for i in range(len(v['baseline']))],axis=1)
 cost['C_subtype_prompt']=(time.perf_counter()-start)*1000/n
 for method in ['nearest','prototype','topk','subtype']:
  name='D_'+method;start=time.perf_counter();values[name]=np.stack([index.scores(f,method) for f in features]);cost[name]=(time.perf_counter()-start)*1000/n
 control=values['B_prompt_ensemble'].copy()
 for i,t in enumerate(index.target_ids):
  if t not in index.groups:control[:,i]=-np.inf
 values['D_text_same_vocabulary']=control;cost['D_text_same_vocabulary']=cost['B_prompt_ensemble']
 if scales is not None:
  start=time.perf_counter();text=(values['B_prompt_ensemble']-scales['textMean'])/scales['textStd'];image=values['D_'+dmethod]
  zimage=np.where(np.isfinite(image),(image-scales['imageMean'])/scales['imageStd'],0)
  values['E_text_image']=alpha*text+(1-alpha)*zimage
  cost['E_text_image']=cost['B_prompt_ensemble']+cost['D_'+dmethod]+(time.perf_counter()-start)*1000/n
 values['A_calibrated']=values['A_baseline'];cost['A_calibrated']=cost['A_baseline']
 negative=(features@v['negative'].T).max(1)
 rejected={name:(negative>=values['B_prompt_ensemble'].max(1) if name in ['E_text_image','D_text_same_vocabulary'] else negative>=s.max(1) if name.startswith(('A_','B_','C_')) else np.zeros(n,dtype=bool)) for name,s in values.items()}
 return values,cost,rejected

def choose(score,negative,rows,ids,fusion=False):
 protocol=read(OUT/'protocol.json');ops=protocol['operatingPoints'];options=[];points=[]
 for th in ops['fusionThreshold' if fusion else 'cosineThreshold']:
  for margin in ops['fusionMargin' if fusion else 'cosineMargin']:
   pol={'threshold':th,'margin':margin};p=predictions(score,negative,rows,ids,pol,[0]*len(rows),0);m=summarize(p,set(ids))
   cov=m['positiveCoverage'] or 0;prec=m['autoSelectionPrecision'] or 0;fpr=m['oodFpr'] or 0
   correct=sum(r['autoSelectedTargetId']==r['expectedTargetId'] for r in p if not r['negative'])
   wrong=sum(bool(r['autoSelectedTargetId']) and r['autoSelectedTargetId']!=r['expectedTargetId'] for r in p)
   feasible=cov>=.5 and prec>=.9 and fpr<=.1
   options.append(((feasible,cov>=.5,correct-2*wrong,-fpr,prec,cov,th,margin),pol,m))
   points.append({'threshold':th,'margin':margin,'coverage':cov,'precision':prec,'oodFpr':fpr,'correctTop1':correct})
 _,pol,m=max(options,key=lambda x:x[0]);return pol|{'calibrationMetrics':m},points

def encode(rows):
 features=[];lat=[]
 for i,r in enumerate(rows):
  f,ms=encoder.image_embedding(r);features.append(f);lat.append(ms)
  if (i+1)%50==0:print('Encoded',i+1,flush=True)
 return np.stack(features),lat

def calibrate():
 if (OUT/'evidence/test-disclosure.json').exists():raise RuntimeError('TEST_DISCLOSED_NO_RECALIBRATION')
 manifest,descriptor,prompt,v,ids,index=setup();rows=[r for r in manifest['records'] if r['role']=='calibration']
 if not any(not r['negative'] for r in rows) or not any(r['negative'] for r in rows):raise RuntimeError('INSUFFICIENT_CALIBRATION_POSITIVES_OR_OOD')
 f,lat=encode(rows)
 np.savez(DATA/'calibration-features.npz',features=f,latency=np.array(lat),ids=np.array([r['id'] for r in rows]))
 values,cost,reject=scores(f,v,index)
 ranks={name:rank_metrics(s,rows,ids) for name,s in values.items()}
 dmethod=max(['nearest','prototype','topk','subtype'],key=lambda m:(ranks['D_'+m]['macroRawTop1'],ranks['D_'+m]['rawTop3'],m))
 finite=values['D_'+dmethod][np.isfinite(values['D_'+dmethod])]
 scales={'textMean':float(values['B_prompt_ensemble'].mean()),'textStd':max(float(values['B_prompt_ensemble'].std()),1e-6),
  'imageMean':float(finite.mean()),'imageStd':max(float(finite.std()),1e-6),'fitSplit':'new_calibration_only','missingReferenceZ':0}
 alpha_results={}
 for a in read(OUT/'protocol.json')['operatingPoints']['fusionAlpha']:
  sc,_,_=scores(f,v,index,scales,a,dmethod);alpha_results[str(a)]=rank_metrics(sc['E_text_image'],rows,ids)
 alpha=max(read(OUT/'protocol.json')['operatingPoints']['fusionAlpha'],key=lambda a:(alpha_results[str(a)]['macroRawTop1'],alpha_results[str(a)]['rawTop3'],a))
 values,cost,reject=scores(f,v,index,scales,alpha,dmethod)
 policies={};calibration={}
 for name,s in values.items():
  if name=='A_baseline':policy={'threshold':.20,'margin':.01,'source':'fixed existing baseline'};points=[]
  else:policy,points=choose(s,reject[name],rows,ids,name=='E_text_image')
  policies[name]=policy
  p=predictions(s,reject[name],rows,ids,policy,lat,cost[name]);calibration[name]={'metrics':summarize(p,set(ids)),'operatingPoints':points}
 # Scene mode is separately calibrated within the declared 12-context task.
 ontology=read(OUT/'visual-ontology.json');scene_ids={t['targetId'] for t in ontology['targets'] if t['recognitionKind']=='CONTEXT'}
 si=[i for i,t in enumerate(ids) if t in scene_ids];scene_rows=[(i,r) for i,r in enumerate(rows) if r['negative'] or r['targetId'] in scene_ids]
 scene_policy=None
 if any(not r['negative'] for _,r in scene_rows):
  sscore=values['C_subtype_prompt'][[i for i,_ in scene_rows]][:,si]
  sn=np.array([reject['C_subtype_prompt'][i] for i,_ in scene_rows]);sids=[ids[i] for i in si]
  scene_policy,points=choose(sscore,sn,[r for _,r in scene_rows],sids)
  calibration['S_scene']={'policy':scene_policy,'operatingPoints':points,'scope':'12-context task only; scope confirmation mandatory'}
 # Choose the offline research candidate on calibration only; test results cannot select it.
 def candidate_key(name):
  m=calibration[name]['metrics'];cov=m['positiveCoverage'] or 0;prec=m['autoSelectionPrecision'] or 0;fpr=m['oodFpr'] or 0
  correct=(m['top1'] or 0)*m['positiveImages'];wrong=m['autoSelectedImages']-correct
  return (cov>=.5 and prec>=.9 and fpr<=.1,cov>=.5,correct-2*wrong,-fpr,prec,name=='B_prompt_ensemble',name=='C_subtype_prompt')
 selected=max(['A_calibrated','B_prompt_ensemble','C_subtype_prompt','E_text_image'],key=candidate_key)
 lock={'selectedResearchCandidate':selected,'selectionBasis':'calibration-only coverage/precision/OOD feasibility then correct-2*wrong utility; simpler text at exact tie',
  'scope':'RESEARCH_ONLY','lockedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),
  'testInferencePerformedAtLock':False,'protocolSha256':sha(OUT/'protocol.json'),'manifestSha256':sha(OUT/'evidence/library-manifest.json'),
  'ontologySha256':sha(OUT/'visual-ontology.json'),'indexVersion':descriptor['version'],'promptSha256':prompt['vectorsSha256'],
  'policies':policies,'selectedReferenceAggregation':dmethod,'fusionScales':scales,'fusionAlpha':alpha,'fusionCalibration':alpha_results,
  'scenePolicy':scene_policy,'sceneTargetIds':[ids[i] for i in si],
  'criticalFiles':{str(p.relative_to(ROOT)):sha(p) for p in [OUT/'evaluate.py',OUT/'common.py',PRIOR/'encoder.py',PRIOR/'reference_index.py',PRIOR/'compare_clip.py']},
  'yoloVerification':{'status':'NOT_ACTIVATED','reason':'Will only be considered in separate trained-10 experiment; no blind fallback or automatic concurrent serving model'}}
 save(OUT/'evidence/calibration-results.json',calibration);save(OUT/'evidence/selection-lock.json',lock)
 checkpoint('GLOBAL_CALIBRATION_LOCKED',{'calibrationRows':len(rows),'aggregation':dmethod,'fusionAlpha':alpha,'lockSha256':sha(OUT/'evidence/selection-lock.json')})
 print('Calibration locked',dmethod,alpha,flush=True)

def test():
 manifest,descriptor,prompt,v,ids,index=setup();lock=read(OUT/'evidence/selection-lock.json')
 assert sha(OUT/'protocol.json')==lock['protocolSha256'] and sha(OUT/'evidence/library-manifest.json')==lock['manifestSha256']
 for p,digest in lock['criticalFiles'].items():assert sha(ROOT/p)==digest,('FROZEN_CODE_CHANGED',p)
 marker=OUT/'evidence/test-disclosure.json'
 if marker.exists():assert read(marker)['selectionLockSha256']==sha(OUT/'evidence/selection-lock.json')
 else:save(marker,{'startedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'selectionLockSha256':sha(OUT/'evidence/selection-lock.json'),'completedBatches':[]})
 rows=[r for r in manifest['records'] if r['role']=='test'];all_predictions={};all_scenes=[];runtime=[]
 for batch in list(dict.fromkeys(r['batchId'] for r in rows)):
  subset=[r for r in rows if r['batchId']==batch];path=OUT/'evidence/test-batches'/f'{batch}.json'
  if path.exists():data=read(path);assert data['selectionLockSha256']==sha(OUT/'evidence/selection-lock.json')
  else:
   f,lat=encode(subset)
   (DATA/'test-features').mkdir(parents=True,exist_ok=True)
   np.savez(DATA/'test-features'/f'{batch}.npz',features=f,latency=np.array(lat),ids=np.array([r['id'] for r in subset]))
   values,cost,reject=scores(f,v,index,lock['fusionScales'],lock['fusionAlpha'],lock['selectedReferenceAggregation'])
   pred={name:predictions(s,reject[name],subset,ids,lock['policies'][name],lat,cost[name]) for name,s in values.items()}
   scenes=[]
   if lock['scenePolicy']:
    keep=[i for i,r in enumerate(subset) if r['negative'] or r['targetId'] in lock['sceneTargetIds']]
    if keep:
     cols=[ids.index(t) for t in lock['sceneTargetIds']]
     scenes=predictions(values['C_subtype_prompt'][keep][:,cols],reject['C_subtype_prompt'][keep],[subset[i] for i in keep],lock['sceneTargetIds'],lock['scenePolicy'],[lat[i] for i in keep],cost['C_subtype_prompt'])
   data={'batch':batch,'selectionLockSha256':sha(OUT/'evidence/selection-lock.json'),'rows':len(subset),'pipelines':pred,'scenePredictions':scenes,
    'runtime':{'peakRssKiB':resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,'encodeLatencyMeanMs':float(np.mean(lat))}}
   save(path,data);checkpoint('INDEPENDENT_TEST_BATCH_COMPLETE',{'batch':batch,'rows':len(subset),'fileSha256':sha(path),'tuningAfterTest':False})
   m=read(marker);m['completedBatches'].append(batch);save(marker,m)
  for name,p in data['pipelines'].items():all_predictions.setdefault(name,[]).extend(p)
  all_scenes.extend(data['scenePredictions']);runtime.append(data['runtime'])
  print('Test batch completed',batch,len(subset),flush=True)
 ontology=read(OUT/'visual-ontology.json');result={}
 for name,p in all_predictions.items():
  result[name]={'metrics':summarize(p,set(ids)),'predictions':p,
   'perTarget':{t['targetId']:summarize([r for r in p if r['expectedTargetId']==t['targetId']],set(ids)) for t in ontology['targets'] if any(r['expectedTargetId']==t['targetId'] for r in p)},
   'candidateTargetCount':len(index.groups) if name.startswith('D_') else 66}
 save(OUT/'evidence/final-results.json',{'scope':'RESEARCH_ONLY','selectionLockSha256':sha(OUT/'evidence/selection-lock.json'),
  'pipelines':result,'scene':{'metrics':summarize(all_scenes,set(lock['sceneTargetIds'])),'predictions':all_scenes,'scopeConfirmationRequired':True} if all_scenes else None,
  'runtime':runtime,'testRows':len(rows),'finalTestUsedForTuning':False})
 checkpoint('FROZEN_COMPARISON_COMPLETE',{'testRows':len(rows),'completedBatches':len(runtime),'newTargetsApproved':[]})

if __name__=='__main__':
 import argparse
 parser=argparse.ArgumentParser();parser.add_argument('stage',choices=['build','calibrate','test']);stage=parser.parse_args().stage
 {'build':build,'calibrate':calibrate,'test':test}[stage]()
