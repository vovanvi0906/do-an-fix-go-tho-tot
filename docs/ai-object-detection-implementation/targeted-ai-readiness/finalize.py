"""Record completed work and explicit blockers from verified local evidence."""
from common import *
from collections import Counter
import subprocess

def main():
    for path,expected in read(OUT/'evidence/input-lock.json').items():assert sha(ROOT/path)==expected
    assert '51 passed, 51 total' in (OUT/'evidence/customer-tests-final.log').read_text()
    assert '37 passed, 37 total' in (OUT/'evidence/backend-tests.log').read_text()
    assert 'Ran 28 tests' in (OUT/'evidence/python-tests-final.log').read_text() and '\nOK\n' in (OUT/'evidence/python-tests-final.log').read_text()
    assert not (OUT/'evidence/typecheck-final.log').read_text().strip()
    checks=[subprocess.run(['git','diff','--check'],cwd=ROOT,capture_output=True,text=True)]
    for folder in [OUT,ROOT/'customer-app/src/experiments/recognition-comparison']:
        for p in folder.rglob('*'):
            if p.is_file() and '__pycache__' not in p.parts:
                checks.append(subprocess.run(['git','diff','--no-index','--check','/dev/null',str(p)],cwd=ROOT,capture_output=True,text=True))
    assert all(not (r.stdout+r.stderr).strip() and r.returncode in [0,1] for r in checks), [(r.returncode,r.stdout,r.stderr) for r in checks if (r.stdout+r.stderr).strip()]
    save('evidence/diff-check.json',{'status':'PASS','trackedDiff':True,'newFileChecks':len(checks)-1})
    decisions=read(OUT/'evidence/target-decisions.json');verification=read(OUT/'evidence/verification.json')
    summary={'scope':'RESEARCH_ONLY','status':'WORK_COMPLETED_WITH_QUALITY_AND_DEVICE_BLOCKERS',
      'catalogTargets':70,'visualTargets':66,'visualWithAnyEvidence':55,'visualWithoutEvidence':11,
      'referenceImages':218,'referenceTargets':32,'newReferences':1,'newReferencesIndexed':False,
      'calibrationImages':131,'calibrationPositive':84,'calibrationOOD':47,
      'publishedTestPositive':217,'publishedTestOOD':104,'publishedTestTargets':47,'missingIndependentTestTargets':19,
      'freshIndependentTestPerformed':False,'publishedTestInferenceRepeated':False,
      'gateStatuses':dict(Counter(d['gateStatus'] for d in decisions)),
      'trainingDecisions':dict(Counter(d['decision'] for d in decisions)),'newTraining':False,
      'developmentExperiment':{'nativeCacheParity':True,'letterboxCalibrationPrecision':34/44,'nativeCalibrationPrecision':38/43,
        'selectedFraming':'native_center_crop','qualityGateChanged':False},
      'businessMetrics':read(OUT/'evidence/business-metrics.json'),
      'tests':{'customerApp':{'passed':51,'suites':4},'backendContractWithMockPrismaAI':{'passed':37,'suites':4},
        'pythonSoftware':{'passed':28},'totalSelectedSoftwareTests':116,'typescript':'PASS','gitDiffCheck':'PASS',
        'realInference':'131 letterbox calibration images, one native cache parity check, one calibration CLI contract; NOT independent accuracy',
        'artifactToAppAdapter':'real CLI JSON plus catalog snapshot in Jest; no HTTP/device integration',
        'phone':'NOT_RUN','liveComparisonHTTP':'NOT_IMPLEMENTED'},
      'integrity':verification,'servingHealth':read(OUT/'evidence/serving-health.json')['status'],
      'appReadiness':'PREPARATION_ONLY_BLOCKED_ACTIVATION','newComparisonEnabled':False,
      'dbAccessThisRun':False,'paidCloud':False,'commitPushMerge':False,
      'diskFreeGiB':shutil.disk_usage(ROOT).free/2**30,
      'blockers':['Every visual target has <30 independent positive test samples',
        'Accepted precision, coverage and accepted availability below unchanged gate',
        'No fresh independent test pool; owner adjudication and device lineage incomplete',
        'Full-catalog internal activation prohibited under current quality/data policy',
        'No phone, HTTP comparison, E2E latency or load evidence']}
    save('evidence/results-summary.json',summary)
    phases=[('01','DONE','Descriptive failure analysis from frozen predictions; no final-test inference'),
      ('02','PARTIAL_BLOCKED','Exact19 gaps; bounded3 source queries, one AC reference added;19 still lack test'),
      ('03','DONE','All70 audited;66 insufficient evidence,4 manual; gate unchanged'),
      ('04','DONE_DEVELOPMENT_ONLY','Real calibration framing ablation; letterbox rejected; native candidate locked'),
      ('05','DONE_HISTORICAL_RECOMPUTATION','A/B/C metrics separated; no new independent benchmark'),
      ('06','DONE','Evidence-backed decision for70 targets; no training class justified'),
      ('07','PREPARED_ACTIVATION_BLOCKED','Pure adapter/config/tests; default false, no serving import/route'),
      ('08','DONE_WITH_DEVICE_LIMITS','116 software tests; TypeScript;350 immutable inputs; real calibration inference; no phone/HTTP comparison'),
      ('09','DONE','Coverage, evidence, handover and checkpoint updated in this continuation version')]
    save('checkpoint.json',{'schema':'fixgo.targeted-ai-readiness.v1','scope':'RESEARCH_ONLY',
      'status':summary['status'],'sourceCheckpoint':'../full-catalog-validation/checkpoint.json',
      'phases':[{'phase':p,'status':s,'evidence':d} for p,s,d in phases],
      'summary':'evidence/results-summary.json','candidateLock':'evidence/candidate-lock.json',
      'blockers':summary['blockers'],'nextDecision':'Keep current serving and manual fallback; no training or further broad collection. Full-catalog activation requires fresh evidence and policy gate review.',
      'independentTestUsedForTuning':False,'existingArtifactsPreserved':True,'minimumDiskReserveGiB':6})
    (OUT/'EXECUTION-TRACKER.md').write_text('# Execution tracker\n\n| Phase | Status | Evidence / practical limit |\n|---|---|---|\n'+'\n'.join(f'| {p} | {s} | {d} |' for p,s,d in phases)+'\n\nInitial Python invocation failed to resolve eval/audit_dataset; final command uses PYTHONPATH=.:eval (28/28). Initial adapter fixture path was corrected; final customer run51/51. Initial TS tests lacked Jest globals import; corrected, final typecheck clean. No source training/serving file was changed to fix these checks.\n')
    paths=sorted(p for p in (OUT/'evidence').iterdir() if p.is_file() and p.name!='artifact-hashes.json')
    save('evidence/artifact-hashes.json',{p.name:sha(p) for p in paths})
    (OUT/'EVIDENCE-INDEX.md').write_text('# Evidence index\n\nAll prior full-catalog, KB and V2 artifacts remain immutable;350 inputs/protected files checked against input-lock. Results concern local noncommercial research.\n\n'+ '\n'.join(f'- [{p.name}](evidence/{p.name})' for p in paths)+'\n\n[Evidence SHA256](evidence/artifact-hashes.json). New reference pixels remain under .detector-data/targeted-ai-readiness; source/rights/review/SHA stored in reference-supplement. Software tests are not phone or production acceptance.\n\nReproduce offline audit: `python3 audit.py`, `python3 report.py`. Real calibration ablation: `ai-service/.venv-detector/bin/python <this-folder>/development.py`; no test access. Verify: same interpreter with `verify.py`. Collection scripts are optional network steps and must not overwrite approved supplement records; not needed to reproduce audit.\n')
    print('Recorded116 selected software tests;350 immutable inputs; full-catalog activation remains blocked.')
if __name__=='__main__':main()
