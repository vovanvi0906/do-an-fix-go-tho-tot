# FIXGO — AI SERVICE AS-IS AUDIT

Ngày: **04/12/2026, Asia/Ho_Chi_Minh**. Báo cáo độc lập cho agent không có workspace.

## 1. Executive Summary

**AS-IS:** FixGo có model AI thật để phân loại danh mục và so khớp đối tượng ảnh; backend quyết định dịch vụ bằng catalog PostgreSQL cùng thông tin khách xác nhận. Chưa đủ bằng chứng để cam kết nhận diện chính xác mọi đối tượng hay tự chốt dịch vụ từ ảnh.

Runtime local 04/12/2026: CLIP ViT-B/32, YOLO classifier, YOLO COCO và multiservice observer đã load. CLIP là thành phần chính quyết định target V2; YOLO classifier phân loại 6 category, không nhận diện 70 target. Observer thực sự chạy detector pixel nhưng chỉ cho phép xuất crack (vết nứt), luôn mang AI_UNVERIFIED. Optional joint visual object/sign detector chưa load.

Database đọc trong transaction READ ONLY: 6 category, 70 target đều active, 693 service, 0 symptom, 0 symptom-service mapping, 0 AIAnalysis. Smoke backend xác nhận symptom catalog đang tắt; xác nhận target vẫn lấy được dịch vụ mà không cần phát hiện hư hỏng.

Benchmark ngày27/11/2026 trên75 ảnh thực có nhãn AI/nguồn:23 auto-pick=14 đúng+9 sai;24 ambiguous;28 không có target candidates. Auto accuracy60,87%, coverage30,67%, đúng auto trên toàn tập18,67%; Top3 hit26/75=34,67%. Không gọi đây là expert-validated production accuracy.

Phát hiện chất lượng dữ liệu quan trọng: category dataset synthetic có210 nhóm ảnh trùng byte giữa split; log validation100% vì vậy không đại diện ảnh thực. Benchmark7 fixtures chứa dự đoán và latency giả lập → MOCK, loại khỏi quality evidence.

Chỉ audit: không thay source/model/weights/config/threshold/DB/branch, không cài dependencies/training, không restart. Chỉ ghi file báo cáo được yêu cầu. Không gọi FaceID/BEFORE-AFTER. Inference chỉ vào bộ nhớ; không cloud upload/booking.

## 2. Project Snapshot

| Thuộc tính | Giá trị |
| --- | --- |
| Workspace | /home/vanvi/Work/do-an-fix-go-tho-tot |
| Branch | vanvi-update |
| HEAD | bb32c0e2788735a64ed616cedffc966a76a1bd98 |
| Ngày | 04/12/2026, Asia/Ho_Chi_Minh |
| Runtime | Linux, Python3.14, backend Node20.20.2, ports8000/3000 |
| Git | Có thay đổi trước audit, không coi HEAD là toàn bộ source hiện tại |
| AGENTS.md | Không tìm thấy bằng rg --files trong workspace; ignored/outside không được suy rộng |
| Scope | Local runtime; production/mobile UI NOT_VERIFIED |

Working tree quan sát (phần mã nguồn đã dirty từ trước audit):
```text
 M customer-app/app/(user)/order/[id].jsx
 M server/src/modules/orders/orders.controller.js
 M server/src/modules/orders/orders.service.js
 M server/src/modules/workers/face/face-core.service.js
 M worker-app/__tests__/apiClient.test.js
 M worker-app/__tests__/faceCoreFlow.test.js
 M worker-app/__tests__/faceScreen.test.js
 M worker-app/__tests__/workerActiveOrder.test.js
 M worker-app/app/(worker)/(tabs)/index.jsx
 M worker-app/src/features/face-verification/hooks/useFaceVerification.js
 M worker-app/src/features/face-verification/services/proof.js
 M worker-app/src/services/api/apiClient.js
?? customer-app/__tests__/orderReview.test.js
?? customer-app/src/features/orders/components/OrderReviewCard.jsx
?? server/src/modules/orders/worker-offers.js
?? server/src/modules/orders/worker-offers.spec.js
?? worker-app/__tests__/serverClock.test.js
?? worker-app/__tests__/workerOfferRecovery.test.js
?? worker-app/src/features/orders/hooks/useWorkerOfferRecovery.js
?? worker-app/src/utils/serverClock.js

```

OrdersController/OrdersService đang dirty trước audit. Kết luận source dựa working tree, có smoke kiểm hành vi resident; không khẳng định mọi byte resident trùng HEAD.

## 3. Current Feature Inventory

| Feature | Trạng thái | Bằng chứng/giới hạn |
| --- | --- | --- |
| Category classification | IMPLEMENTED + RUNTIME_VERIFIED | CLIP+YOLO; thresholds tại Python và NestJS |
| Target matching/Top3/abstention | IMPLEMENTED + RUNTIME_VERIFIED | CLIP cosine theo category, margin .01; smoke |
| Focus crop | IMPLEMENTED / NOT_VERIFIED cloud path | PIL crop trên backend upload; lỗi fallback ảnh gốc |
| Services theo confirmed target | IMPLEMENTED + RUNTIME_VERIFIED | Backend smoke trả12 services cho đường ống |
| Crack bbox proposals | IMPLEMENTED + RUNTIME_VERIFIED | D007 trả crack; độ đúng bbox không expert verified |
| 9 general sign codes | PARTIAL / UNUSED output | Weights vẫn predict, release disables output |
| Joint visual evidence→service | IMPLEMENTED / UNUSED runtime | visual_service=false, approved mapping0 |
| User symptoms→service | IMPLEMENTED / UNUSED catalog runtime | flag false; legacy rules và manual service còn |
| Root cause/severity | NOT_IMPLEMENTED trong V2 traced | Không có engine xác nhận nguyên nhân/mức độ |
| Scan AIAnalysis history | NOT_IMPLEMENTED trong traced chain | Schema có, không thấy write, DB0 |
| Admin labels/import/export | IMPLEMENTED / NOT_VERIFIED live UI | AI01 bridge + role gating |
| Admin train/eval/deploy jobs | NOT_IMPLEMENTED Web | Management status explicit supported:false; CLI có |
| 7-record benchmark | MOCK | simulated_latency_ms + predetermined predictions |

## 4. Source Code Inventory

Cây rút gọn:
```text
ai-service/
  main.py, clip_classifier.py, category_helper.py, target_helper.py
  target_catalog.py, service_catalog.py
  recommendation/{router,schemas,image_utils,category_classifier,target_matcher,
    catalog_manager,visual_detector,observable_candidate,multiservice_observer}.py
  weights/{yolov8n-cls-fixgo.pt,yolov8n.pt,multiservice-observer-v*/...}
  dataset/{train,val,test}/<category>/, training/, runs/classify/, eval/
server/
  src/modules/{orders/diagnosis,ai,services,symptoms,admin,ai01-review}/
  src/infrastructure/external/ai/, src/config/cloudinary.config.js
  prisma/{schema.prisma,migrations}/, scripts/ai01/, test/
customer-app/
  src/features/home/{hooks,components/ai-scan,screens}/
  src/components/diagnosis/, src/services/api/ai*
  src/screens/order/DiagnoseScreen.jsx, app/(user)/booking/
client/src/features/{services,symptoms}/, pages/{ai01-review,test-ai}/
scripts/ai-data-02/
docs/{ai-audit,ai-thesis-audit,ai-data-02,implementation/ai-recommendation}/
/home/vanvi/Work/datasetai/{01-raw,02-curated,03-tests,04-training,05-models}/
```
| File + symbol + dòng | Logic/runtime role |
| --- | --- |
| `ai-service/main.py:4` — `lifespan` | Runtime entrypoint, load model, V1 và đăng ký V2; health. |
| `ai-service/clip_classifier.py:95` — `load_clip` | CLIP CPU; embeddings, dynamic target fetch, legacy target/subservice helpers. |
| `ai-service/recommendation/router.py:37` — `diagnose_v2` | Orchestrator V2, category/target/visual/observer, telemetry. |
| `ai-service/recommendation/category_classifier.py:51` — `evaluate_categories` | Score fusion, text boost và category gate. |
| `ai-service/recommendation/target_matcher.py:28` — `match_targets` | Category-filtered cosine Top3, nonvisual exclusion, margin. |
| `ai-service/recommendation/catalog_manager.py:87` — `publish_catalog_snapshot` | Snapshot metadata+embeddings atomic, hash version. |
| `ai-service/recommendation/image_utils.py:12` — `decode_image_to_cv2` | Bytes/base64/URL/local path decode. |
| `ai-service/recommendation/visual_detector.py:54` — `load_visual_detector` | Joint object/sign detector, reviewed manifest required, currently inactive. |
| `ai-service/recommendation/observable_candidate.py:43` — `load_candidate` | Sign-only expert loader/inference. |
| `ai-service/recommendation/multiservice_observer.py:109` — `scope_observations` | 2 experts, enabled signs, context and output gates. |
| `server/src/modules/orders/orders.controller.js:68` — `@Post('diagnose')` | Public diagnose/upload; API binding. |
| `server/src/modules/orders/orders.service.js:100` — `async diagnose` | Read-only resolver; createOrder riêng ghi transaction. |
| `server/src/modules/orders/diagnosis/diagnosis-resolver.js:108` — `resolveDiagnosis` | Canonical IDs, active catalog, target/user confirmation, service decision. |
| `server/src/modules/orders/diagnosis/diagnosis-payload-builder.js:5` — `createInitialResult` | Default manual/unavailable payload. |
| `server/src/modules/orders/diagnosis/diagnosis-input-validator.js:12` — `validateDiagnosisInput` | Answers whitelist and exclusivity. |
| `server/src/modules/orders/diagnosis/service-ranker.js:18` — `rankServices` | Rule scoring, not ML service inference. |
| `server/src/modules/orders/diagnosis/visual-service-resolver.js:10` — `resolveVisualServices` | Approved joint spatial evidence→symptom mappings. |
| `server/src/modules/orders/diagnosis/observable-evidence.js:10` — `observableEvidenceFromAI` | Validate unverified observer response separately. |
| `server/src/modules/orders/diagnosis/diagnosis-upload.interceptor.js:14` — `validateDiagnosisImage` | MIME/magic/10MB, crop then Cloudinary. |
| `server/src/modules/orders/diagnosis/crop-focus-image.js:48` — `cropBufferToFocus` | PIL child crop, fallback original. |
| `server/src/infrastructure/external/ai/fastapi-ai.client.js:30` — `diagnoseIncident` | V2→V1 transport fallback,15s each. |
| `server/src/modules/services/services.service.js:43` — `getTargets` | Prisma active catalog reads. |
| `server/src/modules/symptoms/symptom-catalog.js:94` — `recommendServices` | Approved target-bound symptom mapping rank. |
| `server/src/modules/admin/admin.service.js:1004` — `notifyAiServiceSync` | Target CRUD and best-effort sync. |
| `server/src/modules/ai01-review/ai01-review.service.js:17` — `management_status` | Admin labeling bridge; explicit no model lifecycle integration. |
| `customer-app/src/services/api/aiService.ts:28` — `diagnoseIssueImage` | Multipart/JSON, retry and response validation. |
| `customer-app/src/features/home/hooks/useAiScanFlow.ts:16` — `useAiScanFlow` | Camera/library/focus/loading/results state. |
| `customer-app/src/components/diagnosis/DiagnosisChoices.jsx:12` — `DiagnosisChoices` | Target/category/symptom/service follow-ups. |
| `customer-app/src/components/diagnosis/VisualAnalysisSummary.jsx:13` — `VisualAnalysisSummary` | Sign bbox display and local dismiss. |
| `customer-app/src/features/home/screens/HomeScreen.tsx:208` — `handleConfirmAiBooking` | Map selected diagnosis to booking route. |

Độ bao phủ: đã truy source của entrypoints, helpers, resolvers, UI scan, training/evaluation và artifacts liên quan; không tuyên bố đã review từng dòng mọi file toàn repo. Tìm rộng các nhóm keyword theo yêu cầu, rồi truy dependencies; inventory file không đồng nghĩa runtime sử dụng. Những phần chưa đủ bằng chứng được ghi NOT_VERIFIED.

### Tìm kiếm rộng theo nhóm từ khóa

Số file rg tìm thấy trong workspace theo ignore rules hiện tại, loại chính báo cáo và lockfiles; chuỗi con/case-insensitive. Không đồng nghĩa các file là runtime dependencies.

| Keyword | File count |
| --- | --- |
| ai | 1474 |
| recommendation | 136 |
| diagnosis | 184 |
| diagnose | 147 |
| recognition | 46 |
| classification | 70 |
| detection | 159 |
| target | 584 |
| category | 620 |
| service | 1187 |
| symptom | 192 |
| damage | 28 |
| defect | 46 |
| visual_service | 30 |
| confidence | 216 |
| embedding | 125 |
| clip | 174 |
| yolo | 205 |
| inference | 200 |
| catalog | 393 |


## 5. Current System Architecture

```mermaid
flowchart LR
 C[Customer Expo] -->|multipart hoặc JSON URL| B[NestJS Orders]
 B -->|optional focus crop + upload| S[Cloudinary]
 B -->|JSON imageUrl description| A[FastAPI V2]
 A -->|GET service-targets on load/sync| B
 A --> CL[CLIP CPU]
 A --> Y[YOLO category]
 CL --> F[Category fusion]
 Y --> F
 F --> T[Target cosine Top3 in category]
 CL --> T
 A --> O[General + crack observer]
 A -. inactive .-> V[Joint object sign detector]
 T --> B
 O -->|AI_UNVERIFIED proposals| B
 V -. spatial evidence .-> B
 B <--> D[(PostgreSQL catalog)]
 B -->|options services questions| C
 C -->|confirm selections| B
 C --> Q[Booking create route]
 Q --> B
 AD[Admin Web] --> B
 B -. target change sync .-> A
```

CLIP subservice helper tồn tại và tính embedding static nhưng V2 không trả suggestedService trực tiếp. Backend không tự tin một serviceId model để tạo đơn. Observer schema khác joint visual evidence: không dùng unverified crack proposal để tự xác nhận symptom hay mapping dịch vụ.

## 6. End-to-End Data Flow

```mermaid
sequenceDiagram
 actor U as Khách
 participant C as Customer app
 participant B as NestJS
 participant S as Cloudinary
 participant A as FastAPI V2
 participant D as PostgreSQL
 U->>C: Camera/library và focus
 C->>B: POST diagnose-upload image,description,answers
 B->>B: MIME/magic/10MB; crop nếu hợp lệ
 B->>S: Store image
 S-->>B: URL
 B->>D: Active categories
 B->>A: JSON imageUrl, description
 A->>S: GET image bytes
 A->>A: Decode CLIP YOLO fusion target observer
 A-->>B: Category target candidates evidence
 B->>D: Active targets/services theo category
 B-->>C: needs_more_info/manual/unavailable
 U->>C: Xác nhận/sửa category và target
 C->>B: POST diagnose URL + categoryId,targetId
 Note over B,A: categoryId đã xác nhận thì bỏ inference
 B->>D: Services theo target; symptoms nếu flag bật
 B-->>C: Service list/questions
 U->>C: Chọn symptom hoặc service
 C->>B: POST diagnose với answers
 B->>D: Validate mapping/category/target/service active
 B-->>C: suggested, service và giá
 U->>C: Xác nhận sang booking
 C->>B: POST orders với auth, address/GPS/IDs
 B->>D: Revalidate catalog; order/status/ISSUE image transaction
 Note over B,D: Audit không chạy bước ghi order
```

HTTP URL ảnh bỏ upload, gọi /orders/diagnose JSON. Initial description rỗng; mô tả không bắt buộc. Mỗi lựa chọn gọi diagnosis mới, nhưng có categoryId thì backend không gọi AI. Network ERR_NETWORK upload retry một lần; chưa có idempotency key của upload helper. Thao tác upload cloud trong flow thật có side effect; audit dùng bytes trực tiếp vào FastAPI và path ảnh sẵn trên máy, không cloud.

## 7. AI Model Inventory

| Model | Architecture/framework | Input→Output | Nguồn/training | Load/use |
| --- | --- | --- | --- | --- |
| CLIP openai/clip-vit-base-patch32 | ViT-B/32 + text transformer, Transformers/PyTorch, projection512 | RGB224×224; text token max77; embedding[1,512]/[N,512], category[1,7] | Hugging Face pretrained, không fine-tune CLIP FixGo trong traced code | CPU explicit; RUNTIME_VERIFIED |
| FixGo category | YOLOv8n-cls Ultralytics/PyTorch |224×224 preprocessing, probs6; không bbox | Custom train category synthetic từ pretrained ImageNet cls | Load+V2 predict verified; device không explicit trong predict |
| COCO detector | YOLOv8n detect |Img size default640 tùy runtime, boxes/conf/classes80; raw output shape framework dependent | Pretrained COCO | Loaded, UNUSED target V2; passed before-after ngoài scope |
| General observer | YOLOv8n detect custom10 signs |CPU320; normalized bbox/sign scores | AI-labeled728 image development | Expert loaded/predict;9 owned codes output disabled |
| Crack expert | YOLOv8n detect1 sign |CPU416; crack bbox | Research source masks/reviewed scopes | Loaded và crack output verified |
| Optional VisualDetector | Ultralytics detect joint object/sign |Manifest imgsz128..1280; object/sign bbox | Reviewed evaluation + checksum required | Not loaded; active weights NOT_VERIFIED |
| Grounding DINO Studio | AutoModelForZeroShotObjectDetection CPU/local-only |image+prompt→text-grounded boxes | Pretrained local; labeling tool | IMPLEMENTED tooling; UNUSED main V2; live model NOT_VERIFIED |
| Other sign trials | YOLO observable v2/v3, burn_mark,water_spray,surface_soiling |Tùy manifest | External trial data/eval | UNUSED active runtime release |

YOLO checkpoint thực có6 lớp: dien_lanh,lam_vuon,other_unclear,sua_dien,sua_nuoc,thiet_bi. Comment “5 classes” sai với artifact. YOLO thiếu giup_viec; CLIP có7 nhóm. Không có segmentation target trong current V2.

General10 signs: broken_part,crack,exposed_conductor,mold_like_growth,peeling_surface,scorched_outlet,socket_damage_or_displacement,stain_or_discoloration,surface_soiling,visible_water. Release includeCodes general loại crack để chuyên gia crack sở hữu code này. General outputs còn lại disabled nhưng inference vẫn chạy.

Artifact hashes đọc trực tiếp:
| Artifact | Version checkpoint | N classes | Bytes | SHA256 | Train args |
| --- | --- | --- | --- | --- | --- |
| ai-service/weights/yolov8n-cls-fixgo.pt | 8.4.188 | 6 | 2974408 | 959d3e9823c55ae0948ce08d75261dca630678d22228404ae03dd4ee7dc7532d | {"task": "classify", "model": "yolov8n-cls.pt", "data": "/home/vanvi/Work/do-an-fix-go-tho-tot/ai-service/dataset", "epochs": 5, "batch": 16, "imgsz": 224, "device": "", "seed": 0} |
| ai-service/weights/yolov8n.pt | 8.0.0.dev0 | 80 | 6549796 | f59b3d833e2ff32e194b5bb8e08d211dc7c5bdf144b90d2c8412c47ccfc83b36 | {"task": "detect", "model": "yolov8n.yaml", "data": "coco.yaml", "epochs": 500, "batch": 16, "imgsz": 640, "device": 0, "seed": 0} |
| ai-service/weights/multiservice-observer-v2-gated/general/weights/best.pt | 8.4.188 | 10 | 6466730 | 69494714549dd0511415798106ce738054c0e0e656c9c637f9d2ffb922ca5d5c | {"task": "detect", "model": "/home/vanvi/Work/datasetai/04-training/fixgo-multiservice-v1/head/weights/best.pt", "data": "/home/vanvi/Work/datasetai/02-curated/fixgo-multiservice-ai-v1/data.yaml", "epochs": 15, "batch": 8, "imgsz": 320, "device": "cpu", "seed": 42} |
| ai-service/weights/multiservice-observer-v2-gated/crack/weights/best.pt | 8.4.188 | 1 | 6470954 | 09752b4af514bc59a6c365ca3c63a546ac9e18f182dd6c4349453c298137e86e | {"task": "detect", "model": "/home/vanvi/Work/datasetai/04-training/fixgo-crack-reviewed-v5/candidate/weights/best.pt", "data": "/home/vanvi/Work/datasetai/02-curated/fixgo-crack-reviewed-v5/data.yaml", "epochs": 8, "batch": 8, "imgsz": 416, "device": "cpu", "seed": 42} |

CLIP local cache:
| File | Bytes | SHA256 |
| --- | --- | --- |
| /home/vanvi/.cache/huggingface/hub/models--openai--clip-vit-base-patch32/snapshots/c237dc49a33fc61debc9276459120b7eac67e7ef/model.safetensors | 605157884 | 99d28a652e6ec46629ab7047a0ac82c69b1fe11e0ce672c43af65d3a9a3fc05d |
| /home/vanvi/.cache/huggingface/hub/models--openai--clip-vit-base-patch32/snapshots/3d74acf9a28c67741b2f4f2ea7635f0aaf6f0268/pytorch_model.bin | 605247071 | a63082132ba4f97a80bea76823f544493bffa8082296d62d71581a4feff1576f |
| /home/vanvi/.cache/huggingface/hub/models--openai--clip-vit-base-patch32/snapshots/3d74acf9a28c67741b2f4f2ea7635f0aaf6f0268/config.json | 4186 | b575ef3c36f2a057fa19e221650105052d61cc9c1a972ec15019c6261ec98770 |
| /home/vanvi/.cache/huggingface/hub/models--openai--clip-vit-base-patch32/snapshots/3d74acf9a28c67741b2f4f2ea7635f0aaf6f0268/preprocessor_config.json | 316 | 910e70b3956ac9879ebc90b22fb3bc8a75b6a0677814500101a4c072bd7857bd |

Hai CLIP revisions tồn tại; main loader from_pretrained không pin revision. Cache tồn tại không chứng minh resident revision chính xác; public health không cung cấp checksum CLIP. Không gọi protected debug để lấy resident provenance.

Installed package metadata venv (không phải cam kết lock mọi phiên bản):

```json
{
  "torch": "2.14.1",
  "ultralytics": "8.4.188",
  "transformers": "5.20.2",
  "fastapi": "0.162.0",
  "opencv-python-headless": "5.0.0.93"
}
```

Licensing: crack manifest researchOnly=true/commercialProductionEligible=false. Full per-image source rights và model cards chưa đối chiếu đủ → NOT_VERIFIED. Không coi comment Roboflow/Kaggle là bằng chứng quyền sử dụng. FaceID/PAD artifacts bị loại khỏi inventory chức năng này.

### Danh sách COCO classes và model thử nghiệm lịch sử

COCO class map80 từ checkpoint (đối chiếu trực tiếp, không phải taxonomy70 target FixGo):

| Index | Class |
| --- | --- |
| 0 | person |
| 1 | bicycle |
| 2 | car |
| 3 | motorcycle |
| 4 | airplane |
| 5 | bus |
| 6 | train |
| 7 | truck |
| 8 | boat |
| 9 | traffic light |
| 10 | fire hydrant |
| 11 | stop sign |
| 12 | parking meter |
| 13 | bench |
| 14 | bird |
| 15 | cat |
| 16 | dog |
| 17 | horse |
| 18 | sheep |
| 19 | cow |
| 20 | elephant |
| 21 | bear |
| 22 | zebra |
| 23 | giraffe |
| 24 | backpack |
| 25 | umbrella |
| 26 | handbag |
| 27 | tie |
| 28 | suitcase |
| 29 | frisbee |
| 30 | skis |
| 31 | snowboard |
| 32 | sports ball |
| 33 | kite |
| 34 | baseball bat |
| 35 | baseball glove |
| 36 | skateboard |
| 37 | surfboard |
| 38 | tennis racket |
| 39 | bottle |
| 40 | wine glass |
| 41 | cup |
| 42 | fork |
| 43 | knife |
| 44 | spoon |
| 45 | bowl |
| 46 | banana |
| 47 | apple |
| 48 | sandwich |
| 49 | orange |
| 50 | broccoli |
| 51 | carrot |
| 52 | hot dog |
| 53 | pizza |
| 54 | donut |
| 55 | cake |
| 56 | chair |
| 57 | couch |
| 58 | potted plant |
| 59 | bed |
| 60 | dining table |
| 61 | toilet |
| 62 | tv |
| 63 | laptop |
| 64 | mouse |
| 65 | remote |
| 66 | keyboard |
| 67 | cell phone |
| 68 | microwave |
| 69 | oven |
| 70 | toaster |
| 71 | sink |
| 72 | refrigerator |
| 73 | book |
| 74 | clock |
| 75 | vase |
| 76 | scissors |
| 77 | teddy bear |
| 78 | hair drier |
| 79 | toothbrush |

Có **custom object detectors thử nghiệm** trong evidence25/11/2026, cần phân biệt với model active:
- ai01-task04a-strict-v2: YOLOv8n detect5classes may-lanh-dieu-hoa,voi-nuoc-voi-sen,tu-lanh-tu-lanh-side-by-side,o-cam-dien,may-giat-may-giat-say; old artifact path /home/vanvi/Work/datasetai/03-experiments/ai01-task04a-strict-v2/training/weights/best.pt; old SHA898293e8446b7ad08d52132a8a95525ea967474f1ce7d49dce40b97a0bdda9fd,bytes6463082.
- ai01-task04a-v1: detect7classes theo historical model-artifacts.json; cả old best/last paths hiện **không tồn tại** tại vị trí ghi trong báo cáo cũ. Current SHA/classes resident NOT_VERIFIED; không active V2.
- Các trial này là bằng chứng dự án từng train object model phạm vi hẹp, nên không kết luận “dự án chưa từng có model target custom”. Kết luận đúng là **không có custom target detector đang active trong main V2** và không có70target-trained active artifact được xác minh.

Grounding DINO local manifest hiện tồn tại tại ~/.local/share/fixgo-models/grounding-dino-tiny/manifest.json, repository IDEA-Research/grounding-dino-tiny,revision a2bb814dd30d776dcf7e30523b00659f4f141c71;CPU,resize shortest640/longest1024,object/sign threshold.3,text.2,NMS.5. Local artifact hash sẽ ghi ở phần kiểm kê dưới; không nạp/predict DINO trong audit. Source scripts/ai-data-02/grounding.py dùng local_files_only=True/trust_remote_code=False. Đây là Studio auto-label tooling, không main scan target classifier.


| Grounding artifact | Bytes | Actual SHA256 | Manifest match |
| --- | --- | --- | --- |
| /home/vanvi/.cache/huggingface/hub/models--IDEA-Research--grounding-dino-tiny/snapshots/a2bb814dd30d776dcf7e30523b00659f4f141c71/model.safetensors | 689359096 | 1a2412ef99bd74bcd3c2a246fa1e48581f8889a1300c9051974741314fc042f3 | True |


## 8. Image Processing Pipeline

Expo ImagePicker quality=.85; camera/library permissions; focus normalized x,y,w,h. Backend upload một ảnh≤10MB, MIME jpg/png/webp cùng magic bytes. cropBufferToFocus dùng PIL ImageOps.exif_transpose, crop và save quality92; child error/code lỗi trả ảnh gốc, không có timeout child rõ trong source; parse crop không hợp lệ bỏ crop.

