# Existing dataset và training

Khảo sát05/12/2026 Asia/Ho_Chi_Minh;working tree branch vanvi-update.

Trạng thái: VERIFIED_CODE=source;VERIFIED_DATABASE=DB;VERIFIED_RUNTIME=thực thi;VERIFIED_EXTERNAL=nguồn ngoài;INFERRED=suy luận;PROPOSED=đề xuất;UNKNOWN=chưa xác định;NOT_APPLICABLE. NOT VERIFIED=chưa kiểm.

## Local dataset — VERIFIED_RUNTIME/CODE

ai-service/dataset ImageFolder classification,1200images,654unique SHA256,210hashgroups trùng xuyên splits. Label là class folder;không YOLO bbox dataset/data.yaml tại root này. Negative other_unclear synthetic không đại diện real OOD. Source generator ai-service/training/prepare_dataset.py OpenCV synthetic;quyền/provenance từng ảnh UNKNOWN. Không visually review/decode toàn bộ hoặc đo near-duplicates trong khảo sát;exact hashes đã tính toàn bộ.

| Split/class | Images |
|---|---|
| val/dien_lanh | 40 |
| val/thiet_bi | 40 |
| val/other_unclear | 40 |
| val/sua_nuoc | 40 |
| val/lam_vuon | 40 |
| val/sua_dien | 40 |
| train/dien_lanh | 140 |
| train/thiet_bi | 140 |
| train/other_unclear | 140 |
| train/sua_nuoc | 140 |
| train/lam_vuon | 140 |
| train/sua_dien | 140 |
| test/dien_lanh | 20 |
| test/thiet_bi | 20 |
| test/other_unclear | 20 |
| test/sua_nuoc | 20 |
| test/lam_vuon | 20 |
| test/sua_dien | 20 |

Train840/val240/test120;each class140/40/20;6classes thiếu giup_viec. train.cache không bbox annotation. Bounding-box annotation count0 trong layout classification.

## Training scripts/artifacts — VERIFIED_CODE + safe metadata

train.py train_model default15epochs,imgsz224,batch16,lr.01;CLI default10epochs. Actual saved args fixgo_cls_v1:5epochs,batch16,imgsz224,pretrained yolov8n-cls.pt,optimizer auto,seed0. Results5rows top1/top5=1.0,không independent performance bởi leakage/synthetic. best/last.pt+plots tồn tại. Current train.py blocks invalid split/leak before model creation và deployed weight overwrite;không chạy training entrypoint.

server/scripts/ai01/train_prepared.py có checksum,source supervision,exact/pixel/phash/leakageGroup checks,YOLO coordinate/class validation,object_detection/visible_sign_detection/category_classification tasks. Chỉ train khi --execute-train+acknowledgement+local weights+new output,CPU/workers0;không production copy. Đây là pipeline có thật,cần tái dùng,không được kết luận training chưa tồn tại.

ai-service/training/visual_service_training.py có bbox journal hashchain/source rights/object-sign completeness/groups/negatives/export gates. Trial minimum20train5valimages/class,2train1valgroups/class,5train2valnegatives;trial thresholds không production quality guarantee. scripts/ai-data-02 train/evaluate/audit/exporter/source_profiles/label_review_store/studio có thật. Observer release/manifests/evals10general signs+1crack hiện PILOT_AI_UNVERIFIED;không active scan. Packaging versions không chứng minh fresh training. train_colab.ipynb tồn tại,NOT RUN/cloud quota UNKNOWN.

## External referenced paths — VERIFIED_CODE/RUNTIME

scripts/ai-data-02/multiservice_data.py/train_signs_trial.py tham chiếu `/home/vanvi/Work/datasetai`;path hiện KHÔNG TỒN TẠI. Raw sources,YOLO labels,license,source journals ở đó NOT VERIFIED. Không lấy số historical docs làm current actual image counts. Existing observer weights/evaluation không đủ full reproducibility khi raw missing.

## Dataset/training/evaluation artifact inventory

