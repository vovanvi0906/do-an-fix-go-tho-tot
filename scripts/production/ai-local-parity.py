#!/usr/bin/env python3
"""Three synthetic fixture semantic comparisons only; never a model accuracy/identity approval."""
import json
import os
import sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'ai-service'))
os.environ.update(NODE_ENV='production',APP_ENV='production',FACE_CORE_ENABLED='true',FACE_PAD_MODE='evaluated',
    FACE_MODEL_DIR=str(ROOT/'ai-service/weights'),FACE_PAD_MODEL_PATH=str(Path.home()/'.cache/fixgo-pad-mn3/anti-spoof-mn3.onnx'),
    AI_FACE_SERVICE_TOKEN='synthetic-only-local-parity',MULTISERVICE_OBSERVER_ENABLED='false',OBJECT_DETECTOR_ENABLED='false',BACKEND_API_URL='http://127.0.0.1:1/api',
    HF_HUB_OFFLINE='1',TRANSFORMERS_OFFLINE='1')
from fastapi.testclient import TestClient
from main import app
container=json.loads((ROOT/'docs/aws-production-deployment/evidence/phase2-ai-image-results.json').read_text())['probe']['inference']
checks=[]
with TestClient(app) as client:
    for expected in container:
        fixture=expected['fixture']
        with (ROOT/'ai-service/eval/images'/fixture).open('rb') as image:
            response=client.post('/ai/v2/diagnose',files={'file':(fixture,image,'image/jpeg')})
        assert response.status_code==200
        data=response.json();actual={'recognitionStatus':data['recognitionStatus'],'candidate_ids':[row['targetId'] for row in data['targetCandidates']]}
        equal=all(actual[key]==expected[key] for key in actual)
        checks.append({'fixture':fixture,'status':'PASS' if equal else 'FAIL','actual':actual})
report={'scope':'Local Python3.14 CUDA-build executing CPU vs production Python3.12 CPU-build, same hashes and three existing synthetic fixtures. No identity, PAD or general accuracy equivalence claim.', 'checks':checks,'quality_equivalence':'NOT_EVALUATED'}
(ROOT/'docs/aws-production-deployment/evidence/phase2-ai-local-parity.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
raise SystemExit(1 if any(c['status']=='FAIL' for c in checks) else 0)