FastAPI decode bytes/base64/HTTP URL/local path bằng OpenCV IMREAD_COLOR. URL fetch đồng bộ timeout8s. CLIP BGR→RGB→PIL→CLIPProcessor resize/center-crop/normalize theo preprocessor config; embedding toàn ảnh/crop. YOLO có preprocess riêng Ultralytics. Không có quality gate định lượng blur/tối/exposure trong V2; decode hỏng default unavailable, decode được thì vẫn inference rồi score gate.

Không có multi-object crop tự động từ CLIP. Optional joint detector có boxes nhưng runtime inactive. Chọn focus là thao tác khách, không chứng minh hệ thống tự phát hiện nhiều đối tượng.

Boundary đáng rà soát: DTO backend chỉ IsString/IsNotEmpty cho imageUrl; Python nhận HTTP(S) và local paths, chưa thấy allowlist host/private-IP guard, giới hạn bytes/pixels ở Python. Public scan+FastAPI bind0.0.0.0 là điều kiện cần xem xét SSRF/resource exhaustion; internet exposure/exploit NOT_VERIFIED. Audit không thử truy cập input nhạy cảm.
`ai-service/recommendation/image_utils.py:12` — `decode_image_to_cv2`; `ai-service/clip_classifier.py:135` — `_encode_image`; `server/src/modules/orders/diagnosis/crop-focus-image.js:48` — `cropBufferToFocus`

### CLIP preprocessing cache cụ thể

Cache preprocessor_config.json của revision3d74... được đọc trực tiếp. mean/std dưới đây áp dụng normalize channel sau rescale/processor; resident exact revision chưa pin nên không gọi đây là checksum resident.

```json
{
  "crop_size": 224,
  "do_center_crop": true,
  "do_normalize": true,
  "do_resize": true,
  "feature_extractor_type": "CLIPFeatureExtractor",
  "image_mean": [
    0.48145466,
    0.4578275,
    0.40821073
  ],
  "image_std": [
    0.26862954,
    0.26130258,
    0.27577711
  ],
  "resample": 3,
  "size": 224
}
```

BGR→RGB trong clip_classifier.py:_encode_image;processor trả pixel_values shape[1,3,224,224]. ViT config image_size224,patch_size32,hidden768,12layers,12heads; text hidden512,12layers,8heads,max_position_embeddings77,projection512.


## 9. Category Classification Pipeline

V2 category list: sua_dien,sua_nuoc,dien_lanh,thiet_bi,lam_vuon,giup_viec; other_unclear chỉ reject class. CLIP score=softmax(exp(logit_scale)×normalized image·normalized class embedding).

Fusion: không cả hai scores→unavailable; chỉ một→model đó. Có hai và YOLO top other_unclear→chỉ CLIP. Trường hợp khác score[k]=.6×CLIP[k]+.4×YOLO[k], missing class=0. Keyword description match_category_by_keywords nhân score class×1.8; normalize tổng, round4 decimals. Accept top known, không other_unclear, score≥.48 và margin≥.10. Candidates tối đa3, loại unsupported classes.

Backend gate bổ sung: engine=model, score finite0..1, score≥confidenceThreshold default.6 (server/.env .6), map active category ID/slug. Vì vậy Python accepted không đồng nghĩa app accepted. YOLO không có giup_viec, class này bị missing-key dilution trong ensemble khi YOLO top không other_unclear; mức ảnh hưởng chưa ablation.

Category sai loại target đúng trước cosine ranking. Description V2 boost category; không keyword-override target. V1 main.py có logic YOLO/CLIP override/reconciliation khác, CLIP_MIN_CONF .50, CLIP_MIN_MARGIN .15 defaults, target keyword override. Không gộp V1/V2 là cùng một thuật toán.

```text
18:     clip_probs: Optional[Dict[str, float]],
19:     yolo_probs: Optional[Dict[str, float]],
20:     description: Optional[str] = "",
21: ) -> Tuple[Dict[str, float], str]:
22:     if not clip_probs and not yolo_probs:
23:         return {}, "unavailable"
24:     if clip_probs and not yolo_probs:
25:         scores, source = dict(clip_probs), "clip"
26:     elif yolo_probs and not clip_probs:
27:         scores, source = dict(yolo_probs), "yolo"
28:     else:
29:         yolo_top = max(yolo_probs, key=yolo_probs.get)
30:         if yolo_top == "other_unclear":
31:             scores, source = dict(clip_probs), "clip"
32:         else:
33:             w_clip, w_yolo = 0.6, 0.4
34:             all_keys = set(clip_probs) | set(yolo_probs)
35:             scores = {k: w_clip * clip_probs.get(k, 0.0) + w_yolo * yolo_probs.get(k, 0.0) for k in all_keys}
36:             source = "ensemble"
37: 
38:     if description and scores:
39:         matched = match_category_by_keywords(description)
40:         if matched:
41:             k = matched.replace("-", "_")
42:             if k in scores:
43:                 scores[k] = scores[k] * 1.8
44:                 source = f"{source}+text"
45: 
46:     total = sum(scores.values()) or 1.0
47:     normalized = {k: round(v / total, 4) for k, v in scores.items()}
48:     return normalized, source
49: 
50: 
51: def evaluate_categories(
52:     clip_probs: Optional[Dict[str, float]],
53:     yolo_probs: Optional[Dict[str, float]],
54:     description: Optional[str] = "",
55:     min_confidence: float = CATEGORY_MIN_CONFIDENCE,
56:     min_margin: float = CATEGORY_MIN_MARGIN,
57: ) -> Tuple[Optional[str], Optional[float], List[Dict[str, Any]], str]:
58:     scores, source = fuse_category_scores(clip_probs, yolo_probs, description)
59:     if not scores or source == "unavailable":
60:         return None, None, [], "unavailable"
61: 
62:     ranked = sorted(scores.items(), key=lambda x: x[1], reverse=True)
63:     top_label, top_score = ranked[0]
64:     margin = (top_score - ranked[1][1]) if len(ranked) > 1 else top_score
65: 
66:     accepted = (
67:         top_label != "other_unclear"
68:         and top_score >= min_confidence
69:         and margin >= min_margin
70:         and top_label in CATEGORY_NAMES
71:     )
72: 
73:     candidates = [
74:         {
75:             "id": k.replace("_", "-"),
76:             "slug": k.replace("_", "-"),
77:             "name": CATEGORY_NAMES.get(k, k),
78:             "confidence": round(v, 4),
79:             "provenance": source,
80:         }
81:         for k, v in ranked[:3]
82:         if k in CATEGORY_NAMES
83:     ]
84: 
85:     selected_label = top_label.replace("_", "-") if accepted else None
86:     confidence = round(top_score, 4) if accepted else None
87:     return selected_label, confidence, candidates, source
```

## 10. Object Recognition Pipeline

Phương pháp chính: CLIP zero-shot whole-image/text similarity, không custom detector70 targets. Database ServiceTarget.slug là key, id UUID metadata, category.slug giới hạn pool. Metadata lấy /service-targets lúc load/sync; fallback static target_catalog.py.

Text prompt nhiều câu/target: normalize từng CLIP text vector, mean, normalize lần nữa. Image feature normalize L2. Cosine=image_norm @ target_norm.T. V2 match_targets lọc target theo selected category trước ranking; loại visual=false và kiem-tra-khao-sat-su-co-dien (một task phi thị giác). Sort descending Top3. Nếu top similarity<.20 → rỗng; nếu top đạt thì trả3 ứng viên, không lọc riêng từng runner-up<.20. Auto target nếu chỉ một candidate hoặc rounded similarity gap≥.01. Gap kiểm sau rounding4 decimals. Confidence target=clamp((sim+1)/2), không calibrated probability.

Null target có thể do category reject, no candidate, hoặc ambiguous Top3. Không có enum UNKNOWN. OOD chỉ gate scores/other_unclear, không detector OOD dedicated/FAR evaluation. Multiple targets trong một ảnh không được nhận diện từng instance; Top3 là alternatives, không danh sách object instances.

V1 helper predict_target_from_feat dùng softmax trên toàn catalog rồi lọc category, khác V2 cosine. Optional visual path có thể override category khi chỉ một visual category, và target khi aligned visual objects chỉ một targetSlug; runtime disabled nên không dùng làm năng lực đã có.

Backend map AI target slug/UUID vào active target trong category; target chính chỉ được set khi answers.targetId xác nhận. Khách có thể sửa target/category hoặc chụp lại. Nhầm lẫn có cơ chế từ category gate, các thiết bị hình thức gần nhau, wide business taxonomy (phòng/tường/hệ thống) và background/crop toàn ảnh; magnitude từng nguyên nhân chưa đo.

```text
4: 
5: TARGET_MIN_SIMILARITY = 0.20
6: # CLIP logit scale is 100: a 0.01 cosine gap means top-1 is ~e (2.7x) as likely as top-2.
7: # Smaller gaps are reported as ambiguous options for the user, never auto-selected.
8: TARGET_MIN_MARGIN = 0.01
9: # Service tasks without a visible physical object must never be matched from pixels.
10: NON_VISUAL_TARGET_SLUGS = frozenset({"kiem-tra-khao-sat-su-co-dien"})
11: 
12: 
13: def is_visual_target(key: str, meta: Dict[str, Any]) -> bool:
14:     if meta.get("visual") is False:
15:         return False
16:     return key not in NON_VISUAL_TARGET_SLUGS and meta.get("slug") not in NON_VISUAL_TARGET_SLUGS
17: 
18: 
19: def select_target(candidates: List[Dict[str, Any]], min_margin: float = TARGET_MIN_MARGIN) -> Optional[Dict[str, Any]]:
20:     """Auto-select only a clear winner; ties stay as options for the user."""
21:     if not candidates:
22:         return None
23:     if len(candidates) > 1 and candidates[0]["similarity"] - candidates[1]["similarity"] < min_margin:
24:         return None
```

```text
44:     if not filtered_keys:
45:         return []
46: 
47:     if target_embeddings is not None and isinstance(target_embeddings, tuple):
48:         keys, feats = target_embeddings
49:         key_to_idx = {k: i for i, k in enumerate(keys)}
50:         valid_indices = [key_to_idx[k] for k in filtered_keys if k in key_to_idx]
51:         if valid_indices:
52:             sub_feats = feats[valid_indices]
53:             with torch.no_grad():
54:                 cos_sim = (img_feat @ sub_feats.T).squeeze(0)
55:             ranked_pairs = sorted(
56:                 zip(valid_indices, cos_sim.tolist()),
57:                 key=lambda p: p[1],
58:                 reverse=True,
59:             )
60:             if not ranked_pairs or ranked_pairs[0][1] < min_similarity:
61:                 return []
62: 
63:             candidates = []
64:             for idx, sim in ranked_pairs[:top_k]:
65:                 key = keys[idx]
66:                 meta = targets_dict.get(key, {})
67:                 conf = max(0.0, min(1.0, (sim + 1.0) / 2.0))
68:                 candidates.append({
69:                     "targetId": meta.get("id") or key,
70:                     "targetName": meta.get("name", key),
71:                     "targetCategory": meta.get("category", norm_cat),
72:                     "similarity": round(sim, 4),
73:                     "confidence": round(conf, 4),
74:                     "provenance": "clip_target_similarity",
75:                 })
76:             return candidates
77: 
78:     return []
```

```text
32:     inputs = _processor(text=prompts, return_tensors="pt", padding=True)
33:     txt_feat = _to_tensor(_model.get_text_features(**inputs))
34:     txt_feat = txt_feat / txt_feat.norm(dim=-1, keepdim=True)
35:     mean_feat = txt_feat.mean(dim=0, keepdim=True)
36:     return mean_feat / mean_feat.norm(dim=-1, keepdim=True)
37: 
38: 
```

## 11. Damage/Symptom Recognition Pipeline

| Nhánh | Phương pháp | Quan hệ dịch vụ |
| --- | --- | --- |
| ObservableCandidate/MultiServiceObserver | YOLO pixel bbox thật, manifest/checksum/classes/threshold guards, unverified proposals | Không gán objectId, không chọn target/category/service |
| VisualDetector + resolveVisualServices | Joint object/sign, cùng target/category, sign nằm≥80% trong duy nhất1 object; backend minimum.75 default | Approved VISUAL_OBSERVABLE symptom mappings +2flags → preview max3 services |
| User symptom | Answers symptom rule hoặc symptomIds từ DB | Khách khai/xác nhận, không image inference |

Observer default enabled=true, v2-gated release; general CPU320 threshold.15, crack CPU416 threshold.30. Predict experts tuần tự dưới outer lock, mỗi expert cũng có lock. IncludeCodes ownership, per-code threshold và enabled=false loại general outputs; chỉ crack enabled. scope_observations bỏ lam-vuon, enforce contextMode=category, unscopedThreshold khi category null. Không suy category từ sign. AbsenceMeans NOT_DETECTED_DOES_NOT_MEAN_NORMAL.

LabelStatus AI_UNVERIFIED, scoreType UNCALIBRATED_DETECTOR_SCORE, qualityStatus PILOT_AI_UNVERIFIED; evaluation91 là limited-scope metadata đã checksum, không mọi class được đánh giá đạt. Root cause/severity không có trong V2 contract. D011 phun nước rõ nhưng no_detection vì code water tắt, không có nghĩa thiết bị bình thường.

Không dùng keyword/filename/CLIP để chế bbox ở V2. Observable proposals không được backend coi như approved visualAnalysis. Visual services cần VISUAL_SERVICE_SUGGESTIONS_ENABLED=true và SYMPTOM_CATALOG_ENABLED=true, reviewed model/hash và approved mapping; hiện visual model inactive/DB0 mapping. Không bắt buộc có damage để lấy services: scopedServices target path độc lập, runtime smoke chứng minh.
`ai-service/recommendation/multiservice_observer.py:28` — `def predict`; `server/src/modules/orders/diagnosis/visual-service-resolver.js:10` — `resolveVisualServices`

## 12. Confidence and Decision Logic

| Loại score | Công thức/gate | Diễn giải |
| --- | --- | --- |
| CLIP category | softmax(exp(logit_scale)×cosine) | Relative prompt probability; chưa calibration |
| Category fusion | normalize(.6CLIP+.4YOLO; optional keyword×1.8) | Decision score, không đo accuracy |
| Category Python gate | ≥.48,margin≥.10, known class | V2 accept |
| Category backend gate | ≥.6 và valid engine/active DB category | App có thể reject Python accepted |
| Target cosine | normalized dot product | Image-text similarity trong category |
| Target confidence | clamp((cos+1)/2) | sim.28→.64 không có nghĩa đúng64% |
| Target auto | top≥.20 và gap≥.01 | Abstain ties; không OOD guarantee |
| Observer | Ultralytics score + class/context thresholds | Uncalibrated detector score |
| Service rank | base50; exact slug100; keyword min(90,50+15hits) | Rule score; confidence null |
| Symptom catalog | matched symptom count desc, priority desc,id asc | DB ranking, không ML |

Không có calibration ECE/reliability curve hoặc production threshold validation được xác minh. Backend default modelVersion trong payload không đủ chứng minh release observer/CLIP đang dùng. Source V1/V2 confidence khác nhau; không so ngang target softmax V1 và affine cosine V2.

## 13. Catalog Synchronization

Runtime catalog:

```json
{
  "source": "backend",
  "version": "58669c931c98",
  "updatedAt": 1796375245.0937755,
  "targetCount": 70
}
```

load_clip→reload_targets→HTTP backend3.5s→metadata+embeddings→publish_catalog_snapshot atomic lock. Version=SHA256(JSON sorted targets)[:12]; updatedAt epoch; in-memory snapshot, không durable registry/TTL polling. Backend fail trả static TARGET_PROMPTS. Main loader ưu tiên DB aiPrompts sau bỏ placeholders (“home appliance device”/photo of slug), fallback static prompts, cuối cùng English generic+name. catalog_manager.sync_catalog có nhánh aiPrompts/fallback khác; sync endpoint khi CLIP ready chọn reload_targets.

Admin target CRUD notifyAiServiceSync best-effort, không await/response.ok; V1 fallback chỉ catch transport exception. Có thể DB cập nhật còn AI stale; không durable retry và không distributed snapshot invalidation. Thêm target không train CLIP, cần text embedding reload; không bảo đảm nhận diện tốt target mới. Không mặc định service/category CRUD cũng reload mọi embedding khi chưa có explicit call.

Catalog status70, public DB active70, static prompts70; exclude nonvisual1→69 eligible pixel match. Eligible không đồng nghĩa đã đánh giá đủ. Không có endpoint dump resident snapshot để chứng minh từng prompt/ID khớp DB; count/version verified, full resident content NOT_VERIFIED.

Category prompt thực:

```json
{
  "giup_viec": [
    "a photo of a messy dirty room needing house cleaning",
    "a photo of sweeping or mopping a dirty floor",
    "a photo of stained sofa carpet curtains needing upholstery cleaning",
    "a photo of kitchen grease stove deep cleaning housekeeping",
    "a photo of a messy bathroom needing housekeeping cleaning"
  ],
  "sua_dien": [
    "a close-up photo of an open electrical junction box in wall with burnt tangled wires and wire connectors",
    "a photo of scorched electrical wiring cables inside a recessed wall conduit box",
    "a photo of damaged melted electrical wire insulation and soot inside a wall socket box",
    "a photo of burnt black electrical wall outlet with scorch marks",
    "sparking electrical short circuit hazard with melted copper wires",
    "tripped miniature circuit breaker switch inside home distribution box",
    "a photo of an electric circuit breaker or breaker box",
    "a photo of burnt electrical wires or short circuit",
    "a photo of a broken electrical wall outlet",
    "a photo of home power wiring hazard",
    "a photo of an electrical distribution panel"
  ],
  "sua_nuoc": [
    "a photo of household plumbing pipes and water shutoff valves",
    "a photo of a metal water supply pipe with a red handle ball valve",
    "a photo of plumbing pipe fittings beneath a sink",
    "a photo of PVC drain pipes and metal water pipes",
    "a close-up photo of a plumbing shutoff valve connected to a water pipe elbow fitting",
    "a photo of water supply plumbing beneath a bathroom sink",
    "a photo of water spraying out from cracked PVC water pipe",
    "puddle of leaking water on floor beneath kitchen sink basin",
    "loose bathroom water faucet dripping droplets continuously",
    "a photo of a leaking water pipe under a sink",
    "a photo of a broken water pipe with water leaking",
    "a photo of a dripping faucet or shower head",
    "a photo of water leak damage on wall or floor",
    "a photo of a clogged drainage pipe or toilet"
  ],
  "dien_lanh": [
    "water dripping down from wall mounted air conditioner plastic casing",
    "thick white ice and frost buildup on evaporator cooling coils",
    "opened front-load washing machine drum with water drainage issue",
    "a photo of a leaking wall mounted air conditioner",
    "a photo of an indoor air conditioning unit",
    "a photo of a refrigerator appliance interior or exterior",
    "a photo of a washing machine appliance issue",
    "a photo of cooling frost buildup on HVAC equipment"
  ],
  "thiet_bi": [
    "cracked induction cooker glass top showing error code on digital display",
    "home microwave oven interior sparking or damaged turntable plate",
    "a photo of a broken kitchen induction cooker stove",
    "a photo of a damaged microwave oven appliance",
    "a photo of an electric water heater cylinder",
    "a photo of a malfunctioning household kitchen appliance",
    "a photo of an appliance digital error code"
  ],
  "lam_vuon": [
    "overgrown messy garden grass weeds needing lawn mower trimming",
    "dense garden shrub hedge fence requiring hedge shear trimming",
    "a photo of an overgrown garden lawn grass",
    "a photo of lawn mowing or grass trimming",
    "a photo of pruning garden trees and ornamental plants",
    "a photo of garden weed clearing and landscaping",
    "a photo of backyard garden landscaping maintenance"
  ],
  "other_unclear": [
    "a photo of an unclear blurry image",
    "a photo of a person portrait or selfie",
    "a photo of an outdoor landscape nature view",
    "a photo of a document text on paper",
    "a photo of a random object unrelated to home repair"
  ]
}
```