| Path | Bytes |
|---|---|
| ai-service/training/prepare_dataset.py | 8222 |
| ai-service/training/train.py | 3157 |
| ai-service/training/train_colab.ipynb | 5367 |
| ai-service/training/visual_service_training.py | 13931 |
| ai-service/runs/classify/fixgo_cls_v1/args.yaml | 1793 |
| ai-service/runs/classify/fixgo_cls_v1/confusion_matrix.png | 132768 |
| ai-service/runs/classify/fixgo_cls_v1/confusion_matrix_normalized.png | 133448 |
| ai-service/runs/classify/fixgo_cls_v1/results.csv | 407 |
| ai-service/runs/classify/fixgo_cls_v1/results.png | 104027 |
| scripts/ai-data-02/audit_observable_labels.py | 3654 |
| scripts/ai-data-02/audit_yolo_zip.py | 4780 |
| scripts/ai-data-02/autolabel.py | 19740 |
| scripts/ai-data-02/batch.py | 17185 |
| scripts/ai-data-02/build_multiservice_trial.py | 12006 |
| scripts/ai-data-02/build_reviewed_scope_packs.py | 6106 |
| scripts/ai-data-02/core.py | 15616 |
| scripts/ai-data-02/evaluate_crack_specialist.py | 7307 |
| scripts/ai-data-02/evaluate_multiservice_trial.py | 7153 |
| scripts/ai-data-02/evaluate_observable_v2.py | 8142 |
| scripts/ai-data-02/evaluate_observer_challenge.py | 9957 |
| scripts/ai-data-02/evaluate_signs_trials.py | 3765 |
| scripts/ai-data-02/exporter.py | 10293 |
| scripts/ai-data-02/external_crack_test.py | 12494 |
| scripts/ai-data-02/freeze_observer_challenge.py | 4671 |
| scripts/ai-data-02/grounding.py | 13076 |
| scripts/ai-data-02/grounding_catalog.py | 4224 |
| scripts/ai-data-02/grounding_setup.py | 2625 |
| scripts/ai-data-02/label_review_store.py | 1720 |
| scripts/ai-data-02/multiservice-taxonomy.json | 7006 |
| scripts/ai-data-02/multiservice_data.py | 6693 |
| scripts/ai-data-02/observable-prompts.json | 7466 |
| scripts/ai-data-02/package_gated_observer.py | 3945 |
| scripts/ai-data-02/package_multiservice_observer.py | 6762 |
| scripts/ai-data-02/package_tested_observer.py | 3299 |
| scripts/ai-data-02/plot_observer_quality.py | 2043 |
| scripts/ai-data-02/predict_observable_trial.py | 2322 |
| scripts/ai-data-02/prepare_crack_specialist.py | 3839 |
| scripts/ai-data-02/prepare_observable_v2.py | 8417 |
| scripts/ai-data-02/prepare_observer_challenge.py | 5248 |
| scripts/ai-data-02/prepare_priority_review.py | 3344 |
| scripts/ai-data-02/prepare_reviewed_signs.py | 9738 |
| scripts/ai-data-02/prepare_service_specialists.py | 3437 |
| scripts/ai-data-02/refine_crack_specialist.py | 1657 |
| scripts/ai-data-02/render_reviewed_regions.py | 1772 |
| scripts/ai-data-02/roboflow-sources.json | 3436 |
| scripts/ai-data-02/selection.py | 1815 |
| scripts/ai-data-02/sign_model.py | 4972 |
| scripts/ai-data-02/smoke_multiservice_observer.py | 3349 |
| scripts/ai-data-02/smoke_observable_api.py | 3067 |
| scripts/ai-data-02/source_profiles.py | 6645 |
| scripts/ai-data-02/studio.py | 14124 |
| scripts/ai-data-02/test_auto_ui.py | 2199 |
| scripts/ai-data-02/test_autolabel.py | 12429 |
| scripts/ai-data-02/test_canvas.py | 665 |
| scripts/ai-data-02/test_crack_specialist.py | 2183 |
| scripts/ai-data-02/test_grounding.py | 6970 |
| scripts/ai-data-02/test_grounding_catalog.py | 7678 |
| scripts/ai-data-02/test_grounding_ui.py | 2631 |
| scripts/ai-data-02/test_multiservice_data.py | 889 |
| scripts/ai-data-02/test_multiservice_evaluation.py | 932 |
| scripts/ai-data-02/test_observer_quality.py | 2335 |
| scripts/ai-data-02/test_quick_review.py | 1871 |
| scripts/ai-data-02/test_redesign.py | 1387 |
| scripts/ai-data-02/test_reviewed_scope_packs.py | 1446 |
| scripts/ai-data-02/test_source_profiles.py | 6009 |
| scripts/ai-data-02/test_studio.py | 9432 |
| scripts/ai-data-02/test_trial.py | 10662 |
| scripts/ai-data-02/test_ui.py | 566 |
| scripts/ai-data-02/train_crack_specialist.py | 1877 |
| scripts/ai-data-02/train_multiservice_trial.py | 2555 |
| scripts/ai-data-02/train_observable_stable.py | 2115 |
| scripts/ai-data-02/train_observable_v2.py | 2131 |
| scripts/ai-data-02/train_service_specialist.py | 4828 |
| scripts/ai-data-02/train_signs_trial.py | 2569 |
| scripts/ai-data-02/trial.py | 21930 |
| server/scripts/ai01/build_quality.py | 16358 |
| server/scripts/ai01/dataset_import.py | 35757 |
| server/scripts/ai01/dataset_package.py | 4927 |
| server/scripts/ai01/fast_review.py | 21584 |
| server/scripts/ai01/label_browser.py | 17398 |
| server/scripts/ai01/prepare_dataset.py | 28192 |
| server/scripts/ai01/prepared_dataset.py | 2784 |
| server/scripts/ai01/quality_cases.py | 1663 |
| server/scripts/ai01/quality_review.py | 19791 |
| server/scripts/ai01/review_bridge.py | 15393 |
| server/scripts/ai01/solo_review.py | 14241 |
| server/scripts/ai01/task04a.py | 12836 |
| server/scripts/ai01/task04a_compare.py | 5215 |
| server/scripts/ai01/task04a_compare_strict.py | 5221 |
| server/scripts/ai01/task04a_finalize.py | 9061 |
| server/scripts/ai01/task04a_finalize_strict.py | 9285 |
| server/scripts/ai01/task04a_strict.py | 13516 |
| server/scripts/ai01/train_prepared.py | 8571 |
| server/scripts/ai01/uploaded_dataset.py | 18569 |
| server/scripts/ai01/validate_fixgo_dataset.py | 4661 |
| server/scripts/ai01/verify_integrity.py | 2361 |


