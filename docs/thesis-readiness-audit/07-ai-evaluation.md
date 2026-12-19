# 07 — Đánh giá chuyên sâu AI (AS-IS)

Ngày kiểm tra: 16/12/2026, nhánh `vanvi-hoan-thien-2-app`, HEAD `a625753468caff4bae1ece16c5a29e57beb3dd78`. Chỉ đọc code/artifact, kiểm thử cô lập; không train/download/ghi DB/đăng ký khuôn mặt thật. Bằng chứng lịch sử được ghi rõ bên dưới. Không suy ra model đang phục vụ từ file weights.

## Kết luận

AI có nội dung thực để viết khóa luận: tích hợp object recognition với danh mục, fine-tuning detection có checkpoint/dataset phiên bản và đánh giá độc lập, Face ID dùng pretrained, và xử lý ảnh truyền thống. Chưa đủ bằng chứng tuyên bố chẩn đoán hư hỏng chính xác, xác thực sống an toàn ở môi trường production, hoặc nghiệm thu chất lượng sửa chữa bằng AI. P0: ảnh không tồn tại vẫn cho nghiệm thu thành công; đã tái hiện bằng hàm thật.

GET `http://127.0.0.1:8000/health` và `/ai/v2/catalog/status` trong audit đều lỗi kết nối (`URLError`). Bằng chứng mới: `evidence/ai-runtime-readonly.json`. Runtime hiện tại: **NOT_VERIFIED**; không khởi động service vì startup có thể kết nối danh mục/mô hình và không cần thiết cho các phép thử cô lập. Health lịch sử chỉ mô tả thời điểm lịch sử.

## Đối chiếu với baseline được bổ sung trong phiên audit

Người dùng đã cung cấp đề tài gốc; [18-user-provided-baseline.md](18-user-provided-baseline.md) hiện là nguồn yêu cầu chính. Mục tiêu có nội dung **“tự động nhận diện phân loại dạng sự cố”**, Before–After validation và Face Verification; vì vậy không được hạ acceptance xuống chỉ nhận diện đối tượng để coi AI đã hoàn tất. Đối chiếu với RTM chính:

- **B06 — PARTIAL:** Face Verification có model identity, quality gate và proof; chất lượng trên người dùng thật chưa đủ bằng chứng, PAD hiện experimental, thời điểm “trước ca” cần chốt rõ.
- **B07 — PARTIAL:** pipeline đang nhận diện object/category, gợi ý target/dịch vụ trong danh mục và giá; chưa đủ bằng chứng phân loại dạng sự cố/hư hỏng theo yêu cầu gốc. Các detection metrics bên dưới đo đối tượng, không đo fault classification.
- **B08 — BROKEN:** Before–After validation tồn tại nhưng có trường hợp thiếu ảnh vẫn trả nghiệm thu thành công. CV similarity không chứng minh chất lượng sửa chữa hoặc an toàn kỹ thuật.
- **B18 — PARTIAL:** đã có artifact training/evaluation và tài liệu AI; còn thiếu hồ sơ bàn giao đồng bộ với yêu cầu, acceptance và thực nghiệm cần thiết.

Theo cách tính outcome đầy đủ của RTM, AI có **0/4 outcome hoàn tất**, không đồng nghĩa không có implementation hay đóng góp nghiên cứu. Không tính PARTIAL thành 50%, không loại B07 khỏi mẫu số. Nếu chọn giữ phạm vi nhận diện đối tượng thì cần điều chỉnh đề tài được chấp thuận; audit chưa xem thay đổi phạm vi đó là đã được duyệt.

## Danh mục model và vai trò

