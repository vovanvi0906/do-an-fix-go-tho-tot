"""Calibration-first controlled comparison; test inference requires a frozen policy."""
import os
os.environ['HF_HUB_OFFLINE']='1';os.environ['TRANSFORMERS_OFFLINE']='1';os.environ['YOLO_AUTOINSTALL']='false'
from common import *
import numpy as np,time,resource,sys,re
import encoder
from reference_index import ReferenceIndex
sys.path.insert(0,str(ROOT/'ai-service'))
from recommendation.object_prompts import NEGATIVE_PROMPTS

def norm(v):return v/max(float(np.linalg.norm(v)),1e-12)
def mean_prompts(p):return norm(encoder.text_embedding(p).mean(0))

def prompt_vectors(targets):
 families={k:[] for k in ['baseline','english','vietnamese','attributes','subtype','context']}
 for t in targets:
  sub=[re.sub(r'\s*\([^)]*\)','',s['nameEn']) for s in t['visualSubtypes']] or [t['conceptEn']]
  prompts={
   'baseline':t['baselinePrompts'],'english':[f"a photo of a {t['conceptEn']}"],
   'vietnamese':[f"một bức ảnh {t['nameVi']}"],
   'attributes':[f"a photo of a {s}, with {', '.join(t['visualAttributes'][:3])}" for s in sub],
   'subtype':[f'a photo of a {s}' for s in sub],
   'context':[f'a {s} in a residential home' for s in sub]}
  for k,p in prompts.items():families[k].append(mean_prompts(p))
 families={k:np.stack(v) for k,v in families.items()}
 for name,parts in {'ensemble_name_subtype':['english','subtype'],
  'ensemble_visual':['english','subtype','attributes'],
  'ensemble_home':['english','subtype','attributes','context']}.items():
  families[name]=np.stack([norm(v) for v in np.mean([families[p] for p in parts],axis=0)])
 return families

def rank_metrics(scores,rows,target_ids):
 positive=[(i,r) for i,r in enumerate(rows) if not r['negative']]
 rank=np.argsort(-scores,axis=1)
 hits1=[target_ids[rank[i,0]]==r['targetId'] for i,r in positive]
 hits3=[r['targetId'] in [target_ids[c] for c in rank[i,:3] if np.isfinite(scores[i,c])] for i,r in positive]
 classes=set(r['targetId'] for _,r in positive)
 macro=np.mean([np.mean([target_ids[rank[i,0]]==r['targetId'] for i,r in positive if r['targetId']==t]) for t in classes]) if classes else None
 return {'rawTop1':float(np.mean(hits1)) if hits1 else None,'rawTop3':float(np.mean(hits3)) if hits3 else None,'macroRawTop1':float(macro) if macro is not None else None}

def predictions(scores,negative,rows,target_ids,policy,encode_ms,score_ms):
 result=[]
 for i,r in enumerate(rows):
  order=np.argsort(-scores[i]);finite=[int(j) for j in order if np.isfinite(scores[i,j])]
  raw=[target_ids[j] for j in finite[:3]];best=float(scores[i,finite[0]]) if finite else -1e10
  margin=best-float(scores[i,finite[1]]) if len(finite)>1 else 0
  accepted=bool(finite) and best>=policy['threshold'] and margin>=policy['margin'] and not negative[i]
  candidates=[target_ids[j] for j in finite[:3] if scores[i,j]>=policy['threshold']] if accepted else []
  result.append({'id':r['id'],'negative':r['negative'],'expectedTargetId':r['targetId'],
   'rawCandidates':raw,'candidates':candidates,'autoSelectedTargetId':candidates[0] if candidates else None,
   'bestScore':best,'margin':margin,'negativePromptRejected':bool(negative[i]),
   'latencyMs':float(encode_ms[i]+score_ms),'encodeMs':float(encode_ms[i]),'rankingMs':float(score_ms)})
 return result

