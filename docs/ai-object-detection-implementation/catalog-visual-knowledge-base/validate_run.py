"""Validate immutable research artifacts without model inference or DB mutation."""
from common import *
import itertools,math,subprocess,importlib.util,urllib.request
from collections import Counter
import numpy as np
from reference_index import ReferenceIndex
from reference_records import prepare_focused_reference

def main():
 baseline=read(OUT/'evidence/baseline.json')
 for path,digest in baseline['priorArtifacts'].items():assert sha(ROOT/path)==digest,('PRIOR_ARTIFACT_MODIFIED',path)
 for path,digest in baseline['protectedHashes'].items():assert sha(ROOT/path)==digest,('PROTECTED_SERVING_FILE_MODIFIED',path)
 snap=read(OUT/'evidence/catalog-readonly.json');after=read(OUT/'evidence/catalog-after-readonly.json')
 assert snap['version']==after['version']
 assert snap['payload']['readOnly']==after['payload']['readOnly']==[{'transaction_read_only':'on'}]
 assert len(snap['payload']['targets'])==70 and len(snap['payload']['services'])==693
 ontology=read(OUT/'visual-ontology.json');targets=ontology['targets'];db={r['id']:r for r in snap['payload']['targets']}
 assert len(targets)==70 and {t['targetId'] for t in targets}==set(db)
 manual={t['targetId'] for t in targets if t['recognitionStrategy']=='manual_only'};assert len(manual)==4
 for t in targets:
  assert t['categoryId']==db[t['targetId']]['categoryId']
  assert all(k in t for k in ['nameVi','nameEn','synonyms','visualSubtypes','visualAttributes','commonConfusingObjects','positiveTextPrompts','contextualPrompts','recognitionStrategy'])
  assert t['visualSubtypes'] or t['targetId'] in manual
 manifest=read(OUT/'evidence/library-manifest.json');rs=manifest['records'];lock=read(OUT/'evidence/dataset-lock.json')
 assert lock['manifestSha256']==sha(OUT/'evidence/library-manifest.json')
 assert lock['ontologySha256']==sha(OUT/'visual-ontology.json')
 assert len(rs)==266 and len({r['id'] for r in rs})==266
 for r in rs:
  assert r['reviewStatus']=='APPROVED' and sha(ROOT/r['path'])==r['sha256']
  assert all(r.get(k) for k in ['source','sourceURL','landingURL','license','author','attribution'])
  if r['targetId']:
   t=next(t for t in targets if t['targetId']==r['targetId']);assert r['subtypeId'] in {s['id'] for s in t['visualSubtypes']}
 for a,b in itertools.combinations(['reference','calibration','test'],2):
  aa=[r for r in rs if r['role']==a];bb=[r for r in rs if r['role']==b]
  for field in ['id','originId','sha256','pixelSha256','cropPixelSha256','authorURL']:
   assert not ({r.get(field,r['id']) for r in aa}&{r.get(field,r['id']) for r in bb})
  for x,y in itertools.product(aa,bb):
   assert (x['dhash']^y['dhash']).bit_count()>4 and (x['cropDhash']^y['cropDhash']).bit_count()>4
 assert not read(OUT/'evidence/prior-published-nearduplicate-audit.json')['pairs']
 old=read(OLD/'evidence/poc-manifest.json');published={r['sha256'] for r in old['records'] if r['role']!='reference'}
 assert not published&{r['sha256'] for r in rs}
 cp=read(OLD/'checkpoint.json');p=read(OLD/'evidence/clip-results.json')['CLIP_full66_candidates']
 er=[r for r in p['records'] if r['role']=='evaluation'];pp=[r for r in er if not r['negative']]
 assert len(pp)==16 and sum(r['negative'] for r in er)==18
 assert sum(r['raw'][:1]==[r['expected']] for r in pp)/16==.625
 assert sum(r['expected'] in r['raw'] for r in pp)/16==.8125
 assert cp['catalogCounts']=={'categories':6,'targets':70,'visual':66,'nonVisual':4,'services':693}
 idx=read(OUT/'evidence/index-current.json');directory=ROOT/idx['directory'];meta=read(directory/'metadata.json')
 assert idx['vectorsSha256']==sha(directory/'vectors.npy')==meta['vectorsSha256']
 assert {r['id'] for r in meta['references']}=={r['id'] for r in rs if r['role']=='reference'}
 assert not {r['targetId'] for r in meta['references']}&manual
 target_ids=[t['targetId'] for t in targets if t['targetId'] not in manual]
 index=ReferenceIndex(directory,target_ids);assert len(index.groups)==13 and len(index.vectors)==129
 builds=read(OUT/'evidence/index-builds.json');assert builds[-1]['cacheHits']==129 and builds[-1]['cacheMisses']==0
 assert builds[0]['version']==builds[1]['version'] and builds[0]['vectorsSha256']==builds[1]['vectorsSha256']
 assert read(OUT/'evidence/index-update-validation.json')['status']=='PASS'
 # Whole-image ingestion requires provenance/subtype review, but no drawn bounding boxes.
 sample=next(r for r in rs if r['role']=='reference')
 focused=prepare_focused_reference(ROOT/sample['path'],sample['targetId'],sample['subtypeId'],sample)
 assert focused['cropOrigin']=='full_image_without_manual_box' and focused['reviewStatus']=='PENDING_VISUAL_AND_RIGHTS_REVIEW'
 assert focused['boxXYXY'][:2]==[0,0]
 sel=read(OUT/'evidence/selection-lock.json');final=read(OUT/'evidence/final-results.json');disclosure=read(OUT/'evidence/test-disclosure.json')
 assert sel['manifestSha256']==lock['manifestSha256'] and sel['ontologySha256']==sha(OUT/'visual-ontology.json')
 assert sel['testInferencePerformedAtLock'] is False and sel['indexVersion']==idx['version']
 assert final['selectionLockSha256']==disclosure['selectionLockSha256']==sha(OUT/'evidence/selection-lock.json')
 assert sel['lockedAt']<disclosure['startedAt']
 for name in ['compare_clip.py','encoder.py','reference_index.py','common.py']:
  assert sel['runnerHashes'][name]==sha(OUT/name),('INFERENCE_CODE_CHANGED_AFTER_LOCK',name)
 test={r['id']:r for r in rs if r['role']=='test'};assert set(disclosure['testIds'])==set(test)
 ncheck=0
 for name,data in final['pipelines'].items():
  pred=data['predictions'];assert {r['id'] for r in pred}==set(test)
  for r in pred:
   assert r['expectedTargetId']==test[r['id']]['targetId'] and r['negative']==test[r['id']]['negative']
   assert all(t in db and t not in manual and any(s['targetId']==t for s in snap['payload']['services']) for t in r['candidates'])
  pos=[r for r in pred if not r['negative']];ood=[r for r in pred if r['negative']];auto=[r for r in pred if r['autoSelectedTargetId']]
  correct=sum(r['autoSelectedTargetId']==r['expectedTargetId'] for r in pos)
  values={'top1':correct/len(pos),'top3':sum(r['expectedTargetId'] in r['candidates'] for r in pos)/len(pos),
   'autoSelectionPrecision':correct/len(auto) if auto else None,
   'positiveCoverage':sum(bool(r['candidates']) for r in pos)/len(pos),
   'unknownRejection':sum(not r['candidates'] for r in ood)/len(ood),
   'oodFpr':sum(bool(r['candidates']) for r in ood)/len(ood),
   'rawTop1':sum(r['rawCandidates'][:1]==[r['expectedTargetId']] for r in pos)/len(pos),
   'rawTop3':sum(r['expectedTargetId'] in r['rawCandidates'] for r in pos)/len(pos),
   'falseSuggestionPrimaryImageRate':sum(any(t!=r['expectedTargetId'] for t in r['candidates']) for r in pred)/len(pred)}
  for k,v in values.items():
   actual=data['metrics'][k];assert (actual is None and v is None) or math.isclose(actual,v,abs_tol=1e-12),(name,k)
   ncheck+=1
  assert data['metrics']['fullFrameExhaustiveFalseSuggestionRate'] is None
 assert len(read(OUT/'evidence/catalog-decisions.json'))==70
 # Ensure no optional package auto-install incident recurred.
 packages={name:importlib.util.find_spec(name) is None for name in ['clip','ftfy','wcwidth']};assert all(packages.values())
 git=subprocess.check_output(['git','status','--porcelain'],cwd=ROOT,text=True)
 tracked=lambda s:sorted(line for line in s.splitlines() if not line.startswith('??'))
 assert tracked(git)==tracked(baseline['gitStatus'])
 health=json.load(urllib.request.urlopen('http://localhost:8000/health',timeout=5))
 prior_health=read(OLD/'evidence/safety-verification.json')['servingHealth']
 assert health['status']==prior_health['status'] and health['objectDetector']==prior_health['objectDetector']
 reserve();free=shutil.disk_usage(ROOT).free/2**30
 output={'status':'PASS','verifiedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),
  'priorArtifactsHashUnchanged':len(baseline['priorArtifacts']),'protectedServingFilesUnchanged':len(baseline['protectedHashes']),
  'catalogReadOnlyUnchanged':True,'ontologyTargets':70,'manualTargets':4,'referenceTargets':13,'references':129,
  'poolCounts':dict(Counter(r['role'] for r in rs)),'crossPoolExactAuthorPerceptualOverlap':0,
  'priorPublishedCalTestStoredHashOverlap':0,'metricValuesIndependentlyRecomputed':ncheck,
  'indexCacheHitsSecondBuild':129,'indexUpdateRoundTrip':'PASS','focusedImageNoManualBoxIngestion':'PASS',
  'oldPocMetricsVerified':{'positive':16,'ood':18,'rawTop1':.625,'rawTop3':.8125},
  'testLockPrecedesDisclosure':True,'inferenceFilesUnchangedAfterLock':True,'modelInferenceByValidator':False,
  'packageAbsence':packages,'trackedGitStatusUnchanged':True,'healthUnchanged':True,
  'diskFreeGiB':free,'minimumDiskReserveGiB':6,'productionQualityApproved':False}
 save(OUT/'evidence/validation.json',output)
 state=read(OUT/'checkpoint.json');state['verification']=output;save(OUT/'checkpoint.json',state)
 print(json.dumps(output,indent=2))

if __name__=='__main__':main()