| Thành phần | Kiến trúc / nguồn bằng chứng | Training | Vai trò trong code hiện tại | Đánh giá / giới hạn |
|---|---|---|---|---|
| CLIP | ViT-B/32, `openai/clip-vit-base-patch32`; `clip_classifier.py:10,50-60` | Pretrained, không thấy fine-tune CLIP | `recommendation/router.py:14` thử detector trước, sau đó image/text cosine toàn danh mục. Prompts/negative prompts và margin để abstain. Chỉ cache local, CPU | Cosine không phải xác suất đúng; cần khách xác nhận đối tượng, rồi lấy dịch vụ DB. Tập benchmark mới có hạn chế ở coverage/số ảnh mỗi target |
| YOLO category | YOLOv8n-cls, pretrained `yolov8n-cls.pt`, fine-tune 6 lớp; `main.py:198-207` | Có run 5 epochs, checkpoint và CSV | Load một lần; `router.py:21-29` chỉ hỗ trợ/telemetry category, không được loại bỏ target CLIP | 100% val top1 lịch sử trên synthetic/leaked split, không dùng làm độ chính xác thực tế |
| YOLO object detector V2 | YOLOv8n, `.detector-data/models/fixgo-mc10-v2-experimental/model-manifest.json` | Fine-tune từ stage2-best, không phải train from scratch | Loader opt-in `OBJECT_DETECTOR_ENABLED=true`, manifest + hash + evaluation + environment gates; preview chỉ development/test | 10 lớp, EXPERIMENTAL, acceptance false, research-only. Không được gọi triển khai chính thức |
| YOLO stage2 V1 | YOLOv8n, manifest `fixgo-mc10-stage2-v1-experimental` | Có local training | Benchmark/experimental trong registry lịch sử | mAP50 .6492, mAP50-95 .4280, acceptance false; không thay metric V2 |
| AC smoke / sink / multiservice observer v1-v3 | Các manifest trong `weights/multiservice-observer-*`, `.detector-data/models/` | Các research candidate | Không nằm trong object flow `router.py:14-47`; module tồn tại không chứng minh active | Nhiều model chưa đủ evaluation/rights, giữ làm nghiên cứu, không cộng coverage production |
| YuNet | OpenCV Zoo `face_detection_yunet_2023mar.onnx`; loader `face_models.py:6-39` | Pretrained, không fine-tune ở repo | Tìm mặt/quality rồi SFace; hash pinned, local only | Test model thật trên ảnh blank/synthetic pass; không phải accuracy trên người dùng |
| SFace | OpenCV Zoo `face_recognition_sface_2021dec.onnx` | Pretrained | Embedding + cosine; policy threshold .60 provisional (`face_core.py:19`) | Identity match tách authorization/PAD; cần calibration theo dữ liệu phù hợp |
| PAD | anti-spoof-mn3 ONNX qua OpenVINO; `pad_mn3.py`, `face_pad.py` | Pretrained, chưa có trial chống giả mạo được phê duyệt | Config local `FACE_PAD_MODE=experimental`, threshold .60; `ThresholdMn3Pad` luôn padEvaluated=false | `pad_policy.py:34` APPROVED_EVALUATIONS rỗng. PAD accuracy BLOCKED_DATA, không có APCER/BPCER thực nghiệm phù hợp |
| BEFORE/AFTER | ORB, RANSAC homography, SSIM, histogram/difference/edge heuristic (`main.py:311-474`) | Thuật toán CV truyền thống, không có training chất lượng sửa chữa | Endpoint `main.py:479`; engine=model là tên API, không chứng minh ML | Không phát hiện lỗi kỹ thuật/độ an toàn điện; fallback theo URL có thể trả thành công giả |

Nguồn tải YuNet/SFace/YOLO được khai báo tại `ai-service/scripts/download_models.py:27-37`; audit không tải lại. Quyền sử dụng không được suy ra chỉ từ URL. License CLIP/YuNet/SFace/PAD cần ghi lại license từng artifact/version vào hồ sơ báo cáo; chưa xác minh đầy đủ trong audit này. V2 manifest công bố `RESEARCH_ONLY (AGPL-3.0 baseline + CC-BY/NC dataset)`; đây là metadata nghiên cứu, không là ý kiến pháp lý cho thương mại hóa.

