#!/usr/bin/env python3
"""In-container synthetic smoke only; no face identity or PAD accuracy certification."""
import base64
import sys
sys.path.insert(0, "/app")
import io
import json
import os
import time
import importlib.metadata
from pathlib import Path
import requests
import numpy as np
from PIL import Image
import psutil

BASE = 'http://127.0.0.1:8000'
report = {'scope': 'Production Python3.12 CPU image; synthetic existing fixtures; backend intentionally unavailable in this standalone check.'}
health = requests.get(BASE + '/health', timeout=10)
ready = requests.get(BASE + '/ready', timeout=10)
assert health.status_code == 200
loaded = health.json()['models_loaded']
assert all(loaded.get(k) for k in ['clip', 'yolo_cls', 'face_detector', 'face_recognizer'])
assert ready.status_code == 503 and ready.json()['checks']['pad_approved'] is False
assert 'observer_serving_integration' not in ready.json()['checks']
report.update(liveness_http=200, readiness_http=503, readiness=ready.json(), models_loaded=loaded)
report['inference'] = []
for fixture in ['sample_appliance.jpg', 'sample_garden.jpg', 'sample_face.jpg']:
    start = time.perf_counter()
    with (Path('/qa-fixtures') / fixture).open('rb') as image:
        result = requests.post(BASE + '/ai/v2/diagnose', files={'file': (fixture, image, 'image/jpeg')}, timeout=60)
    assert result.status_code == 200
    data = result.json()
    assert data['recognitionStatus'] in ['RECOGNIZED', 'AMBIGUOUS', 'UNKNOWN']
    assert 'observableSigns' not in data and 'visualAnalysis' not in data
    if fixture == 'sample_face.jpg':
        assert data['recognitionStatus'] == 'UNKNOWN' and data['targetCandidates'] == []
    report['inference'].append({'fixture': fixture, 'seconds': time.perf_counter() - start, 'recognitionStatus': data['recognitionStatus'],
                                'candidate_ids': [row['targetId'] for row in data['targetCandidates']]})
headers = {'x-face-service-token': os.environ['AI_FACE_SERVICE_TOKEN']}
caps = requests.get(BASE + '/ai/face-capabilities', headers=headers, timeout=10).json()
assert caps['identityModelReady'] is True and caps['padEvaluated'] is False
assert caps['padErrorCode'] == 'PAD_BLOCKED_DATA'
assert requests.get(BASE + '/ai/face-capabilities', timeout=10).status_code in (401,403)
blank = io.BytesIO()
Image.new('RGB', (320,320), color='black').save(blank, format='PNG')
result = requests.post(BASE + '/ai/face-enroll', headers=headers, json={'workerId': 'synthetic-worker', 'sessionId': 'synthetic-session',
    'templateVersion': 1, 'modelVersion': caps['modelVersion'], 'photo': 'data:image/png;base64,' + base64.b64encode(blank.getvalue()).decode()}, timeout=30)
assert result.status_code == 200
face = result.json()
assert face.get('errorCode') == 'NO_FACE' and face.get('verified') is False and 'embedding' not in face
report['face'] = {'identityModelReady': True, 'padEvaluated': False, 'padErrorCode': caps['padErrorCode'], 'blank_enrollment_rejected': True, 'unauthorized_internal_call_rejected': True}
from pad_mn3 import ExperimentalMn3Pad
pad = ExperimentalMn3Pad('/opt/models/pad/anti-spoof-mn3.onnx')
assert pad.error is None
start = time.perf_counter()
measurement = pad.measure(np.zeros((128,128,3), dtype=np.uint8))
assert np.isfinite([measurement.real_score, measurement.spoof_score]).all()
report['pad_technical_measurement'] = {'seconds': time.perf_counter() - start, 'finite': True, 'approval': 'NOT_EVALUATED'}
import torch
assert torch.version.cuda is None
report['versions'] = {name: importlib.metadata.version(name) for name in ['torch','torchvision','openvino','numpy','transformers']}
report['torch_cuda'] = torch.version.cuda
report['server_rss_bytes'] = max([p.memory_info().rss for p in psutil.process_iter() if 'uvicorn' in ' '.join(p.cmdline())], default=0)
report['quality_equivalence'] = 'NOT_EVALUATED: technical semantic smoke only; no actual presentation-attack or identity trials'
print(json.dumps(report))