Target catalog thực (DB prompt và static fallback để agent không cần local files):
| Category / slug | Tên | DB aiPrompts | Static fallback |
| --- | --- | --- | --- |
| dien-lanh / may-giat-may-giat-say | Máy giặt / Máy giặt sấy | a photo of a front-loading or top-loading washing machine drum | a photo of a front-loading or top-loading washing machine drum |
| dien-lanh / may-lam-mat-quat-dieu-hoa | Máy làm mát / Quạt điều hòa | a photo of an indoor portable vertical evaporative air cooler tower with water tank and caster wheels | a photo of an indoor portable vertical evaporative air cooler tower with water tank and caster wheels |
| dien-lanh / may-lanh-dieu-hoa | Máy lạnh / Điều hòa | a photo of a wall mounted indoor split air conditioner unit; a photo of an outdoor air conditioner condenser unit with metal fan grille mounted on exterior wall | a photo of a wall mounted indoor split air conditioner unit; a photo of an outdoor air conditioner condenser unit with metal fan grille mounted on exterior wall |
| dien-lanh / may-nuoc-uong-nong-lanh | Máy nước uống nóng lạnh | a photo of a water dispenser cooler with hot and cold taps | a photo of a water dispenser cooler with hot and cold taps |
| dien-lanh / may-say-quan-ao | Máy sấy quần áo | a photo of a clothes tumble dryer laundry machine | a photo of a clothes tumble dryer laundry machine |
| dien-lanh / tu-dong-tu-mat | Tủ đông / Tủ mát | a photo of a commercial chest deep freezer or beverage cooler showcase | a photo of a commercial chest deep freezer or beverage cooler showcase |
| dien-lanh / tu-lanh-tu-lanh-side-by-side | Tủ lạnh / Tủ lạnh side-by-side | a photo of a kitchen refrigerator fridge freezer appliance | a photo of a kitchen refrigerator fridge freezer appliance |
| giup-viec / cua-kinh-cua-so-ban-cong | Cửa kính / Cửa sổ / Ban công | a photo of glass window panes, balcony railings, or sliding glass door needing wiping | a photo of glass window panes, balcony railings, or sliding glass door needing wiping |
| giup-viec / khu-vuc-bep-thiet-bi-bep-ben-ngoai | Khu vực bếp / Thiết bị bếp bên ngoài | a photo of a greasy dirty kitchen countertop, stove, or sink area needing cleaning | a photo of a greasy dirty kitchen countertop, stove, or sink area needing cleaning |
| giup-viec / nha-o-can-ho | Nhà ở / Căn hộ | a photo of an apartment living room or bedroom needing housekeeping cleaning | a photo of an apartment living room or bedroom needing housekeeping cleaning |
| giup-viec / nha-ve-sinh-phong-tam | Nhà vệ sinh / Phòng tắm | a photo of a bathroom toilet tiles floor needing deep scrubbing | a photo of a bathroom toilet tiles floor needing deep scrubbing |
| giup-viec / san-nha-tuong-tran-noi-that | Sàn nhà / Tường / Trần / Nội thất | a photo of ceramic tiled floor, dusty walls, or wooden furniture needing dusting | a photo of ceramic tiled floor, dusty walls, or wooden furniture needing dusting |
| giup-viec / sofa-nem-tham-rem | Sofa / Nệm / Thảm / Rèm | a photo of a fabric sofa couch, mattress, floor carpet, or window curtain | a photo of a fabric sofa couch, mattress, floor carpet, or window curtain |
| giup-viec / van-phong-cua-hang | Văn phòng / Cửa hàng | a photo of a commercial office workspace or shop floor needing cleaning | a photo of a commercial office workspace or shop floor needing cleaning |
| lam-vuon / cay-bong-mat-cay-lon | Cây bóng mát / Cây lớn | a photo of tall garden shade tree branches needing trimming or pruning | a photo of tall garden shade tree branches needing trimming or pruning |
| lam-vuon / cay-canh-chau-cay | Cây cảnh / Chậu cây | a photo of potted ornamental bonsai plants, shrubs, or flowering plants needing pruning | a photo of potted ornamental bonsai plants, shrubs, or flowering plants needing pruning |
| lam-vuon / hang-rao-cay-bon-hoa-vuon-rau | Hàng rào cây / Bồn hoa / Vườn rau | a photo of garden green hedge fence, flower bed, or backyard vegetable patch | a photo of garden green hedge fence, flower bed, or backyard vegetable patch |
| lam-vuon / he-thong-tuoi-san-vuon-tong-the | Hệ thống tưới / Sân vườn tổng thể | a photo of automated garden irrigation drip system or overall garden landscape | a photo of automated garden irrigation drip system or overall garden landscape |
| lam-vuon / tham-co-bai-co | Thảm cỏ / Bãi cỏ | a photo of an overgrown garden lawn grass weeds needing mowing | a photo of an overgrown garden lawn grass weeds needing mowing |
| sua-dien / aptomat-cb-mcb | Aptomat / CB / MCB | a photo of a circuit breaker switch, tripped MCB or electrical fuse switch | a photo of a circuit breaker switch, tripped MCB or electrical fuse switch |
| sua-dien / bo-sac-xe-dien-o-cam-sac | Bộ sạc xe điện / Ổ cắm sạc | a photo of an electric vehicle EV wall charger station or e-bike charging outlet | a photo of an electric vehicle EV wall charger station or e-bike charging outlet |
| sua-dien / bong-den-den-led | Bóng đèn / Đèn LED | a photo of a ceiling light bulb, LED tube light, or downlight lamp | a photo of a ceiling light bulb, LED tube light, or downlight lamp |
| sua-dien / cam-bien-thiet-bi-tu-dong | Cảm biến / Thiết bị tự động | a photo of a motion sensor detector or automated light sensor | a photo of a motion sensor detector or automated light sensor |
| sua-dien / chuong-cua-nut-nhan | Chuông cửa / Nút nhấn | a photo of a door chime bell button or wireless doorbell receiver | a photo of a door chime bell button or wireless doorbell receiver |
| sua-dien / cong-tac-dien | Công tắc điện | a photo of a home wall light switch button; a photo of an electric toggle switch on wall | a photo of a home wall light switch button; a photo of an electric toggle switch on wall |
| sua-dien / cong-tac-thong-minh-relay | Công tắc thông minh / Relay | a photo of a smart touch light switch panel or wifi electrical relay module | a photo of a smart touch light switch panel or wifi electrical relay module |
| sua-dien / day-dien-cap-dien | Dây điện / Cáp điện | a close-up photo of burnt tangled electrical wires and melted insulation inside a wall box; a photo of electrical wiring cables, exposed electrical wires, or cable conduit | a close-up photo of burnt tangled electrical wires and melted insulation inside a wall box; a photo of electrical wiring cables, exposed electrical wires, or cable conduit |
| sua-dien / den-ngoai-troi-san-vuon | Đèn ngoài trời / Sân vườn | a photo of outdoor garden landscape lighting or exterior wall sconce lamp | a photo of outdoor garden landscape lighting or exterior wall sconce lamp |
| sua-dien / den-su-co-den-thoat-hiem | Đèn sự cố / Đèn thoát hiểm | a photo of an emergency exit sign light or backup emergency illumination lamp | a photo of an emergency exit sign light or backup emergency illumination lamp |
| sua-dien / den-trang-tri-den-chum | Đèn trang trí / Đèn chùm | a photo of a decorative ceiling chandelier, crystal light, or hanging pendant lamp | a photo of a decorative ceiling chandelier, crystal light, or hanging pendant lamp |
| sua-dien / dien-cua-cuon-cong-tu-dong | Điện cửa cuốn / Cổng tự động | a photo of a roller shutter motor box, automatic gate opener control board, or remote receiver | a photo of a roller shutter motor box, automatic gate opener control board, or remote receiver |
| sua-dien / dien-mat-troi-inverter | Điện mặt trời / Inverter | a photo of a solar power inverter box or rooftop solar panel array | a photo of a solar power inverter box or rooftop solar panel array |
| sua-dien / he-thong-dien-phong | Hệ thống điện phòng | a photo of indoor room electrical wiring layout on wall | a photo of indoor room electrical wiring layout on wall |
| sua-dien / he-thong-dien-toan-nha | Hệ thống điện toàn nhà | a photo of building electrical wiring infrastructure | a photo of building electrical wiring infrastructure |
| sua-dien / hop-noi-dien-hop-ky-thuat | Hộp nối điện / Hộp kỹ thuật | a photo of an open recessed wall electrical junction box with tangled wires, wire nut connector, and scorch marks; a photo of an electrical junction box or wiring terminal conduit box | a photo of an open recessed wall electrical junction box with tangled wires, wire nut connector, and scorch marks; a photo of an electrical junction box or wiring terminal conduit box |
| sua-dien / kiem-tra-khao-sat-su-co-dien | Kiểm tra / Khảo sát sự cố điện | a photo of electrical troubleshooting with multimeter test probes | a photo of electrical troubleshooting with multimeter test probes |
| sua-dien / may-bom-nuoc-phan-dien | Máy bơm nước – Phần điện | a photo of water pump electrical capacitor, pressure switch, or motor power connection | a photo of water pump electrical capacitor, pressure switch, or motor power connection |
| sua-dien / nguon-cap-cho-thiet-bi-co-dinh | Nguồn cấp cho thiết bị cố định | a photo of electrical power connection for fixed heavy home appliance | a photo of electrical power connection for fixed heavy home appliance |
| sua-dien / nguon-dien-adapter-bo-nguon | Nguồn điện / Adapter / Bộ nguồn | a photo of a power adapter brick, DC switching power supply, or transformer | a photo of a power adapter brick, DC switching power supply, or transformer |
| sua-dien / o-cam-dien | Ổ cắm điện | a photo of an electrical wall outlet, power plug socket, or AC wall receptacle | a photo of an electrical wall outlet, power plug socket, or AC wall receptacle |
| sua-dien / o-cam-thong-minh-hen-gio | Ổ cắm thông minh / Hẹn giờ | a photo of a smart wifi plug socket or timer plug outlet | a photo of a smart wifi plug socket or timer plug outlet |
| sua-dien / on-ap-ups-bo-luu-dien | Ổn áp / UPS / Bộ lưu điện | a photo of an automatic voltage stabilizer regulator or UPS backup battery unit | a photo of an automatic voltage stabilizer regulator or UPS backup battery unit |
| sua-dien / quat-thong-gio-quat-hut | Quạt thông gió / Quạt hút | a photo of a bathroom exhaust ventilation fan or kitchen wall exhaust fan | a photo of a bathroom exhaust ventilation fan or kitchen wall exhaust fan |
| sua-dien / quat-tran-quat-treo-tuong | Quạt trần / Quạt treo tường | a photo of a ceiling fan or wall-mounted electric fan | a photo of a ceiling fan or wall-mounted electric fan |
| sua-dien / thiet-bi-chong-ro-chong-giat | Thiết bị chống rò / Chống giật | a photo of an RCD residual current device or earth leakage circuit breaker (ELCB) | a photo of an RCD residual current device or earth leakage circuit breaker (ELCB) |
| sua-dien / thiet-bi-do-dien-cong-to-dien | Thiết bị đo điện / Công tơ điện | a photo of an electric utility power meter kWh dial meter | a photo of an electric utility power meter kWh dial meter |
| sua-dien / tiep-dia-chong-set | Tiếp địa / Chống sét | a photo of an electrical earthing ground wire or lightning rod arrester | a photo of an electrical earthing ground wire or lightning rod arrester |
| sua-dien / tu-dien-bang-dien | Tủ điện / Bảng điện | a photo of a home electrical distribution board panel box with multiple breakers | a photo of a home electrical distribution board panel box with multiple breakers |
| sua-nuoc / be-tu-hoai-ho-ga-cong-thoat | Bể tự hoại / Hố ga / Cống thoát | a photo of an outdoor sewer drain manhole cover, grease trap, or septic tank opening | a photo of an outdoor sewer drain manhole cover, grease trap, or septic tank opening |
| sua-nuoc / bon-cau-ket-nuoc | Bồn cầu / Két nước | a photo of a ceramic toilet bowl or toilet flush water tank; a photo of a leaking toilet cistern commode | a photo of a ceramic toilet bowl or toilet flush water tank; a photo of a leaking toilet cistern commode |
| sua-nuoc / bon-nuoc-may-bom-phao-nuoc | Bồn nước / Máy bơm / Phao nước | a photo of an electric water booster pump motor; a photo of a stainless steel rooftop water tank or tank float valve | a photo of an electric water booster pump motor; a photo of a stainless steel rooftop water tank or tank float valve |
| sua-nuoc / duong-ong-cap-thoat-nuoc | Đường ống cấp / thoát nước | a close-up photo of a metal water supply pipe with a red shutoff ball valve and elbow fitting; a photo of a leaking plumbing pipe joint or shutoff valve under a sink with dripping water; a photo of leaking PVC water pipe, cracked pipe plumbing joint, or water pipe fitting; a photo of a broken leaking drainage water pipe or corroded plumbing pipe | a close-up photo of a metal water supply pipe with a red shutoff ball valve and elbow fitting; a photo of a leaking plumbing pipe joint or shutoff valve under a sink with dripping water; a photo of leaking PVC water pipe, cracked pipe plumbing joint, or water pipe fitting; a photo of a broken leaking drainage water pipe or corroded plumbing pipe |
| sua-nuoc / lavabo-chau-rua-bon-rua | Lavabo / Chậu rửa / Bồn rửa | a photo of a bathroom lavabo sink basin or kitchen wash sink | a photo of a bathroom lavabo sink basin or kitchen wash sink |
| sua-nuoc / pheu-thoat-san-khu-vuc-phong-tam | Phễu thoát sàn / Khu vực phòng tắm | a photo of a bathroom floor drain strainer grate; a photo of clogged floor drain trap with overflowing water | a photo of a bathroom floor drain strainer grate; a photo of clogged floor drain trap with overflowing water |
| sua-nuoc / voi-nuoc-voi-sen | Vòi nước / Vòi sen | a photo of a water faucet, sink tap, or shower head; a photo of a leaking bathroom water tap or bidet spray | a photo of a water faucet, sink tap, or shower head; a photo of a leaking bathroom water tap or bidet spray |
| thiet-bi / ban-ui-ban-la-hoi-nuoc | Bàn ủi / Bàn là hơi nước | a photo of a clothes steam iron appliance | a photo of a clothes steam iron appliance |
| thiet-bi / bep-gas-bep-gas-am | Bếp gas / Bếp gas âm | a photo of a kitchen gas stove burner cooktop; a photo of a built-in kitchen gas hob | a photo of a kitchen gas stove burner cooktop; a photo of a built-in kitchen gas hob |
| thiet-bi / bep-tu-bep-hong-ngoai | Bếp từ / Bếp hồng ngoại | a photo of an induction cooker electric stove cooktop; a photo of a ceramic glass induction hob | a photo of an induction cooker electric stove cooktop; a photo of a ceramic glass induction hob |
| thiet-bi / binh-nong-lanh-dien | Bình nóng lạnh điện | a photo of a bathroom electric water heater storage tank cylinder | a photo of a bathroom electric water heater storage tank cylinder |
| thiet-bi / lo-nuong-noi-chien-khong-dau | Lò nướng / Nồi chiên không dầu | a photo of a kitchen electric oven or air fryer | a photo of a kitchen electric oven or air fryer |
| thiet-bi / lo-vi-song | Lò vi sóng | a photo of a countertop microwave oven appliance | a photo of a countertop microwave oven appliance |
| thiet-bi / may-hut-bui-robot-hut-bui | Máy hút bụi / Robot hút bụi | a photo of a robot vacuum cleaner or handheld vacuum cleaner | a photo of a robot vacuum cleaner or handheld vacuum cleaner |
| thiet-bi / may-hut-mui | Máy hút mùi | a photo of a kitchen cooker hood range hood exhaust | a photo of a kitchen cooker hood range hood exhaust |
| thiet-bi / may-loc-khong-khi-may-hut-am | Máy lọc không khí / Máy hút ẩm | a photo of a home air purifier or dehumidifier appliance | a photo of a home air purifier or dehumidifier appliance |
| thiet-bi / may-loc-nuoc-ro-nano | Máy lọc nước RO / Nano | a photo of an RO water purifier filtration system; a photo of under-sink water filter cartridges | a photo of an RO water purifier filtration system; a photo of under-sink water filter cartridges |
| thiet-bi / may-pha-ca-phe-am-sieu-toc | Máy pha cà phê / Ấm siêu tốc | a photo of an electric water kettle or coffee machine | a photo of an electric water kettle or coffee machine |
| thiet-bi / may-rua-chen-may-rua-bat | Máy rửa chén / Máy rửa bát | a photo of a home kitchen dishwasher machine | a photo of a home kitchen dishwasher machine |
| thiet-bi / may-xay-may-ep-may-danh-trung | Máy xay / Máy ép / Máy đánh trứng | a photo of a food blender, fruit juicer, or stand mixer | a photo of a food blender, fruit juicer, or stand mixer |
| thiet-bi / noi-com-dien-noi-ap-suat-dien | Nồi cơm điện / Nồi áp suất điện | a photo of an electric rice cooker appliance; a photo of an electric pressure cooker pot | a photo of an electric rice cooker appliance; a photo of an electric pressure cooker pot |
| thiet-bi / quat-dien-quat-dung-quat-ban | Quạt điện / Quạt đứng / Quạt bàn | a photo of a home standing electric pedestal fan or table fan | a photo of a home standing electric pedestal fan or table fan |

Coverage sets:

```json
{
  "DB_without_static": [],
  "static_without_active_DB": []
}
```
`server/src/modules/admin/admin.service.js:1004` — `notifyAiServiceSync`

## 14. Backend Architecture

OrdersController→OrdersService.diagnose→catalogRead→resolveDiagnosis→FastApiAiClient→FastAPI V2/V1. PrismaService trực tiếp truy catalog. Read categories active trước inference; answers.categoryId valid bỏ AI. Không category return manual/unavailable. Có category đọc active targets/services; AI ID slug/UUID map canonical. AI target chỉ suggestion; target confirmed chỉ từ answers.targetId. Chọn symptom/service khi có targets mà chưa confirm target bị400.

Flag catalog bật: listTargetSymptoms chỉ active APPROVED; recommendServices yêu cầu1..10IDs unique cùng target, approved active links và service active/category active, composite target constraints. Group theo service, rank matched-count/priority/id, max3. serviceId cùng symptomIds phải thuộc returned recommendations. Legacy symptom string dùng SYMPTOM_RULES hardcoded category→service slug; đây là rule, không model.

Manual serviceId chọn trong scopedServices. Không service selected thì confirmed target trả first5 scoped services theo name; availableServices gồm pool. Đã selected thì exact slug rank100/top1. Không lấy service trực tiếp từ AI V2. Giá format từ catalog Decimal→Number.

AI client thử V2 rồiV1 khi nonOK/exception/nonobject,15s mỗi request;2 lần gần30s. Không validate đầy đủ response schema trước nhận, resolver validate fields cần thiết. Cả hai lỗi trả unavailable không fake target/service. DB lỗi connection/schema map503 qua catalogRead; AI unavailable vẫn cần DB cho manual categories.

createOrder riêng revalidate service active/category active, categoryId phù hợp, giá từ DB; category-only order cũng được hỗ trợ. Chưa thấy target.isActive guard trực tiếp ở query createOrder. Không bắt model confidence đạt ngưỡng để khách booking. Chỉ order aiSuggestedCategoryId/aiConfidence và ISSUE image khi tạo; không thấy AIAnalysis write trong scan chain.
| Call chain | I/O |
| --- | --- |
| `server/src/modules/orders/orders.controller.js:80` — `async diagnose(` | JSON URL/description/answers/requestId |
| `server/src/modules/orders/orders.service.js:100` — `async diagnose(` | No DB writes |
| `server/src/modules/orders/diagnosis/diagnosis-resolver.js:108` — `resolveDiagnosis` | serviceCategory.findMany |
| `server/src/infrastructure/external/ai/fastapi-ai.client.js:30` — `diagnoseIncident` | HTTP imageUrl |
| `ai-service/recommendation/router.py:37` — `async def diagnose_v2` | Model inference + target |
| `server/src/modules/orders/diagnosis/diagnosis-resolver.js:125` — `const [targets, services]` | serviceTarget/service.findMany category active |
| `server/src/modules/symptoms/symptom-catalog.js:94` — `recommendServices` | symptom + mapping reads |
| `server/src/modules/orders/diagnosis/service-ranker.js:18` — `rankServices` | Rule rank and price |
| `server/src/modules/orders/orders.service.js:107` — `async createOrder` | Catalog validation + order writes; không gọi audit |

## 15. API Contracts

| Endpoint | Request | Response/caller |
| --- | --- | --- |
| POST /api/orders/diagnose | imageUrl string,description?,answers? | Public; customer URL/followups; four statuses |
| POST /api/orders/diagnose-upload | multipart image,description,answers JSON,focusBox JSON | Public; local/blob image upload cloud |
| POST /ai/v2/diagnose | file hoặc imageUrl JSON/form;description | Category/target/candidates/evidence, no final service |
| POST /ai/diagnose; /api/v1/ai/diagnose | legacy imageUrl/file/description | Fallback category/target/subservice |
| GET /health | none | Model load/observer flags |
| GET /ai/v2/catalog/status | none | Source/version/count/time |
| POST /ai/v2/catalog/sync; /ai/sync-targets | none | Memory embedding refresh; không gọi audit |
| GET /api/service-categories; /tree | none | Active catalog tree |
| GET /api/service-targets | categoryId? | Active target array/category/service count |
| GET /api/services; /:id | categoryId,targetId,page,limit,search optional | Array legacy hoặc paginated |
| GET /api/service-targets/:id/symptoms | categoryId? | Approved symptoms, flag required |
| GET /api/services/recommendations | targetId,symptomIds,limit?,categoryId? | Top1..3 mapped services |
| POST /ai/v2/internal/diagnose-debug | file/URL + env/token guards | Raw scores/stages/artifact hashes; chưa gọi |
| POST /api/internal/recommendation/inspect | Guarded dev/staging body | Backend telemetry; chưa gọi |
| POST /api/orders | Auth customer booking + location/IDs | Ghi DB; không gọi audit |
| POST /api/ai/analyze-incident | JWT orderId/imageUrl/description | Alternative legacy controller; không scan main path; có thể update order |

answers whitelist categoryId,targetId,serviceId,symptom,symptomId,symptomIds. Không trộn nhiều symptom formats; symptom legacy+serviceId cấm; symptom/service cần categoryId. imageUrl DTO chỉ string/notempty. Python DiagnosisV2Request class có nhưng router thực parse Request JSON/form; không coi class đó là validation toàn bộ request đang enforced.

Request thật smoke backend (server-local path chỉ cho audit ảnh có sẵn; app normal client giới hạn http/file/content/blob URI):

```json
{
  "imageUrl": "/home/vanvi/Work/datasetai/02-curated/multiservice-source-audit-v1/images/multi-5881deb3885c70bd125098.jpg",
  "description": "",
  "answers": {}
}
```

Response FastAPI thực D011:

```json
{
  "suggestedCategoryId": "sua-nuoc",
  "suggestedCategoryName": "Sửa nước",
  "suggestedTargetId": "f27226de-570a-4c1e-84b5-dc419fe9c32e",
  "suggestedTargetName": "Đường ống cấp / thoát nước",
  "categoryCandidates": [
    {
      "id": "sua-nuoc",
      "slug": "sua-nuoc",
      "name": "Sửa nước",
      "confidence": 0.997,
      "provenance": "clip"
    },
    {
      "id": "dien-lanh",
      "slug": "dien-lanh",
      "name": "Điện lạnh",
      "confidence": 0.0007,
      "provenance": "clip"
    }
  ],
  "targetCandidates": [
    {
      "targetId": "f27226de-570a-4c1e-84b5-dc419fe9c32e",
      "targetName": "Đường ống cấp / thoát nước",
      "targetCategory": "sua-nuoc",
      "similarity": 0.2834,
      "confidence": 0.6417,
      "provenance": "clip_target_similarity"
    },
    {
      "targetId": "520cae18-9d24-4109-850f-1752f26f05ee",
      "targetName": "Vòi nước / Vòi sen",
      "targetCategory": "sua-nuoc",
      "similarity": 0.2538,
      "confidence": 0.6269,
      "provenance": "clip_target_similarity"
    },
    {
      "targetId": "47c02e77-5604-49ae-8ca7-a38f619acd0d",
      "targetName": "Bồn nước / Máy bơm / Phao nước",
      "targetCategory": "sua-nuoc",
      "similarity": 0.2445,
      "confidence": 0.6223,
      "provenance": "clip_target_similarity"
    }
  ],
  "confidence": 0.997,
  "detectedLabels": [
    "sua-nuoc"
  ],
  "observableSigns": [
    "Nhận diện danh mục: Sửa nước",
    "Nhận diện đối tượng: Đường ống cấp / thoát nước"
  ],
  "visualAnalysis": {
    "status": "disabled",
    "modelVersion": null,
    "weightsSha256": null,
    "detections": []
  },
  "observableAnalysis": {
    "status": "no_detection",
    "labelStatus": "AI_UNVERIFIED",
    "modelSha256": null,
    "proposals": [],
    "absenceMeans": "NOT_DETECTED_DOES_NOT_MEAN_NORMAL",
    "scoreType": "UNCALIBRATED_DETECTOR_SCORE",
    "modelVersion": "fixgo-multiservice-observer-v2-gated",
    "releaseSha256": "2bbe78ba3306d0ff8222d08a118dac50d1a24757706c66a7f8ad23858e747734",
    "models": [
      {
        "id": "general",
        "weightsSha256": "69494714549dd0511415798106ce738054c0e0e656c9c637f9d2ffb922ca5d5c"
      },
      {
        "id": "crack",
        "weightsSha256": "09752b4af514bc59a6c365ca3c63a546ac9e18f182dd6c4349453c298137e86e"
      }
    ],
    "coverage": [
      {
        "categorySlug": "sua-dien",
        "status": "experimental_sign_proposals",
        "signCodes": [
          "scorched_outlet",
          "socket_damage_or_displacement",
          "exposed_conductor"
        ],
        "availableSignCodes": [],
        "unavailableSignCodes": [
          "scorched_outlet",
          "socket_damage_or_displacement",
          "exposed_conductor"
        ]
      },
      {
        "categorySlug": "sua-nuoc",
        "status": "experimental_sign_proposals",
        "signCodes": [
          "visible_water",
          "stain_or_discoloration"
        ],
        "availableSignCodes": [],
        "unavailableSignCodes": [
          "visible_water",
          "stain_or_discoloration"
        ]
      },
      {
        "categorySlug": "dien-lanh",
        "status": "experimental_sign_proposals",
        "signCodes": [
          "surface_soiling",
          "stain_or_discoloration"
        ],
        "availableSignCodes": [],
        "unavailableSignCodes": [
          "surface_soiling",
          "stain_or_discoloration"
        ]
      },
      {
        "categorySlug": "thiet-bi",
        "status": "experimental_sign_proposals",
        "signCodes": [
          "broken_part",
          "surface_soiling",
          "peeling_surface",
          "crack"
        ],
        "availableSignCodes": [
          "crack"
        ],
        "unavailableSignCodes": [
          "broken_part",
          "surface_soiling",
          "peeling_surface"
        ]
      },
      {
        "categorySlug": "giup-viec",
        "status": "experimental_sign_proposals",
        "signCodes": [
          "surface_soiling",
          "stain_or_discoloration",
          "mold_like_growth"
        ],
        "availableSignCodes": [],
        "unavailableSignCodes": [
          "surface_soiling",
          "stain_or_discoloration",
          "mold_like_growth"
        ]
      },
      {
        "categorySlug": "lam-vuon",
        "status": "no_domain_dataset",
        "signCodes": [],
        "availableSignCodes": [],
        "unavailableSignCodes": []
      }
    ],
    "degradedModels": [],
    "qualityStatus": "PILOT_AI_UNVERIFIED",
    "contextStatus": "category_scoped",
    "suppressedCount": 0,
    "unavailableSigns": [
      {
        "code": "broken_part",
        "name": "Phần gãy/vỡ nhìn thấy",
        "reason": "insufficient_development_quality"
      },
      {
        "code": "exposed_conductor",
        "name": "Lõi dây điện nhìn thấy",
        "reason": "insufficient_development_quality"
      },
      {
        "code": "mold_like_growth",
        "name": "Mảng bám nghi nấm/rêu",
        "reason": "insufficient_development_quality"
      },
      {
        "code": "peeling_surface",
        "name": "Bong/tróc bề mặt",
        "reason": "insufficient_development_quality"
      },
      {
        "code": "scorched_outlet",
        "name": "Ổ cắm có dấu cháy/xém",
        "reason": "insufficient_development_quality"
      },
      {
        "code": "socket_damage_or_displacement",
        "name": "Ổ cắm hư hại/lệch khỏi mặt lắp",
        "reason": "insufficient_development_quality"
      },
      {
        "code": "stain_or_discoloration",
        "name": "Vết ố/đổi màu",
        "reason": "insufficient_development_quality"
      },
      {
        "code": "surface_soiling",
        "name": "Bụi/bẩn bám",
        "reason": "insufficient_development_quality"
      },
      {
        "code": "visible_water",
        "name": "Vùng nước nhìn thấy",
        "reason": "insufficient_development_quality"
      }
    ],
    "evaluationStatus": "limited_scope_evaluated",
    "evaluationSampleCount": 91
  },
  "decision_source": "clip",
  "engine": "model",
  "model_version": "fixgo-ai-rec-v2-multiservice",
  "notes": "Chẩn đoán danh mục và đối tượng thành công."
}
```

Backend response rút field thực, bỏ requestId/catalog arrays dài:

```json
{
  "status": "needs_more_info",
  "source": "model",
  "confidence": 0.997,
  "modelVersion": "fixgo-ai-rec-v1",
  "category": {
    "id": "2a367f64-e8b2-4b94-8227-f5058c842af8",
    "slug": "sua-nuoc",
    "name": "Sửa nước"
  },
  "target": null,
  "suggestedCategoryId": "2a367f64-e8b2-4b94-8227-f5058c842af8",
  "suggestedTargetId": "f27226de-570a-4c1e-84b5-dc419fe9c32e",
  "suggestedServiceId": null,
  "suggestedServiceName": null,
  "estimatedPriceRange": null,
  "symptomCatalogEnabled": false,
  "questions": [],
  "visualAnalysisStatus": "disabled",
  "message": "Xác nhận triệu chứng hoặc chọn dịch vụ bên dưới. Ảnh chưa xác định được nguyên nhân hỏng.",
  "observableAnalysis": {
    "status": "no_detection",
    "labelStatus": "AI_UNVERIFIED",
    "proposals": [],
    "modelVersion": "fixgo-multiservice-observer-v2-gated",
    "coverage": [
      {
        "categorySlug": "sua-dien",
        "status": "experimental_sign_proposals",
        "signCodes": [
          "scorched_outlet",
          "socket_damage_or_displacement",
          "exposed_conductor"
        ],
        "availableSignCodes": [],
        "unavailableSignCodes": [
          "scorched_outlet",
          "socket_damage_or_displacement",
          "exposed_conductor"
        ]
      },
      {
        "categorySlug": "sua-nuoc",
        "status": "experimental_sign_proposals",
        "signCodes": [
          "visible_water",
          "stain_or_discoloration"
        ],
        "availableSignCodes": [],
        "unavailableSignCodes": [
          "visible_water",
          "stain_or_discoloration"
        ]
      },
      {
        "categorySlug": "dien-lanh",
        "status": "experimental_sign_proposals",
        "signCodes": [
          "surface_soiling",
          "stain_or_discoloration"
        ],
        "availableSignCodes": [],
        "unavailableSignCodes": [
          "surface_soiling",
          "stain_or_discoloration"
        ]
      },
      {
        "categorySlug": "thiet-bi",
        "status": "experimental_sign_proposals",
        "signCodes": [
          "broken_part",
          "surface_soiling",
          "peeling_surface",
          "crack"
        ],
        "availableSignCodes": [
          "crack"
        ],
        "unavailableSignCodes": [
          "broken_part",
          "surface_soiling",
          "peeling_surface"
        ]
      },
      {
        "categorySlug": "giup-viec",
        "status": "experimental_sign_proposals",
        "signCodes": [
          "surface_soiling",
          "stain_or_discoloration",
          "mold_like_growth"
        ],
        "availableSignCodes": [],
        "unavailableSignCodes": [
          "surface_soiling",
          "stain_or_discoloration",
          "mold_like_growth"
        ]
      },
      {
        "categorySlug": "lam-vuon",
        "status": "no_domain_dataset",
        "signCodes": [],
        "availableSignCodes": [],
        "unavailableSignCodes": []
      }
    ],
    "degradedModels": [],
    "absenceMeans": "NOT_DETECTED_DOES_NOT_MEAN_NORMAL",
    "evaluationStatus": "limited_scope_evaluated",
    "evaluationSampleCount": 91,
    "unavailableSigns": [
      {
        "code": "broken_part",
        "name": "Phần gãy/vỡ nhìn thấy",
        "reason": "insufficient_development_quality"
      },
      {
        "code": "exposed_conductor",
        "name": "Lõi dây điện nhìn thấy",
        "reason": "insufficient_development_quality"
      },
      {
        "code": "mold_like_growth",
        "name": "Mảng bám nghi nấm/rêu",
        "reason": "insufficient_development_quality"
      },
      {
        "code": "peeling_surface",
        "name": "Bong/tróc bề mặt",
        "reason": "insufficient_development_quality"
      },
      {
        "code": "scorched_outlet",
        "name": "Ổ cắm có dấu cháy/xém",
        "reason": "insufficient_development_quality"
      },
      {
        "code": "socket_damage_or_displacement",
        "name": "Ổ cắm hư hại/lệch khỏi mặt lắp",
        "reason": "insufficient_development_quality"
      },
      {
        "code": "stain_or_discoloration",
        "name": "Vết ố/đổi màu",
        "reason": "insufficient_development_quality"
      },
      {
        "code": "surface_soiling",
        "name": "Bụi/bẩn bám",
        "reason": "insufficient_development_quality"
      },
      {
        "code": "visible_water",
        "name": "Vùng nước nhìn thấy",
        "reason": "insufficient_development_quality"
      }
    ],
    "contextStatus": "category_scoped",
    "releaseSha256": "2bbe78ba3306d0ff8222d08a118dac50d1a24757706c66a7f8ad23858e747734",
    "modelSha256": null,
    "models": [
      {
        "id": "general",
        "weightsSha256": "69494714549dd0511415798106ce738054c0e0e656c9c637f9d2ffb922ca5d5c"
      },
      {
        "id": "crack",
        "weightsSha256": "09752b4af514bc59a6c365ca3c63a546ac9e18f182dd6c4349453c298137e86e"
      }
    ],
    "scoreType": "UNCALIBRATED_DETECTOR_SCORE",
    "qualityStatus": "PILOT_AI_UNVERIFIED"
  },
  "availableServicesCount": 0,
  "suggestedServicesCount": 0
}
```