## Dataset, training và tính độc lập

### Classification 6 lớp

Tái tính SHA-256 toàn bộ 1.200 ảnh đang có: train 840 ảnh/646 hash, val 240/213, test 120/114. Giao distinct hash train–val=210, train–test=109, val–test=109. Có leakage exact, do đó top1=1.0 không chứng minh generalization. Evidence mới: `evidence/ai-artifact-recheck.json`.

`training/prepare_dataset.py:generate_class_images` sinh hình bằng OpenCV, không là ảnh thực địa có ground truth sự cố. Sáu lớp: dien_lanh, lam_vuon, other_unclear, sua_dien, sua_nuoc, thiet_bi. Run `ai-service/runs/classify/fixgo_cls_v1/args.yaml:1-28`: epochs=5, batch16, imgsz224, pretrained=true, optimizer auto, seed0. CSV 5 dòng epoch, top1/top5=1.0; có confusion_matrix.png/normalized. `training/train.py:29-35` nay chặn leaked dataset và ghi đè deployed weights; không chạy train lại. Xem audit lịch sử `docs/ai-audit/05-dataset-training-audit.md` để đối chiếu nguồn; số hash ở trên là đo lại.

### Detection V2

Manifest dataset `.detector-data/multiclass-v2-research/yolo/dataset-manifest.json` schema v2, researchOnly=true, split train1179/val227/test237 (1.643 ảnh; không cộng per-class thành ảnh độc lập vì đa nhãn), independentTestLocked=true. Version `904f5df1…`; nguồn được theo dõi bằng reviewManifestVersion/ontologyVersion/mappingVersion. Không tái chứng nhận toàn bộ quyền/nhãn hoặc quét near-duplicate toàn bộ corpus trong audit.

Run GPU được nhập tại `.detector-data/gpu-imports-v2/8d7b1aea43555eee58c68965973bc2f8c41ae0c67dc739213426e9db96e46156/run/args.yaml`: model stage2-best, epochs60, patience20, batch16, imgsz640, device0, AdamW, seed42, deterministic, pretrained=true. `results.csv` có 60 epoch thực tế; confusion matrix tồn tại. Đây là fine-tuning, không gọi tự huấn luyện từ đầu. Train/val logs khác independent test report bên dưới; không lấy val tốt nhất làm test.

Audit tính lại hash checkpoint V2 và independent-evaluation so với manifest: cả hai khớp. Đây chứng minh toàn vẹn artifact, không tự chứng minh ground truth hoặc độ đúng metric. Không deserialize checkpoint để đo lại/không dùng test để chọn threshold.

## Metric được lưu, không phải phép đo mới

