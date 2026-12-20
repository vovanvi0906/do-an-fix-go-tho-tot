#!/usr/bin/env python3
"""Run standalone production AI image without network/public ports or development .env."""
import json
import os
import secrets
import subprocess
import tempfile
import time
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'docs/aws-production-deployment/evidence'
name = 'fixgo-ai-image-qa-' + secrets.token_hex(4)
image = 'fixgo/ai-service:aws-phase2-local-dce7336'
bundle = Path('/tmp/fixgo-production-model-bundle-verified-dce7336')
assert bundle.is_dir()
work = Path(tempfile.mkdtemp(prefix='fixgo-ai-image-qa-'))
values = {'NODE_ENV':'production','APP_ENV':'production','FACE_CORE_ENABLED':'true','FACE_PAD_MODE':'evaluated',
          'FACE_MODEL_DIR':'/app/weights','FACE_PAD_MODEL_PATH':'/opt/models/pad/anti-spoof-mn3.onnx',
          'AI_FACE_SERVICE_TOKEN':secrets.token_hex(32),'MULTISERVICE_OBSERVER_ENABLED':'false',
          'OBJECT_DETECTOR_ENABLED':'false','BACKEND_API_URL':'http://127.0.0.1:1/api'}
envfile = work / 'ai.env'
envfile.write_text(''.join(k+'='+v+'\n' for k,v in values.items()));envfile.chmod(0o600)
report = {'tests':{},'image':image,'source_env_modified':False}
def wait_ready():
    for _ in range(120):
        probe = subprocess.run(['docker','exec',name,'python','-c',"import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health',timeout=3)"], capture_output=True)
        if probe.returncode == 0:
            return
        time.sleep(1)
    raise RuntimeError('AI liveness startup timeout')
try:
    args = ['docker','run','-d','--pull=never','--name',name,'--network','none','--cpus','2','--memory','3g','--init','--env-file',str(envfile),
            '-v',str(bundle)+':/models:ro','-v',str(bundle/'weights')+':/app/weights:ro','-v',str(bundle/'cache')+':/opt/models:ro',
            '-v',str(ROOT/'scripts/production/ai-http-probe.py')+':/qa-probe.py:ro']
    for fixture in ['sample_appliance.jpg','sample_garden.jpg','sample_face.jpg']:
        args.extend(['-v',str(ROOT/'ai-service/eval/images'/fixture)+':/qa-fixtures/'+fixture+':ro'])
    subprocess.run([*args,image],check=True,stdout=subprocess.DEVNULL)
    wait_ready()
    checksum = subprocess.run(['docker','exec','-w','/models',name,'sha256sum','-c','checksums.sha256'],capture_output=True,text=True)
    assert checksum.returncode == 0
    report['tests']['staged_artifacts']={'status':'PASS','verified_files':len(checksum.stdout.splitlines())}
    probe = subprocess.run(['docker','exec','-w','/app',name,'python','/qa-probe.py'],capture_output=True,text=True)
    (OUT/'phase2-ai-http-probe.log').write_text(probe.stderr)
    if probe.returncode:
        raise RuntimeError('AI HTTP/face smoke failed; inspect probe log')
    report['probe']=json.loads(probe.stdout)
    report['tests']['startup_inference_face_refusal']={'status':'PASS'}
    subprocess.run(['docker','restart',name],check=True,stdout=subprocess.DEVNULL)
    wait_ready()
    report['tests']['restart_liveness']={'status':'PASS'}
    report['resources']=json.loads(subprocess.check_output(['docker','stats','--no-stream','--format','{{json .}}',name],text=True))
    report['container_inspect']=json.loads(subprocess.check_output(['docker','inspect',name],text=True))[0]['NetworkSettings']['Ports']
    assert not any(report['container_inspect'].values())
    report['tests']['no_public_ports']={'status':'PASS'}
    check = subprocess.run(['docker','run','--rm','--pull=never','--network','none',image,'python','-c',
        "from pathlib import Path; import torch,openvino; assert torch.version.cuda is None; assert not any(Path('/app',p).exists() for p in ['.env','.venv','weights','eval','datasets','firebase-service-account.json']); print('PASS: CPU runtime and image allowlist')"],capture_output=True,text=True)
    assert check.returncode == 0
    report['tests']['image_allowlist_and_cpu']={'status':'PASS'}
finally:
    logs=subprocess.run(['docker','logs',name],capture_output=True,text=True)
    (OUT/'phase2-ai-startup.log').write_text(logs.stdout+logs.stderr)
    subprocess.run(['docker','stop','--time','5',name],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    subprocess.run(['docker','rm',name],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    envfile.unlink(missing_ok=True)
    (OUT/'phase2-ai-image-results.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