Sau xác nhận target:

```json
{
  "status": "needs_more_info",
  "source": "manual",
  "confidence": null,
  "modelVersion": "fixgo-ai-rec-v1",
  "category": {
    "id": "2a367f64-e8b2-4b94-8227-f5058c842af8",
    "slug": "sua-nuoc",
    "name": "Sửa nước"
  },
  "target": {
    "id": "f27226de-570a-4c1e-84b5-dc419fe9c32e",
    "slug": "duong-ong-cap-thoat-nuoc",
    "name": "Đường ống cấp / thoát nước"
  },
  "suggestedCategoryId": "2a367f64-e8b2-4b94-8227-f5058c842af8",
  "suggestedTargetId": "f27226de-570a-4c1e-84b5-dc419fe9c32e",
  "suggestedServiceId": null,
  "suggestedServiceName": null,
  "estimatedPriceRange": {
    "min": 150000,
    "max": null,
    "unit": "điểm",
    "formatted": "Từ 150.000 đ / điểm"
  },
  "symptomCatalogEnabled": false,
  "questions": [],
  "visualAnalysisStatus": "disabled",
  "message": "Xác nhận triệu chứng hoặc chọn dịch vụ bên dưới. Ảnh chưa xác định được nguyên nhân hỏng.",
  "observableAnalysis": {
    "status": "disabled",
    "labelStatus": "AI_UNVERIFIED",
    "proposals": [],
    "modelVersion": null,
    "coverage": [],
    "degradedModels": [],
    "absenceMeans": "NOT_DETECTED_DOES_NOT_MEAN_NORMAL"
  },
  "availableServicesCount": 12,
  "suggestedServicesCount": 5
}
```

Sau chọn service:

```json
{
  "status": "suggested",
  "source": "manual",
  "confidence": null,
  "modelVersion": "fixgo-ai-rec-v1",
  "category": {
    "id": "2a367f64-e8b2-4b94-8227-f5058c842af8",
    "slug": "sua-nuoc",
    "name": "Sửa nước"
  },
  "target": {
    "id": "f27226de-570a-4c1e-84b5-dc419fe9c32e",
    "slug": "duong-ong-cap-thoat-nuoc",
    "name": "Đường ống cấp / thoát nước"
  },
  "suggestedCategoryId": "2a367f64-e8b2-4b94-8227-f5058c842af8",
  "suggestedTargetId": "f27226de-570a-4c1e-84b5-dc419fe9c32e",
  "suggestedServiceId": "a3bb76bd-09c2-4ab6-bc0c-b467c99de011",
  "suggestedServiceName": "Cải tạo đường ống cấp thoát",
  "estimatedPriceRange": {
    "min": 150000,
    "max": null,
    "unit": "điểm",
    "formatted": "Từ 150.000 đ / điểm"
  },
  "symptomCatalogEnabled": false,
  "questions": [],
  "visualAnalysisStatus": "disabled",
  "message": "Dịch vụ theo thông tin bạn xác nhận. Giá tham khảo; thợ kiểm tra và báo giá thực tế.",
  "observableAnalysis": {
    "status": "disabled",
    "labelStatus": "AI_UNVERIFIED",
    "proposals": [],
    "modelVersion": null,
    "coverage": [],
    "degradedModels": [],
    "absenceMeans": "NOT_DETECTED_DOES_NOT_MEAN_NORMAL"
  },
  "availableServicesCount": 12,
  "suggestedServicesCount": 1
}
```

## 16. Database Schema and ERD

Nguồn schema.prisma và migration20261114000000_symptom_catalog_v3. Không chạy migration/seed. Counts Prisma transaction SET TRANSACTION READ ONLY:6category/70target/693service/0symptom/0mapping/0AIAnalysis. Approved active symptoms và mappings đều0. Public active catalog đối chiếu cũng70target/693service.

| Model/table | PK/FK | Field/constraint quan trọng |
| --- | --- | --- |
| ServiceCategory/service_categories | id UUID string PK | slug nullable unique,name,basePrice Decimal,unit,isActive |
| ServiceTarget/service_targets | id PK,categoryId FK Cascade | slug unique,aiPrompts String[],name,sortOrder,active |
| Service/services | id PK,categoryId FK Cascade,targetId optional SetNull | slug unique,unique(id,targetId),basePrice,maxPrice,unit,active |
| Symptom/symptoms | id PK,targetId FK Restrict | unique(targetId,code),unique(id,targetId),aliases,kind,reviewStatus,active false |
| SymptomService/symptom_services | PK(symptomId,serviceId) | targetId part of both composite FKs,priority,reviewStatus,active false |
| SymptomCatalogAudit/symptom_catalog_audits | id PK | actorId,action,entityId,changes Json,createdAt |
| AIAnalysis/ai_analyses | id PK,orderId required FK,orderImageId optional FK | analysisType string,rawResult Json,resultSummary,confidence |
| Order/orders;OrderImage/order_images | shared order/image relations | aiSuggestedCategoryId,aiConfidence,aiDetectedIssue,ISSUE distinct BEFORE/AFTER |

SymptomKind VISUAL_OBSERVABLE/USER_REPORTED/REQUIRES_TECHNICIAN_CHECK. ReviewStatus NEEDS_REVIEW/APPROVED/REJECTED. SQL CHECK active→APPROVED,priority/sortOrder0..100000; composite target FKs chặn mapping sai target. Không phải mọi CHECK hiện trong Prisma model.

```mermaid
erDiagram
 service_categories ||--o{ service_targets : categoryId
 service_categories ||--o{ services : categoryId
 service_targets o|--o{ services : targetId
 service_targets ||--o{ symptoms : targetId
 symptoms ||--o{ symptom_services : "symptomId targetId"
 services ||--o{ symptom_services : "serviceId targetId"
 service_categories ||--o{ orders : categoryId
 services o|--o{ orders : serviceId
 orders ||--o{ order_images : orderId
 orders ||--o{ ai_analyses : orderId
 order_images o|--o{ ai_analyses : orderImageId
 service_targets {
  string id PK
  string categoryId FK
  string slug UK
  string_array aiPrompts
  boolean isActive
 }
 symptoms {
  string id PK
  string targetId FK
  string code
  string kind
  string reviewStatus
 }
 symptom_services {
  string symptomId PK,FK
  string serviceId PK,FK
  string targetId FK
  int priority
 }
```

Dữ liệu object: target.name/slug/aiPrompts/category. Dữ liệu symptom: code/kind/aliases/review và mapping; chỉ VISUAL_OBSERVABLE riêng image damage, USER_REPORTED dùng chung nghiệp vụ. Orders/images/AIAnalysis không riêng damage.

Theo category:
| Category | Targets active | Services active |
| --- | --- | --- |
| giup-viec | 7 | 62 |
| lam-vuon | 5 | 50 |
| sua-nuoc | 7 | 70 |
| sua-dien | 29 | 289 |
| thiet-bi | 15 | 130 |
| dien-lanh | 7 | 92 |

Theo target, tất cả70 active;69 eligible pixel matching, một phi thị giác loại khỏi AI nhưng vẫn là business target:
| Category | Target slug | Services tổng | Active services | AI eligible |
| --- | --- | --- | --- | --- |
| dien-lanh | may-giat-may-giat-say | 19 | 19 | True |
| dien-lanh | may-lam-mat-quat-dieu-hoa | 9 | 9 | True |
| dien-lanh | may-lanh-dieu-hoa | 17 | 17 | True |
| dien-lanh | may-nuoc-uong-nong-lanh | 8 | 8 | True |
| dien-lanh | may-say-quan-ao | 11 | 11 | True |
| dien-lanh | tu-dong-tu-mat | 12 | 12 | True |
| dien-lanh | tu-lanh-tu-lanh-side-by-side | 16 | 16 | True |
| giup-viec | cua-kinh-cua-so-ban-cong | 8 | 8 | True |
| giup-viec | khu-vuc-bep-thiet-bi-bep-ben-ngoai | 8 | 8 | True |
| giup-viec | nha-o-can-ho | 10 | 10 | True |
| giup-viec | nha-ve-sinh-phong-tam | 8 | 8 | True |
| giup-viec | san-nha-tuong-tran-noi-that | 9 | 9 | True |
| giup-viec | sofa-nem-tham-rem | 10 | 10 | True |
| giup-viec | van-phong-cua-hang | 9 | 9 | True |
| lam-vuon | cay-bong-mat-cay-lon | 9 | 9 | True |
| lam-vuon | cay-canh-chau-cay | 10 | 10 | True |
| lam-vuon | hang-rao-cay-bon-hoa-vuon-rau | 10 | 10 | True |
| lam-vuon | he-thong-tuoi-san-vuon-tong-the | 12 | 12 | True |
| lam-vuon | tham-co-bai-co | 9 | 9 | True |
| sua-dien | aptomat-cb-mcb | 10 | 10 | True |
| sua-dien | bo-sac-xe-dien-o-cam-sac | 9 | 9 | True |
| sua-dien | bong-den-den-led | 11 | 11 | True |
| sua-dien | cam-bien-thiet-bi-tu-dong | 10 | 10 | True |
| sua-dien | chuong-cua-nut-nhan | 10 | 10 | True |
| sua-dien | cong-tac-dien | 10 | 10 | True |
| sua-dien | cong-tac-thong-minh-relay | 10 | 10 | True |
| sua-dien | day-dien-cap-dien | 13 | 13 | True |
| sua-dien | den-ngoai-troi-san-vuon | 10 | 10 | True |
| sua-dien | den-su-co-den-thoat-hiem | 8 | 8 | True |
| sua-dien | den-trang-tri-den-chum | 11 | 11 | True |
| sua-dien | dien-cua-cuon-cong-tu-dong | 9 | 9 | True |
| sua-dien | dien-mat-troi-inverter | 9 | 9 | True |
| sua-dien | he-thong-dien-phong | 11 | 11 | True |
| sua-dien | he-thong-dien-toan-nha | 13 | 13 | True |
| sua-dien | hop-noi-dien-hop-ky-thuat | 10 | 10 | True |
| sua-dien | kiem-tra-khao-sat-su-co-dien | 10 | 10 | False |
| sua-dien | may-bom-nuoc-phan-dien | 9 | 9 | True |
| sua-dien | nguon-cap-cho-thiet-bi-co-dinh | 9 | 9 | True |
| sua-dien | nguon-dien-adapter-bo-nguon | 9 | 9 | True |
| sua-dien | o-cam-dien | 11 | 11 | True |
| sua-dien | o-cam-thong-minh-hen-gio | 8 | 8 | True |
| sua-dien | on-ap-ups-bo-luu-dien | 10 | 10 | True |
| sua-dien | quat-thong-gio-quat-hut | 10 | 10 | True |
| sua-dien | quat-tran-quat-treo-tuong | 11 | 11 | True |
| sua-dien | thiet-bi-chong-ro-chong-giat | 8 | 8 | True |
| sua-dien | thiet-bi-do-dien-cong-to-dien | 9 | 9 | True |
| sua-dien | tiep-dia-chong-set | 10 | 10 | True |
| sua-dien | tu-dien-bang-dien | 11 | 11 | True |
| sua-nuoc | be-tu-hoai-ho-ga-cong-thoat | 8 | 8 | True |
| sua-nuoc | bon-cau-ket-nuoc | 10 | 10 | True |
| sua-nuoc | bon-nuoc-may-bom-phao-nuoc | 12 | 12 | True |
| sua-nuoc | duong-ong-cap-thoat-nuoc | 12 | 12 | True |
| sua-nuoc | lavabo-chau-rua-bon-rua | 9 | 9 | True |
| sua-nuoc | pheu-thoat-san-khu-vuc-phong-tam | 9 | 9 | True |
| sua-nuoc | voi-nuoc-voi-sen | 10 | 10 | True |
| thiet-bi | ban-ui-ban-la-hoi-nuoc | 7 | 7 | True |
| thiet-bi | bep-gas-bep-gas-am | 9 | 9 | True |
| thiet-bi | bep-tu-bep-hong-ngoai | 10 | 10 | True |
| thiet-bi | binh-nong-lanh-dien | 9 | 9 | True |
| thiet-bi | lo-nuong-noi-chien-khong-dau | 8 | 8 | True |
| thiet-bi | lo-vi-song | 8 | 8 | True |
| thiet-bi | may-hut-bui-robot-hut-bui | 10 | 10 | True |
| thiet-bi | may-hut-mui | 8 | 8 | True |
| thiet-bi | may-loc-khong-khi-may-hut-am | 8 | 8 | True |
| thiet-bi | may-loc-nuoc-ro-nano | 10 | 10 | True |
| thiet-bi | may-pha-ca-phe-am-sieu-toc | 8 | 8 | True |
| thiet-bi | may-rua-chen-may-rua-bat | 9 | 9 | True |
| thiet-bi | may-xay-may-ep-may-danh-trung | 8 | 8 | True |
| thiet-bi | noi-com-dien-noi-ap-suat-dien | 9 | 9 | True |
| thiet-bi | quat-dien-quat-dung-quat-ban | 9 | 9 | True |
`server/prisma/schema.prisma:123` — `model ServiceCategory`; `server/prisma/schema.prisma:365` — `model AIAnalysis`; `server/prisma/schema.prisma:752` — `model Symptom {`

## 17. Customer App Flow

```mermaid
flowchart TD
 H[Home AI Scan hoặc DiagnoseScreen] --> I[Camera/library permissions]
 I --> F[Focus chọn vùng]
 F --> L[Scanning]
 L --> R[Result/manual/unavailable]
 R --> T[Xác nhận hoặc sửa category/target]
 R --> V[Xem hoặc bỏ bbox proposal]
 T --> Q{Có câu hỏi triệu chứng?}
 Q -->|Có| SY[Khách xác nhận symptom]
 Q -->|Không hoặc manual| S[Dịch vụ theo target]
 SY --> S
 S --> A[Xem tất cả + tìm kiếm/phân trang]
 S --> P[Chọn service]
 A --> P
 P --> B[Backend validate trả suggested]
 B --> C[Xác nhận service]
 C --> K[Route create-booking, địa chỉ/GPS, submit]
 R --> RET[Phân tích lại/đổi mô tả/chụp lại]
 RET --> I
```

Initial description rỗng. Mô tả tùy chọn trong DiagnosisChoices; retry với answers={} mới gọi model lại. Scanning messages850ms chỉ UI timer, không server stages; tối thiểu1600ms presentation không phải inference latency.

Files: useAiScanFlow.ts (state/generation), AiScanModal.tsx (modal/confirm), ai-scan result/focus/idle/scanning components; aiService.ts(api upload/JSON); TargetCandidateSection.jsx (confirm/change/search); VisualAnalysisSummary.jsx (overlay,local dismiss,observations); SymptomQuestionSection.jsx; ServiceRecommendationSection.jsx và ServiceCatalogModal.jsx. Backend fallback trả5suggestions,nhưng ServiceRecommendationSection const top lọc target rồi slice(0,3),nên UI hiển thị tối đa3 thẻ;“Xem tất cả” mở catalog. DiagnosisChoices dùng chung các nhánh, lock/generation tránh stale responses và double tap.

canConfirm chỉ status=suggested và serviceId. HomeScreen.handleConfirmAiBooking truyền categoryId/name,targetId,serviceId/name,price,imageUrl,confidence,note sang /(user)/booking/create-booking. Booking useBooking/bookingService chỉ tạo đơn khi submit; không gọi trong audit.

Có error/network retry,lastAnswers,permission alerts,invalid response exception,empty service list/manual catalog,category fallback fetch,retake/reset. Khi AI sai khách sửa category/target, thêm mô tả hoặc chụp lại. Một lần scan ban đầu có thể1 request hoặc2 upload khi ERR_NETWORK; follow-up choices thêm request nhưng bypass AI nếu categoryId có.

UI source IMPLEMENTED; không chạy thiết bị/browser end-to-end nên hiển thị/thao tác thực NOT_VERIFIED. Loading copy “đối chiếu hư hỏng” không chứng minh tất cả damage model hoạt động.
`customer-app/src/components/diagnosis/DiagnosisChoices.jsx:37` — `const answer`; `customer-app/src/features/home/components/AiScanModal.tsx:43` — `const handleConfirm`


### Luồng Web customer cũ trong client/ (khác Expo customer-app)

client/src/features/customer/hooks/useHomeData.ts:443 triggerAiDiagnosis bỏ qua _imageFile,đợi1400ms rồi hardcode confidence.94,issueCategory “Điện lạnh - Rò rỉ nước cục lạnh”,dịch vụ vệ sinh/thông ống,cost180000..250000,urgencyMEDIUM. **MOCK trong source**,không inference; route/lần sử dụng live chưa xác minh.

client/src/features/customer/services/mockOrderApi.js: diagnoseImage trả electric-01/confidence.87/labels ổ cắm cháy,dây điện hở;flag MOCK_LOW_CONFIDENCE trả.35. **MOCK**,không chứng minh damage nhận diện thật.

client/src/features/customer/services/orderApi.js:diagnoseImage chọn mock khi VITE_USE_MOCK_API=true;real branch gửi multipart field file vào /orders/diagnose thay vì /orders/diagnose-upload với field image. Backend route thật nhận JSON cho /diagnose,upload interceptor chỉ route /diagnose-upload. Đây là contract mismatch tiềm tàng trong **legacy web**; chưa gọi live để chứng minh lỗi. Không áp vào Expo aiService.ts đã dùng đúng endpoint.

AiDiagnosticCard.jsx gọi orderApi và display confidence%;mobile-home/AiScanModal.tsx nhận onDiagnose;AiDiagnosisView dùng order store. Không lấy mock.94/.87 làm chất lượng model. Dependency ngoài luồng Expo cần giữ khi thay contract.


## 18. Admin Features

| Feature | Source/logic | Trạng thái |
| --- | --- | --- |
| Category CRUD | admin controller/service,v1 controller;client features/services | IMPLEMENTED; GET runtime; writes/UI chưa thử |
| Target CRUD/prompt | admin services/targets,aiPrompts,notifyAiServiceSync | IMPLEMENTED; sync best-effort; writes chưa thử |
| Service CRUD/pricing | admin services endpoints,categoryId/targetId | IMPLEMENTED; GET runtime693 |
| Symptom/mapping | client features/symptoms;SymptomsService;APPROVED+audit | IMPLEMENTED; data0; UI live NOT_VERIFIED |
| AI01 labeling/import/export | Ai01ReviewPage/AiManagementPage,review_bridge.py,role policy | IMPLEMENTED/PARTIAL; .env flagtrue; auth/full config chưa verify |
| Training Web | management_status supportedfalse,CLI train_prepared.py | NOT_IMPLEMENTED job API |
| Evaluation registry Web | not_integrated,officialRuns[];CLI runner exists | NOT_IMPLEMENTED official control plane |
| Deploy/activation/rollback Web | deployment supportedfalse | NOT_IMPLEMENTED; config env/manifests manual |
| AI scan history/statistics | AIAnalysis schema,no scan writes | NOT_IMPLEMENTED traced scan history |
| TestAiPage | FaceID playground YuNet/SFace/PAD | Ngoài scope; không phải object recognition test |

Label review là development/AI labels, không expert validation. Category/target/service CRUD dùng chung nghiệp vụ, không phụ thuộc sign inference. Không login/mutate admin trong audit.
`server/src/modules/ai01-review/ai01-review.service.js:63` — `training: { supported: false`

## 19. Dataset Inventory

Thống kê file ảnh thực tồn tại, không tự coi ảnh preview/mask/other là train examples. “Khác” là không nằm split có tên nhận diện được. Classes đọc data.yaml nếu có; nhãn/chức năng của từng root đối chiếu manifest/source. Bảng không cộng on-the-fly augmentation thành dữ liệu độc lập.
| Dataset root | Ảnh | Classes | Train | Val | Test | Khác |
| --- | --- | --- | --- | --- | --- | --- |
| ai-service/dataset | 1200 | 6 | 840 | 240 | 120 | 0 |
| /home/vanvi/Work/datasetai/02-curated/defect-images-v2-audit | 1 | NOT_VERIFIED | 0 | 0 | 0 | 1 |
| /home/vanvi/Work/datasetai/02-curated/dirty-air-filter-57-source | 57 | NOT_VERIFIED | 0 | 0 | 0 | 57 |
| /home/vanvi/Work/datasetai/02-curated/dirty-filter-ai-review-v1 | 34 | NOT_VERIFIED | 0 | 0 | 0 | 34 |
| /home/vanvi/Work/datasetai/02-curated/fixgo-crack-reviewed-v5 | 188 | 1 | 161 | 27 | 0 | 0 |
| /home/vanvi/Work/datasetai/02-curated/fixgo-multiservice-ai-v1 | 728 | 10 | 589 | 139 | 0 | 0 |
| /home/vanvi/Work/datasetai/02-curated/fixgo-multiservice-ai-v2 | 1010 | 10 | 844 | 165 | 0 | 1 |
| /home/vanvi/Work/datasetai/02-curated/fixgo-multiservice-ai-v2-clean | 843 | 10 | 688 | 154 | 0 | 1 |
| /home/vanvi/Work/datasetai/02-curated/fixgo-priority-review-v1 | 37 | NOT_VERIFIED | 0 | 0 | 0 | 37 |
| /home/vanvi/Work/datasetai/02-curated/fixgo-priority-scopes-v1 | 29 | NOT_VERIFIED | 22 | 7 | 0 | 0 |
| /home/vanvi/Work/datasetai/02-curated/fixgo-priority-scopes-v2 | 50 | NOT_VERIFIED | 36 | 14 | 0 | 0 |
| /home/vanvi/Work/datasetai/02-curated/fixgo-service-specialists-v1 | 161 | NOT_VERIFIED | 135 | 26 | 0 | 0 |
| /home/vanvi/Work/datasetai/02-curated/fixgo-sign-review-v4 | 329 | NOT_VERIFIED | 255 | 48 | 0 | 26 |
| /home/vanvi/Work/datasetai/02-curated/fixgo-sign-review-v5 | 355 | NOT_VERIFIED | 278 | 51 | 0 | 26 |
| /home/vanvi/Work/datasetai/02-curated/fixgo-sign-review-v6 | 355 | NOT_VERIFIED | 278 | 51 | 0 | 26 |
| /home/vanvi/Work/datasetai/02-curated/fixgo-signs-dev-v1 | 51 | 4 | 34 | 17 | 0 | 0 |
| /home/vanvi/Work/datasetai/02-curated/fixgo-signs-dev-v2 | 51 | 4 | 39 | 12 | 0 | 0 |
| /home/vanvi/Work/datasetai/02-curated/multiservice-source-audit-v1 | 2588 | NOT_VERIFIED | 0 | 0 | 0 | 2588 |
| /home/vanvi/Work/datasetai/02-curated/observable-label-review-v1 | 38 | NOT_VERIFIED | 0 | 0 | 0 | 38 |
| /home/vanvi/Work/datasetai/02-curated/observable-normal-review-v1 | 2 | NOT_VERIFIED | 0 | 0 | 0 | 2 |
| /home/vanvi/Work/datasetai/03-tests/crackforest-external-v1 | 96 | 10 | 0 | 0 | 47 | 49 |
| /home/vanvi/Work/datasetai/03-tests/deepcrack-reserved-v2 | 228 | 10 | 0 | 0 | 228 | 0 |
| /home/vanvi/Work/datasetai/03-tests/deepcrack-reserved-v2-clean | 59 | 10 | 0 | 0 | 59 | 0 |
| /home/vanvi/Work/datasetai/03-tests/multiservice-challenge-v1 | 8 | NOT_VERIFIED | 0 | 0 | 0 | 8 |

Category dataset synthetic hình học:6 class, từng class140train/40val/20test, tổng1200; balanced counts. prepare_dataset.py thực vẽ OpenCV rectangles/lines/circles/text/noise, không tải Roboflow/Kaggle/field survey như comment gợi ý. Seed reset theo i ở mỗi split; hash(cls_key) và random background làm khó bytewise reproduction. Nhãn là class thư mục, không bounding boxes object.

General sign dataset fixgo-multiservice-ai-v1:728selected từ2579source audit,589train139val,10signs,106negative,1873excluded, AI_UNVERIFIED. V1/V2/clean/reviewed packs là experimental sign/label datasets, không bằng chứng CLIP được fine-tune target. Crack từ reviewed scopes/source masks có research-only condition. Object FixGo70 active custom train dataset→model chain không tìm thấy.

Exact SHA duplicate scan trong từng root (không cross-root/near duplicate):
| Dataset | Ảnh | Unique SHA | Nhóm duplicate | Nhóm cross-split |
| --- | --- | --- | --- | --- |
| dataset | 1200 | 654 | 244 | 210 |
| defect-images-v2-audit | 1 | 1 | 0 | 0 |
| dirty-air-filter-57-source | 57 | 57 | 0 | 0 |
| dirty-filter-ai-review-v1 | 34 | 34 | 0 | 0 |
| fixgo-crack-reviewed-v5 | 188 | 188 | 0 | 0 |
| fixgo-multiservice-ai-v1 | 728 | 728 | 0 | 0 |
| fixgo-multiservice-ai-v2 | 1010 | 1010 | 0 | 0 |
| fixgo-multiservice-ai-v2-clean | 843 | 843 | 0 | 0 |
| fixgo-priority-review-v1 | 37 | 37 | 0 | 0 |
| fixgo-priority-scopes-v1 | 29 | 29 | 0 | 0 |
| fixgo-priority-scopes-v2 | 50 | 50 | 0 | 0 |
| fixgo-service-specialists-v1 | 161 | 133 | 28 | 0 |
| fixgo-sign-review-v4 | 329 | 169 | 82 | 0 |
| fixgo-sign-review-v5 | 355 | 173 | 83 | 0 |
| fixgo-sign-review-v6 | 355 | 173 | 83 | 0 |
| fixgo-signs-dev-v1 | 51 | 51 | 0 | 0 |
| fixgo-signs-dev-v2 | 51 | 51 | 0 | 0 |
| multiservice-source-audit-v1 | 2588 | 2588 | 0 | 0 |
| observable-label-review-v1 | 38 | 38 | 0 | 0 |
| observable-normal-review-v1 | 2 | 2 | 0 | 0 |
| crackforest-external-v1 | 96 | 96 | 0 | 0 |
| deepcrack-reserved-v2 | 228 | 228 | 0 | 0 |
| deepcrack-reserved-v2-clean | 59 | 59 | 0 | 0 |
| multiservice-challenge-v1 | 8 | 8 | 0 | 0 |

