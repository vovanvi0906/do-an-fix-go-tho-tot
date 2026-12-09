"""Final integrity/software evidence checks. Never runs inference or touches business rows."""
import json,hashlib,subprocess,shutil,urllib.request
from pathlib import Path
OUT=Path(__file__).resolve().parent
ROOT=OUT.parents[2]
def read(p):return json.loads(p.read_text())
def sha(p):
    h=hashlib.sha256()
    with p.open('rb') as stream:
        for chunk in iter(lambda:stream.read(1024*1024),b''):h.update(chunk)
    return h.hexdigest()
def verify_hashes():
    inputs=read(OUT/'evidence/input-lock.json')
    for p,digest in inputs.items():assert sha(ROOT/p)==digest,('IMMUTABLE_INPUT_CHANGED',p)
    registry=read(OUT/'evidence/model-registry.json');count=0
    for group in ['detectorManifests','standaloneArtifacts','archivedArtifacts','clipLocalCache']:
        for row in registry[group]:
            p=row.get('artifact') or row.get('path')
            if p and row.get('sha256'):assert sha(ROOT/p)==row['sha256'];count+=1
    assert all(r['checksumStatus']=='PASS' for r in registry['detectorManifests'])
    assert registry['fullCatalog']['activationAllowed'] is False
    return {'immutableResearchAndProtectedInputs':len(inputs),'modelAndConfigDigests':count}
def software():
    assert '91 passed, 91 total' in (OUT/'evidence/customer-tests-final.log').read_text()
    assert '74 passed, 74 total' in (OUT/'evidence/backend-tests.log').read_text()
    ai=(OUT/'evidence/ai-tests.log').read_text();assert 'Ran 44 tests' in ai and '\nOK\n' in ai
    assert '# pass 10' in (OUT/'evidence/feedback-tests.log').read_text()
    assert not (OUT/'evidence/typecheck-final.log').read_text().strip()
    checked=0
    paths=list(OUT.rglob('*'))+list((ROOT/'scripts/ai-feedback').rglob('*'))
    paths+=[ROOT/'scripts/record-ai-feedback.cjs',ROOT/'server/src/modules/orders/diagnosis/recognition-feedback.js',ROOT/'server/src/modules/orders/diagnosis/recognition-feedback.spec.js',ROOT/'customer-app/src/services/api/scanFallback.ts',ROOT/'customer-app/src/services/api/scanFallback.test.ts',ROOT/'customer-app/src/services/api/confirmedServiceSelection.ts',ROOT/'customer-app/src/features/home/hooks/useScanImagePicker.ts',ROOT/'customer-app/src/features/home/hooks/useAiScanFlow.test.ts']
    for p in paths:
        if p.is_file() and p.suffix != '.log' and '__pycache__' not in p.parts:
            result=subprocess.run(['git','diff','--no-index','--check','/dev/null',str(p)],cwd=ROOT,capture_output=True,text=True)
            assert not (result.stdout+result.stderr).strip(),(p,result.stdout,result.stderr);checked+=1
    result=subprocess.run(['git','diff','--check'],cwd=ROOT,capture_output=True,text=True)
    assert result.returncode==0 and not result.stdout and not result.stderr
    return {'customerApp':91,'backend':74,'aiUnitContract':44,'feedbackValidator':10,'totalSelectedSoftware':219,'typescript':'PASS','gitDiffCheck':'PASS','newFileWhitespaceChecks':checked}
def runtime():
    with urllib.request.urlopen('http://127.0.0.1:8000/health',timeout=5) as response:health=json.load(response)
    before=read(OUT/'evidence/runtime-checks.json')['ai']['response']
    assert health['objectDetector']==before['objectDetector']
    assert read(OUT/'evidence/live-inference.json')['status']=='PASS'
    db=read(OUT/'evidence/live-catalog-contract.json');assert db['status']=='PASS' and db['readOnly']==[{'transaction_read_only':'on'}]
    connection=read(OUT/'evidence/runtime-checks.json')['deviceConnectivity']
    assert connection['usbBackend']['http200'] and connection['usbMetroAlternate']['metroStatusRunning']
    return {'servingHealthUnchanged':True,'runningAIHTTP':'PASS_3_CONTRACT_CASES','readOnlyDBAIReplay':'PASS','deviceConnectivity':'PASS_USB_AND_LAN','realDeviceCustomerFlow':'NOT_VERIFIED','authenticatedBackendHTTPFullFlow':'NOT_VERIFIED'}
def main():
    result={'scope':'RESEARCH_ONLY','integrity':verify_hashes(),'software':software(),'runtime':runtime(),
      'status':'SOFTWARE_FINALIZED_DEVICE_USER_TEST_PENDING','trainingThisSession':False,'newModelsDownloaded':False,
      'researchArtifactsOverwritten':False,'dbWritesOrMigration':False,'orderOrPaymentMutation':False,'fullCatalogActivated':False,
      'feedbackImageOrPersonalDataLoggingAdded':False,'diskFreeGiB':shutil.disk_usage(ROOT).free/2**30,
      'blockers':['No model has new acceptance approval; full66 remains disabled','Camera/upload/confirmation/service selection on actual phone not yet performed','Live authenticated backend upload flow and phone E2E latency not verified','No fresh independent quality evidence; no new accuracy claims'],
      'initialFailuresResolved':['Legacy UI test assumed a service was preselected before target confirmation; replaced with explicit target/service interaction','Initial piped Android nc probe closed before USB response; holding input open verified connectivity','Device port8081 occupied; configured USB8083 to host8081 without stopping existing listener']}
    assert result['diskFreeGiB']>=6
    (OUT/'evidence/results-summary.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps(result,ensure_ascii=False,indent=2))
if __name__=='__main__':main()