def metrics(preds,valid_ids):
 pos=[r for r in preds if not r['negative']];ood=[r for r in preds if r['negative']]
 auto=[r for r in preds if r['autoSelectedTargetId']]
 rate=lambda k,n:k/n if n else None
 hit1=sum(r['autoSelectedTargetId']==r['expectedTargetId'] for r in pos)
 hit3=sum(r['expectedTargetId'] in r['candidates'] for r in pos)
 return {'positiveImages':len(pos),'oodImages':len(ood),
  'rawTop1':rate(sum(r['rawCandidates'][:1]==[r['expectedTargetId']] for r in pos),len(pos)),
  'rawTop3':rate(sum(r['expectedTargetId'] in r['rawCandidates'] for r in pos),len(pos)),
  'top1':rate(hit1,len(pos)),'top3':rate(hit3,len(pos)),'correctTargetAvailability':rate(hit3,len(pos)),
  'autoSelectionPrecision':rate(hit1,len(auto)),'autoSelectedImages':len(auto),
  'positiveCoverage':rate(sum(bool(r['candidates']) for r in pos),len(pos)),
  'unknownRejection':rate(sum(not r['candidates'] for r in ood),len(ood)),
  'oodFpr':rate(sum(bool(r['candidates']) for r in ood),len(ood)),
  'falseSuggestionPrimaryImageRate':rate(sum(any(t!=r['expectedTargetId'] for t in r['candidates']) for r in preds),len(preds)),
  'falseAutoSelectionRate':rate(sum(r['autoSelectedTargetId']!=r['expectedTargetId'] for r in auto),len(auto)),
  'fullFrameExhaustiveFalseSuggestionRate':None,
  'mappingCorrectness':rate(sum(all(t in valid_ids for t in r['candidates']) for r in preds if r['candidates']),sum(bool(r['candidates']) for r in preds)),
  'latencyMeanMs':float(np.mean([r['latencyMs'] for r in preds])) if preds else None,
  'latencyP95Ms':float(np.percentile([r['latencyMs'] for r in preds],95)) if preds else None}

def choose_gate(scores,negative,rows,target_ids,kind):
 thresholds=np.arange(.16,.901,.02).tolist() if kind!='fusion' else [-2,-1,0,.25,.5,.75,1,1.5,2,3,4]
 margins=[0,.005,.01,.02,.03,.05,.08,.1] if kind!='fusion' else [0,.05,.1,.2,.5,1]
 options=[]
 for th in thresholds:
  for margin in margins:
   policy={'threshold':float(th),'margin':margin};p=predictions(scores,negative,rows,target_ids,policy,[0]*len(rows),0)
   m=metrics(p,set(target_ids));coverage=m['positiveCoverage'] or 0;precision=m['autoSelectionPrecision'] or 0;fpr=m['oodFpr'] or 0
   correct=sum(r['autoSelectedTargetId']==r['expectedTargetId'] for r in p if not r['negative'])
   wrong=sum(bool(r['autoSelectedTargetId']) and r['autoSelectedTargetId']!=r['expectedTargetId'] for r in p)
   feasible=coverage>=.5 and precision>=.9 and fpr<=.1
   # Nonzero useful coverage has priority over abstain-all. Failure is reported, never silently called a pass.
   key=(feasible,coverage>=.5,correct-2*wrong,-fpr,precision,coverage,th,margin)
   options.append((key,policy,m))
 _,policy,m=max(options,key=lambda x:x[0]);policy.update({'calibrationMetrics':m,
  'researchCalibrationFeasible':bool(m['positiveCoverage'] is not None and m['positiveCoverage']>=.5 and (m['autoSelectionPrecision'] or 0)>=.9 and (m['oodFpr'] or 0)<=.1),
  'objective':'coverage >= .50, precision >= .90, OOD FPR <= .10 if feasible; otherwise coverage-first utility correct-2*wrong; no release approval'})
 return policy

def encode_rows(rows):
 features=[];latencies=[]
 for i,r in enumerate(rows):
  f,ms=encoder.image_embedding(r);features.append(f);latencies.append(ms)
  if (i+1)%40==0:print('Encoded query',i+1,flush=True)
 return np.stack(features),latencies

