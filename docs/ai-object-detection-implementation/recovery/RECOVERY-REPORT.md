<!-- CODEX_V2_RESEARCH_RECOVERY_2026_12_06 -->
Current continuation: efficient cached-data recovery.33 APPROVED,1721 REVIEW_REQUIRED,130 EXCLUDED,38 QUARANTINED,24 RESERVED; data gate NOT READY. See [current QA](codex-evidence/v2-efficient-quality-audit.json), [checkpoint](checkpoint.json) and [exact next tasks](HANDOVER-TO-CODEX.md).105 detector/data +14 AI tests PASS; no new downloads/training/runtime/activation. Earlier acquisition snapshots below are historical.

<!-- END_CODEX_V2_RESEARCH_RECOVERY_2026_12_06 -->

<!-- GEMINI_CONTINUATION_2026_12_06 -->
## Post-GPU Continuation Update — 06/12/2026

Authoritative Status: **38 COMPLETED / 12 IN_PROGRESS / 5 BLOCKED** (`FT-015` reverted to `IN_PROGRESS`; `FT-034` and `FT-052..FT-054` `COMPLETED`; `OBJECT_DETECTOR_ENABLED=false`).
- **Task 1 (GPU Export Intake)**: Verified `/home/vanvi/Downloads/fixgo-mc10-gpu-export-20261205T210636013420Z.zip` (`e6c2639b...`, `VERIFIED_EXPERIMENTAL_IMPORT`), `45/45` epochs T4, `best.pt` `b85ebbd8...`, `task: detect`, 10 classes. All 6 immutable SHA-256 pins intact; zero new training launched.
- **Task 2 (Validation Error & Quality Analysis)**: `gpu-val-quality-analysis.json` compares Stage 1 (`0.6330`), Stage 2 (`0.6699`), and GPU 45ep `best.pt`/`last.pt` (`mAP50=0.6712`, `mAP50-95=0.4705`, `microP=0.7282`, `microR=0.6220`, `macroF1=0.6865`, `thr=0.35`, `valNegFPI=10`) on the `581`-img validation set; confirms epoch plateau past ep 15 (`train/box_loss 1.036->0.573` vs `val/box_loss 1.185->1.082`), small-object deficit (`143/349` small vs `287/355` large; `power_outlet:small=16.7%`), COCO-vs-OI gap (`16.3%` vs `77.8%`), and V1 `air_conditioner` scarcity (`175` train imgs).
- **Task 3 (Fresh Holdout v3 Locked)**: Curated & 100% visually verified (`+164` V3 hand-boxed across OI/LVIS/Openverse sheets) into `.detector-data/fresh-independent-v3-locked.json` (`status: LOCKED`, `529` imgs: all 10 classes `50..87` + `68` OOD, `0` leakage, `modelInferencePerformed=false`, `version: 911efbeb...`).
- **Task 4 (Dataset V2 Recovery)**: Resolved `108/135` Flickr oEmbed (`stopReason=null`), added `+136` OI train + `13` LVIS + **`63` visually purified hard negatives** (`21` unboxed FixGo/bad OI train tiles excluded via `BAD_V2_HARD_NEG_IDS`) -> `v2CombinedCommercial=1,536` imgs (`AC=16`, `faucet=103`, `sink=100`, `fridge=90`, `outlet=153`, `negatives=85`), non-mutating over frozen `v1`, `exportAndTrainingReady=false`.
- **Task 6 (Single-Shot Locked Holdout Evaluation)**: Evaluated GPU `best.pt` ONCE on all `529` fresh-v3 images (`461` pos + `68` OOD): `P=0.6806`, `R=0.5609`, `mAP50=0.5897`, `mAP50-95=0.3547`, `OOD FPR=0.2206`, `45.33 ms` (`acceptancePassed=false`, `fixgo-verified-selection-b85ebbd82a0c` = **`EXPERIMENTAL`**, `activated=false`). `85/85` detection/v2 & `14/14` AI tests PASS.
<!-- END_GEMINI_CONTINUATION -->

<!-- CODEX_CURRENT_2026_12_06 -->
## Autonomous execution evidence — 06/12/2026

GPU: người dùng báo đã kết nối T4 trong trình duyệt cá nhân, dataset upload 87%. Agent không truy cập phiên đó, không mở trình duyệt/runtime mới, không chạy training trùng. Chưa tìm thấy GPU export ZIP tại Downloads/workspace. Không yêu cầu đăng nhập lại.

