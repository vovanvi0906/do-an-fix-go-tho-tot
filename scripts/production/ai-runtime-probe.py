import sys,os,time,json,resource
from pathlib import Path
root=Path.cwd();sys.path.insert(0,str(root));os.environ['BACKEND_API_URL']='http://127.0.0.1:1/api'
import numpy as np,torch
from PIL import Image
torch.set_num_threads(2)
from ultralytics import YOLO
from face_models import load_face_models
from face_pad import configured_pad
import clip_classifier
from recommendation.multiservice_observer import load_observer
report={};start=time.perf_counter();assert clip_classifier.load_clip();report['clip_load_seconds']=time.perf_counter()-start
start=time.perf_counter();classifier=YOLO(str(root/'weights/yolov8n-cls-fixgo.pt'));report['category_load_seconds']=time.perf_counter()-start
faces=load_face_models(root/'weights');assert faces.error_code is None
pad=configured_pad({'FACE_PAD_MODEL_PATH':str(Path.home()/'.cache/fixgo-pad-mn3/anti-spoof-mn3.onnx'),'FACE_PAD_MODE':'evaluated','APP_ENV':'production'})
report['pad_capabilities']=pad.capabilities();start=time.perf_counter();measurement=pad.model.measure(np.zeros((128,128,3),dtype=np.uint8));report['pad_inference_seconds']=time.perf_counter()-start
report['pad_measurement_finite']=bool(np.isfinite([measurement.real_score,measurement.spoof_score]).all())
start=time.perf_counter();image=Image.open(root/'eval/images/sample_appliance.jpg').convert('RGB');prediction=clip_classifier.predict_clip_full(image);assert prediction is not None;report['clip_inference_seconds']=time.perf_counter()-start
start=time.perf_counter();assert classifier.predict(source=np.asarray(image)[:,:,::-1],device='cpu',verbose=False);report['category_inference_seconds']=time.perf_counter()-start
os.environ['MULTISERVICE_OBSERVER_MANIFEST']=str(root/'weights/multiservice-observer-v2-gated/release.json')
start=time.perf_counter();observer=load_observer();assert observer is not None;report['observer_explicit_load_seconds']=time.perf_counter()-start
start=time.perf_counter();result=observer.predict(np.asarray(image)[:,:,::-1]);report['observer_explicit_inference_seconds']=time.perf_counter()-start;report['observer_status']=result['status']
report['max_rss_kib']=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
report['torch_version']=torch.__version__;report['torch_cuda_build']=torch.version.cuda
report['device']='cpu';report['python']=sys.version.split()[0];report['threads']=torch.get_num_threads()
report['scope']='Local CPU technical smoke on existing synthetic fixture. Observer explicitly loaded in probe, not in serving pipeline. No quality equivalence claim.'
(root.parent/'docs/aws-production-deployment/evidence/ai-resource-probe.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
