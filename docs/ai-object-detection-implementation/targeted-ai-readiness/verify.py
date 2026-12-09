"""Independent artifact, split, UUID and contract verification; no test inference."""
from common import *
import subprocess, sys, time

def main():
    hashes=read(OUT/'evidence/input-lock.json')
    for p,h in hashes.items():assert sha(ROOT/p)==h,('INPUT_CHANGED',p)
    targets=read(OUT/'evidence/target-decisions.json');assert len(targets)==70
    db=read(PRIOR/'evidence/catalog-readonly.json')['payload'];byid={t['id']:t for t in db['targets']}
    assert {t['targetId'] for t in targets}==set(byid)
    for t in targets:
        assert t['serviceCount']==sum(s['targetId']==t['targetId'] for s in db['services'])
        assert t['gateStatus'] in ['INSUFFICIENT_EVIDENCE','MANUAL_ONLY']
        assert t['decision'] not in ['NEED_CLASSIFICATION_TRAINING','NEED_DETECTION_TRAINING','EXISTING_MODEL_SUFFICIENT']
    missing=read(OUT/'evidence/missing-19.json');assert len(missing)==19 and all(t['counts']['test']==0 for t in missing)
    pred=read(PRIOR/'evidence/final-results.json')['pipelines']['A_calibrated']['predictions']
    pos=[r for r in pred if not r['negative']];ood=[r for r in pred if r['negative']];acc=[r for r in pred if r['candidates']]
    b=read(OUT/'evidence/business-metrics.json');bm=b['B_up_to_three_accepted_confirmation']
    assert len(pos)==217 and len(ood)==104 and len(acc)==135
    assert bm['acceptedTop1Precision']==118/135 and bm['acceptedTop3HitRate']==126/135
    assert bm['coverage']==132/217 and bm['correctTargetAvailability']==126/217 and bm['oodFpr']==3/104
    assert all(t in byid for r in pred for t in r['candidates'])
    exp=read(OUT/'evidence/development-experiment.json');lock=read(OUT/'evidence/candidate-lock.json')
    assert exp['testPixelsOpened']==exp['testFeaturesOpened']==0 and lock['eligibleForApp'] is False
    assert lock['experimentSha256']==sha(OUT/'evidence/development-experiment.json') and lock['codeSha256']==sha(OUT/'development.py')
    assert lock['framing']=='native_center_crop'
    rows=read(PRIOR/'evidence/library-manifest.json')['records'];cal={r['id']:r for r in rows if r['role']=='calibration'}
    assert set(cal)=={r['id'] for r in exp['qualityDiagnostics']}
    # One calibration positive through frozen CLI: actual inference -> JSON -> app adapter fixture.
    expected=next(r for r in exp['native']['predictions'] if not r['negative'] and r['candidates'])
    row=cal[expected['id']];assert row['boxXYXY']==[0,0,*row['imageSize']]
    started=time.perf_counter()
    proc=subprocess.run([sys.executable,str(PRIOR/'recognize.py'),str(ROOT/row['path'])],capture_output=True,text=True,check=True)
    response=json.loads(proc.stdout);assert [c['targetId'] for c in response['candidates']]==expected['candidates']
    assert response['confirmationRequired'] is True and response['servicesQueried'] is False
    assert response['pipelineVersion']==sha(PRIOR/'evidence/selection-lock.json')
    save('evidence/real-cli-contract.json',{'kind':'REAL_INFERENCE_CALIBRATION_CONTRACT_NOT_ACCURACY','sampleId':row['id'],
      'wallSeconds':time.perf_counter()-started,'expectedVersion':sha(PRIOR/'evidence/selection-lock.json'),
      'catalog':[{'id':t['id'],'name':t['name'],'categoryId':t['categoryId']} for t in db['targets']], 'response':response})
    supplements=[r for r in read(OUT/'evidence/reference-supplement.json') if r['reviewStatus']=='APPROVED_RESEARCH_REFERENCE']
    assert len(supplements)==1
    for r in supplements:
        assert r['role']=='reference' and r['indexed'] is False and sha(ROOT/r['path'])==r['sha256']
    for p,h in hashes.items():assert sha(ROOT/p)==h
    result={'status':'PASS','unchangedInputAndProtectedFiles':len(hashes),'uuidCatalogTargets':70,'dbServicesSnapshot':693,
      'dbAccessThisRun':False,'publishedTestInferenceThisRun':False,'newIndependentTestPerformed':False,
      'calibrationContractRealInference':True,'businessCounts':{'correctTop1':118,'accepted':135,'correctTop3':126,'positiveAccepted':132,'oodFalseAccept':3},
      'newReferences':1,'newReferenceIndexed':False,'diskFreeGiB':shutil.disk_usage(ROOT).free/2**30}
    save('evidence/verification.json',result);print(json.dumps(result,indent=2))
if __name__=='__main__':main()