Đã thực thi độc lập: 587 candidate records (301 OI cũ của đợt fresh, 255 Commons mới, 8 OI mở rộng, 23 OOD lookalikes); 587 SHA khác nhau. Audit chung với 19.062 reference rows gồm mọi split cũ và raw variants cách ly 10 candidate rows do overlap/group. Các số này **không phải holdout positives được duyệt**. Commons sau sàng lọc ngữ nghĩa và overlap riêng còn visible presence: AC17, blender22, fan28, washer10, outlet16; vẫn dưới 50/class. Năm positive ảnh đã được gán thủ công 6 boxes, gồm AC đi cùng power outlet. 23 OOD ảnh được xem đầy đủ trong các tấm review, 20 không thấy 10 target classes trong phần nhìn thấy, 3 cách ly background/partial-fixture ambiguity. Chưa ảnh nào được xác nhận đủ toàn bộ gate độc lập/rights/annotation; không chạy model trên fresh và không tạo lock cuối.

Annotation QA đã sàng lọc 117 outlet + 24 faucet-without-sink + 303 training negatives và 246 validation/test/OOD negatives: 690 thumbnail cases. Có 42 training correction/quarantine proposals và 8 historical-evaluation cases (gồm lỗi chắc chắn và trường hợp mơ hồ, phân biệt trong evidence). Hai negative validation có wall power outlet xác nhận; không tự đổi urinal thành toilet, bathtub thành sink, hay kettle spout thành faucet. Bản v2 correction draft riêng loại 50 annotation cases và 2.595 ảnh có rights review chưa xong, còn 1.292 ảnh, AC0: **NOT TRAINABLE**, không thay multiclass-v1. Việc QA nhãn test cũ không được dùng chọn hyperparameter.

Đã lấy image-license metadata chính thức cho đủ 2.217 COCO/LVIS ảnh v1 bằng ~5,97 MB S3 Range reads; annotation license không thay image license. Flickr live attribution: 91 verified records, 17 unresolved attempts, còn 2.088 deferred sau HTTP429. Rights overlay v1: OI1.316 publisher per-image CC BY2+attribution; COCO21 đủ license/attribution theo protocol hiện tại; 2.595 ảnh cách ly chờ bằng chứng/điều kiện sử dụng (399 Roboflow, 2.126 attribution/license review, 67 restriction-scope review, 3 historical/current grant conflicts). NC/ND/SA scope chưa được kết luận là vi phạm. Commons255 có per-file author/license/source metadata, chưa đạt usage/lineage gate. Commons và Flickr HTTP429 đã dừng, không bypass. Bốn cached OI priority positives còn lại đều bị loại overlap; không lấy ảnh từ dataset/raw cũ làm fresh.

GPU intake, Validation comparison/selection, threshold lock, final fresh evaluation và registry candidate được triển khai. Import kiểm inventory/CRC/SHA, safe extraction/disk reserve, detection task/class order, dataset/mapping/config/provenance/epochs, validation metrics, actual checkpoint training args. So sánh Stage1/Stage2/GPU best+last cùng Validation; chọn macroAP5095, AP50, macroF1 rồi khóa SHA/threshold/NMS/config. Final evaluation chỉ mở holdout đạt gate và khóa trước selection; ledger ghi từng image SHA trước inference, chặn mở lại kể cả đổi output/version. Known training rights/annotation issues chặn acceptance; failed/unapproved model không promote, không activate.

80 detector/data/intake/quality/lock tests và 14 AI tests PASS. 66 backend và 214 Customer tests, tsc/correctness lint/web export PASS từ checkpoint trước, không chạy lại vì phần app/backend không đổi trong đợt này. Dataset ZIP, Stage1/Stage2 best/last, notebook và GPU kit SHA được xác minh giữ nguyên. Không CPU training dài, DB write/migration, commit/push/merge, paid cloud hoặc thay Worker FaceID/payment/order lifecycle. Detector vẫn disabled.