`ai-service/runs/classify/fixgo_cls_v1/args.yaml` — VERIFIED_CODE

```yaml
task: classify
mode: train
model: yolov8n-cls.pt
data: /home/vanvi/Work/do-an-fix-go-tho-tot/ai-service/dataset
epochs: 5
time: null
patience: 100
batch: 16
imgsz: 224
save: true
save_period: -1
cache: false
device: ''
workers: 8
project: /home/vanvi/Work/do-an-fix-go-tho-tot/ai-service/runs/classify
name: fixgo_cls_v1
exist_ok: true
pretrained: true
cls_remap: true
optimizer: auto
verbose: true
seed: 0
deterministic: true
single_cls: false
rect: false
cos_lr: false
close_mosaic: 10
resume: false
amp: true
fraction: 1.0
profile: false
freeze: null
multi_scale: 0.0
compile: false
channels_last: null
overlap_mask: true
mask_ratio: 4
dropout: 0.0
val: true
split: val
save_json: false
conf: null
iou: 0.7
max_det: 300
quantize: null
dnn: false
plots: true
nms: null
source: null
vid_stride: 1
stream_buffer: false
visualize: false
augment: false
agnostic_nms: false
classes: null
retina_masks: false
embed: null
show: false
save_frames: false
save_txt: false
save_conf: false
save_crop: false
show_labels: true
show_conf: true
show_boxes: true
line_width: null
format: torchscript
optimize: false
dynamic: false
simplify: true
opset: null
workspace: null
lr0: 0.01
lrf: 0.01
momentum: 0.937
weight_decay: 0.0005
warmup_epochs: 3.0
warmup_momentum: 0.8
warmup_bias_lr: 0.1
distill_model: null
dis: 6.0
box: 7.5
cls: 0.5
cls_pw: 0.0
dfl: 1.5
pose: 12.0
kobj: 1.0
rle: 1.0
angle: 1.0
dlog: 1.0
dgrad: 0.5
dlam: 1.0
nbs: 64
hsv_h: 0.015
hsv_s: 0.7
hsv_v: 0.4
degrees: 0.0
translate: 0.1
scale: 0.5
shear: 0.0
perspective: 0.0
flipud: 0.0
fliplr: 0.5
bgr: 0.0
mosaic: 1.0
mixup: 0.0
cutmix: 0.0
copy_paste: 0.0
copy_paste_mode: flip
auto_augment: randaugment
erasing: 0.4
cfg: null
tracker: tracktrack.yaml
save_dir: /home/vanvi/Work/do-an-fix-go-tho-tot/ai-service/runs/classify/fixgo_cls_v1

```

`ai-service/runs/classify/fixgo_cls_v1/results.csv` — VERIFIED_CODE