Category có244 nhóm duplicate,210 cross-split. Đây là leakage trực tiếp đã xác minh trên disk. Không dùng validation/test100% làm độ chính xác ảnh thực. Chưa kiểm semantic near-duplicate toàn bộ roots hoặc chuyên gia rà mọi nhãn; NOT_VERIFIED. Dữ liệu source audit từng ghi watermark/cùng cảnh/đầu dây đang lắp không phải hỏng; không xem mọi source class là ground truth fault.

Synthetic_chatgpt80 là ảnh sinh kiểm thử; real_roboflow_ai_labeled75 là ảnh thực nhãnAI/nguồn, không expert. Augmentation classifier randaugment/erasing/fliplr; sign scale/translate/fliplr/hsv,mosaic0/mixup0 theo train settings. Test crack59 toàn dương không đo false acceptance trên normal negatives.

## 20. Model Training and Artifacts

Category training/train.py load pretrained yolov8n-cls.pt→model.train dataset→copy runs/classify/fixgo_cls_v1/weights/best.pt deployed. Args artifact thực5epochs,224,batch16,seed0,pretrained=true,optimizer auto; best SHA trùng deployed classifier. Chưa pin đủ dataset đúng thời điểm train; current dataset leakage chắc chắn, exact training dataset version NOT_VERIFIED. ai-service/yolov8n-cls.pt là base1000 ImageNet synsets, không runtime target model; last.pt khác hash,best.pt giống deployed.

General train_multiservice_trial.py: head20epochs/freeze10/lr.001,finetune15/freeze0/lr.0001; CPU320,batch8,workers0,AdamW,seed42,deterministic; data-pin SHA trước-sau. Finetune report weights hash trùng general deployed. Crack train_crack_specialist.py CPU416,batch8,25epochs,freeze10,AdamW,seed42 và SHA256SUMS; có refinement run/script, bundle trỏ đúng artifact hash. Không chạy lại training.

General report:

```json
{
  "datasetSummary": {
    "sourceAuditImages": 2579,
    "selectedImages": 728,
    "splitImages": {
      "val": 139,
      "train": 589
    },
    "imagesBySource": {
      "source-0": 123,
      "source-1": 13,
      "source-2": 350,
      "source-3": 155,
      "source-4": 65,
      "prior-filter-ai-review": 22
    },
    "boxes": {
      "train": {
        "broken_part": 24,
        "visible_water": 84,
        "surface_soiling": 45,
        "peeling_surface": 16,
        "stain_or_discoloration": 71,
        "exposed_conductor": 134,
        "scorched_outlet": 55,
        "socket_damage_or_displacement": 24,
        "crack": 56,
        "mold_like_growth": 43
      },
      "val": {
        "visible_water": 17,
        "broken_part": 8,
        "peeling_surface": 2,
        "stain_or_discoloration": 19,
        "surface_soiling": 13,
        "scorched_outlet": 8,
        "exposed_conductor": 47,
        "socket_damage_or_displacement": 4,
        "crack": 11,
        "mold_like_growth": 9
      }
    },
    "negativeImages": 106,
    "excludedRecords": 1873,
    "exactDuplicatesRemoved": 0,
    "missingTrainClasses": [],
    "missingValClasses": []
  },
  "labelStatus": "AI_UNVERIFIED",
  "independentTest": false,
  "scores": [
    {
      "stage": "finetune",
      "imgsz": 320,
      "weights": "/home/vanvi/Work/datasetai/04-training/fixgo-multiservice-v1/finetune/weights/best.pt",
      "sha256": "69494714549dd0511415798106ce738054c0e0e656c9c637f9d2ffb922ca5d5c",
      "mAP50": 0.480686164349744,
      "mAP50_95": 0.3178624379657438,
      "precision": 0.45893321340906645,
      "recall": 0.4773046851763425,
      "speedMs": {
        "preprocess": 0.14238773391618922,
        "inference": 14.032347719398622,
        "loss": 0.0002038487770909564,
        "postprocess": 0.315020582910875
      }
    },
    {
      "stage": "head",
      "imgsz": 320,
      "weights": "/home/vanvi/Work/datasetai/04-training/fixgo-multiservice-v1/head/weights/best.pt",
      "sha256": "23939e364914c30930154dec049491ef69ef54391e9e30af8407ac923826fb3c",
      "mAP50": 0.44004776117959804,
      "mAP50_95": 0.30640862681724756,
      "precision": 0.4004450502808846,
      "recall": 0.5151203854567992,
      "speedMs": {
        "preprocess": 0.15460838877391606,
        "inference": 12.702667352445289,
        "loss": 0.00020150382493843707,
        "postprocess": 0.19133346772538296
      }
    },
    {
      "stage": "finetune",
      "imgsz": 480,
      "weights": "/home/vanvi/Work/datasetai/04-training/fixgo-multiservice-v1/finetune/weights/best.pt",
      "sha256": "69494714549dd0511415798106ce738054c0e0e656c9c637f9d2ffb922ca5d5c",
      "mAP50": 0.20810073299242346,
      "mAP50_95": 0.08402112880468973,
      "precision": 0.1757791149975954,
      "recall": 0.28058622088083257,
      "speedMs": {
        "preprocess": 0.5312147051960283,
        "inference": 25.659715108009785,
        "loss": 0.00017251075654149914,
        "postprocess": 0.2796890720994741
      }
    },
    {
      "stage": "head",
      "imgsz": 480,
      "weights": "/home/vanvi/Work/datasetai/04-training/fixgo-multiservice-v1/head/weights/best.pt",
      "sha256": "23939e364914c30930154dec049491ef69ef54391e9e30af8407ac923826fb3c",
      "mAP50": 0.1881512949201177,
      "mAP50_95": 0.08364335459661561,
      "precision": 0.15631933587741326,
      "recall": 0.330151017786055,
      "speedMs": {
        "preprocess": 0.5138707839257399,
        "inference": 26.647389856047372,
        "loss": 0.00016805766110154365,
        "postprocess": 0.30578730946989635
      }
    }
  ]
}
```

Weights inventory:
| Artifact | Bytes | SHA256 |
| --- | --- | --- |
| ai-service/weights/multiservice-observer-v1/crack/weights/best.pt | 6470954 | 09752b4af514bc59a6c365ca3c63a546ac9e18f182dd6c4349453c298137e86e |
| ai-service/weights/multiservice-observer-v1/general/weights/best.pt | 6466730 | 69494714549dd0511415798106ce738054c0e0e656c9c637f9d2ffb922ca5d5c |
| ai-service/weights/multiservice-observer-v2/crack/weights/best.pt | 6470954 | 09752b4af514bc59a6c365ca3c63a546ac9e18f182dd6c4349453c298137e86e |
| ai-service/weights/multiservice-observer-v2/general/weights/best.pt | 6466730 | 69494714549dd0511415798106ce738054c0e0e656c9c637f9d2ffb922ca5d5c |
| ai-service/weights/multiservice-observer-v2-gated/crack/weights/best.pt | 6470954 | 09752b4af514bc59a6c365ca3c63a546ac9e18f182dd6c4349453c298137e86e |
| ai-service/weights/multiservice-observer-v2-gated/general/weights/best.pt | 6466730 | 69494714549dd0511415798106ce738054c0e0e656c9c637f9d2ffb922ca5d5c |
| ai-service/weights/multiservice-observer-v2-tested/crack/weights/best.pt | 6470954 | 09752b4af514bc59a6c365ca3c63a546ac9e18f182dd6c4349453c298137e86e |
| ai-service/weights/multiservice-observer-v2-tested/general/weights/best.pt | 6466730 | 69494714549dd0511415798106ce738054c0e0e656c9c637f9d2ffb922ca5d5c |
| ai-service/weights/multiservice-observer-v3/crack/weights/best.pt | 6470954 | 09752b4af514bc59a6c365ca3c63a546ac9e18f182dd6c4349453c298137e86e |
| ai-service/weights/multiservice-observer-v3/general/weights/best.pt | 6466730 | 69494714549dd0511415798106ce738054c0e0e656c9c637f9d2ffb922ca5d5c |
| ai-service/weights/yolov8n-cls-fixgo.pt | 2974408 | 959d3e9823c55ae0948ce08d75261dca630678d22228404ae03dd4ee7dc7532d |
| ai-service/weights/yolov8n.pt | 6549796 | f59b3d833e2ff32e194b5bb8e08d211dc7c5bdf144b90d2c8412c47ccfc83b36 |
| ai-service/runs/classify/fixgo_cls_v1/weights/best.pt | 2974408 | 959d3e9823c55ae0948ce08d75261dca630678d22228404ae03dd4ee7dc7532d |
| ai-service/runs/classify/fixgo_cls_v1/weights/last.pt | 2974408 | b8ceb3cbbe0c0342cfaa543f9c418748e9724db9e8f98f5ba3f442092ec27c95 |
| /home/vanvi/Work/datasetai/05-models/fixgo-burn_mark-v1/weights/best.pt | 6457514 | 25a23001dd67b5f3073e668eaaa61730c2ce2d23ea1ed9a65fab765920476792 |
| /home/vanvi/Work/datasetai/05-models/fixgo-crack-reviewed-v5/weights/best.pt | 6470954 | 09752b4af514bc59a6c365ca3c63a546ac9e18f182dd6c4349453c298137e86e |
| /home/vanvi/Work/datasetai/05-models/fixgo-observable-v1/weights/best.pt | 6466730 | 69494714549dd0511415798106ce738054c0e0e656c9c637f9d2ffb922ca5d5c |
| /home/vanvi/Work/datasetai/05-models/fixgo-observable-v2/weights/best.pt | 6473898 | 30897a7539cd4ce59bea9710b7fecd64f2dd2e1d1aec99b187f526449a3bec07 |
| /home/vanvi/Work/datasetai/05-models/fixgo-observable-v3-stable/weights/best.pt | 6464234 | 7621e86a6c9e7c30054f2badd0c2eb407ce280c70e0d3177e1519be8f61da345 |
| /home/vanvi/Work/datasetai/05-models/fixgo-surface_soiling-v1/weights/best.pt | 6461354 | ec2245eac88c34d5f19799d8c75f1105dd07447d776265da3160a091272defde |
| /home/vanvi/Work/datasetai/05-models/fixgo-water_spray-v1/weights/best.pt | 6462698 | 9d7fea016917084c034433fabc1f0dffc45e75ffb5553f4ff593543b3c95c086 |

Observer releases v1/v2/v2-tested/v2-gated/v3 có general/crack bản copy cùng hash; policy/metadata khác không đồng nghĩa retrain. Burn_mark/water_spray/surface_soiling trial specialists ở05-models nhưng không active release. Optional visual_service chưa có active manifest xác minh, không tự gán COCO weights làm damage detector.

Tái tạo quy trình có scripts/config/log/pins nhưng không cam kết bitwise reproducibility: requirements>=,CLIP revision unpinned,absolute data ngoài repo,labels AI,category hash seeds và chưa signed train provenance. Licensing full chưa xác minh. Không chạy script có write.

## 21. Evaluation and Benchmark Results

Nguồn benchmark chính: docs/ai-data-02/evidence/device-recognition-preliminary-v2.json,runAtUtc=2026-11-27. SHA256:
`79bb7ee388c7f45e84d6389bea522d91c8025215fc4f417eb45d03e779a58d34`

Tính lại từ từng record:
| Metric | Real75 AI-labeled | Synthetic80 |
| --- | --- | --- |
| N | 75 | 80 |
| categoryAccepted | 47 | 55 |
| categoryCorrect | 34 | 40 |
| autoPick | 23 | 22 |
| autoCorrect | 14 | 6 |
| autoWrong | 9 | 16 |
| ambiguous | 24 | 33 |
| ambiguousCorrectInTop3 | 11 | 14 |
| noCandidates | 28 | 25 |
| autoCoveragePct | 30.67 | 27.5 |
| autoAccuracyPct | 60.87 | 27.27 |
| autoErrorPct | 39.13 | 72.73 |
| correctAutoPerAllPct | 18.67 | 7.5 |
| top3HitPct | 34.67 | 31.25 |
| ambiguousPct | 32.0 | 41.25 |
| noCandidatesPct | 37.33 | 31.25 |
| latencyP50ms | 238 | 260.0 |
| latencyP95NearestRankMs | 359 | 313 |

Đủ75ảnh:23auto(14đúng9sai)+24ambiguous(11có đúng trongTop3,13không)+28không candidates=75. Category accepted47,correct34/75=45,33%. Top3hit26/75.14/75=18,67% là tỷ lệ auto đúng toàn tập, không raw Top1 trước gate. Record không đủ raw ranking để tính pre-abstention Top1.

TopK chỉK3 có dữ liệu. Standard target precision/recall/F1 và single-label confusion matrix NOT_VERIFIED vì accept là tập nhiều nhãn và abstention, không protocol single-label expert. Không ép accept[0] làm truth. Auto accuracy là precision của quyết định auto trong protocol này; không gọi là recall mọi class. OOD FAR chưa có labeled independent OOD set, không tạo số liệu TN/spec specificity.

Theo category compatible truth (một ảnh nhiều category có thể tính nhiều dòng):
| Category | N | CatCorrect artifact | AutoCorrect | Top3hit |
| --- | --- | --- | --- | --- |
| giup-viec | 39 | 7 | 6 | 7 |
| sua-dien | 33 | 24 | 7 | 16 |
| sua-nuoc | 11 | 8 | 5 | 8 |

Sparse category confusion (truth set→predicted, không ép đơn nhãn):
| Truth category set | Predicted | N |
| --- | --- | --- |
| giup-viec | REJECT | 19 |
| giup-viec | dien-lanh | 3 |
| giup-viec | giup-viec | 2 |
| giup-viec | sua-nuoc | 7 |
| giup-viec/sua-nuoc | REJECT | 3 |
| giup-viec/sua-nuoc | sua-nuoc | 5 |
| sua-dien | REJECT | 6 |
| sua-dien | sua-dien | 24 |
| sua-dien | thiet-bi | 3 |
| sua-nuoc | sua-nuoc | 3 |

Theo target accept-membership (một ảnh có thể nhiều dòng):
| Target | N | AutoCorrect | Top3hit | AutoPick |
| --- | --- | --- | --- | --- |
| aptomat-cb-mcb | 1 | 0 | 0 | 0 |
| bon-cau-ket-nuoc | 8 | 4 | 5 | 4 |
| cong-tac-dien | 2 | 0 | 0 | 0 |
| cua-kinh-cua-so-ban-cong | 2 | 0 | 0 | 0 |
| day-dien-cap-dien | 8 | 4 | 7 | 4 |
| duong-ong-cap-thoat-nuoc | 2 | 1 | 2 | 2 |
| hop-noi-dien-hop-ky-thuat | 3 | 0 | 1 | 0 |
| nha-o-can-ho | 2 | 0 | 0 | 0 |
| nha-ve-sinh-phong-tam | 8 | 4 | 5 | 4 |
| o-cam-dien | 20 | 4 | 8 | 6 |
| o-cam-thong-minh-hen-gio | 5 | 0 | 1 | 0 |
| pheu-thoat-san-khu-vuc-phong-tam | 1 | 0 | 1 | 0 |
| san-nha-tuong-tran-noi-that | 29 | 2 | 2 | 8 |
| tu-dien-bang-dien | 4 | 0 | 1 | 0 |

Mọi auto-pick sai:
| ID | Accept | PredTarget | PredCat | Top3 |
| --- | --- | --- | --- | --- |
| D023 | san-nha-tuong-tran-noi-that | duong-ong-cap-thoat-nuoc | sua-nuoc | duong-ong-cap-thoat-nuoc,bon-cau-ket-nuoc,voi-nuoc-voi-sen |
| D033 | san-nha-tuong-tran-noi-that | duong-ong-cap-thoat-nuoc | sua-nuoc | duong-ong-cap-thoat-nuoc,bon-cau-ket-nuoc,voi-nuoc-voi-sen |
| D043 | san-nha-tuong-tran-noi-that | duong-ong-cap-thoat-nuoc | sua-nuoc | duong-ong-cap-thoat-nuoc,bon-cau-ket-nuoc,voi-nuoc-voi-sen |
| D044 | san-nha-tuong-tran-noi-that | may-lanh-dieu-hoa | dien-lanh | may-lanh-dieu-hoa,tu-lanh-tu-lanh-side-by-side,tu-dong-tu-mat |
| D050 | duong-ong-cap-thoat-nuoc | voi-nuoc-voi-sen | sua-nuoc | voi-nuoc-voi-sen,duong-ong-cap-thoat-nuoc,pheu-thoat-san-khu-vuc-phong-tam |
| D052 | o-cam-dien | bep-tu-bep-hong-ngoai | thiet-bi | bep-tu-bep-hong-ngoai,bep-gas-bep-gas-am,lo-vi-song |
| D060 | o-cam-dien | aptomat-cb-mcb | sua-dien | aptomat-cb-mcb,he-thong-dien-toan-nha,thiet-bi-chong-ro-chong-giat |
| D082 | san-nha-tuong-tran-noi-that | may-lanh-dieu-hoa | dien-lanh | may-lanh-dieu-hoa,tu-lanh-tu-lanh-side-by-side,may-lam-mat-quat-dieu-hoa |
| D098 | san-nha-tuong-tran-noi-that | duong-ong-cap-thoat-nuoc | sua-nuoc | duong-ong-cap-thoat-nuoc,pheu-thoat-san-khu-vuc-phong-tam,voi-nuoc-voi-sen |

Toàn bộ75record (latency từ artifact27/11):
| ID | Accept | Category | Target | Top3 | Auto correct/Top3hit | ms |
| --- | --- | --- | --- | --- | --- | --- |
| D001 | cua-kinh-cua-so-ban-cong | None | None |  | False/False | 776 |
| D004 | day-dien-cap-dien | sua-dien | day-dien-cap-dien | day-dien-cap-dien,nguon-cap-cho-thiet-bi-co-dinh,he-thong-dien-toan-nha | True/True | 283 |
| D006 | san-nha-tuong-tran-noi-that | None | None |  | False/False | 251 |
| D007 | o-cam-dien | sua-dien | None | cong-tac-dien,o-cam-dien,nguon-cap-cho-thiet-bi-co-dinh | False/True | 218 |
| D009 | pheu-thoat-san-khu-vuc-phong-tam | sua-nuoc | None | bon-cau-ket-nuoc,pheu-thoat-san-khu-vuc-phong-tam,duong-ong-cap-thoat-nuoc | False/True | 334 |
| D010 | o-cam-dien,o-cam-thong-minh-hen-gio | sua-dien | None | o-cam-thong-minh-hen-gio,o-cam-dien,nguon-dien-adapter-bo-nguon | False/True | 268 |
| D011 | duong-ong-cap-thoat-nuoc | sua-nuoc | duong-ong-cap-thoat-nuoc | duong-ong-cap-thoat-nuoc,voi-nuoc-voi-sen,bon-nuoc-may-bom-phao-nuoc | True/True | 237 |
| D013 | tu-dien-bang-dien | sua-dien | None | he-thong-dien-toan-nha,thiet-bi-chong-ro-chong-giat,tu-dien-bang-dien | False/True | 434 |
| D014 | san-nha-tuong-tran-noi-that | None | None |  | False/False | 285 |
| D016 | bon-cau-ket-nuoc,nha-ve-sinh-phong-tam | sua-nuoc | bon-cau-ket-nuoc | bon-cau-ket-nuoc,voi-nuoc-voi-sen,pheu-thoat-san-khu-vuc-phong-tam | True/True | 313 |
| D018 | bon-cau-ket-nuoc,nha-ve-sinh-phong-tam | sua-nuoc | bon-cau-ket-nuoc | bon-cau-ket-nuoc,pheu-thoat-san-khu-vuc-phong-tam,voi-nuoc-voi-sen | True/True | 301 |
| D019 | day-dien-cap-dien | sua-dien | None | day-dien-cap-dien,nguon-cap-cho-thiet-bi-co-dinh,bong-den-den-led | False/True | 317 |
| D021 | san-nha-tuong-tran-noi-that | None | None |  | False/False | 279 |
| D023 | san-nha-tuong-tran-noi-that | sua-nuoc | duong-ong-cap-thoat-nuoc | duong-ong-cap-thoat-nuoc,bon-cau-ket-nuoc,voi-nuoc-voi-sen | False/False | 274 |
| D027 | o-cam-dien | sua-dien | None | day-dien-cap-dien,he-thong-dien-toan-nha,nguon-cap-cho-thiet-bi-co-dinh | False/False | 359 |
| D028 | tu-dien-bang-dien | None | None |  | False/False | 319 |
| D029 | san-nha-tuong-tran-noi-that | None | None |  | False/False | 274 |
| D030 | hop-noi-dien-hop-ky-thuat | sua-dien | None | he-thong-dien-toan-nha,hop-noi-dien-hop-ky-thuat,day-dien-cap-dien | False/True | 260 |
| D031 | day-dien-cap-dien | sua-dien | day-dien-cap-dien | day-dien-cap-dien,he-thong-dien-toan-nha,nguon-cap-cho-thiet-bi-co-dinh | True/True | 341 |
| D032 | bon-cau-ket-nuoc,nha-ve-sinh-phong-tam | sua-nuoc | None | bon-cau-ket-nuoc,pheu-thoat-san-khu-vuc-phong-tam,lavabo-chau-rua-bon-rua | False/True | 259 |
| D033 | san-nha-tuong-tran-noi-that | sua-nuoc | duong-ong-cap-thoat-nuoc | duong-ong-cap-thoat-nuoc,bon-cau-ket-nuoc,voi-nuoc-voi-sen | False/False | 271 |
| D034 | day-dien-cap-dien | sua-dien | None | day-dien-cap-dien,he-thong-dien-toan-nha,nguon-cap-cho-thiet-bi-co-dinh | False/True | 266 |
| D035 | hop-noi-dien-hop-ky-thuat | None | None |  | False/False | 285 |
| D036 | san-nha-tuong-tran-noi-that | sua-nuoc | None | duong-ong-cap-thoat-nuoc,voi-nuoc-voi-sen,pheu-thoat-san-khu-vuc-phong-tam | False/False | 229 |
| D037 | san-nha-tuong-tran-noi-that | None | None |  | False/False | 231 |
| D038 | san-nha-tuong-tran-noi-that | None | None |  | False/False | 233 |
| D039 | nha-ve-sinh-phong-tam,bon-cau-ket-nuoc | None | None |  | False/False | 500 |
| D041 | san-nha-tuong-tran-noi-that,nha-o-can-ho | None | None |  | False/False | 269 |
| D043 | san-nha-tuong-tran-noi-that | sua-nuoc | duong-ong-cap-thoat-nuoc | duong-ong-cap-thoat-nuoc,bon-cau-ket-nuoc,voi-nuoc-voi-sen | False/False | 265 |
| D044 | san-nha-tuong-tran-noi-that | dien-lanh | may-lanh-dieu-hoa | may-lanh-dieu-hoa,tu-lanh-tu-lanh-side-by-side,tu-dong-tu-mat | False/False | 236 |
| D047 | o-cam-dien,o-cam-thong-minh-hen-gio | sua-dien | None | thiet-bi-chong-ro-chong-giat,nguon-cap-cho-thiet-bi-co-dinh,aptomat-cb-mcb | False/False | 221 |
| D050 | duong-ong-cap-thoat-nuoc | sua-nuoc | voi-nuoc-voi-sen | voi-nuoc-voi-sen,duong-ong-cap-thoat-nuoc,pheu-thoat-san-khu-vuc-phong-tam | False/True | 236 |
| D052 | o-cam-dien | thiet-bi | bep-tu-bep-hong-ngoai | bep-tu-bep-hong-ngoai,bep-gas-bep-gas-am,lo-vi-song | False/False | 334 |
| D053 | san-nha-tuong-tran-noi-that | sua-nuoc | None | duong-ong-cap-thoat-nuoc,pheu-thoat-san-khu-vuc-phong-tam,bon-cau-ket-nuoc | False/False | 242 |
| D054 | san-nha-tuong-tran-noi-that | None | None |  | False/False | 241 |
| D057 | bon-cau-ket-nuoc,nha-ve-sinh-phong-tam | sua-nuoc | bon-cau-ket-nuoc | bon-cau-ket-nuoc,duong-ong-cap-thoat-nuoc,pheu-thoat-san-khu-vuc-phong-tam | True/True | 243 |
| D060 | o-cam-dien | sua-dien | aptomat-cb-mcb | aptomat-cb-mcb,he-thong-dien-toan-nha,thiet-bi-chong-ro-chong-giat | False/False | 279 |
| D061 | o-cam-dien,o-cam-thong-minh-hen-gio | sua-dien | None | day-dien-cap-dien,nguon-cap-cho-thiet-bi-co-dinh,aptomat-cb-mcb | False/False | 248 |
| D062 | o-cam-dien | sua-dien | o-cam-dien | o-cam-dien,o-cam-thong-minh-hen-gio,cong-tac-dien | True/True | 220 |
| D064 | day-dien-cap-dien | None | None |  | False/False | 264 |
| D065 | san-nha-tuong-tran-noi-that | None | None |  | False/False | 240 |
| D066 | san-nha-tuong-tran-noi-that | dien-lanh | None | may-lam-mat-quat-dieu-hoa,may-lanh-dieu-hoa,tu-dong-tu-mat | False/False | 238 |
| D067 | o-cam-dien | sua-dien | None | o-cam-thong-minh-hen-gio,o-cam-dien,cong-tac-thong-minh-relay | False/True | 227 |
| D068 | o-cam-dien | None | None |  | False/False | 210 |
| D070 | o-cam-dien,cong-tac-dien | thiet-bi | None | lo-vi-song,binh-nong-lanh-dien,lo-nuong-noi-chien-khong-dau | False/False | 226 |
| D071 | day-dien-cap-dien | sua-dien | day-dien-cap-dien | day-dien-cap-dien,he-thong-dien-toan-nha,nguon-cap-cho-thiet-bi-co-dinh | True/True | 337 |
| D075 | day-dien-cap-dien | sua-dien | None | tiep-dia-chong-set,day-dien-cap-dien,nguon-cap-cho-thiet-bi-co-dinh | False/True | 211 |
| D076 | tu-dien-bang-dien | sua-dien | None | he-thong-dien-toan-nha,day-dien-cap-dien,thiet-bi-chong-ro-chong-giat | False/False | 255 |
| D077 | o-cam-dien | sua-dien | o-cam-dien | o-cam-dien,o-cam-thong-minh-hen-gio,day-dien-cap-dien | True/True | 256 |
| D079 | nha-ve-sinh-phong-tam,bon-cau-ket-nuoc | sua-nuoc | bon-cau-ket-nuoc | bon-cau-ket-nuoc,voi-nuoc-voi-sen,pheu-thoat-san-khu-vuc-phong-tam | True/True | 280 |
| D081 | san-nha-tuong-tran-noi-that | None | None |  | False/False | 234 |
| D082 | san-nha-tuong-tran-noi-that | dien-lanh | may-lanh-dieu-hoa | may-lanh-dieu-hoa,tu-lanh-tu-lanh-side-by-side,may-lam-mat-quat-dieu-hoa | False/False | 230 |
| D085 | o-cam-dien | sua-dien | None | o-cam-thong-minh-hen-gio,o-cam-dien,cong-tac-dien | False/True | 215 |
| D086 | san-nha-tuong-tran-noi-that | sua-nuoc | None | duong-ong-cap-thoat-nuoc,be-tu-hoai-ho-ga-cong-thoat,voi-nuoc-voi-sen | False/False | 234 |
| D087 | nha-o-can-ho,san-nha-tuong-tran-noi-that | None | None |  | False/False | 232 |
| D093 | o-cam-dien | sua-dien | None | he-thong-dien-toan-nha,day-dien-cap-dien,nguon-cap-cho-thiet-bi-co-dinh | False/False | 203 |
| D094 | cong-tac-dien,o-cam-dien | None | None |  | False/False | 202 |
| D095 | san-nha-tuong-tran-noi-that | giup-viec | san-nha-tuong-tran-noi-that | san-nha-tuong-tran-noi-that,van-phong-cua-hang,nha-ve-sinh-phong-tam | True/True | 230 |
| D097 | o-cam-dien | sua-dien | o-cam-dien | o-cam-dien,o-cam-thong-minh-hen-gio,cong-tac-thong-minh-relay | True/True | 200 |
| D098 | san-nha-tuong-tran-noi-that | sua-nuoc | duong-ong-cap-thoat-nuoc | duong-ong-cap-thoat-nuoc,pheu-thoat-san-khu-vuc-phong-tam,voi-nuoc-voi-sen | False/False | 229 |
| D099 | san-nha-tuong-tran-noi-that | None | None |  | False/False | 230 |
| D100 | san-nha-tuong-tran-noi-that | None | None |  | False/False | 237 |
| D101 | san-nha-tuong-tran-noi-that | None | None |  | False/False | 235 |
| D102 | san-nha-tuong-tran-noi-that | None | None |  | False/False | 227 |
| D103 | san-nha-tuong-tran-noi-that | None | None |  | False/False | 229 |
| D104 | aptomat-cb-mcb,tu-dien-bang-dien | thiet-bi | None | bep-gas-bep-gas-am,ban-ui-ban-la-hoi-nuoc,bep-tu-bep-hong-ngoai | False/False | 206 |
| D105 | nha-ve-sinh-phong-tam,bon-cau-ket-nuoc | None | None |  | False/False | 228 |
| D106 | o-cam-dien,hop-noi-dien-hop-ky-thuat | None | None |  | False/False | 209 |
| D107 | day-dien-cap-dien,o-cam-dien | sua-dien | day-dien-cap-dien | day-dien-cap-dien,he-thong-dien-toan-nha,nguon-cap-cho-thiet-bi-co-dinh | True/True | 216 |
| D108 | o-cam-dien,o-cam-thong-minh-hen-gio | sua-dien | None | nguon-dien-adapter-bo-nguon,aptomat-cb-mcb,thiet-bi-chong-ro-chong-giat | False/False | 232 |
| D110 | san-nha-tuong-tran-noi-that | None | None |  | False/False | 239 |
| D112 | o-cam-dien,o-cam-thong-minh-hen-gio | sua-dien | None | day-dien-cap-dien,he-thong-dien-toan-nha,hop-noi-dien-hop-ky-thuat | False/False | 211 |
| D113 | san-nha-tuong-tran-noi-that | giup-viec | san-nha-tuong-tran-noi-that | san-nha-tuong-tran-noi-that,van-phong-cua-hang,nha-ve-sinh-phong-tam | True/True | 237 |
| D115 | cua-kinh-cua-so-ban-cong | None | None |  | False/False | 236 |
| D116 | nha-ve-sinh-phong-tam,bon-cau-ket-nuoc | None | None |  | False/False | 229 |