| Artifact | Tập / phép đo | Kết quả được ghi | Cách diễn giải đúng |
|---|---|---|---|
| V2 `independent-evaluation.json` cạnh model manifest | independentTest=true, report 577 images; detector ngưỡng .35 | macroAP50=.4810, macroAP50-95=.2281, macroF1=.5032; micro P=.5984, R=.3959, F1=.4765 | Detection metrics, không phải classification Accuracy. Evaluation dataset version khác training dataset version, được lưu rõ |
| Cùng report V2 | OOD 69 ảnh | FP 13/69=18.84%; meanLatencyMs=50.56 của bộ detector report | OOD gate tối đa5% bị fail; latency không là mobile E2E/SLA |
| V2 acceptanceGateCheck | Per-class targets P≥.85, R≥.8, AP50≥.85, AP50-95≥.6 | Cả 10 lớp có ít nhất một gate fail, acceptancePassed=false | Không che giấu failure; đủ giá trị nghiên cứu để phân tích hạn chế, chưa đủ production claim |
| `recovery/mc10-stage2-test-v1/evaluation-report.json` | V1, 573 ảnh, OOD182 | P=.6594, R=.6097, AP50=.6492, AP50-95=.4280; OOD FPR=.0989 | Khác model/tập đánh giá, không suy V1 tốt hơn V2 theo nhân quả khi chưa cùng split |
| `targeted-ai-readiness/evidence/business-metrics.json` | Reuse frozen full-catalog predictions, 217 positive+104 OOD | Accepted135; acceptedTop1Precision87.41%; positive coverage60.83%; correctTargetAvailability54.38%; OOD FPR3/104=2.88% | Đây nghiên cứu catalog, không phải accuracy toàn danh mục đang serving; up-to-three tăng availability58.06% nhưng falseSuggestionPrimaryImageRate tăng27.10% |
| Cùng business artifact | Frozen latency | p95=67.03ms; endToEndLatencyMs=null | Không đo mới, không được gán cho thực tế điện thoại |
| `faceid-improvement/evidence/results-summary.json` | AT&T 400 ảnh/40 người, calibration20/test20 | Chỉ3 genuine và42 impostor scored; acquisition failures rất cao; calibration không đủ | FMR=0/42 không chứng minh 0% sai; không đủ mẫu release |
| Cùng Face artifact | FEI700 ảnh/50 người, calibration25/test25 | Baseline genuine 252 scored: FNMR4/252=1.59%; impostor 137 scored: FMR0/137; genuine operational rejection2022/2270=89.07% | Không chỉ trích TAR98.41% rồi bỏ các lần không thu nhận được; chưa đủ minima300/3000 scored của protocol |
| PAD registry | Chưa có evaluated trial | BLOCKED_DATA_NOT_MEASURED | Không điền Accuracy/APCER/BPCER=0; cần live/print/screen/video-replay hợp pháp và tách identity/calibration/test |

Tham chiếu đầy đủ các con số/hạn chế thay vì chép lại bảng dài: `docs/ai-object-detection-implementation/ai-finalization-customer-app/evidence/model-registry.json`, `docs/ai-object-detection-implementation/targeted-ai-readiness/FAILURE-ANALYSIS.md`, `docs/faceid-improvement/evidence/results-summary.json`. Registry lịch sử nêu serving experimental V2; GET hiện tại thất bại nên trạng thái serving hôm nay chưa được xác minh.

## Các phát hiện cụ thể

1. **P0 — Nghiệm thu giả khi thiếu ảnh.** `main.py:532-552` default match_score=.92, passed=true; URL chứa dirty/chua_xong mới fail. Tái hiện mới gọi hàm `compare_before_after` với hai path không tồn tại, trả engine=heuristic/passed=true và lời khẳng định “an toàn kỹ thuật”. `evidence/ai-safe-reproduction.json` chứa output thật. Backend `fastapi-ai.client.js:52-64` fallback `aiFallbackHelper.js:10`; `orders.service.js:635-660` lưu score và hiển thị AI đạt chuẩn, bỏ provenance. Đề xuất TO-BE: UNKNOWN/UNAVAILABLE khi thiếu ảnh/service lỗi, giữ khách nghiệm thu thủ công, không ghi điểm chất lượng giả. Test phải chứng minh missing/invalid/unavailable không cho AI pass.
2. **P1 — PAD chưa được đánh giá.** Config local experimental .60 không phải approval; `face_pad.py:72-85,99-109` và registry rỗng. Demo cần disclosure + manual supervisor theo thiết kế đã cho phép, không bypass an toàn hay tuyên bố chống mọi replay.
3. **P1 — Classification leakage.** Không dùng top1=100% để trả lời hội đồng về độ chính xác. Giữ run lịch sử; chọn đánh giá trên independent real data nếu cần, không bắt buộc train thêm toàn bộ hệ thống.
4. **P1 — Detection quality/rights/coverage.** Chỉ10/66 visual targets ở model V2, research-only và fail gates. Không bật full catalog/experimental thành production để đạt tỷ lệ. Giữ manual fallback và báo cáo coverage/precision riêng.
5. **P1 — BEFORE/AFTER nhận URL/local path.** `decode_image_to_cv2:106-120` cho HTTP và local file, khác bộ decode_scan_image chặn private/local. Nếu endpoint bị expose phải kiểm host/redirect/size/scheme, khóa nguồn ảnh ownership phía backend. Audit chưa thực hiện khai thác mạng nội bộ hay đọc file nhạy cảm.
6. **P2 — Reproducibility runtime.** `requirements.txt` chủ yếu >=, không là lock; ảnh Docker không đủ chứng minh version giống training. Phiên bản venv đo được trong `evidence/ai-python-versions.json`: FastAPI 0.162.0, NumPy 2.5.4, OpenCV 5.0.0.93, Ultralytics 8.4.188, Transformers 5.20.2, torch 2.14.1, OpenVINO 2026.4.1. Chỉ OpenVINO pin đúng requirements; nên lưu lock/environment/CPU/GPU/model SHA trong báo cáo.