```csv
epoch,time,train/loss,metrics/accuracy_top1,metrics/accuracy_top5,val/loss,lr/pg0,lr/pg1,lr/pg2
1,16.0703,1.03524,1,1,0.0408,0.000327044,0.000327044,0.000327044
2,39.6221,0.08206,1,1,0.00146,0.000529623,0.000529623,0.000529623
3,64.3288,0.03629,1,1,0.00059,0.000600201,0.000600201,0.000600201
4,86.7792,0.01947,1,1,0.00042,0.000406,0.000406,0.000406
5,111.402,0.01044,1,1,0.00065,0.000208,0.000208,0.000208

```


## Hyperparameter/source/output declarations của detection trial scripts

Các dòng sau là cấu hình source, không chứng minh job từng chạy thành công hoặc dữ liệu còn sẵn. --help cũng không gọi để tránh import side effects; không chạy training script.

### `scripts/ai-data-02/train_crack_specialist.py` — VERIFIED_CODE, NOT RUN

```text
11: OUT=BASE/'04-training/fixgo-crack-reviewed-v5'
20: weights=__import__('pathlib').Path(__file__).resolve().parents[2]/'ai-service/weights/yolov8n.pt'
21: settings={'epochs':25,'patience':7,'imgsz':416,'batch':8,'device':'cpu','workers':0,'optimizer':'AdamW','lr0':.001,'lrf':.1,'weight_decay':.0005,'warmup_epochs':2,'warmup_bias_lr':.001,'freeze':10,'mosaic':0,'mixup':0,'scale':.1,'translate':.03,'fliplr':.5,'hsv_h':.01,'hsv_s':.2,'hsv_v':.2,'seed':42,'deterministic':True}
23: start=time.time();model=YOLO(str(weights));model.train(data=str(DATA/'data.yaml'),project=str(OUT),name='candidate',exist_ok=False,plots=True,**settings);verify()
24: (OUT/'run.json').write_text(json.dumps({'weights':str(model.trainer.save_dir/'weights/best.pt'),'elapsedSeconds':time.time()-start,'productionActivated':False},indent=2)+'\n')
```
### `scripts/ai-data-02/train_multiservice_trial.py` — VERIFIED_CODE, NOT RUN

```text
11: DATA=BASE/'02-curated/fixgo-multiservice-ai-v1/data.yaml'
12: OUT=BASE/'04-training/fixgo-multiservice-v1'
18: p=argparse.ArgumentParser();p.add_argument('--stage',choices=['head','finetune'],required=True);a=p.parse_args();torch.set_num_threads(2)
24: if a.stage=='head':initial=Path(__file__).resolve().parents[2]/'ai-service/weights/yolov8n.pt';settings={'epochs':20,'freeze':10,'lr0':.001}
25: else:initial=Path(json.loads((OUT/'head-run.json').read_text())['weights']);settings={'epochs':15,'freeze':0,'lr0':.0001}
27: model.train(data=str(DATA),device='cpu',imgsz=320,batch=8,workers=0,optimizer='AdamW',lrf=.1,weight_decay=.0005,warmup_epochs=2,warmup_bias_lr=(.01 if a.stage=='head' else .0001),
31: report={'stage':a.stage,'weights':str(Path(model.trainer.save_dir)/'weights/best.pt'),'settings':settings,'initialWeights':str(initial),'initialWeightsSha256':hashlib.sha256(initial.read_bytes()).hexdigest(),'elapsedSeconds':round(time.time()-started,1),'ultralytics':ultralytics.__version__,'torch':torch.__version__,'dataUnchanged':True,'labelStatus':'AI_UNVERIFIED','independentTest':False}
```
### `scripts/ai-data-02/train_observable_stable.py` — VERIFIED_CODE, NOT RUN

```text
12: OUT=BASE/'04-training/fixgo-observable-v3-stable'
19: verify();torch.set_num_threads(2);OUT.mkdir(parents=True);bundle=BASE/'05-models/fixgo-observable-v1';m=json.loads((bundle/'model-manifest.json').read_text());initial=bundle/m['weights']
21: settings={'epochs':12,'patience':4,'imgsz':320,'batch':8,'device':'cpu','workers':0,'optimizer':'AdamW','lr0':.0001,'lrf':.1,'weight_decay':.0005,'warmup_epochs':1,'warmup_bias_lr':.0001,'freeze':10,'mosaic':0,'mixup':0,'scale':.05,'translate':.02,'fliplr':.5,'hsv_h':.01,'hsv_s':.2,'hsv_v':.15,'seed':42,'deterministic':True}
25: model.train(data=str(DATA/'data.yaml'),project=str(OUT),name='candidate',plots=True,exist_ok=False,**settings);verify()
26: (OUT/'run.json').write_text(json.dumps({'weights':str(Path(model.trainer.save_dir)/'weights/best.pt'),'elapsedSeconds':time.time()-start,'dataUnchanged':True,'productionActivated':False},indent=2)+'\n')
```
### `scripts/ai-data-02/train_observable_v2.py` — VERIFIED_CODE, NOT RUN