Provenance: artifact mô tả margin.01 và nonvisual exclusion nhưng thiếu exact CLIP revision/weight/catalog hashes từng run. Runtime source cùng gate nhưng không đủ chứng minh byte equivalence với benchmark. Cảnh báo gốc:

```json
[
  "Same preliminary AI-labeled cases now used twice; treat as exposed, do not tune thresholds on them.",
  "Category errors (walls/floors -> water pipes, LED bulbs) are not addressed by this change."
]
```

Các báo cáo khác và cách sử dụng:
- eval/benchmark_report.json7records category.8571,target.7143,p50=19.5: benchmark_fixtures.json chứa predicted labels/ranks và simulated_latency_ms → MOCK, không ảnh inference thực.
- Classifier results.csv epochs5,valtop1=1/top5=1: synthetic+leakage, không independent accuracy. eval_cls.py hiện audit_dataset guard từ chối overlap; audit không chạy script ghi output.
- General development mAP50≈.4807,mAP50-95≈.3179,P≈.4589,R≈.4773; labels AI_UNVERIFIED,independentTest=false.
- Observer91cases:27clean reviewed scopes+5watermarked diagnostic+59reserved positive crack;IoU.5 box-level. v2 reserved crackTP50FP22FN9,P.6944,R.8475,F1.7634;clean crackTP2FP3FN1,P.4,R.6667,F1.5. Không số thiết bị/ca chẩn đoán đúng,không independent negative FAR.
- V3 rejected so với v2. Bộ đã exposed không tiếp tục gọi untouched test. Gate enabled crack dựa kết quả cũ,không threshold-tune mới nhưng vẫn là selection trên evidence đã thấy.
- Specialist trials:burn_mark TP0 tại điểm chọn;surface_soiling chỉ1val-positive,P1/3;water_spray P1/7,R1/5. Không activated,không cộng metrics các scope khác nhau.

Bundle per-sign CSV đầy đủ:

```csv
version,suite,code,scoredImages,positiveImages,TP,FP,FN,precision,recall,F1,negativeScopeImages,negativeScopeImagesWithAlerts
v2,clean,broken_part,13,5,1,0,5,1.0,0.16666666666666666,0.2857142857142857,8,0
v2,clean,crack,11,3,2,3,1,0.4,0.6666666666666666,0.5,8,1
v2,clean,exposed_conductor,8,0,0,0,0,,,0.0,8,0
v2,clean,peeling_surface,15,6,0,0,6,,0.0,0.0,9,0
v2,clean,socket_damage_or_displacement,10,1,0,0,1,,0.0,0.0,9,0
v2,clean,stain_or_discoloration,11,3,0,1,6,0.0,0.0,0.0,8,0
v2,watermarkedDiagnostic,broken_part,0,0,0,0,0,,,0.0,0,0
v2,watermarkedDiagnostic,crack,0,0,0,0,0,,,0.0,0,0
v2,watermarkedDiagnostic,exposed_conductor,2,2,0,1,5,0.0,0.0,0.0,0,0
v2,watermarkedDiagnostic,peeling_surface,0,0,0,0,0,,,0.0,0,0
v2,watermarkedDiagnostic,socket_damage_or_displacement,3,3,1,0,2,1.0,0.3333333333333333,0.5,0,0
v2,watermarkedDiagnostic,stain_or_discoloration,0,0,0,0,0,,,0.0,0,0
v2,reservedCrack,crack,59,59,50,22,9,0.6944444444444444,0.847457627118644,0.7633587786259541,0,0
v3,clean,broken_part,13,5,1,0,5,1.0,0.16666666666666666,0.2857142857142857,8,0
v3,clean,crack,11,3,2,3,1,0.4,0.6666666666666666,0.5,8,1
v3,clean,exposed_conductor,8,0,0,0,0,,,0.0,8,0
v3,clean,peeling_surface,15,6,0,0,6,,0.0,0.0,9,0
v3,clean,socket_damage_or_displacement,10,1,0,0,1,,0.0,0.0,9,0
v3,clean,stain_or_discoloration,11,3,0,1,6,0.0,0.0,0.0,8,0
v3,watermarkedDiagnostic,broken_part,0,0,0,0,0,,,0.0,0,0
v3,watermarkedDiagnostic,crack,0,0,0,0,0,,,0.0,0,0
v3,watermarkedDiagnostic,exposed_conductor,2,2,0,0,5,,0.0,0.0,0,0
v3,watermarkedDiagnostic,peeling_surface,0,0,0,0,0,,,0.0,0,0
v3,watermarkedDiagnostic,socket_damage_or_displacement,3,3,1,0,2,1.0,0.3333333333333333,0.5,0,0
v3,watermarkedDiagnostic,stain_or_discoloration,0,0,0,0,0,,,0.0,0,0
v3,reservedCrack,crack,59,59,41,16,18,0.7192982456140351,0.6949152542372882,0.706896551724138,0,0

```


### Những benchmark lịch sử khác đã đối chiếu

| Nguồn/ngày | Kết quả có sẵn | Phân loại / giới hạn |
| --- | --- | --- |
| docs/ai01-evaluation/artifacts/smoke-run/run.json,20/11/2026 | smokeOnly=true;YOLO SHA959d...;source hashes/catalog hash được lưu | metrics.json có n=0/qualityMetrics=null cho3modalities,thiếu reviewed independent truth; không accuracy evidence |
| docs/ai-labs/runtime-02/browser-benchmark.json,14/11/2026 |1synthetic garden category-only;categoryAccuracy1;elapsed1856.9ms,inference101.2ms | Real HTTP execution trên synthetic,N1;target/service metricsnull; không production accuracy |
| docs/ai-labs/runtime-03/benchmark-workflow.json,14/11/2026 |1synthetic workflow;category/target/service metrics1;elapsed2602.2ms,inference110.4ms | Workflow fixture,không độc lập ảnh thật;service input/confirmation không thành model diagnosis accuracy |
| docs/ai-audit/09-model-evaluation-report.md,source evidence25/11/2026 |9V2images/variants,4NestJSON,9strict-v2source/fixture,3COCO;correctness NOT_VERIFIED | Smoke/integration,source members train/val exposed,không independent GT |
| docs/implementation/ai-recommendation/08-benchmark-report.md |4fixture sample live execution,real metrics NOTMEASURED | Documentation lịch sử,table có target sim.1667 dưới current gate.20 nên không coi là snapshot current runtime |
| docs/ai-labs/real-photo-benchmark.md |BLOCKED_DATA/qualityValidatedfalse | Protocol cho independent real household data;không phủ nhận artifact75 real-source AI-labeled xuất hiện sau đó |
| datasetai/03-tests/crackforest-external-v1/results/report.json |47positive pavement images,0negative;general weights694947...;confidence.15/imgsz320;detected15/47,imageRecall.3191 | Different road-domain,không device accuracy;không general false-positive rate;không crack-specialist current score |

Historical object detector logs strict-v2 cuối epoch5:P.64954,R.55499,mAP50.53367,mAP50-95.34295;v1:P.57411,R.46754,mAP50.46438,mAP50-95.28273. Đây là **log epoch cuối đã được báo cáo**,không best-checkpoint validation mới và không current runtime quality. Artifacts hiện thiếu ở old paths,historical hash chỉ là evidence cũ.

Không chạy lại inference/evaluation trong các báo cáo này. Không cộng số test PASS,source images đã train,synthetic fixture hoặc cùng75cases exposed nhiều lần thành independent sample count.


## 22. Runtime Verification

Health thực ngày04/12/2026:

```json
{
  "status": "online",
  "service": "FixGo Pro AI Service",
  "version": "2.0.0",
  "clip": true,
  "classifier_mode": "clip",
  "engine": "model",
  "models_loaded": {
    "yolo_cls": true,
    "yolo_detect": true,
    "visual_service": false,
    "face_detector": true,
    "face_recognizer": true,
    "opencv_cv": true,
    "observable_candidate": false,
    "multiservice_observer": true,
    "clip": true
  },
  "weights_available": [
    "blaze_face_short_range.tflite",
    "face_detection_yunet_2023mar.onnx",
    "yolov8n-cls-fixgo.pt",
    "face_recognition_sface_2021dec.onnx",
    "yolov8n.pt"
  ],
  "observableModel": {
    "enabled": true,
    "loaded": true,
    "modelVersion": "fixgo-multiservice-observer-v2-gated",
    "releaseSha256": "2bbe78ba3306d0ff8222d08a118dac50d1a24757706c66a7f8ad23858e747734",
    "enabledSigns": [
      "crack"
    ]
  }
}
```

Process AI104023,supervisor103993,Python3.14,cwd ai-service,bind0.0.0.0:8000;backend142888,Node20.20.2,cwd server,bind0.0.0.0:3000. Allowlist /proc env xác nhận MULTISERVICE_OBSERVER_ENABLED=true,manifest v2-gated và BACKEND_API_URL local. Backend/proc allowlist không thấy flags;server/.env có AI_CONFIDENCE_THRESHOLD=.6,AI_SERVICE_URL local,AI01_REVIEW_ENABLED=true. Disk.env không tự chứng minh loaded env;smoke xác nhận symptomCatalogEnabled=false. Health visual_service=false/standalone candidate=false. CLIP và observer CPU explicit;classifier actual resident tensor device NOT_VERIFIED (predict không device explicit).

Không lấy được startup warning logs an toàn từ stderr socket; source warnings không chứng minh chúng đã xảy ra. Không restart/sync để tạo log mới. Không gọi protected debug;raw CLIP/YOLO category distributions không được public API xuất. Full resident model hashes còn NOT_VERIFIED;file artifact SHA có ở chương7/20.

Ảnh smoke xem trực tiếp:D007 cụm điện/ổ cắm bung có dây và watermark;D011 ống xanh phun nước rõ/background mờ;D014 tường mảng xanh/tối;D106 công tắc/đế+dây tháo lắp có watermark. Auditor visual inspection không expert fault truth. HTTP multipart bytes→FastAPI không lưu cloud/DB;backend dùng local path ảnh này. Không tạo/chỉnh ảnh mới. Bốn ca D007/D011/D014/D106 là lượt chính; ba ca bổ sung nằm cuối chương này.
| Case | SHA256 input | Latency ms | Category | Target slug | Category score | Proposal |
| --- | --- | --- | --- | --- | --- | --- |
| D007 | cf308c9b36bd2a2b05b79b044c0243450b31b241acd820c2e62938998e525da1 | 228.7 | sua-dien | None | 0.9103 | crack |
| D011 | 7810455841c3fd0944f05443ee7583d993e056bbd1219f026ed4e6f63f0c67c8 | 147.4 | sua-nuoc | duong-ong-cap-thoat-nuoc | 0.997 | none |
| D014 | b6c6d1127202a07a907317d915843b223729dde940efbcea17ee8ad81ae98c75 | 127.8 | giup-viec | cua-kinh-cua-so-ban-cong | 0.6413 | none |
| D106 | 562b7e741875e17138f0793633b0c5349a999ee3f2a9b81fd2fd1e600c92a9d3 | 126.2 | None | None | None | none |

Input và output thực đủ candidates scores:
### D007

```json
{
  "id": "D007",
  "input": "/home/vanvi/Work/datasetai/02-curated/multiservice-source-audit-v1/images/multi-62261bd3ba0f38911efcf1.jpg",
  "sha256": "cf308c9b36bd2a2b05b79b044c0243450b31b241acd820c2e62938998e525da1",
  "expected": [
    "o-cam-dien"
  ],
  "latencyMs": 228.7,
  "result": {
    "suggestedCategoryId": "sua-dien",
    "suggestedCategoryName": "Sửa điện",
    "suggestedTargetId": null,
    "suggestedTargetName": null,
    "categoryCandidates": [
      {
        "id": "sua-dien",
        "slug": "sua-dien",
        "name": "Sửa điện",
        "confidence": 0.9103,
        "provenance": "ensemble"
      },
      {
        "id": "dien-lanh",
        "slug": "dien-lanh",
        "name": "Điện lạnh",
        "confidence": 0.038,
        "provenance": "ensemble"
      },
      {
        "id": "thiet-bi",
        "slug": "thiet-bi",
        "name": "Thiết bị gia dụng",
        "confidence": 0.0273,
        "provenance": "ensemble"
      }
    ],
    "targetCandidates": [
      {
        "targetId": "f2b5a73e-b1e3-45c2-97c1-a09015ad18b6",
        "targetName": "Công tắc điện",
        "targetCategory": "sua-dien",
        "similarity": 0.3236,
        "confidence": 0.6618,
        "provenance": "clip_target_similarity"
      },
      {
        "targetId": "ca1e389e-6302-4a19-a086-5c815a836473",
        "targetName": "Ổ cắm điện",
        "targetCategory": "sua-dien",
        "similarity": 0.316,
        "confidence": 0.658,
        "provenance": "clip_target_similarity"
      },
      {
        "targetId": "9e70ad4f-39e3-44f9-90d6-cb70c8ce9fbe",
        "targetName": "Nguồn cấp cho thiết bị cố định",
        "targetCategory": "sua-dien",
        "similarity": 0.3077,
        "confidence": 0.6538,
        "provenance": "clip_target_similarity"
      }
    ],
    "confidence": 0.9103,
    "detectedLabels": [
      "sua-dien"
    ],
    "observableSigns": [
      "Nhận diện danh mục: Sửa điện"
    ],
    "visualAnalysis": {
      "status": "disabled",
      "modelVersion": null,
      "weightsSha256": null,
      "detections": []
    },
    "observableAnalysis": {
      "status": "proposed",
      "labelStatus": "AI_UNVERIFIED",
      "modelSha256": null,
      "proposals": [
        {
          "code": "crack",
          "name": "Vết nứt",
          "definition": "Đường nứt trên vật liệu, phân biệt mạch ghép và họa tiết.",
          "confidence": 0.6754916310310364,
          "xyxy": [
            0.4076320230960846,
            0.1763739436864853,
            0.7347645163536072,
            0.8803272247314453
          ],
          "objectId": null,
          "modelId": "crack",
          "geometryType": "visible_region",
          "relatedServiceGroups": [
            "thiet-bi"
          ]
        }
      ],
      "absenceMeans": "NOT_DETECTED_DOES_NOT_MEAN_NORMAL",
      "scoreType": "UNCALIBRATED_DETECTOR_SCORE",
      "modelVersion": "fixgo-multiservice-observer-v2-gated",
      "releaseSha256": "2bbe78ba3306d0ff8222d08a118dac50d1a24757706c66a7f8ad23858e747734",
      "models": [
        {
          "id": "general",
          "weightsSha256": "69494714549dd0511415798106ce738054c0e0e656c9c637f9d2ffb922ca5d5c"
        },
        {
          "id": "crack",
          "weightsSha256": "09752b4af514bc59a6c365ca3c63a546ac9e18f182dd6c4349453c298137e86e"
        }
      ],
      "coverage": [
        {
          "categorySlug": "sua-dien",
          "status": "experimental_sign_proposals",
          "signCodes": [
            "scorched_outlet",
            "socket_damage_or_displacement",
            "exposed_conductor"
          ],
          "availableSignCodes": [],
          "unavailableSignCodes": [
            "scorched_outlet",
            "socket_damage_or_displacement",
            "exposed_conductor"
          ]
        },
        {
          "categorySlug": "sua-nuoc",
          "status": "experimental_sign_proposals",
          "signCodes": [
            "visible_water",
            "stain_or_discoloration"
          ],
          "availableSignCodes": [],
          "unavailableSignCodes": [
            "visible_water",
            "stain_or_discoloration"
          ]
        },
        {
          "categorySlug": "dien-lanh",
          "status": "experimental_sign_proposals",
          "signCodes": [
            "surface_soiling",
            "stain_or_discoloration"
          ],
          "availableSignCodes": [],
          "unavailableSignCodes": [
            "surface_soiling",
            "stain_or_discoloration"
          ]
        },
        {
          "categorySlug": "thiet-bi",
          "status": "experimental_sign_proposals",
          "signCodes": [
            "broken_part",
            "surface_soiling",
            "peeling_surface",
            "crack"
          ],
          "availableSignCodes": [
            "crack"
          ],
          "unavailableSignCodes": [
            "broken_part",
            "surface_soiling",
            "peeling_surface"
          ]
        },
        {
          "categorySlug": "giup-viec",
          "status": "experimental_sign_proposals",
          "signCodes": [
            "surface_soiling",
            "stain_or_discoloration",
            "mold_like_growth"
          ],
          "availableSignCodes": [],
          "unavailableSignCodes": [
            "surface_soiling",
            "stain_or_discoloration",
            "mold_like_growth"
          ]
        },
        {
          "categorySlug": "lam-vuon",
          "status": "no_domain_dataset",
          "signCodes": [],
          "availableSignCodes": [],
          "unavailableSignCodes": []
        }
      ],
      "degradedModels": [],
      "qualityStatus": "PILOT_AI_UNVERIFIED",
      "contextStatus": "category_scoped",
      "suppressedCount": 0,
      "unavailableSigns": [
        {
          "code": "broken_part",
          "name": "Phần gãy/vỡ nhìn thấy",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "exposed_conductor",
          "name": "Lõi dây điện nhìn thấy",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "mold_like_growth",
          "name": "Mảng bám nghi nấm/rêu",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "peeling_surface",
          "name": "Bong/tróc bề mặt",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "scorched_outlet",
          "name": "Ổ cắm có dấu cháy/xém",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "socket_damage_or_displacement",
          "name": "Ổ cắm hư hại/lệch khỏi mặt lắp",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "stain_or_discoloration",
          "name": "Vết ố/đổi màu",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "surface_soiling",
          "name": "Bụi/bẩn bám",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "visible_water",
          "name": "Vùng nước nhìn thấy",
          "reason": "insufficient_development_quality"
        }
      ],
      "evaluationStatus": "limited_scope_evaluated",
      "evaluationSampleCount": 91
    },
    "decision_source": "ensemble",
    "engine": "model",
    "model_version": "fixgo-ai-rec-v2-multiservice",
    "notes": "Chẩn đoán danh mục và đối tượng thành công."
  }
}
```
### D011

```json
{
  "id": "D011",
  "input": "/home/vanvi/Work/datasetai/02-curated/multiservice-source-audit-v1/images/multi-5881deb3885c70bd125098.jpg",
  "sha256": "7810455841c3fd0944f05443ee7583d993e056bbd1219f026ed4e6f63f0c67c8",
  "expected": [
    "duong-ong-cap-thoat-nuoc"
  ],
  "latencyMs": 147.4,
  "result": {
    "suggestedCategoryId": "sua-nuoc",
    "suggestedCategoryName": "Sửa nước",
    "suggestedTargetId": "f27226de-570a-4c1e-84b5-dc419fe9c32e",
    "suggestedTargetName": "Đường ống cấp / thoát nước",
    "categoryCandidates": [
      {
        "id": "sua-nuoc",
        "slug": "sua-nuoc",
        "name": "Sửa nước",
        "confidence": 0.997,
        "provenance": "clip"
      },
      {
        "id": "dien-lanh",
        "slug": "dien-lanh",
        "name": "Điện lạnh",
        "confidence": 0.0007,
        "provenance": "clip"
      }
    ],
    "targetCandidates": [
      {
        "targetId": "f27226de-570a-4c1e-84b5-dc419fe9c32e",
        "targetName": "Đường ống cấp / thoát nước",
        "targetCategory": "sua-nuoc",
        "similarity": 0.2834,
        "confidence": 0.6417,
        "provenance": "clip_target_similarity"
      },
      {
        "targetId": "520cae18-9d24-4109-850f-1752f26f05ee",
        "targetName": "Vòi nước / Vòi sen",
        "targetCategory": "sua-nuoc",
        "similarity": 0.2538,
        "confidence": 0.6269,
        "provenance": "clip_target_similarity"
      },
      {
        "targetId": "47c02e77-5604-49ae-8ca7-a38f619acd0d",
        "targetName": "Bồn nước / Máy bơm / Phao nước",
        "targetCategory": "sua-nuoc",
        "similarity": 0.2445,
        "confidence": 0.6223,
        "provenance": "clip_target_similarity"
      }
    ],
    "confidence": 0.997,
    "detectedLabels": [
      "sua-nuoc"
    ],
    "observableSigns": [
      "Nhận diện danh mục: Sửa nước",
      "Nhận diện đối tượng: Đường ống cấp / thoát nước"
    ],
    "visualAnalysis": {
      "status": "disabled",
      "modelVersion": null,
      "weightsSha256": null,
      "detections": []
    },
    "observableAnalysis": {
      "status": "no_detection",
      "labelStatus": "AI_UNVERIFIED",
      "modelSha256": null,
      "proposals": [],
      "absenceMeans": "NOT_DETECTED_DOES_NOT_MEAN_NORMAL",
      "scoreType": "UNCALIBRATED_DETECTOR_SCORE",
      "modelVersion": "fixgo-multiservice-observer-v2-gated",
      "releaseSha256": "2bbe78ba3306d0ff8222d08a118dac50d1a24757706c66a7f8ad23858e747734",
      "models": [
        {
          "id": "general",
          "weightsSha256": "69494714549dd0511415798106ce738054c0e0e656c9c637f9d2ffb922ca5d5c"
        },
        {
          "id": "crack",
          "weightsSha256": "09752b4af514bc59a6c365ca3c63a546ac9e18f182dd6c4349453c298137e86e"
        }
      ],
      "coverage": [
        {
          "categorySlug": "sua-dien",
          "status": "experimental_sign_proposals",
          "signCodes": [
            "scorched_outlet",
            "socket_damage_or_displacement",
            "exposed_conductor"
          ],
          "availableSignCodes": [],
          "unavailableSignCodes": [
            "scorched_outlet",
            "socket_damage_or_displacement",
            "exposed_conductor"
          ]
        },
        {
          "categorySlug": "sua-nuoc",
          "status": "experimental_sign_proposals",
          "signCodes": [
            "visible_water",
            "stain_or_discoloration"
          ],
          "availableSignCodes": [],
          "unavailableSignCodes": [
            "visible_water",
            "stain_or_discoloration"
          ]
        },
        {
          "categorySlug": "dien-lanh",
          "status": "experimental_sign_proposals",
          "signCodes": [
            "surface_soiling",
            "stain_or_discoloration"
          ],
          "availableSignCodes": [],
          "unavailableSignCodes": [
            "surface_soiling",
            "stain_or_discoloration"
          ]
        },
        {
          "categorySlug": "thiet-bi",
          "status": "experimental_sign_proposals",
          "signCodes": [
            "broken_part",
            "surface_soiling",
            "peeling_surface",
            "crack"
          ],
          "availableSignCodes": [
            "crack"
          ],
          "unavailableSignCodes": [
            "broken_part",
            "surface_soiling",
            "peeling_surface"
          ]
        },
        {
          "categorySlug": "giup-viec",
          "status": "experimental_sign_proposals",
          "signCodes": [
            "surface_soiling",
            "stain_or_discoloration",
            "mold_like_growth"
          ],
          "availableSignCodes": [],
          "unavailableSignCodes": [
            "surface_soiling",
            "stain_or_discoloration",
            "mold_like_growth"
          ]
        },
        {
          "categorySlug": "lam-vuon",
          "status": "no_domain_dataset",
          "signCodes": [],
          "availableSignCodes": [],
          "unavailableSignCodes": []
        }
      ],
      "degradedModels": [],
      "qualityStatus": "PILOT_AI_UNVERIFIED",
      "contextStatus": "category_scoped",
      "suppressedCount": 0,
      "unavailableSigns": [
        {
          "code": "broken_part",
          "name": "Phần gãy/vỡ nhìn thấy",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "exposed_conductor",
          "name": "Lõi dây điện nhìn thấy",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "mold_like_growth",
          "name": "Mảng bám nghi nấm/rêu",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "peeling_surface",
          "name": "Bong/tróc bề mặt",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "scorched_outlet",
          "name": "Ổ cắm có dấu cháy/xém",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "socket_damage_or_displacement",
          "name": "Ổ cắm hư hại/lệch khỏi mặt lắp",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "stain_or_discoloration",
          "name": "Vết ố/đổi màu",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "surface_soiling",
          "name": "Bụi/bẩn bám",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "visible_water",
          "name": "Vùng nước nhìn thấy",
          "reason": "insufficient_development_quality"
        }
      ],
      "evaluationStatus": "limited_scope_evaluated",
      "evaluationSampleCount": 91
    },
    "decision_source": "clip",
    "engine": "model",
    "model_version": "fixgo-ai-rec-v2-multiservice",
    "notes": "Chẩn đoán danh mục và đối tượng thành công."
  }
}
```
### D014

