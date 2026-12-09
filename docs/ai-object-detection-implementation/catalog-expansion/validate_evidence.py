"""Read-only validation of research evidence; no image/model inference or DB writes."""
import json, hashlib, math, shutil, itertools, subprocess, urllib.request, importlib.util, datetime
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
OUT=Path(__file__).resolve().parent
def read(name):return json.loads((OUT/'evidence'/name).read_text())
def sha(path):return hashlib.sha256(Path(path).read_bytes()).hexdigest()

def main():
 audit=read('catalog-audit.json');snapshot=read('catalog-readonly.json');after=read('catalog-after-readonly.json')
 assert snapshot['version']==after['version'],'CATALOG_CHANGED_DURING_RESEARCH'
 assert snapshot['payload']['readOnly']==[{'transaction_read_only':'on'}]
 assert after['payload']['readOnly']==[{'transaction_read_only':'on'}]
 rows=audit['targets'];assert len(rows)==70 and len({r['targetId'] for r in rows})==70
 assert sum(r['serviceCount'] for r in rows)==693
 assert all(r['nameEn'] and r['synonyms'] and r['recommendedMethod'] and r['priority'] for r in rows)
 short=read('priority-shortlist.json');assert len(short)==15 and sum(r['serviceCount'] for r in short)==145
 assert {r['targetId'] for r in short}<={r['targetId'] for r in rows}
 manifest=read('poc-manifest.json');lock=read('dataset-lock.json');records=manifest['records']
 assert sha(OUT/'evidence/poc-manifest.json')==lock['manifestSha256']
 assert len(records)==71 and len({r['sha256'] for r in records})==71
 for r in records:
  assert r['sha256']==sha(ROOT/r['path'])
  assert r['authorURL'] and r['landingURL'] and r['license']=='https://creativecommons.org/licenses/by/2.0/'
 for a,b in itertools.combinations(['reference','calibration','evaluation'],2):
  for field in ['sha256','pixelSha256','authorURL','id']:
   assert not ({r[field] for r in records if r['role']==a}&{r[field] for r in records if r['role']==b})
 assert not read('crop-nearduplicate-audit.json')['pairs']
 by_slug={r['slug']:r for r in rows};visual={r['slug'] for r in rows if r['classification']!='NON_VISUAL'}
 ref={r['targetSlug'] for r in records if r['role']=='reference'}
 assert len(ref)==7 and ref<=visual
 metrics_checked=0
 for file in ['clip-results.json','world-results.json']:
  result=read(file)
  assert result['runtime']['manifestSha256']==lock['manifestSha256']
  for name,d in result.items():
   if not isinstance(d,dict) or 'perTarget' not in d:continue
   er=[r for r in d['records'] if r['role']=='evaluation'];positive=[r for r in er if not r['negative']];negative=[r for r in er if r['negative']]
   assert len(er)==34 and len(positive)==16 and len(negative)==18
   for r in er:
    assert r['id'] in {x['id'] for x in records if x['role']=='evaluation'}
    assert all(s in visual and by_slug[s]['serviceCount']>0 for s in r['accepted'])
   measured={
    'top1':sum(bool(r['accepted']) and r['accepted'][0]==r['expected'] for r in positive)/16,
    'top3':sum(r['expected'] in r['accepted'][:3] for r in positive)/16,
    'unknownRejection':sum(not r['accepted'] for r in negative)/18,
    'positiveCoverage':sum(bool(r['accepted']) for r in positive)/16,
    'falseSuggestionImageRate':sum(any(s!=r['expected'] for s in r['accepted']) for r in er)/34}
   for k,value in measured.items():assert math.isclose(value,d['evaluation'][k]),(name,k)
   metrics_checked+=len(measured)
 assert read('selection-lock.json')['evaluationInferencePerformedAtLock'] is False
 assert read('world-model-provenance.json')['sha256']==sha(ROOT/read('world-model-provenance.json')['path'])
 adapter=read('world-text-adapter-check.json');assert adapter['argmaxIdentityCount']==80 and adapter['diagonalCosineMin']>.99999
 baseline=read('safety-baseline.json');hashes={f:sha(ROOT/f) for f in baseline['hashes']}
 assert hashes==baseline['hashes'],'PROTECTED_FILE_CHANGED'
 health=json.load(urllib.request.urlopen('http://localhost:8000/health',timeout=5))
 assert health['objectDetector']['status']==baseline['health']['objectDetector']['status']
 assert health['objectDetector']['modelVersion']==baseline['health']['objectDetector']['modelVersion']
 absent={p:importlib.util.find_spec(p) is None for p in ['clip','ftfy','wcwidth']}
 assert all(absent.values()),'AUTO_INSTALLED_PACKAGE_NOT_ROLLED_BACK'
 free=shutil.disk_usage(ROOT).free;assert free>=6*2**30
 for name in ['FULL-CATALOG-AUDIT.md','TARGET-COVERAGE-MATRIX.md','ALTERNATIVE-MODEL-COMPARISON.md','EXPANSION-EXPERIMENTS.md','IMPLEMENTATION-ROADMAP.md','TASK-CHECKLIST.md','checkpoint.json']:
  assert (OUT/name).stat().st_size>100
 cp=json.loads((OUT/'checkpoint.json').read_text());assert not cp['productionApproved'] and not cp['trainedModels']
 current_status=subprocess.check_output(['git','status','--porcelain'],cwd=ROOT,text=True)
 # Existing source tree was already dirty; verify its tracked changes have the same names/status.
 tracked=lambda s:sorted(line for line in s.splitlines() if not line.startswith('??'))
 assert tracked(current_status)==tracked(baseline['gitStatus'])
 report={'status':'PASS','verifiedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),
  'catalogUnchanged':snapshot['version']==after['version'],'readOnlyBeforeAfter':True,'catalogRowsVerified':70,
  'protectedFileHashesUnchanged':hashes,'metricValuesRecomputed':metrics_checked,
  'referenceCalibrationEvaluationIdHashAuthorOverlap':0,'cropDhashCrossRolePairs':0,
  'protectedHoldoutPixelsOpenedByThisValidator':False,'newTrainingPerformed':False,
  'dependencyRollbackVerified':absent,'trackedGitStatusUnchanged':True,
  'servingHealth':{'status':health['status'],'clip':health.get('clip'),'objectDetector':health['objectDetector']},
  'diskFreeGiB':free/2**30,'diskReserveGiB':6,
  'scope':'Evidence consistency, not a production quality gate; no exhaustive full-frame labels'}
 (OUT/'evidence/safety-verification.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 cp['verification']={'status':'PASS','evidence':'evidence/safety-verification.json','diskFreeGiB':free/2**30}
 (OUT/'checkpoint.json').write_text(json.dumps(cp,ensure_ascii=False,indent=2))
 print(json.dumps({k:v for k,v in report.items() if k not in ['protectedFileHashesUnchanged','servingHealth']},ensure_ascii=False))

if __name__=='__main__':main()