```text
12: OUT=BASE/'04-training/fixgo-observable-v2'
21: bundle=BASE/'05-models/fixgo-observable-v1';m=json.loads((bundle/'model-manifest.json').read_text());weights=bundle/m['weights']
23: settings={'epochs':20,'patience':5,'imgsz':416,'batch':8,'device':'cpu','workers':0,'optimizer':'AdamW','lr0':.0002,'lrf':.1,'weight_decay':.0005,'warmup_epochs':2,'warmup_bias_lr':.0002,'freeze':0,'mosaic':0,'mixup':0,'scale':.15,'translate':.05,'fliplr':.5,'hsv_h':.01,'hsv_s':.3,'hsv_v':.2,'seed':42,'deterministic':True}
25: start=time.time();model=YOLO(str(weights));model.train(data=str(DATA/'data.yaml'),project=str(OUT),name='candidate',plots=True,exist_ok=False,**settings);verify()
26: report={'weights':str(Path(model.trainer.save_dir)/'weights/best.pt'),'elapsedSeconds':round(time.time()-start,1),'dataUnchanged':True,'labelStatus':'AI_AND_SOURCE_UNVERIFIED','productionActivated':False}
```
### `scripts/ai-data-02/train_service_specialist.py` — VERIFIED_CODE, NOT RUN

```text
14: ROOT=Path(__file__).resolve().parents[2]
21: settings={'epochs':25 if code=='water_spray' else 35,'patience':7,'imgsz':320,'batch':8,'device':'cpu','workers':0,'optimizer':'AdamW','lr0':.001,'lrf':.1,'weight_decay':.0005,'warmup_epochs':1,'warmup_bias_lr':.001,'freeze':10,'mosaic':0,'mixup':0,'scale':.05,'translate':.02,'fliplr':.5,'hsv_h':.01,'hsv_s':.2,'hsv_v':.15,'seed':42,'deterministic':True}
22: initial=ROOT/'ai-service/weights/yolov8n.pt';(out/'request.json').write_text(json.dumps({'initialWeightsSha256':sha(initial.read_bytes()),'dataPinsSha256':sha((data/'SHA256SUMS.json').read_bytes()),'settings':settings},indent=2)+'\n');start=time.time();model=YOLO(str(initial));model.train(data=str(data/'data.yaml'),project=str(out),name='candidate',exist_ok=False,plots=True,**settings)
23: weights=Path(model.trainer.save_dir)/'weights/best.pt';model=YOLO(str(weights));pred={}
31: p=argparse.ArgumentParser();p.add_argument('code',choices=list(META));main(p.parse_args().code)
```
### `scripts/ai-data-02/train_signs_trial.py` — VERIFIED_CODE, NOT RUN

```text
11: ROOT=Path('/home/vanvi/Work/datasetai')
12: DATA=ROOT/'02-curated/fixgo-signs-dev-v2/data.yaml'
14: OUT=ROOT/'04-training/signs-managed-v1'
21: p=argparse.ArgumentParser();p.add_argument('--experiment',choices=['frozen','finetune'],required=True);a=p.parse_args()
26: settings={'frozen':dict(freeze=10,lr0=.001,epochs=40),'finetune':dict(freeze=0,lr0=.0001,epochs=40)}[a.experiment]
29: model.train(data=str(DATA),device='cpu',workers=0,batch=4,imgsz=480,optimizer='AdamW',lrf=.1,weight_decay=.0005,warmup_epochs=3,warmup_bias_lr=.01,
33: result={'experiment':a.experiment,'elapsedSeconds':round(time.time()-start,2),'settings':settings,'initialWeights':str(initialization),'initialWeightsSha256':hashlib.sha256(initialization.read_bytes()).hexdigest(),'imgsz':480,'modelPath':str(Path(model.trainer.save_dir)/'weights/best.pt'),'datasetUnchanged':True,'ultralytics':ultralytics.__version__,'torch':torch.__version__,'independentTest':False}
```