```json
{
  "id": "D014",
  "input": "/home/vanvi/Work/datasetai/02-curated/multiservice-source-audit-v1/images/multi-5e89f2d7ae9c18173a3d01.jpg",
  "sha256": "b6c6d1127202a07a907317d915843b223729dde940efbcea17ee8ad81ae98c75",
  "expected": [
    "san-nha-tuong-tran-noi-that"
  ],
  "latencyMs": 127.8,
  "result": {
    "suggestedCategoryId": "giup-viec",
    "suggestedCategoryName": "Giúp việc",
    "suggestedTargetId": "8ea8b042-3418-4ec9-8cd7-5c71b899a183",
    "suggestedTargetName": "Cửa kính / Cửa sổ / Ban công",
    "categoryCandidates": [
      {
        "id": "giup-viec",
        "slug": "giup-viec",
        "name": "Giúp việc",
        "confidence": 0.6413,
        "provenance": "clip"
      },
      {
        "id": "dien-lanh",
        "slug": "dien-lanh",
        "name": "Điện lạnh",
        "confidence": 0.1112,
        "provenance": "clip"
      }
    ],
    "targetCandidates": [
      {
        "targetId": "8ea8b042-3418-4ec9-8cd7-5c71b899a183",
        "targetName": "Cửa kính / Cửa sổ / Ban công",
        "targetCategory": "giup-viec",
        "similarity": 0.2829,
        "confidence": 0.6415,
        "provenance": "clip_target_similarity"
      },
      {
        "targetId": "ee850727-ccde-4173-8b16-41e7be8065ca",
        "targetName": "Sàn nhà / Tường / Trần / Nội thất",
        "targetCategory": "giup-viec",
        "similarity": 0.2699,
        "confidence": 0.6349,
        "provenance": "clip_target_similarity"
      },
      {
        "targetId": "349b1f3b-5664-4ba4-a3c4-567c16c58ca0",
        "targetName": "Văn phòng / Cửa hàng",
        "targetCategory": "giup-viec",
        "similarity": 0.2616,
        "confidence": 0.6308,
        "provenance": "clip_target_similarity"
      }
    ],
    "confidence": 0.6413,
    "detectedLabels": [
      "giup-viec"
    ],
    "observableSigns": [
      "Nhận diện danh mục: Giúp việc",
      "Nhận diện đối tượng: Cửa kính / Cửa sổ / Ban công"
    ],
    "visualAnalysis": {
      "status": "disabled",
      "modelVersion": null,
      "weightsSha256": null,
      "detections": []
    },
    "observableAnalysis": {
      "status": "no_detection",
      "labelStatus": "AI_UNVERIFIED",
      "modelSha256": null,
      "proposals": [],
      "absenceMeans": "NOT_DETECTED_DOES_NOT_MEAN_NORMAL",
      "scoreType": "UNCALIBRATED_DETECTOR_SCORE",
      "modelVersion": "fixgo-multiservice-observer-v2-gated",
      "releaseSha256": "2bbe78ba3306d0ff8222d08a118dac50d1a24757706c66a7f8ad23858e747734",
      "models": [
        {
          "id": "general",
          "weightsSha256": "69494714549dd0511415798106ce738054c0e0e656c9c637f9d2ffb922ca5d5c"
        },
        {
          "id": "crack",
          "weightsSha256": "09752b4af514bc59a6c365ca3c63a546ac9e18f182dd6c4349453c298137e86e"
        }
      ],
      "coverage": [
        {
          "categorySlug": "sua-dien",
          "status": "experimental_sign_proposals",
          "signCodes": [
            "scorched_outlet",
            "socket_damage_or_displacement",
            "exposed_conductor"
          ],
          "availableSignCodes": [],
          "unavailableSignCodes": [
            "scorched_outlet",
            "socket_damage_or_displacement",
            "exposed_conductor"
          ]
        },
        {
          "categorySlug": "sua-nuoc",
          "status": "experimental_sign_proposals",
          "signCodes": [
            "visible_water",
            "stain_or_discoloration"
          ],
          "availableSignCodes": [],
          "unavailableSignCodes": [
            "visible_water",
            "stain_or_discoloration"
          ]
        },
        {
          "categorySlug": "dien-lanh",
          "status": "experimental_sign_proposals",
          "signCodes": [
            "surface_soiling",
            "stain_or_discoloration"
          ],
          "availableSignCodes": [],
          "unavailableSignCodes": [
            "surface_soiling",
            "stain_or_discoloration"
          ]
        },
        {
          "categorySlug": "thiet-bi",
          "status": "experimental_sign_proposals",
          "signCodes": [
            "broken_part",
            "surface_soiling",
            "peeling_surface",
            "crack"
          ],
          "availableSignCodes": [
            "crack"
          ],
          "unavailableSignCodes": [
            "broken_part",
            "surface_soiling",
            "peeling_surface"
          ]
        },
        {
          "categorySlug": "giup-viec",
          "status": "experimental_sign_proposals",
          "signCodes": [
            "surface_soiling",
            "stain_or_discoloration",
            "mold_like_growth"
          ],
          "availableSignCodes": [],
          "unavailableSignCodes": [
            "surface_soiling",
            "stain_or_discoloration",
            "mold_like_growth"
          ]
        },
        {
          "categorySlug": "lam-vuon",
          "status": "no_domain_dataset",
          "signCodes": [],
          "availableSignCodes": [],
          "unavailableSignCodes": []
        }
      ],
      "degradedModels": [],
      "qualityStatus": "PILOT_AI_UNVERIFIED",
      "contextStatus": "category_scoped",
      "suppressedCount": 0,
      "unavailableSigns": [
        {
          "code": "broken_part",
          "name": "Phần gãy/vỡ nhìn thấy",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "exposed_conductor",
          "name": "Lõi dây điện nhìn thấy",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "mold_like_growth",
          "name": "Mảng bám nghi nấm/rêu",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "peeling_surface",
          "name": "Bong/tróc bề mặt",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "scorched_outlet",
          "name": "Ổ cắm có dấu cháy/xém",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "socket_damage_or_displacement",
          "name": "Ổ cắm hư hại/lệch khỏi mặt lắp",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "stain_or_discoloration",
          "name": "Vết ố/đổi màu",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "surface_soiling",
          "name": "Bụi/bẩn bám",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "visible_water",
          "name": "Vùng nước nhìn thấy",
          "reason": "insufficient_development_quality"
        }
      ],
      "evaluationStatus": "limited_scope_evaluated",
      "evaluationSampleCount": 91
    },
    "decision_source": "clip",
    "engine": "model",
    "model_version": "fixgo-ai-rec-v2-multiservice",
    "notes": "Chẩn đoán danh mục và đối tượng thành công."
  }
}
```
### D106

```json
{
  "id": "D106",
  "input": "/home/vanvi/Work/datasetai/02-curated/multiservice-source-audit-v1/images/multi-bf92b2f0ac77c16f271a47.jpg",
  "sha256": "562b7e741875e17138f0793633b0c5349a999ee3f2a9b81fd2fd1e600c92a9d3",
  "expected": [
    "o-cam-dien",
    "hop-noi-dien-hop-ky-thuat"
  ],
  "latencyMs": 126.2,
  "result": {
    "suggestedCategoryId": null,
    "suggestedCategoryName": null,
    "suggestedTargetId": null,
    "suggestedTargetName": null,
    "categoryCandidates": [
      {
        "id": "sua-dien",
        "slug": "sua-dien",
        "name": "Sửa điện",
        "confidence": 0.4757,
        "provenance": "ensemble"
      },
      {
        "id": "thiet-bi",
        "slug": "thiet-bi",
        "name": "Thiết bị gia dụng",
        "confidence": 0.221,
        "provenance": "ensemble"
      },
      {
        "id": "dien-lanh",
        "slug": "dien-lanh",
        "name": "Điện lạnh",
        "confidence": 0.2063,
        "provenance": "ensemble"
      }
    ],
    "targetCandidates": [],
    "confidence": null,
    "detectedLabels": [],
    "observableSigns": [],
    "visualAnalysis": {
      "status": "disabled",
      "modelVersion": null,
      "weightsSha256": null,
      "detections": []
    },
    "observableAnalysis": {
      "status": "no_detection",
      "labelStatus": "AI_UNVERIFIED",
      "modelSha256": null,
      "proposals": [],
      "absenceMeans": "NOT_DETECTED_DOES_NOT_MEAN_NORMAL",
      "scoreType": "UNCALIBRATED_DETECTOR_SCORE",
      "modelVersion": "fixgo-multiservice-observer-v2-gated",
      "releaseSha256": "2bbe78ba3306d0ff8222d08a118dac50d1a24757706c66a7f8ad23858e747734",
      "models": [
        {
          "id": "general",
          "weightsSha256": "69494714549dd0511415798106ce738054c0e0e656c9c637f9d2ffb922ca5d5c"
        },
        {
          "id": "crack",
          "weightsSha256": "09752b4af514bc59a6c365ca3c63a546ac9e18f182dd6c4349453c298137e86e"
        }
      ],
      "coverage": [
        {
          "categorySlug": "sua-dien",
          "status": "experimental_sign_proposals",
          "signCodes": [
            "scorched_outlet",
            "socket_damage_or_displacement",
            "exposed_conductor"
          ],
          "availableSignCodes": [],
          "unavailableSignCodes": [
            "scorched_outlet",
            "socket_damage_or_displacement",
            "exposed_conductor"
          ]
        },
        {
          "categorySlug": "sua-nuoc",
          "status": "experimental_sign_proposals",
          "signCodes": [
            "visible_water",
            "stain_or_discoloration"
          ],
          "availableSignCodes": [],
          "unavailableSignCodes": [
            "visible_water",
            "stain_or_discoloration"
          ]
        },
        {
          "categorySlug": "dien-lanh",
          "status": "experimental_sign_proposals",
          "signCodes": [
            "surface_soiling",
            "stain_or_discoloration"
          ],
          "availableSignCodes": [],
          "unavailableSignCodes": [
            "surface_soiling",
            "stain_or_discoloration"
          ]
        },
        {
          "categorySlug": "thiet-bi",
          "status": "experimental_sign_proposals",
          "signCodes": [
            "broken_part",
            "surface_soiling",
            "peeling_surface",
            "crack"
          ],
          "availableSignCodes": [
            "crack"
          ],
          "unavailableSignCodes": [
            "broken_part",
            "surface_soiling",
            "peeling_surface"
          ]
        },
        {
          "categorySlug": "giup-viec",
          "status": "experimental_sign_proposals",
          "signCodes": [
            "surface_soiling",
            "stain_or_discoloration",
            "mold_like_growth"
          ],
          "availableSignCodes": [],
          "unavailableSignCodes": [
            "surface_soiling",
            "stain_or_discoloration",
            "mold_like_growth"
          ]
        },
        {
          "categorySlug": "lam-vuon",
          "status": "no_domain_dataset",
          "signCodes": [],
          "availableSignCodes": [],
          "unavailableSignCodes": []
        }
      ],
      "degradedModels": [],
      "qualityStatus": "PILOT_AI_UNVERIFIED",
      "contextStatus": "unscoped",
      "suppressedCount": 0,
      "unavailableSigns": [
        {
          "code": "broken_part",
          "name": "Phần gãy/vỡ nhìn thấy",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "exposed_conductor",
          "name": "Lõi dây điện nhìn thấy",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "mold_like_growth",
          "name": "Mảng bám nghi nấm/rêu",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "peeling_surface",
          "name": "Bong/tróc bề mặt",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "scorched_outlet",
          "name": "Ổ cắm có dấu cháy/xém",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "socket_damage_or_displacement",
          "name": "Ổ cắm hư hại/lệch khỏi mặt lắp",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "stain_or_discoloration",
          "name": "Vết ố/đổi màu",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "surface_soiling",
          "name": "Bụi/bẩn bám",
          "reason": "insufficient_development_quality"
        },
        {
          "code": "visible_water",
          "name": "Vùng nước nhìn thấy",
          "reason": "insufficient_development_quality"
        }
      ],
      "evaluationStatus": "limited_scope_evaluated",
      "evaluationSampleCount": 91
    },
    "decision_source": "abstained_ood",
    "engine": "model",
    "model_version": "fixgo-ai-rec-v2-multiservice",
    "notes": "Ảnh chưa đủ rõ hoặc ngoài danh mục dịch vụ hỗ trợ."
  }
}
```

Backend smoke:D011 initial needs_more_info,candidate target nhưng target=null/services0;confirm target→services12,suggestions5,questions0;select service→suggested source manual và giá từDB. Không gọi orders create. Sample responses chương15 ghi đủ field quan trọng.

Chưa runtime verify robustness trên ground truth độc lập:multi-object khác loại,OOD thật,blur/tối controlled,cloud upload,mobile UI. D106 reject không phải OOD vì vẫn ảnh điện;D011 background mờ không phải blur benchmark. Không suy một lần request chạy thành công thành quality guarantee. Latency4case là warm local HTTP smoke,không load profile/p95 production hoặc UI latency.

### Smoke bổ sung: OOD synthetic, nhiễu mờ và nhiều vật thể

Các ảnh có sẵn đã được xem trực tiếp, không tạo/chỉnh/sinh ảnh mới. Không gọi FaceID dù fixture hình mặt được dùng như input object-scan; chỉ POST /ai/v2/diagnose. Đây là smoke exposed/synthetic, không independent quality.

```json
[
  {
    "id": "SYN-OOD",
    "input": "ai-service/eval/images/sample_face.jpg",
    "sha256": "584248e3a5f2d4879c9a69888f9053063d54b359d2201016fb88215cb8c5db9d",
    "note": "Hình mặt vẽ OpenCV, ngoài catalog, synthetic",
    "elapsedMs": 190.3,
    "result": {
      "suggestedCategoryId": null,
      "suggestedCategoryName": null,
      "suggestedTargetId": null,
      "suggestedTargetName": null,
      "categoryCandidates": [
        {
          "id": "lam-vuon",
          "slug": "lam-vuon",
          "name": "Làm vườn",
          "confidence": 0.2252,
          "provenance": "ensemble"
        },
        {
          "id": "thiet-bi",
          "slug": "thiet-bi",
          "name": "Thiết bị gia dụng",
          "confidence": 0.1743,
          "provenance": "ensemble"
        }
      ],
      "targetCandidates": [],
      "confidence": null,
      "detectedLabels": [],
      "observableSigns": [],
      "visualAnalysis": {
        "status": "disabled",
        "modelVersion": null,
        "weightsSha256": null,
        "detections": []
      },
      "observableAnalysis": {
        "status": "no_detection",
        "labelStatus": "AI_UNVERIFIED",
        "modelSha256": null,
        "proposals": [],
        "absenceMeans": "NOT_DETECTED_DOES_NOT_MEAN_NORMAL",
        "scoreType": "UNCALIBRATED_DETECTOR_SCORE",
        "modelVersion": "fixgo-multiservice-observer-v2-gated",
        "releaseSha256": "2bbe78ba3306d0ff8222d08a118dac50d1a24757706c66a7f8ad23858e747734",
        "models": [
          {
            "id": "general",
            "weightsSha256": "69494714549dd0511415798106ce738054c0e0e656c9c637f9d2ffb922ca5d5c"
          },
          {
            "id": "crack",
            "weightsSha256": "09752b4af514bc59a6c365ca3c63a546ac9e18f182dd6c4349453c298137e86e"
          }
        ],
        "coverage": [
          {
            "categorySlug": "sua-dien",
            "status": "experimental_sign_proposals",
            "signCodes": [
              "scorched_outlet",
              "socket_damage_or_displacement",
              "exposed_conductor"
            ],
            "availableSignCodes": [],
            "unavailableSignCodes": [
              "scorched_outlet",
              "socket_damage_or_displacement",
              "exposed_conductor"
            ]
          },
          {
            "categorySlug": "sua-nuoc",
            "status": "experimental_sign_proposals",
            "signCodes": [
              "visible_water",
              "stain_or_discoloration"
            ],
            "availableSignCodes": [],
            "unavailableSignCodes": [
              "visible_water",
              "stain_or_discoloration"
            ]
          },
          {
            "categorySlug": "dien-lanh",
            "status": "experimental_sign_proposals",
            "signCodes": [
              "surface_soiling",
              "stain_or_discoloration"
            ],
            "availableSignCodes": [],
            "unavailableSignCodes": [
              "surface_soiling",
              "stain_or_discoloration"
            ]
          },
          {
            "categorySlug": "thiet-bi",
            "status": "experimental_sign_proposals",
            "signCodes": [
              "broken_part",
              "surface_soiling",
              "peeling_surface",
              "crack"
            ],
            "availableSignCodes": [
              "crack"
            ],
            "unavailableSignCodes": [
              "broken_part",
              "surface_soiling",
              "peeling_surface"
            ]
          },
          {
            "categorySlug": "giup-viec",
            "status": "experimental_sign_proposals",
            "signCodes": [
              "surface_soiling",
              "stain_or_discoloration",
              "mold_like_growth"
            ],
            "availableSignCodes": [],
            "unavailableSignCodes": [
              "surface_soiling",
              "stain_or_discoloration",
              "mold_like_growth"
            ]
          },
          {
            "categorySlug": "lam-vuon",
            "status": "no_domain_dataset",
            "signCodes": [],
            "availableSignCodes": [],
            "unavailableSignCodes": []
          }
        ],
        "degradedModels": [],
        "qualityStatus": "PILOT_AI_UNVERIFIED",
        "contextStatus": "unscoped",
        "suppressedCount": 0,
        "unavailableSigns": [
          {
            "code": "broken_part",
            "name": "Phần gãy/vỡ nhìn thấy",
            "reason": "insufficient_development_quality"
          },
          {
            "code": "exposed_conductor",
            "name": "Lõi dây điện nhìn thấy",
            "reason": "insufficient_development_quality"
          },
          {
            "code": "mold_like_growth",
            "name": "Mảng bám nghi nấm/rêu",
            "reason": "insufficient_development_quality"
          },
          {
            "code": "peeling_surface",
            "name": "Bong/tróc bề mặt",
            "reason": "insufficient_development_quality"
          },
          {
            "code": "scorched_outlet",
            "name": "Ổ cắm có dấu cháy/xém",
            "reason": "insufficient_development_quality"
          },
          {
            "code": "socket_damage_or_displacement",
            "name": "Ổ cắm hư hại/lệch khỏi mặt lắp",
            "reason": "insufficient_development_quality"
          },
          {
            "code": "stain_or_discoloration",
            "name": "Vết ố/đổi màu",
            "reason": "insufficient_development_quality"
          },
          {
            "code": "surface_soiling",
            "name": "Bụi/bẩn bám",
            "reason": "insufficient_development_quality"
          },
          {
            "code": "visible_water",
            "name": "Vùng nước nhìn thấy",
            "reason": "insufficient_development_quality"
          }
        ],
        "evaluationStatus": "limited_scope_evaluated",
        "evaluationSampleCount": 91
      },
      "decision_source": "abstained_ood",
      "engine": "model",
      "model_version": "fixgo-ai-rec-v2-multiservice",
      "notes": "Ảnh chưa đủ rõ hoặc ngoài danh mục dịch vụ hỗ trợ."
    }
  },
  {
    "id": "SYN-BLUR",
    "input": "ai-service/dataset/test/other_unclear/other_unclear_0001.jpg",
    "sha256": "37f8b284c017db46857bf558a2a6c8a304cc36776334977ff400443f76219b4e",
    "note": "Nhiễu mờ synthetic, đã thuộc category test leaked; không independent",
    "elapsedMs": 131.5,
    "result": {
      "suggestedCategoryId": null,
      "suggestedCategoryName": null,
      "suggestedTargetId": null,
      "suggestedTargetName": null,
      "categoryCandidates": [
        {
          "id": "thiet-bi",
          "slug": "thiet-bi",
          "name": "Thiết bị gia dụng",
          "confidence": 0.1483,
          "provenance": "clip"
        },
        {
          "id": "dien-lanh",
          "slug": "dien-lanh",
          "name": "Điện lạnh",
          "confidence": 0.0564,
          "provenance": "clip"
        }
      ],
      "targetCandidates": [],
      "confidence": null,
      "detectedLabels": [],
      "observableSigns": [],
      "visualAnalysis": {
        "status": "disabled",
        "modelVersion": null,
        "weightsSha256": null,
        "detections": []
      },
      "observableAnalysis": {
        "status": "no_detection",
        "labelStatus": "AI_UNVERIFIED",
        "modelSha256": null,
        "proposals": [],
        "absenceMeans": "NOT_DETECTED_DOES_NOT_MEAN_NORMAL",
        "scoreType": "UNCALIBRATED_DETECTOR_SCORE",
        "modelVersion": "fixgo-multiservice-observer-v2-gated",
        "releaseSha256": "2bbe78ba3306d0ff8222d08a118dac50d1a24757706c66a7f8ad23858e747734",
        "models": [
          {
            "id": "general",
            "weightsSha256": "69494714549dd0511415798106ce738054c0e0e656c9c637f9d2ffb922ca5d5c"
          },
          {
            "id": "crack",
            "weightsSha256": "09752b4af514bc59a6c365ca3c63a546ac9e18f182dd6c4349453c298137e86e"
          }
        ],
        "coverage": [
          {
            "categorySlug": "sua-dien",
            "status": "experimental_sign_proposals",
            "signCodes": [
              "scorched_outlet",
              "socket_damage_or_displacement",
              "exposed_conductor"
            ],
            "availableSignCodes": [],
            "unavailableSignCodes": [
              "scorched_outlet",
              "socket_damage_or_displacement",
              "exposed_conductor"
            ]
          },
          {
            "categorySlug": "sua-nuoc",
            "status": "experimental_sign_proposals",
            "signCodes": [
              "visible_water",
              "stain_or_discoloration"
            ],
            "availableSignCodes": [],
            "unavailableSignCodes": [
              "visible_water",
              "stain_or_discoloration"
            ]
          },
          {
            "categorySlug": "dien-lanh",
            "status": "experimental_sign_proposals",
            "signCodes": [
              "surface_soiling",
              "stain_or_discoloration"
            ],
            "availableSignCodes": [],
            "unavailableSignCodes": [
              "surface_soiling",
              "stain_or_discoloration"
            ]
          },
          {
            "categorySlug": "thiet-bi",
            "status": "experimental_sign_proposals",
            "signCodes": [
              "broken_part",
              "surface_soiling",
              "peeling_surface",
              "crack"
            ],
            "availableSignCodes": [
              "crack"
            ],
            "unavailableSignCodes": [
              "broken_part",
              "surface_soiling",
              "peeling_surface"
            ]
          },
          {
            "categorySlug": "giup-viec",
            "status": "experimental_sign_proposals",
            "signCodes": [
              "surface_soiling",
              "stain_or_discoloration",
              "mold_like_growth"
            ],
            "availableSignCodes": [],
            "unavailableSignCodes": [
              "surface_soiling",
              "stain_or_discoloration",
              "mold_like_growth"
            ]
          },
          {
            "categorySlug": "lam-vuon",
            "status": "no_domain_dataset",
            "signCodes": [],
            "availableSignCodes": [],
            "unavailableSignCodes": []
          }
        ],
        "degradedModels": [],
        "qualityStatus": "PILOT_AI_UNVERIFIED",
        "contextStatus": "unscoped",
        "suppressedCount": 0,
        "unavailableSigns": [
          {
            "code": "broken_part",
            "name": "Phần gãy/vỡ nhìn thấy",
            "reason": "insufficient_development_quality"
          },
          {
            "code": "exposed_conductor",
            "name": "Lõi dây điện nhìn thấy",
            "reason": "insufficient_development_quality"
          },
          {
            "code": "mold_like_growth",
            "name": "Mảng bám nghi nấm/rêu",
            "reason": "insufficient_development_quality"
          },
          {
            "code": "peeling_surface",
            "name": "Bong/tróc bề mặt",
            "reason": "insufficient_development_quality"
          },
          {
            "code": "scorched_outlet",
            "name": "Ổ cắm có dấu cháy/xém",
            "reason": "insufficient_development_quality"
          },
          {
            "code": "socket_damage_or_displacement",
            "name": "Ổ cắm hư hại/lệch khỏi mặt lắp",
            "reason": "insufficient_development_quality"
          },
          {
            "code": "stain_or_discoloration",
            "name": "Vết ố/đổi màu",
            "reason": "insufficient_development_quality"
          },
          {
            "code": "surface_soiling",
            "name": "Bụi/bẩn bám",
            "reason": "insufficient_development_quality"
          },
          {
            "code": "visible_water",
            "name": "Vùng nước nhìn thấy",
            "reason": "insufficient_development_quality"
          }
        ],
        "evaluationStatus": "limited_scope_evaluated",
        "evaluationSampleCount": 91
      },
      "decision_source": "abstained_ood",
      "engine": "model",
      "model_version": "fixgo-ai-rec-v2-multiservice",
      "notes": "Ảnh chưa đủ rõ hoặc ngoài danh mục dịch vụ hỗ trợ."
    }
  },
  {
    "id": "D107",
    "input": "/home/vanvi/Work/datasetai/02-curated/multiservice-source-audit-v1/images/multi-fbdd1a1a75bc2eb2847cb8.jpg",
    "sha256": "df920c54f716d325c5557d504e606cebc7484d433a5a54fdb2c2e7368376b2ac",
    "note": "Nhiều vật thể: dây,phích cắm,tua vít; truth từ artifact dây/ổ cắm,nhãnAI",
    "elapsedMs": 147.6,
    "result": {
      "suggestedCategoryId": "sua-dien",
      "suggestedCategoryName": "Sửa điện",
      "suggestedTargetId": "36d41107-3c4a-4a4e-9aa1-22cba07aed57",
      "suggestedTargetName": "Dây điện / Cáp điện",
      "categoryCandidates": [
        {
          "id": "sua-dien",
          "slug": "sua-dien",
          "name": "Sửa điện",
          "confidence": 0.9858,
          "provenance": "ensemble"
        },
        {
          "id": "dien-lanh",
          "slug": "dien-lanh",
          "name": "Điện lạnh",
          "confidence": 0.0064,
          "provenance": "ensemble"
        },
        {
          "id": "thiet-bi",
          "slug": "thiet-bi",
          "name": "Thiết bị gia dụng",
          "confidence": 0.0033,
          "provenance": "ensemble"
        }
      ],
      "targetCandidates": [
        {
          "targetId": "36d41107-3c4a-4a4e-9aa1-22cba07aed57",
          "targetName": "Dây điện / Cáp điện",
          "targetCategory": "sua-dien",
          "similarity": 0.3317,
          "confidence": 0.6658,
          "provenance": "clip_target_similarity"
        },
        {
          "targetId": "481e60aa-a20b-466e-8ae0-c581284e67ee",
          "targetName": "Hệ thống điện toàn nhà",
          "targetCategory": "sua-dien",
          "similarity": 0.3112,
          "confidence": 0.6556,
          "provenance": "clip_target_similarity"
        },
        {
          "targetId": "9e70ad4f-39e3-44f9-90d6-cb70c8ce9fbe",
          "targetName": "Nguồn cấp cho thiết bị cố định",
          "targetCategory": "sua-dien",
          "similarity": 0.3111,
          "confidence": 0.6556,
          "provenance": "clip_target_similarity"
        }
      ],
      "confidence": 0.9858,
      "detectedLabels": [
        "sua-dien"
      ],
      "observableSigns": [
        "Nhận diện danh mục: Sửa điện",
        "Nhận diện đối tượng: Dây điện / Cáp điện"
      ],
      "visualAnalysis": {
        "status": "disabled",
        "modelVersion": null,
        "weightsSha256": null,
        "detections": []
      },
      "observableAnalysis": {
        "status": "proposed",
        "labelStatus": "AI_UNVERIFIED",
        "modelSha256": null,
        "proposals": [
          {
            "code": "crack",
            "name": "Vết nứt",
            "definition": "Đường nứt trên vật liệu, phân biệt mạch ghép và họa tiết.",
            "confidence": 0.4360906183719635,
            "xyxy": [
              0.0005846023559570312,
              0.004660599399358034,
              0.9021619558334351,
              0.9023072719573975
            ],
            "objectId": null,
            "modelId": "crack",
            "geometryType": "visible_region",
            "relatedServiceGroups": [
              "thiet-bi"
            ]
          }
        ],
        "absenceMeans": "NOT_DETECTED_DOES_NOT_MEAN_NORMAL",
        "scoreType": "UNCALIBRATED_DETECTOR_SCORE",
        "modelVersion": "fixgo-multiservice-observer-v2-gated",
        "releaseSha256": "2bbe78ba3306d0ff8222d08a118dac50d1a24757706c66a7f8ad23858e747734",
        "models": [
          {
            "id": "general",
            "weightsSha256": "69494714549dd0511415798106ce738054c0e0e656c9c637f9d2ffb922ca5d5c"
          },
          {
            "id": "crack",
            "weightsSha256": "09752b4af514bc59a6c365ca3c63a546ac9e18f182dd6c4349453c298137e86e"
          }
        ],
        "coverage": [
          {
            "categorySlug": "sua-dien",
            "status": "experimental_sign_proposals",
            "signCodes": [
              "scorched_outlet",
              "socket_damage_or_displacement",
              "exposed_conductor"
            ],
            "availableSignCodes": [],
            "unavailableSignCodes": [
              "scorched_outlet",
              "socket_damage_or_displacement",
              "exposed_conductor"
            ]
          },
          {
            "categorySlug": "sua-nuoc",
            "status": "experimental_sign_proposals",
            "signCodes": [
              "visible_water",
              "stain_or_discoloration"
            ],
            "availableSignCodes": [],
            "unavailableSignCodes": [
              "visible_water",
              "stain_or_discoloration"
            ]
          },
          {
            "categorySlug": "dien-lanh",
            "status": "experimental_sign_proposals",
            "signCodes": [
              "surface_soiling",
              "stain_or_discoloration"
            ],
            "availableSignCodes": [],
            "unavailableSignCodes": [
              "surface_soiling",
              "stain_or_discoloration"
            ]
          },
          {
            "categorySlug": "thiet-bi",
            "status": "experimental_sign_proposals",
            "signCodes": [
              "broken_part",
              "surface_soiling",
              "peeling_surface",
              "crack"
            ],
            "availableSignCodes": [
              "crack"
            ],
            "unavailableSignCodes": [
              "broken_part",
              "surface_soiling",
              "peeling_surface"
            ]
          },
          {
            "categorySlug": "giup-viec",
            "status": "experimental_sign_proposals",
            "signCodes": [
              "surface_soiling",
              "stain_or_discoloration",
              "mold_like_growth"
            ],
            "availableSignCodes": [],
            "unavailableSignCodes": [
              "surface_soiling",
              "stain_or_discoloration",
              "mold_like_growth"
            ]
          },
          {
            "categorySlug": "lam-vuon",
            "status": "no_domain_dataset",
            "signCodes": [],
            "availableSignCodes": [],
            "unavailableSignCodes": []
          }
        ],
        "degradedModels": [],
        "qualityStatus": "PILOT_AI_UNVERIFIED",
        "contextStatus": "category_scoped",
        "suppressedCount": 0,
        "unavailableSigns": [
          {
            "code": "broken_part",
            "name": "Phần gãy/vỡ nhìn thấy",
            "reason": "insufficient_development_quality"
          },
          {
            "code": "exposed_conductor",
            "name": "Lõi dây điện nhìn thấy",
            "reason": "insufficient_development_quality"
          },
          {
            "code": "mold_like_growth",
            "name": "Mảng bám nghi nấm/rêu",
            "reason": "insufficient_development_quality"
          },
          {
            "code": "peeling_surface",
            "name": "Bong/tróc bề mặt",
            "reason": "insufficient_development_quality"
          },
          {
            "code": "scorched_outlet",
            "name": "Ổ cắm có dấu cháy/xém",
            "reason": "insufficient_development_quality"
          },
          {
            "code": "socket_damage_or_displacement",
            "name": "Ổ cắm hư hại/lệch khỏi mặt lắp",
            "reason": "insufficient_development_quality"
          },
          {
            "code": "stain_or_discoloration",
            "name": "Vết ố/đổi màu",
            "reason": "insufficient_development_quality"
          },
          {
            "code": "surface_soiling",
            "name": "Bụi/bẩn bám",
            "reason": "insufficient_development_quality"
          },
          {
            "code": "visible_water",
            "name": "Vùng nước nhìn thấy",
            "reason": "insufficient_development_quality"
          }
        ],
        "evaluationStatus": "limited_scope_evaluated",
        "evaluationSampleCount": 91
      },
      "decision_source": "ensemble",
      "engine": "model",
      "model_version": "fixgo-ai-rec-v2-multiservice",
      "notes": "Chẩn đoán danh mục và đối tượng thành công."
    }
  }
]
```

