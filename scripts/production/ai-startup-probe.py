import os,json,sys
from pathlib import Path
from fastapi.testclient import TestClient
root=Path.cwd();sys.path.insert(0,str(root));os.environ.update({'NODE_ENV':'production','APP_ENV':'production','FACE_PAD_MODE':'evaluated','FACE_CORE_ENABLED':'true','FACE_MODEL_DIR':str(root/'weights'),'FACE_PAD_MODEL_PATH':str(Path.home()/'.cache/fixgo-pad-mn3/anti-spoof-mn3.onnx'),'BACKEND_API_URL':'http://127.0.0.1:1/api','AI_FACE_SERVICE_TOKEN':'synthetic-only-private-local-probe','MULTISERVICE_OBSERVER_ENABLED':'true'})
from main import app
with TestClient(app) as client:
 health=client.get('/health');ready=client.get('/ready');face=client.get('/ai/face-capabilities',headers={'x-face-service-token':os.environ['AI_FACE_SERVICE_TOKEN']})
 assert health.status_code==200 and ready.status_code==503
 result={'liveness_http':health.status_code,'readiness_http':ready.status_code,'readiness':ready.json(),'face_capabilities':face.json(),'scope':'Actual local FastAPI lifespan with evaluated PAD. Backend catalog deliberately offline; readiness correctly refuses. Not a Docker production stack startup.'}
 (root.parent/'docs/aws-production-deployment/evidence/ai-startup-probe.json').write_text(json.dumps(result,indent=2)+'\n')
 print(json.dumps(result,indent=2))
