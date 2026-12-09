"""Read-only integrity checks and independent recomputation; no inference or data tuning."""
from common import *
import itertools,math,subprocess,importlib.util,urllib.request,sys
import numpy as np

def main():
 b=read(OUT/'evidence/baseline.json')
 for k in ['frozenPriorArtifacts','protectedHashes']:
  for p,h in b[k].items():assert sha(ROOT/p)==h,('PROTECTED_FILE_CHANGED',p)
 snap=read(OUT/'evidence/catalog-readonly.json');after=read(OUT/'evidence/catalog-after-readonly.json')
 assert snap['version']==after['version']
 assert snap['payload']['readOnly']==after['payload']['readOnly']==[{'transaction_read_only':'on'}]
 db={t['id']:t for t in snap['payload']['targets']};services=snap['payload']['services']
 assert len(db)==70 and len(services)==693
 ont=read(OUT/'visual-ontology.json');targets={t['targetId']:t for t in ont['targets']}
 manual={t['targetId'] for t in targets.values() if t['recognitionStrategy']=='manual_only'}
 assert set(targets)==set(db) and len(manual)==4
 for id,t in targets.items():
  assert t['categoryId']==db[id]['categoryId']
  assert t['serviceCount']==sum(s['targetId']==id for s in services)
 m=read(OUT/'evidence/library-manifest.json');rs=m['records'];data=read(OUT/'evidence/data-lock.json');sel=read(OUT/'evidence/selection-lock.json')
 assert sha(OUT/'evidence/library-manifest.json')==data['manifestSha256']==sel['manifestSha256']
 assert sha(OUT/'visual-ontology.json')==data['ontologySha256']==sel['ontologySha256']
 assert len(rs)==len({r['id'] for r in rs})
 decisions=read(OUT/'evidence/visual-review.json')
 for r in rs:
  assert sha(ROOT/r['path'])==r['sha256']
  assert r['reviewStatus'] in ['APPROVED','APPROVED_CARRIED_REFERENCE']
  assert all(r.get(k) for k in ['source','license','author','authorURL','landingURL','attribution'])
  if not r.get('reusePriorReferenceId'):assert decisions['reviewedHashes'][str(r['reviewIndex'])]==r['sha256']
  if not r['negative']:
   assert r['targetId'] in targets and r['targetId'] not in manual
   assert r['subtypeId'] in {s['id'] for s in targets[r['targetId']]['visualSubtypes']}
 for a,brole in itertools.combinations(['reference','calibration','test'],2):
  aa=[r for r in rs if r['role']==a];bb=[r for r in rs if r['role']==brole]
  for key in ['id','sha256','pixelSha256','cropPixelSha256','authorURL']:
   assert not ({r[key] for r in aa}&{r[key] for r in bb}),(a,brole,key)
  assert not ({r['filenameSeries'] for r in aa if r.get('filenameSeries')}&{r['filenameSeries'] for r in bb if r.get('filenameSeries')})
  for x,y in itertools.product(aa,bb):
   assert (x['dhash']^y['dhash']).bit_count()>4 and (x['cropDhash']^y['cropDhash']).bit_count()>4
 # Metadata only: published test pixels are never reopened.
 sys.path.insert(0,str(OUT));from acquire_commons import exclusions
 _,hashes,authors,urls,percept=exclusions()
 from acquire_commons import canonical
 new=[r for r in rs if not r.get('reusePriorReferenceId')]
 for r in new:
  assert r['sha256'] not in hashes and r['pixelSha256'] not in hashes
  assert all((r['dhash']^v).bit_count()>4 for v in percept)
  assert r['authorURL'] not in authors
  assert all(canonical(r.get(k,'')) not in urls for k in ['sourceURL','originalURL','landingURL'])
 idx=read(OUT/'evidence/index-current.json');meta=read(ROOT/idx['directory']/'metadata.json');v=np.load(ROOT/idx['directory']/'vectors.npy',allow_pickle=False)
 assert sha(ROOT/idx['directory']/'vectors.npy')==meta['vectorsSha256']==idx['vectorsSha256']
 assert idx['version']==sel['indexVersion'] and v.shape==(217,512)
 refs=[r for r in rs if r['role']=='reference'];assert [r['id'] for r in meta['references']]==[r['id'] for r in refs]
 prioridx=read(PRIOR/'evidence/index-current.json');oldmeta=read(ROOT/prioridx['directory']/'metadata.json');oldv=np.load(ROOT/prioridx['directory']/'vectors.npy',allow_pickle=False)
 original={r['id']:oldv[i] for i,r in enumerate(oldmeta['references'])};reused=0
 for i,r in enumerate(refs):
  if r.get('reusePriorReferenceId'):assert np.array_equal(v[i],original[r['reusePriorReferenceId']]);reused+=1
 assert reused==129 and read(OUT/'evidence/cache-rebuild.json')['totalReusedOrHits']==217
 for p,h in sel['criticalFiles'].items():assert sha(ROOT/p)==h
 assert sha(OUT/'protocol.json')==sel['protocolSha256']
 pm=read(OUT/'evidence/prompt-manifest.json');assert sha(ROOT/pm['vectorsPath'])==pm['vectorsSha256']==sel['promptSha256']
 final=read(OUT/'evidence/final-results.json');disclosure=read(OUT/'evidence/test-disclosure.json')
 assert sel['lockedAt']<disclosure['startedAt'] and data['lockedAt']<sel['lockedAt']
 assert final['selectionLockSha256']==disclosure['selectionLockSha256']==sha(OUT/'evidence/selection-lock.json')
 test={r['id']:r for r in rs if r['role']=='test'};checked=0
 for name,d in final['pipelines'].items():
  p=d['predictions'];assert len(p)==len(test) and {r['id'] for r in p}==set(test)
  for r in p:
   assert r['expectedTargetId']==test[r['id']]['targetId'] and r['negative']==test[r['id']]['negative']
   assert all(t in db and t not in manual for t in r['rawCandidates'])
   assert all(any(s['targetId']==t and s['categoryId']==db[t]['categoryId'] for s in services) for t in r['candidates'])
  pos=[r for r in p if not r['negative']];ood=[r for r in p if r['negative']];accepted=[r for r in p if r['candidates']]
  correct=sum(r['autoSelectedTargetId']==r['expectedTargetId'] for r in pos)
  vals={'rawTop1':sum(r['rawCandidates'][:1]==[r['expectedTargetId']] for r in pos)/len(pos),
   'rawTop3':sum(r['expectedTargetId'] in r['rawCandidates'] for r in pos)/len(pos),
   'autoSelectionPrecision':correct/len(accepted) if accepted else None,
   'top1':correct/len(pos),'top3':sum(r['expectedTargetId'] in r['candidates'] for r in pos)/len(pos),
   'positiveCoverage':sum(bool(r['candidates']) for r in pos)/len(pos),
   'oodFpr':sum(bool(r['candidates']) for r in ood)/len(ood),
   'unknownRejection':sum(not r['candidates'] for r in ood)/len(ood),
   'falseSuggestionPrimaryImageRate':sum(any(t!=r['expectedTargetId'] for t in r['candidates']) for r in p)/len(p)}
  for k,x in vals.items():
   actual=d['metrics'][k];assert x==actual or x is not None and actual is not None and math.isclose(x,actual,abs_tol=1e-12),(name,k)
   checked+=1
  assert d['metrics']['fullFrameExhaustiveFalseSuggestionRate'] is None
 for p in (OUT/'evidence/test-batches').glob('*.json'):assert read(p)['selectionLockSha256']==sha(OUT/'evidence/selection-lock.json')
 yl=read(OUT/'evidence/yolo-selection.json')
 assert yl['lockedAt']<disclosure['startedAt'] and yl['codeSha256']==sha(OUT/'evaluate_yolo.py')
 assert yl['parentLockSha256']==sha(OUT/'evidence/selection-lock.json')
 assert len(read(OUT/'evidence/catalog-decisions.json'))==70
 git=subprocess.check_output(['git','status','--porcelain'],cwd=ROOT,text=True)
 tracked=lambda s:sorted(l for l in s.splitlines() if not l.startswith('??'))
 assert tracked(git)==tracked(b['gitStatus'])
 health=json.load(urllib.request.urlopen('http://localhost:8000/health',timeout=5))
 priorhealth=read(BASE/'catalog-expansion/evidence/safety-verification.json')['servingHealth']
 assert health['status']==priorhealth['status'] and health['objectDetector']==priorhealth['objectDetector']
 packages={n:importlib.util.find_spec(n) is None for n in ['clip','ftfy','wcwidth']};assert all(packages.values())
 candidates=read(OUT/'evidence/downloaded-candidates.json')+read(OUT/'evidence/ood-supplement.json')
 downloadbytes=sum((ROOT/r['path']).stat().st_size for r in candidates if (ROOT/r['path']).exists())
 assert len(candidates)<=1000 and downloadbytes<600*2**20
 reserve();result={'status':'PASS','verifiedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),
  'unchangedPriorArtifacts':len(b['frozenPriorArtifacts']),'unchangedProtectedFiles':len(b['protectedHashes']),
  'catalogReadOnlyUnchanged':True,'uuidMapping':'all ontology/raw/accepted UUIDs valid; accepted UUID/category/service relationships valid',
  'newCandidates':len(candidates),'downloadedBytes':downloadbytes,'poolRecords':len(rs),'crossPoolSHApixelAuthorSeriesDhashOverlap':0,
  'knownPriorPublishedMetadataOverlap':0,'deviceInstanceAlwaysVerifiable':False,'priorPublishedPixelsOpenedByValidator':False,
  'reusedPriorVectorsBitwiseEqual':129,'cacheRebuildHits':217,'independentMetricValuesRecomputed':checked,
  'selectionPrecedesTest':True,'frozenInferenceHashesUnchanged':True,'trackedGitStatusUnchanged':True,
  'servingHealthUnchanged':True,'servingHealth':health,'packageAbsence':packages,'diskFreeGiB':shutil.disk_usage(ROOT).free/2**30,
  'appIntegrationChanged':False,'newQualityApproval':False}
 save(OUT/'evidence/validation.json',result);checkpoint('INTEGRITY_VALIDATED',result)
 print(json.dumps(result,ensure_ascii=False,indent=2))

if __name__=='__main__':main()