### Diễn giải và kiểm tra cuối phiên

SYN-OOD (hình mặt vẽ) và SYN-BLUR (nhiễu mờ) đều bị từ chối category/target. Đây là hai ca synthetic đã có sẵn, không đủ tính FAR OOD hoặc khả năng xử lý ảnh điện thoại mờ/tối. D107 có dây điện, phích cắm và tua vít trong cùng ảnh: API chỉ chọn một target dây điện/cáp điện, không trả ba object instances; đồng thời trả crack proposal. Nhãn crack trong ảnh dụng cụ/thiết bị điện cần kiểm lại bằng chuyên gia; không dùng output của chính model làm ground truth cho dấu hiệu nứt.

Tổng kiểm tra mới trong audit: **7 request inference trực tiếp FastAPI + 3 request diagnosis qua backend**, trong đó request backend đầu gọi AI và hai follow-up có category xác nhận nên bypass AI. Không cộng các request này vào 75 mẫu benchmark cũ hoặc xem chúng là test độc lập. Tổng thời gian được ghi theo từng lượt HTTP, không phải throughput hay SLA.

Đọc DB lại sau inference bằng transaction READ ONLY cho cùng counts: 6 category, 70 target, 693 service, 0 symptom, 0 mapping, 0 AIAnalysis. File báo cáo có đủ 27 chương; các fenced JSON đã parse kiểm tra hợp lệ; trích dẫn source có số dòng nằm trong file thật. Không chạy test suites có thể tạo artifacts hoặc ghi trạng thái. Git working tree so với snapshot đầu vẫn có các thay đổi mã nguồn sẵn có; thay đổi mới của audit chỉ là báo cáo trong docs/audit/.

## 23. Current Issues and Technical Debt

| Priority | Issue | Evidence | Ý nghĩa/giới hạn |
| --- | --- | --- | --- |
| P0 có điều kiện public | URL/path boundary,resource limits | Public DTO string;Python HTTP/local path;bind all interfaces | Cần rà soát SSRF/exhaustion;internet exposure/exploit NOT_VERIFIED |
| P1 | Auto target sai nhiều | 14/23correct,9wrong/75set | Preliminary labels không expert |
| P1 | Category synthetic leakage | 210crosssplit hashes;OpenCV generator | Val100% không represent real accuracy |
| P1 | Category propagation | Filter target by cat;34/75cat correct | Mechanism verified,causal attribution chưa ablation |
| P1 | Confidence không calibrated | (sim+1)/2 | Không phải probability correct |
| P1 | Symptom readiness | DB0mappings/flagoff | Approved visual services inactive |
| P1 | Benchmark pin thiếu | No full weights+CLIP+catalog run hashes | Không khẳng định runtime=benchmark |
| P2 | Python/backend gate drift | .48 vs.6 | FastAPI benchmark khác app acceptance |
| P2 | YOLO6 vs CLIP7 | missing giup_viec | .6/.4 missing-key0 có thể bias |
| P2 | Sync best-effort | Không await/checkOK/durable retry | Stale risk chưa fault-injection |
| P2 | Inference thừa | predict_clip_full legacy helpers;general disabled output vẫn predict | CPU overhead mechanism;chưa profile lượng |
| P2 | Scan provenance/history thiếu | No AIAnalysis writes,static backend version | Khó replay chính xác |
| P2 | Timeout/retry mismatch | 2×15s AI vs30s app;upload retry | Tail/double upload potential chưa load test |
| P2 | Crop fallback im lặng | child failure original | Focus có thể không áp dụng |
| P2 | Service suggestions theo name | scopedServices first5 | Không ML intent diagnosis |
| P3 | Comment/doc drift | 5 vs6classes,TestAi FaceID | Dễ hiểu sai hệ thống |

Không thực hiện sửa lỗi. P0 là priority boundary review khi public,không khẳng định lỗ hổng đã bị khai thác.

## 24. Damage Recognition Dependency Analysis

| Thành phần | File/Symbol | Vai trò hiện tại | Phụ thuộc object | Phụ thuộc damage | Phân loại/dùng chung | Ảnh hưởng nếu bỏ damage |
| --- | --- | --- | --- | --- | --- | --- |
| CLIP/category/target | clip_classifier.py;category_classifier.py;target_matcher.py | Object embeddings/gates | Có | Không | Object core | Giữ core;legacy subservice cần phân biệt |
| Target/prompt DB | ServiceTarget.aiPrompts;target_catalog.py | Identity metadata | Có | Một số prompt tình trạng | Shared metadata | Không xóa catalog cùng sign taxonomy |
| General/crack weights | weights/multiservice-observer-v2-gated | BBox proposal | Không quyết target | Có | Damage only | Mất quan sát,không cản target services |
| Joint detector | visual_detector.py | Object+sign boxes,target override | Có | Có | Shared | Không bỏ object support tùy tiện;currently inactive |
| Observer modules | observable_candidate.py;multiservice_observer.py | Load/infer/scope | Category scope | Có | Damage only | Lifespan/router cần xử lý tương thích |
| V2 API | router.py;schemas.py | Response identity+evidence | Có | Có | Shared | Đổi fields có consumers;không bỏ diagnosis endpoint |
| Observable bridge | observable-evidence.js | Validate unverified proposals | Không | Có | Damage only | UI thiếu proposals;service read độc lập |
| Visual services | visual-service-resolver.js | Evidence→approved mappings | Có | Có | Shared | Mất preview;manual services còn |
| Diagnosis resolver | diagnosis-resolver.js | Orchestration | Có | Optional | Shared | Giữ active catalog/ID validation |
| User symptom catalog | symptom-catalog.js;symptoms.service.js | Khách khai→services | Target required | Không cần image model | Shared nghiệp vụ | Bỏ image damage không bắt buộc bỏ symptom |
| Legacy symptom rules | symptom-taxonomy.js | Confirmed text→service slug | Context | Không pixel inference | Shared | Quyết định sản phẩm riêng |
| Symptom/SymptomService | schema.prisma | Kinds/approved links | Target FK | VISUAL subset | Shared | Xóa bảng ảnh hưởng USER_REPORTED/TECHNICIAN |
| Orders/images/analysis | Order;OrderImage;AIAnalysis | Booking/history | Có | Có thể shared AI | Shared ngoài scope | Không xóa bảng chung FaceID/beforeafter |
| Visual UI | VisualAnalysisSummary.jsx | BBox,dismiss,observations | Image shared | Có | Damage UI | Bỏ overlay/copy;giữ target selection |
| Choices/types | DiagnosisChoices.jsx;ai.types.ts | State/API/services | Có | Có | Shared | Giữ errors/manual/booking gates |
| Admin catalog | admin.service.js;features/services | CRUD/prompts/sync | Có | Không cần | Business core | Giữ pricing/targets |
| Admin symptoms | features/symptoms | Kinds/mapping review | Có | Một phần | Shared | Vẫn có nghiệp vụ khách khai |
| Admin Studio | ai01-review;scripts/ai-data-02 | Labeling/import/export | Object labels | Sign labels | Shared tooling | Phân biệt ontology/export |
| Training/eval | train_multiservice_trial;train_crack_specialist;package_gated_observer | Sign lifecycle | Không core | Có | Damage only | Giữ historical evidence |
| Tests | eval/test_multiservice_observer;test_visual_detector;diagnosis specs;UI tests | Contracts/gates | Có | Có | Mixed | Phân định target vs sign cases |
| Flags | MULTISERVICE_OBSERVER_*;OBSERVABLE_CANDIDATE_*;VISUAL_SERVICE_*;SYMPTOM_CATALOG_ENABLED | Activation | Scope | Có | Symptom flag shared | Tắt observer không đồng nghĩa tắt symptom catalog |
| Docs/datasets | docs/ai-data-02;datasetai sign packs | Provenance/research | Một phần | Có | Archive/shared | Không xóa bằng chứng cũ |

**Khả thi kỹ thuật: CÓ** target→DB services không cần image damage. Code scopedServices path và smoke12dịch vụ ống nước khi no_detection/symptomFlagfalse chứng minh. Không có nghĩa target recognition đã đủ chính xác; confirmation vẫn quan trọng.

Bỏ image damage không tự đồng nghĩa bỏ user mô tả/triệu chứng,service taxonomy,target catalog,AIAnalysis/OrderImage shared,FaceID/beforeafter. Đây là impact analysis,không TO-BE và không xóa/tắt gì. Consumers ngoài workspace,legacy web customer views,V1 clients,admin filesystem state và production multiworker còn cần điều tra;source search không thể chứng minh không có external consumer.

## 25. Current System Limitations

Model:CLIP zero-shot chưa custom target fine-tuning;whole-image không multi-instance;category YOLO synthetic;signs chỉ crack research. Dataset:exact leakage;AI/source labels;val-positive nhiều lớp ít;test exposed;59crack không negatives;thiếu expert production/OOD coverage.

Thuật toán:category-first gate,uncalibrated target score,category/target/service scores khác nghĩa,first5 service theo name. Kiến trúc:best-effort memory sync,CLIP revision unpinned,scan provenance không persist,async route gọi blocking HTTP/model,multiple model loads/locks và legacy subservice work. CPU/RAM/GPU bottleneck magnitude chưa đo nên không có con số RSS/throughput/p95 production giả.

Không đủ bằng chứng “70 target đều nhận đúng”,“nhận mọi hư hỏng”,“confidence90% tức đúng90%”,“model load/unit test PASS chứng minh accuracy”.4smoke cases chỉ chứng minh thực thi và kết quả cụ thể.

## 26. Verified Facts and Unverified Assumptions

| Kết luận | Evidence | Trạng thái |
| --- | --- | --- |
| AI online/inference | Health+HTTP4images+source | RUNTIME_VERIFIED |
| Backend AI connection/service DB | D011initial+followups+Prisma counts | RUNTIME_VERIFIED |
| Catalog70/services693 | GET+DBREADONLY+status | RUNTIME_VERIFIED count,full resident prompt snapshot NOT_VERIFIED |
| YOLO6category/sign maps | Checkpoint metadata/hash | Artifact VERIFIED,resident full hashes NOT_VERIFIED |
| Only crack output enabled | Health+release+smoke | RUNTIME_VERIFIED |
| 14correct9wrong/75 | Recomputed artifact27/11 | Artifact VERIFIED,expert truth NOT_VERIFIED |
| 210leakage groups | ExactSHA on disk | VERIFIED;exact historical train data NOT_VERIFIED |
| Scan AIAnalysis absence | Source traced chain+DB0 | No implemented write in traced path;external consumers unknown |
| Error mechanisms | Category gate/prompt/wholeimage source | Mechanism verified,causal weight NOT_VERIFIED |
| Production/mobile/cloud | Không truy production/upload/UI | NOT_VERIFIED runtime |
| OOD/multiobject/blur robust | Chưa labeled safe run đủ | NOT_VERIFIED |
| Admin model lifecycle | management_statusfalse | NOT_IMPLEMENTED Web,CLI exists |
| 7fixture scores | simulated_latency/predetermined records | MOCK |
| Licenses full dataset | Research flag có;rights nhiều nguồn chưa đủ | PARTIAL/NOT_VERIFIED |

Không review từng dòng toàn repository;đã tìm rộng keyword và truy đường source/model/data/UI liên quan. Không chạy mutation/crash/restart để kiểm fallback;fallback source IMPLEMENTED nhưng failure runtime NOT_VERIFIED. Tài liệu cũ chỉ dẫn tìm bằng chứng,chưa thay source/runtime. Thiếu evidence không tự chứng minh tính năng ngoài phạm vi không tồn tại.

## 27. Final AS-IS Assessment

**Chức năng hiện có:** scan ảnh,crop chọn vùng,category classification,target suggestion/Top3/abstention,khách sửa/xác nhận target,unverified sign bbox,câu hỏi symptom tùy flag/data,catalog services/giá,chọn service và sang booking. Không verified root-cause/severity diagnosis.

**Model active:** CLIP,customYOLOcategory6,COCOYOLOloaded,general+crack observerv2-gated. Scan gọi CLIP/categoryYOLO/observer;COCO không targetV2;visual_service/standalone candidate chưa load;general vẫn infer nhưng output codesdisabled.

**Ai quyết target:** CLIPViT-B/32 cosine image/text prompts DB/static theo predicted category;không detector70target trained FixGo. Backend map canonical active IDs và khách confirm.

**Chất lượng:**75real AI/source-labeled exposed→23auto/14correct/9wrong,24ambiguous,28nocandidates,Top3hit26/75. Auto accuracy60,87%/coverage30,67%;chưa expert-independent production quality.

**Hư hỏng thật:** có pixel bbox model cho dấu hiệu visible,chỉ crackenabled,mangAI_UNVERIFIED;không kết luận nguyên nhân/cách sửa. Joint visualservice path có code nhưng inactive;user symptom là nghiệp vụ riêng.

**Dữ liệu đủ chưa:** chưa có evidence đủ cho mọi target. Active target matching chưa fine-tune FixGo;category synthetic leakage;sign labels/dương sạch/independent negatives/expert truth thiếu. Không đánh giá lại toàn pretraining CLIP.

**Nguyên nhân chính:**cascade category filter,nearby taxonomy/prompt,wholeimage/background và synthetic category domain gap là cơ chế có source;benchmark chứng minh errors nhưng chưa ablation lượng lỗi từng yếu tố. Không đổ toàn bộ cho một model khi raw-score attribution thiếu.

**Bỏ damage ảnh hưởng:**sign loaders/weights/contracts/bridges/optional visualservice/overlays/label datasets/tests/docs;không bắt buộc bỏ target/category/serviceDB/confirmation/booking hay user-reported symptoms. Target→serviceDB đã hoạt động không damage qua smoke.

**Thiếu bằng chứng:**expert independent labels,benchmark pinned model/catalog,OOD/multiobject/blur/mobile/cloud coverage,production env,raw score/calibration,licensing full vàcapacity profile. Chưa thiết kế TO-BE,chưa sửa lỗi/thay model/config.

### Quy ước trạng thái

IMPLEMENTED=có source;RUNTIME_VERIFIED=thực gọi/đọc trong audit;PARTIAL=một phần;MOCK=giả lập;UNUSED=ngoài traced runtime/outputdisabled;NOT_IMPLEMENTED=chưa có trong chain hoặc explicitnotintegrated;NOT_VERIFIED=thiếu bằng chứng. Một component có thể IMPLEMENTED nhưng chưa runtimeverified.

### Điểm neo source cho agent tiếp nhận
| File/symbol/line | Logic |
| --- | --- |
| `ai-service/main.py:4` — `lifespan` | Runtime entrypoint, load model, V1 và đăng ký V2; health. |
| `ai-service/clip_classifier.py:95` — `load_clip` | CLIP CPU; embeddings, dynamic target fetch, legacy target/subservice helpers. |
| `ai-service/recommendation/router.py:37` — `diagnose_v2` | Orchestrator V2, category/target/visual/observer, telemetry. |
| `ai-service/recommendation/category_classifier.py:51` — `evaluate_categories` | Score fusion, text boost và category gate. |
| `ai-service/recommendation/target_matcher.py:28` — `match_targets` | Category-filtered cosine Top3, nonvisual exclusion, margin. |
| `ai-service/recommendation/catalog_manager.py:87` — `publish_catalog_snapshot` | Snapshot metadata+embeddings atomic, hash version. |
| `ai-service/recommendation/image_utils.py:12` — `decode_image_to_cv2` | Bytes/base64/URL/local path decode. |
| `ai-service/recommendation/visual_detector.py:54` — `load_visual_detector` | Joint object/sign detector, reviewed manifest required, currently inactive. |
| `ai-service/recommendation/observable_candidate.py:43` — `load_candidate` | Sign-only expert loader/inference. |
| `ai-service/recommendation/multiservice_observer.py:109` — `scope_observations` | 2 experts, enabled signs, context and output gates. |
| `server/src/modules/orders/orders.controller.js:68` — `@Post('diagnose')` | Public diagnose/upload; API binding. |
| `server/src/modules/orders/orders.service.js:100` — `async diagnose` | Read-only resolver; createOrder riêng ghi transaction. |
| `server/src/modules/orders/diagnosis/diagnosis-resolver.js:108` — `resolveDiagnosis` | Canonical IDs, active catalog, target/user confirmation, service decision. |
| `server/src/modules/orders/diagnosis/diagnosis-payload-builder.js:5` — `createInitialResult` | Default manual/unavailable payload. |
| `server/src/modules/orders/diagnosis/diagnosis-input-validator.js:12` — `validateDiagnosisInput` | Answers whitelist and exclusivity. |
| `server/src/modules/orders/diagnosis/service-ranker.js:18` — `rankServices` | Rule scoring, not ML service inference. |
| `server/src/modules/orders/diagnosis/visual-service-resolver.js:10` — `resolveVisualServices` | Approved joint spatial evidence→symptom mappings. |
| `server/src/modules/orders/diagnosis/observable-evidence.js:10` — `observableEvidenceFromAI` | Validate unverified observer response separately. |
| `server/src/modules/orders/diagnosis/diagnosis-upload.interceptor.js:14` — `validateDiagnosisImage` | MIME/magic/10MB, crop then Cloudinary. |
| `server/src/modules/orders/diagnosis/crop-focus-image.js:48` — `cropBufferToFocus` | PIL child crop, fallback original. |
| `server/src/infrastructure/external/ai/fastapi-ai.client.js:30` — `diagnoseIncident` | V2→V1 transport fallback,15s each. |
| `server/src/modules/services/services.service.js:43` — `getTargets` | Prisma active catalog reads. |
| `server/src/modules/symptoms/symptom-catalog.js:94` — `recommendServices` | Approved target-bound symptom mapping rank. |
| `server/src/modules/admin/admin.service.js:1004` — `notifyAiServiceSync` | Target CRUD and best-effort sync. |
| `server/src/modules/ai01-review/ai01-review.service.js:17` — `management_status` | Admin labeling bridge; explicit no model lifecycle integration. |
| `customer-app/src/services/api/aiService.ts:28` — `diagnoseIssueImage` | Multipart/JSON, retry and response validation. |
| `customer-app/src/features/home/hooks/useAiScanFlow.ts:16` — `useAiScanFlow` | Camera/library/focus/loading/results state. |
| `customer-app/src/components/diagnosis/DiagnosisChoices.jsx:12` — `DiagnosisChoices` | Target/category/symptom/service follow-ups. |
| `customer-app/src/components/diagnosis/VisualAnalysisSummary.jsx:13` — `VisualAnalysisSummary` | Sign bbox display and local dismiss. |
| `customer-app/src/features/home/screens/HomeScreen.tsx:208` — `handleConfirmAiBooking` | Map selected diagnosis to booking route. |

### Bảo toàn môi trường

Chỉ ghi docs/audit/AI_SERVICE_AS_IS_AUDIT.md. Không chạy training/eval/package có write,không tạo fixture,không upload cloud/đặt đơn,không đổi env/threshold/model,không commit/checkout,không gọi FaceID/beforeafter. DB dùng transaction READ ONLY;diagnosis inference/followup đã kiểm không ghi DB. Dirty source có trước không thuộc audit.

### Điểm neo kiểm chứng bổ sung

| File:line/symbol | Căn cứ |
| --- | --- |
| `ai-service/training/prepare_dataset.py:70` `def generate_class_images` | Hình học synthetic và seed |
| `ai-service/training/train.py:27` `def train_model` | Classifier train/copy |
| `ai-service/eval/eval_cls.py:41` `if not audit` | Guard leakage |
| `ai-service/eval/benchmark_recommendation.py:51` `simulated_latency_ms` | Mock latency source |
| `scripts/ai-data-02/train_multiservice_trial.py:17` `def main` | General train provenance |
| `scripts/ai-data-02/train_crack_specialist.py:17` `def main` | Crack source training |
| `scripts/ai-data-02/grounding.py:98` `AutoModelForZeroShotObjectDetection.from_pretrained` | Local DINO |
| `server/src/modules/orders/diagnosis/symptom-taxonomy.js:2` `SYMPTOM_RULES` | Legacy symptom hardcode |
| `server/src/modules/symptoms/symptom-catalog.js:162` `const ranked` | DB mapping ranking |
| `customer-app/src/components/diagnosis/ServiceRecommendationSection.jsx:35` `const top` | UI chỉ3 dù backend fallback5 |
| `customer-app/src/components/diagnosis/SymptomQuestionSection.jsx:32` `VISUAL_OBSERVABLE` | Khách tự khai quan sát,không model |
| `client/src/features/customer/hooks/useHomeData.ts:443` `const triggerAiDiagnosis` | Web mock.94 |
| `client/src/features/customer/services/orderApi.js:14` `async function diagnoseImage` | Legacy contract mismatch |