## Kiểm thử mới của audit

Thực thi bằng `ai-service/.venv/bin/python -m unittest discover -s ai-service/eval -p <file> -v`:

| Pattern / biến môi trường | Pass | Fail | Skip | Bằng chứng |
|---|---:|---:|---:|---|
| test_diagnose_contract.py | 3 | 0 | 0 | evidence/ai-contract-tests.txt |
| test_detector_runtime.py | 9 | 0 | 0 | evidence/ai-detector-tests.txt |
| test_face_metrics.py | 5 | 0 | 0 | evidence/ai-face-metrics-tests.txt |
| test_pad_threshold.py | 7 | 0 | 0 | evidence/ai-pad-threshold-tests.txt |
| test_face_models.py, FACE_TEST_MODEL_DIR trỏ weights local | 5 | 0 | 0 | evidence/ai-face-real-model-tests.txt |

**29 test duy nhất PASS**, không cộng các lần chạy lại vào tổng. Lần đầu face-model không có đúng biến opt-in có 3pass/2skip (`ai-face-models-tests.txt`); đã chạy lại với FACE_TEST_MODEL_DIR, tất cả5pass. Test model thật xác nhận load/hash, blank capture reject và feature hữu hạn trên ảnh synthetic; không xác minh biometric accuracy. Contract/gate tests mock/tensors không chứng minh detector accuracy. PAD unit tests chỉ số giả lập không trở thành APCER/BPCER. Direct fallback reproduction là quan sát lỗi, không là test PASS cho chất lượng hệ thống.

## Sẵn sàng trình bày khóa luận

Có thể viết ngay kiến trúc model, prompts/cosine/abstain, DB catalog mapping, dataset versioning, training/detection metrics, Face ID flow và hạn chế có bằng chứng. Cần bảng model card/rights/version, ground truth protocol, lý do threshold, demo điện thoại thật và thu latency E2E. Không cần thêm chatbot/LLM hoặc model mới chỉ để có tính mới. Thành phần AI hiện ở mức **IMPLEMENTED/PARTIAL**, Face load/gates có VERIFIED cục bộ, production acceptance và mobile E2E **NOT_VERIFIED/BLOCKED_DATA**.

```mermaid
flowchart LR
  I[Ảnh người dùng] --> D{Detector opt-in khả dụng?}
  D -->|Có detection hợp lệ| M[Map class sang target DB]
  D -->|Không| C[CLIP cosine + negative + margin]
  C --> T{Recognized / Ambiguous / Unknown}
  M --> T
  T --> H[Khách xác nhận / chọn đối tượng thủ công]
  H --> S[Lấy dịch vụ thật trong danh mục]
```

Sơ đồ trên **AS-IS** theo `recommendation/router.py:14-47`; không biểu diễn AI tự chẩn đoán hoặc tự chọn dịch vụ. TO-BE cho nghiệm thu là fail rõ ràng/unknown khi thiếu bằng chứng ảnh và khách xác nhận; chưa triển khai trong audit.