Còn thiếu thực sự: GPU artifact chưa trả về; fresh thiếu qualified positives/hoàn chỉnh labels và nguồn đủ lineage/rights; Commons/Flickr rate limit; original creator evidence Roboflow chưa có; acceptance policy chưa approved và chưa có model pass/device acceptance. Annotation cuối chưa hoàn tất, không đánh dấu toàn bộ nhiệm vụ độc lập COMPLETED. Các cohort không đủ bằng chứng giữ cách ly; không tuyên bố holdout đạt.

Evidence mới trong `recovery/codex-evidence/`: `fresh-inventory-audit.json` (587 records/19.062 references/10 overlap rows), `commons-visual-curation.json`, `manual-holdout-annotations.json`, `ood-lookalike-candidates.json`, `openimages-holdout-expansion.json`, `legacy-evaluation-negative-review.json`, `annotation-correction-proposals.json`, `correction-draft-summary.json`, `per-image-rights-audit.json`, `roboflow-image-rights-evidence.json`, `flickr-image-attribution.json`, `flickr-attribution-acquisition.txt`, `coco-range-metadata.txt`, `browser-cloud-capability-audit.json`, `colab-upload-probe.json`, `gpu-export-discovery.json`, `autonomous-regression.txt`, `autonomous-ai-regression.txt`, `autonomous-integrity-final.json`, `autonomous-code-quality.json`. Cached metadata: `.detector-data/coco/image-license-index.json`; LVIS metadata: `.detector-data/lvis/image-license-index.json`; draft: `.detector-data/correction-proposals-v2/multiclass-v2-correction-draft.json`. Original reports phía dưới là lịch sử, không chứng minh current release readiness.

<!-- END_CODEX_CURRENT -->

## Historical record (superseded for current status)

# FixGo — dataset recovery, main training và independent evaluation

05/12/2026, Asia/Ho_Chi_Minh. Tiếp tục working tree trên `feat/object-detection-pipeline`. **Đã chạy main training và đánh giá thật; model chưa đạt, detector giữ DISABLED.** Chưa hoàn thành mục tiêu có detector đủ chất lượng để khách nghiệm thu. Không dùng smoke experiment làm model chính thức.

## Kết quả bàn giao

| Hạng mục | Kết quả thực thi |
|---|---|
| Ontology khảo sát | 76/76 class; 76 canonical queries và 15 truy vấn synonym bổ sung |
| Có ứng viên khớp hoặc liên quan về semantics | 58 class, gồm 16 class còn khác subtype/extent; không phải 58 class approved |
| Trạng thái coverage | 41 READY_FOR_REVIEW, 16 ONTOLOGY_AMBIGUOUS, 14 NO_DATA_FOUND trong phạm vi tìm kiếm, 4 ANNOTATION_INCOMPLETE, 1 PARTIAL_DATA |
| Approve cho thử nghiệm chính | 1 class `sink`, qua nguồn/publisher annotation và agent thumbnail screening; không phải release approval |
| Class đã main train | 1; YOLOv8n Detection 640, batch 2, CPU 2 threads, seed 42 |
| Business mapping | 1 target cấu hình: `lavabo-chau-rua-bon-rua`; **0 target detector được release hỗ trợ** |
| Dữ liệu mới tải | 240 ảnh Open Images; không tải lại AIR/OUTLET |
| Sau screening | 151 positive + 59 negative; 30 ảnh bị loại; không có pixel duplicate trong subset |
| Dataset dùng chính | 206 ảnh: 151 positive + 15 main negatives + 40 reserved OOD; 4 negative hợp lệ chưa dùng |
| Main Train / Validation / Test | **115 / 25 / 26** ảnh, ngoài ra OOD riêng 40 ảnh |
| Positive theo split | 104 / 23 / 24 |
| Negative theo split | 11 / 2 / 2; OOD 40 |
| Instances theo split | 123 / 25 / 24; tổng 172 |
| Leakage audit | PASS cho SHA, decoded pixels, creator lineage và dHash grouping; 199 groups/206 ảnh |
| Training | 9 epochs thực tế / tối đa 30, dừng sớm patience 8; best validation fitness ở epoch 1 |
| Thời gian training | 280,927 giây theo cumulative epoch time trong results.csv, chưa cộng startup/final validation |
| Independent test | Đã đo trên 26 ảnh test; additional negatives/OOD tổng 42 ảnh |
| Artifact | `.detector-data/experiments/sink-main-v1/weights/best.pt` và `last.pt` |
| Model version | `fixgo-sink-main-v1-experimental`, registry EXPERIMENTAL |
| Activation | DISABLED; CLIP tiếp tục phục vụ |
| Automated checks phiên recovery | 37/37 Python tests PASS; notebook code cells parse PASS; actual failed manifest rejected PASS |
| Kiểm tra live | Health DISABLED/CLIP online; AI multipart upload HTTP 200; không có passing-candidate E2E |