def score_methods(features,variants,ensemble,index,scales=None,alpha=None):
 scores={};costs={}
 for name,v in [('A_baseline',variants['baseline']),('B_prompt_ensemble',variants[ensemble])]:
  start=time.perf_counter();scores[name]=features@v.T;costs[name]=(time.perf_counter()-start)*1000/len(features)
 for name,method in [('C_nearest','nearest'),('C_class_prototype','prototype'),('C_topk_aggregation','topk'),('D_subtype_prototype','subtype')]:
  start=time.perf_counter();scores[name]=np.stack([index.scores(f,method) for f in features]);costs[name]=(time.perf_counter()-start)*1000/len(features)
 if scales is not None:
  text=(scores['B_prompt_ensemble']-scales['textMean'])/scales['textStd']
  image=np.where(np.isfinite(scores['D_subtype_prototype']),
   (scores['D_subtype_prototype']-scales['imageMean'])/scales['imageStd'],0)
  scores['E_text_image_fusion']=alpha*text+(1-alpha)*image
  costs['E_text_image_fusion']=costs['B_prompt_ensemble']+costs['D_subtype_prototype']
 return scores,costs

def main():
 if (OUT/'evidence/final-results.json').exists():raise RuntimeError('FINAL_ALREADY_DISCLOSED: preserve this run; create a versioned run for new work')
 manifest=read(OUT/'evidence/library-manifest.json');data_lock=read(OUT/'evidence/dataset-lock.json')
 assert sha(OUT/'evidence/library-manifest.json')==data_lock['manifestSha256']
 ontology=read(OUT/'visual-ontology.json');targets=[t for t in ontology['targets'] if t['recognitionStrategy']!='manual_only']
 target_ids=[t['targetId'] for t in targets];valid=set(target_ids)
 descriptor=read(OUT/'evidence/index-current.json');index=ReferenceIndex(ROOT/descriptor['directory'],target_ids)
 refs=[r for r in manifest['records'] if r['role']=='reference'];cal=[r for r in manifest['records'] if r['role']=='calibration'];test=[r for r in manifest['records'] if r['role']=='test']
 assert cal and test
 started=time.perf_counter();variants=prompt_vectors(targets)
 # Calibration is encoded/scored before any final test query inference.
 f,lat=encode_rows(cal);negatives=encoder.text_embedding(NEGATIVE_PROMPTS);negative=f@negatives.T
 prompt_report={name:rank_metrics(f@v.T,cal,target_ids) for name,v in variants.items()}
 ensemble=max([n for n in variants if n.startswith('ensemble_')],key=lambda n:(prompt_report[n]['macroRawTop1'],prompt_report[n]['rawTop3'],n))
 scores,cost=score_methods(f,variants,ensemble,index)
 image=scores['D_subtype_prototype'];finite=image[np.isfinite(image)]
 scales={'textMean':float(scores['B_prompt_ensemble'].mean()),'textStd':max(float(scores['B_prompt_ensemble'].std()),1e-6),
  'imageMean':float(finite.mean()),'imageStd':max(float(finite.std()),1e-6),'fitSplit':'calibration_only','missingImageReferenceZ':0}
 alpha_report={}
 for a in [0,.25,.5,.75,1]:
  fusion,_=score_methods(f,variants,ensemble,index,scales,a)
  alpha_report[str(a)]=rank_metrics(fusion['E_text_image_fusion'],cal,target_ids)
 alpha=max([0,.25,.5,.75,1],key=lambda a:(alpha_report[str(a)]['macroRawTop1'],alpha_report[str(a)]['rawTop3'],a))
 scores,cost=score_methods(f,variants,ensemble,index,scales,alpha)
 neg={'A_baseline':negative.max(1)>=scores['A_baseline'].max(1),
  'B_prompt_ensemble':negative.max(1)>=scores['B_prompt_ensemble'].max(1)}
 for name in scores:
  if name not in neg:neg[name]=neg['B_prompt_ensemble'] if name=='E_text_image_fusion' else np.zeros(len(cal),dtype=bool)
 policies={'A_baseline':{'threshold':.2,'margin':.01,'source':'existing cosine/margin/negative-prompt selection policy; fixed'},
  **{name:choose_gate(value,neg[name],cal,target_ids,'fusion' if name.startswith('E_') else 'cosine') for name,value in scores.items() if name!='A_baseline'}}
 policies['A_calibrated']=choose_gate(scores['A_baseline'],neg['A_baseline'],cal,target_ids,'cosine')
 scores['A_calibrated']=scores['A_baseline'];neg['A_calibrated']=neg['A_baseline'];cost['A_calibrated']=cost['A_baseline']
 calibration={name:{'metrics':metrics(predictions(value,neg[name],cal,target_ids,policies[name],lat,cost[name]),valid),
  'policy':policies[name]} for name,value in scores.items()}
 codehashes={p.name:sha(p) for p in OUT.glob('*.py')}
 selection={'schema':'fixgo.clip-expansion.selection.v1','scope':'RESEARCH_ONLY',
  'lockedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'testInferencePerformedAtLock':False,
  'manifestSha256':data_lock['manifestSha256'],'ontologySha256':sha(OUT/'visual-ontology.json'),
  'indexVersion':descriptor['version'],'targetIds':target_ids,'promptCalibrations':prompt_report,
  'selectedEnsemble':ensemble,'fusionScaleFit':scales,'fusionAlphaCalibrations':alpha_report,'fusionAlpha':alpha,
  'policies':policies,'runnerHashes':codehashes,'yoloHybrid':{'status':'NOT_APPLICABLE','reason':'15 prioritized targets have zero overlap with the 10 trained YOLO target UUIDs; no justified YOLO branch for this positive set'}}
 save(OUT/'evidence/selection-lock.json',selection);save(OUT/'evidence/calibration-results.json',calibration)
 checkpoint('CALIBRATION_LOCKED',{'selectedEnsemble':ensemble,'fusionAlpha':alpha,'calibrationQueries':len(cal),'lockSha256':sha(OUT/'evidence/selection-lock.json'),'testInferencePerformed':False})
 # Persist a disclosure marker before test pixels go through any encoder.
 marker=OUT/'evidence/test-disclosure.json'
 assert not marker.exists(),'TEST_ALREADY_DISCLOSED'
 save(marker,{'startedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'selectionLockSha256':sha(OUT/'evidence/selection-lock.json'),
  'testIds':[r['id'] for r in test],'model':encoder.identity(),'purpose':'single run of frozen comparison; no subsequent tuning'})
 tf,tlat=encode_rows(test);tscores,tcost=score_methods(tf,variants,ensemble,index,scales,alpha)
 tnegative=(tf@negatives.T).max(1);tn={
  'A_baseline':tnegative>=tscores['A_baseline'].max(1),'B_prompt_ensemble':tnegative>=tscores['B_prompt_ensemble'].max(1)}
 for name in tscores:
  if name not in tn:tn[name]=tn['B_prompt_ensemble'] if name.startswith('E_') else np.zeros(len(test),dtype=bool)
 tscores['A_calibrated']=tscores['A_baseline'];tn['A_calibrated']=tn['A_baseline'];tcost['A_calibrated']=tcost['A_baseline']
 results={}
 for name,value in tscores.items():
  preds=predictions(value,tn[name],test,target_ids,policies[name],tlat,tcost[name])
  results[name]={'metrics':metrics(preds,valid),'predictions':preds,'policy':policies[name],
   'candidateTargetCount':66 if name.startswith(('A_','B_','E_')) else len(index.groups),
   'perTarget':{t['targetId']:metrics([p for p in preds if p['expectedTargetId']==t['targetId']],valid) for t in targets if any(r['targetId']==t['targetId'] for r in test)},
   'sharedReferenceCoverageMetrics':metrics([p for p in preds if p['negative'] or p['expectedTargetId'] in index.groups],valid)}
 save(OUT/'evidence/final-results.json',{'scope':'RESEARCH_ONLY','split':'new_frozen_test_not_prior_published_test_or_V3_V4',
  'selectionLockSha256':sha(OUT/'evidence/selection-lock.json'),'testCount':len(test),'pipelines':results,
  'runtime':{'wallSeconds':time.perf_counter()-started,'peakRssKiB':resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,'device':'cpu','torchThreads':2,
   'queryLatency':'CPU embedding + per-query matrix ranking, excludes disk decode/model load/reference indexing; methods reuse same query features; no HTTP timing'},
  'referenceCount':len(refs),'finalTestUsedForTuning':False})
 checkpoint('FINAL_TEST_DISCLOSED',{'queries':len(test),'resultsSha256':sha(OUT/'evidence/final-results.json'),'newTargetsApproved':[]})
 print(json.dumps({name:d['metrics'] for name,d in results.items()},indent=2))

if __name__=='__main__':main()