Bảng đầy đủ với target IDs, keywords, URL, version, license, annotation type, download availability và giới hạn số ảnh nằm tại [coverage-matrix.json](coverage-matrix.json) và [COVERAGE-MATRIX.md](COVERAGE-MATRIX.md). Project image totals không được coi là số ảnh độc lập theo class. Số `uniqueImages` để null khi chưa download/review. READY_FOR_REVIEW không đồng nghĩa READY_FOR_TRAINING.

## Discovery: nguyên nhân và cách sửa

CLI/SDK local Roboflow 1.7.5 được kiểm tra cùng [source CLI chính thức](https://github.com/roboflow/roboflow-python/blob/main/roboflow/cli/handlers/universe.py). CLI help mô tả `type=dataset/model`, nhưng pass nguyên giá trị vào search API. Probe có giới hạn, cùng key/cùng query: không filter trả HTTP 200/1 result; `dataset` trả HTTP 200/0; `object-detection` trả HTTP 200/1. Bằng chứng: [authenticated probes](evidence/search-probes-authenticated.json). Script đã đổi filter sang `object-detection`.

50 kết quả rỗng cũ vì vậy **không đủ cơ sở kết luận không có dataset**. Không khẳng định mọi query cũ chắc chắn có nguồn tốt. Với 28 CLI failures cũ, logger đã bỏ chi tiết HTTP nên không thể hồi tố tách chính xác auth/permission/timeout; đây là thiếu bằng chứng, không tự gán nguyên nhân.

Cơ chế mới tách AUTHENTICATION_FAILURE (401), PERMISSION_FAILURE (403), RATE_LIMIT (429), HTTP_ERROR, TIMEOUT, NETWORK_ERROR, RESPONSE_SCHEMA_ERROR và EMPTY_CONFIRMED. Probe không auth nhận 401. Trong lần chạy mới có 429 ở query thứ 48: dừng ngay, giữ cache và resume sau khi làm việc khác, không spam retry. Sau resume, cả 76 canonical queries có HTTP 200/results. Có thêm 15 synonym queries cho các class thiếu; metadata source đa class được SDK xác minh versions 1–4. Nguồn này có 16 nhãn nhưng chưa download/approve hàng loạt.

Search còn trả kết quả gần từ khóa nhưng sai nghĩa: lightning thay lightning rod, gas regulator thay voltage stabilizer, hair dryer thay clothes dryer, contents/parts thay whole appliance. Các kết quả này được giữ trong evidence và loại khỏi semantic coverage. Public web tìm được thêm dự án nhưng search snippets/related tags chưa đủ xác minh annotation, license và export; không chuyển thành approved. Không dùng endpoint tự đoán hay bypass quyền truy cập.

## Dữ liệu cũ và 22 ảnh review

11.458 ảnh AIR/OUTLET cũ được tái sử dụng tại chỗ, không download lại và không sửa raw labels. Các báo cáo cũ về 11.430 ảnh pixel-unique structurally valid vẫn là **candidate**, không phải bằng chứng ảnh gốc độc lập: source công bố các augmented variants, grouping còn heuristic.

Đã đọc cả 22 ảnh và nhãn gốc. **7 AIR** có máy lạnh nhưng label rỗng: cách ly, không negative, không đoán bbox. **15 OUTLET** thực tế chứa YOLO polygons (nhiều cặp tọa độ), không phải YOLO detection five-field boxes. Đã xác minh polygon hữu hạn, nằm trong [0,1], có diện tích; tạo envelope bbox chính xác về hình học thành proposal riêng. Không sửa source và chưa đưa vào main vì completeness/lineage toàn nguồn chưa approved. Một số ảnh chứa nhiều outlet: việc chuyển một polygon không chứng minh mọi instance đã được gán nhãn.

[Contact sheet cuối](evidence/legacy-review-final.jpg) thể hiện ID, source, nhãn rỗng hoặc class, envelope của original polygon, nguyên nhân và quyết định. [Quyết định từng ảnh](legacy-review-final.json) giữ nguyên toàn văn original labels và proposed boxes. Các sheet/JSON nháp trước được giữ để kiểm toán; bản `final` có ưu tiên.

Quality gate đã sửa để ảnh bị loại/cách ly không chặn accepted subset độc lập. Không bỏ gate source/mapping/completeness cho ảnh thực sự được export. Test xác nhận accepted subset đủ mẫu/negative có thể chạy dù review queue chứa ảnh excluded.

## Nguồn mới, completeness và chia tập

Dùng [Open Images official downloads](https://storage.googleapis.com/openimages/web/download_v7.html), [annotation protocol](https://storage.googleapis.com/openimages/web/factsfigures_v7.html) và downloader upstream công khai. Download ảnh qua boto3 unsigned vào bucket/key layout được official downloader sử dụng. Không gọi inference trả phí.

Sink MID `/m/0130jx` được đối chiếu class CSV. Validation/test publisher dùng human boxes và exhaustive annotation cho positive class; negative lấy từ human verification Confidence=0, không suy từ thiếu bbox. Chỉ chọn metadata có image license CC BY 2.0 và creator profile; annotation CC BY 4.0. Per-image author/license/landingURL trong manifest; checksum toàn CSV và attribution được giữ. Thông tin license từ publisher không bảo đảm tuyệt đối quyền nguồn gốc từng ảnh.

Chỉ train Sink nên các class khác không được biến thành target âm tính một cách vô thức. Loại toàn ảnh có target boxes group/depiction/inside hoặc geometry/source không phù hợp. Từ metadata chọn được 163 positive + 77 negative candidates, tải đủ 240 ảnh khoảng 55 MB. Agent xem 6 positive sheets và 3 negative sheets trước split: loại 12 positive có crop/extent/class/depiction mơ hồ và 18 negative chứa Sink hoặc không chắc absence. Publisher human negatives vẫn có lỗi; không approve mù theo metadata. Đây là screening thumbnail có giới hạn, không phải reannotation chuyên gia ở full resolution.

Giữ cùng creator profile trong một lineage; union SHA, pixel và dHash Hamming <=4 trước split. Chọn 40 negative-only groups làm OOD, không chia nhóm sang main; main dùng 15 negative (~9,9% positive). Deterministic split seed 42 cho main đạt 69,3%/15,1%/15,7%. [Quality/counts](sink-quality.json), [manifest](sink-dataset-manifest.json), [ontology subset](sink-ontology.json). Export `data.yaml`, labels, attribution, checksum pins tại `.detector-data/recovery/sink-yolo-v1/`.

Mục tiêu 500 positive/class chưa đạt: 151 ảnh đủ chạy trial với gate mẫu tối thiểu hiện có, không đủ kết luận sẵn sàng release. Không hạ gate release. Creator grouping/dHash không chứng minh độc lập tuyệt đối về scene/video hoặc so với pretraining COCO/CLIP. Các ảnh test mới độc lập với project train/val theo các trường đã audit, không tuyên bố chưa từng có trong pretraining.

## Training và kết quả độc lập

Pretrained YOLOv8n chính thức đã xác minh SHA `f59b3d833e2ff32e194b5bb8e08d211dc7c5bdf144b90d2c8412c47ccfc83b36`. CUDA/XPU không khả dụng, không có phiên cloud free đã đăng nhập. Dataset nhỏ nên main run CPU có kiểm soát, không chờ cloud; CPU 2 threads, workers 0, cache false, batch 2, 640 px. Augmentation chỉ train. Config fixed seed/early stop/checkpoints; không tuning bằng test.

Train hoàn tất 9 epochs, best chọn bằng validation. Có lỗi bookkeeping do Ultralytics resolve relative project dưới `runs/detect`: sau training, checkpoints/figures được chuyển nguyên vẹn vào experiment cô lập và bổ sung provenance từ results.csv/checksums. Runner đã sửa dùng absolute project để tránh tái diễn. Đây không phải chạy training giả hay resume lại smoke. [Training record](sink-training-result.json), [loss/chart](evidence/training-results.png), [CSV](evidence/training-results.csv).

Confidence **0,15** được chọn tối đa F1 trên validation grid trước test, pin best SHA và policy. Test chỉ dùng sau khi chốt model/threshold. P/R/F1 bên dưới là fixed operating point, IoU 0,5, greedy class-aware matching. mAP tính bằng Ultralytics ở confidence floor 0,001 để giữ PR curve; P/R ở max-F1 của Ultralytics được giữ riêng trong raw metrics, không tráo với operating metrics.

| Metric | Đo được | Tiêu chí đề xuất, chưa user approve |
|---|---:|---:|
| Precision | 22,22% (2 TP / 9 predictions) | >=85% |
| Recall | 8,33% (2 TP / 24 instances) | >=80% |
| F1 | 12,12% | Theo P/R |
| mAP50 | 12,29% | >=85% |
| mAP50–95 | 6,71% | >=60% |
| False-positive image rate, negative/OOD | 23,81% (10/42) | <=5%, ít nhất 20 ảnh |
| Sink absence rejection | 76,19% | Theo FPR |
| CPU model inference | 46,76 ms/image | Đo local, không phải phone/network latency |
| Negative predict wall mean | 44,96 ms/image | Cùng model/threshold |

**Không đạt tất cả metric gates chính**, độc lập với việc acceptance criteria còn chưa approve. Không cần xin user chấp thuận để đưa model lỗi vào app. Dataset/test nhỏ nên không khái quát cho toàn bộ 76 class.

[Evaluation JSON](sink-test-v1/evaluation-report.json), [PR curve](sink-test-v1/BoxPR_curve.png), [confusion matrix](sink-test-v1/confusion_matrix.png), [test predictions](sink-test-v1/test-predictions.json), [OOD errors](evidence/ood-false-positives.jpg). OOD union gồm 2 test negatives và 40 reserved OOD: 0/2 và 10/40 ảnh false positive. Post-test rerender lỗi giữ nguyên model/threshold, không tuning. Test này đã được tiết lộ: nếu cải tiến dựa vào lỗi này, lần release sau phải lấy holdout mới.

Scale audit: train có 18/123 boxes dưới 1% diện tích ảnh, test 5/24; low recall không chỉ được giải thích bằng tiny objects. Ít ảnh, domain/annotation ambiguity và head adaptation là giả thuyết cần thí nghiệm validation, chưa chứng minh nguyên nhân bằng ablation. Không kết luận thêm epochs hay GPU tự động sửa chất lượng.

## Baseline CLIP

CLIP ViT-B/32 cache local, 66 active visual targets từ snapshot, cùng prompts và gates hiện hành (.20 cosine, .01 margin, negative-prompt rejection), không sửa serving code hay gọi DB để train. [Baseline JSON](clip-baseline.json).

Trên 24 ảnh có Sink: target-presence top-1 **4,17%**, top-3 **45,83%**; nhận diện một target bất kỳ **66,67%**. Mean encode/rank wall latency **323,29 ms/image**, chạy 1 thread đồng thời main training nên chỉ là local observed latency, không phải benchmark cùng tài nguyên với YOLO. Sink absence rejection trên 42 negatives **100%**; không phải global unknown rejection vì các ảnh này có thể chứa target khác trong catalog.

YOLO một class trả Sink trên 9/24 ảnh positive (37,5% image presence), top-1/top-3 trùng nhau vì chỉ có một class; localization đúng chỉ 2/24 instances. Không coi đây là thắng thua công bằng so với ranking 66 targets. Ảnh full scene có faucet, toilet hoặc kitchen là những target hợp lệ khác; các chỉ số CLIP đo retrieval presence của Sink, không phải exclusive target accuracy hay độ chính xác toàn Customer App. Không so sánh cosine và detection confidence.

## Registry, app và bảo toàn hệ thống

Best SHA **`a5e519348e0a6c4b867e94da72743fc03a2b9feb2403ec4dee61dbb758bdb96f`**. Task detect, names `['sink']`; ontology `162a5b3a8d08024682d5e351e23c93ac8df61e7e0f1e12ccf60369f68b7fbc7d`; dataset `3cc17b298f43ab9e272b771e3a01853f9b0223fab98e0d1a4de5ce57e6b58789`.

Registry `.detector-data/models/fixgo-sink-main-v1-experimental/` có best.pt, manifest, independent-evaluation.json. `supportedTargets=[]`; 1 configured target không được công bố supported. Actual loader từ chối EXPERIMENTAL ngay cả development. Không promote, không đổi feature flag, không ghi đè deployed weights.

Health thật: detector DISABLED, CLIP online. Upload Sink qua `/ai/v2/diagnose` trả HTTP 200 bằng CLIP, yêu cầu confirm; gợi ý faucet trên scene có Sink, không coi đó là pass nghiệm thu Sink. Không chạy passing-candidate multi-instance/mobile E2E vì không có candidate đạt. Những phần adapter/UI có sẵn được giữ; fallback/manual target/service vẫn cần được khách xác nhận, không tự chọn dịch vụ/giá/nguyên nhân hỏng.

Snapshot Prisma READ ONLY sau recovery vẫn 6 categories/70 active targets/693 active services, checksum trùng trước. Model weights runtime kiểm tra hash đều unchanged. Không commit/push/merge, không migration/DB write, không chỉnh Worker FaceID/payment/order lifecycle. Existing dirty changes được giữ. Ổ đĩa còn khoảng 15 GiB, reserve tối thiểu 6 GiB; không cloud trả phí.

## Các bước tiếp theo và thao tác user

Chưa có model mới đủ điều kiện nghiệm thu, nên **không có thao tác bắt buộc nào từ user để bật model này**. Không cần gửi lại key, tự viết training code hay tìm hàng nghìn ảnh. Chấp thuận tiêu chí cũng không làm candidate này đạt.

Nguồn mở rộng ưu tiên: Open Images Sink train partition và nguồn plumbing độc lập đã verify license, tăng ảnh thật/đủ extent/multi-instance lên gần 500; vẫn group theo creator/source và giữ holdout mới. Household-appliances SDK metadata là nguồn tiếp cho air purifier/juicer/blender/microwave/iron/water purifier nhưng số label counts không phải số ảnh gốc. OUTLET cũ cần completeness của các outlet nhỏ/partial trước khi approve; không tải thêm hàng nghìn augmented outlet. 16 ambiguous classes cần quyết định subtype/object extent; 4 annotation-incomplete cần whole-object labels mới.

14 class chưa có nguồn khớp trong survey có giới hạn: dehumidifier, electrical_wire, emergency_light, float_valve, hedge, inverter, irrigation_sprinkler, lightning_rod, range_hood, septic_tank, tumble_dryer, ups, vegetable_garden, voltage_stabilizer. Không khẳng định dataset không tồn tại. Bảng 76 class ghi thêm blockers và toàn bộ hits để tìm tiếp.

Đã chuẩn bị bundle `.detector-data/recovery/sink-reviewed-colab-v1.zip` (54.254.886 bytes, SHA trong [colab-bundle.json](colab-bundle.json)) và notebook `ai-service/training/detection/sink_recovery_colab.ipynb`. NOT RUN in cloud; chỉ tái lập frozen trial, đánh giá lại test cũ được gắn **reused benchmark, independentTest=false, acceptancePassed=false**. Notebook có install, checksum, rebase manifest/parent version, train/validation, checkpoints/resume, metrics, mapping và export artifacts. Không cần Roboflow key cho bundle đã tải. Nếu chọn tái lập free GPU: mở notebook Colab, chọn free GPU nếu có, Run all, upload đúng bundle khi được hỏi; không cần tự viết code. Cloud template tổng quát vẫn dành cho nguồn mới/holdout mới. Việc tái lập không phải dependency cho app đang chạy.

Mở Customer App để kiểm tra workflow CLIP hiện tại, dùng terminal riêng và không chạy chồng nếu service đã có listener:

```bash
cd /home/vanvi/Work/do-an-fix-go-tho-tot
OBJECT_DETECTOR_ENABLED=false node scripts/start-usb-ai.cjs
```

```bash
cd /home/vanvi/Work/do-an-fix-go-tho-tot/server
npm run dev
```

```bash
cd /home/vanvi/Work/do-an-fix-go-tho-tot
bash build-run/run-customer-app.sh
```

```bash
curl -fsS http://127.0.0.1:8000/health
```

Đây là kiểm thử **CLIP hiện tại**, chưa phải YOLO mới. Không cung cấp lệnh bật failed EXPERIMENTAL model. Phiên này không build/chạy điện thoại thật; user manual acceptance tiếp tục dành cho candidate đạt sau này.
