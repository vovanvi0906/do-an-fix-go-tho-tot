<!-- CODEX_V2_RESEARCH_RECOVERY_2026_12_06 -->
## Efficient V2 recovery milestone — 06/12/2026

Current **35 COMPLETED /15 IN_PROGRESS /5 BLOCKED**; overall IN_PROGRESS. [Quality audit](recovery/codex-evidence/v2-efficient-quality-audit.json) and [accepted manifest/counts](recovery/codex-evidence/v2-efficient-acceptance-summary.json) supersede the previous raw-preview acceptance counts. RESEARCH_ONLY, no commercial authorization and unchanged model gates.

33 APPROVED (30 positive +3 negative), 1721 REVIEW_REQUIRED, 130 EXCLUDED, 38 QUARANTINED, 24 RESERVED_HOLDOUT, 0 RAW_CANDIDATE. Native full-frame review46 images,26 new approvals,36 manually replaced/refined positive boxes. Accepted positive class counts AC13,outlet13,faucet5,sink5,fridge3,toilet2,microwave1,fan1,blender0,washer0. These are per-class image counts, not disjoint totals. The Wii LAN adapter source false `power_outlet` is corrected to a verified hard negative. Approved subset is **NOT TRAINABLE** at current coverage.

Prior121 cases:4 repaired/approved,114 excluded,3 reserved V4 still awaiting independent ground-truth review. All25 protected-v3 connections quarantined. Ten conflict groups/140 rows resolved by assigning whole components to train in derived V2,41 changes;0 eligible cross-split conflicts. Old datasets, splits and weights untouched. Final export leakage gate still pending complete accepted-pool coverage/split.

136 OI image-rights records restored from exact cached official metadata joins;13 legacy LVIS rights still pending. Versioned rights snapshot is pinned to review `e7be21356a0399319890e5294f0becfc7937c772b31e7319cb1b337b590922a6`. No new image downloads. Nine Roboflow public metadata candidates reassessed; key absent in process/checked env files and no upstream photo-rights clearance, so no authenticated export or bulk download. Source pilot now requires original-image grant/lineage before30–50 samples and measured app-domain acceptance; stop low-yield street cohorts. Review yields from selected large targets are not representative source acceptance rates.

Existing pretrained YOLOv8n annotation pilot actually ran8 training-review images with17 proposals, all overlays reviewed;4 manually repaired/approved,4 excluded,0 automatic approvals. Concrete errors include coffee maker→microwave, bathtub→sink and bucket→toilet; missing faucets/outlets remain manual. Six classes not covered. No human-time saving claimed. Grounding DINO/YOLO-World license/runtime feasibility assessed without install/benchmark or production integration. No inference on V3/V4.

Next: full-frame review1721 cached candidates prioritizing domestic AC/outlets/faucet/sink/fridge; complete rights and independent V4 quality/coverage. No ZIP/notebook/GPU until data readiness passes. Failed detector remains disabled; CLIP/customer-confirmation flow, database, FaceID/payment/orders unchanged. Detailed next commands and limitations in [current handover](recovery/HANDOVER-TO-CODEX.md).

Verified: **105 detector/data tests +14 AI tests PASS**; code syntax/size PASS;8 immutable pins match; `git diff --check` PASS. No local dataset write descriptors at audit; 11.47 GiB free. [Verification](recovery/codex-evidence/v2-efficient-execution-verification.json).

<!-- END_CODEX_V2_RESEARCH_RECOVERY_2026_12_06 -->

<!-- GEMINI_CONTINUATION_2026_12_06 -->
## Post-GPU Autonomous Continuation Evidence — 06/12/2026

Authoritative status: **38 COMPLETED / 12 IN_PROGRESS / 5 BLOCKED** (`FT-015` explicitly reverted to `IN_PROGRESS`; `FT-034` and `FT-052..FT-054` -> `COMPLETED`; zero duplicate training; all 6 immutable SHA-256 pins verified bit-for-bit intact; `OBJECT_DETECTOR_ENABLED=false`).

1. **Task 1 — GPU Artifact Intake & Verification (`gpu_receive`, `gpu_import`)**: Discovered & verified `/home/vanvi/Downloads/fixgo-mc10-gpu-export-20261205T210636013420Z.zip` (`archiveSha256: e6c2639b90b887811f210d38637002d381354720358adaee2a5cbeff17cc64c7`, `VERIFIED_EXPERIMENTAL_IMPORT`), `45/45` epochs on Tesla T4 (`0.5761 h`, `torch 2.14.1+cu130`, `ultralytics 8.4.188`), `task: detect`, 10 FixGo classes matching `multiclass-class-mapping.json`, `best.pt` SHA `b85ebbd82a0cc855f067fd5ca598cf5daa9025fa145d5f280b8acf99c7d6864e`.
2. **Task 2 — Validation Model Quality Analysis (`codex-evidence/gpu-val-quality-analysis.json`)**: Compared Stage 1 (`mAP50=0.6330`, `mAP50-95=0.4018`, `thr=0.30`), Stage 2 (`0.6699`, `0.4452`, `thr=0.30`), and GPU 45ep `best.pt`/`last.pt` (`0.6712`, `0.4705`, `microP=0.7282`, `microR=0.6220`, `macroF1=0.6865`, `thr=0.35`, `valNegFPI=10`) on the untouched `581`-img validation split (`selection-lock-post-holdout.json`). Empirically isolated why improvement stalled after epoch 15: widening train-vs-val loss gap (`train/box_loss 1.036->0.573` vs `val/box_loss 1.185->1.082`; `val/cls_loss 1.573->1.361`), severe small-object recall deficit (`143/349` small vs `287/355` large overall; `power_outlet:small=15/90` `16.7%`, `sink:small=19/47` `40.4%`, `faucet:small=80/147` `54.4%`), source domain mismatch (`power_outlet:coco=15/92` `16.3%` vs `openimages=14/18` `77.8%`), localization IoU<0.5 (`sink=27`), and V1 class shortage (`air_conditioner=175` train imgs).
3. **Task 3 — Fresh Holdout `v3` Curated, Visually Screened & LOCKED (`.detector-data/fresh-independent-v3-locked.json`, `codex-evidence/fresh-curated-holdout-v3.json`)**: Reconciled candidate audit path (`779` raw fresh pool in `rights-adjudication-v2.json` / `739` v2 deduplicated -> `127` overlap/alias quarantined -> `504` screened -> `238` curated v2 [`59` hand-boxed + `68` negs] -> expanded with visually verified OI `v4/v5/v6`, LVIS `v3/v4` & Openverse `v2..v10` including `+164` hand-boxed V3 images) -> **`529` images (`status: LOCKED`, `lockedAt: 2026-12-06T00:14:19.122500+00:00`, `version: 911efbebc72b4c1de4fb34558c992213092d87ac316f24118366019f676bd745`, `crossCohortLeakageCount=0`, `modelInferencePerformed=false`)**: `air_conditioner: 50`, `blender: 52`, `ceiling_fan: 57`, `faucet: 87`, `microwave: 62`, `power_outlet: 66`, `refrigerator: 66`, `sink: 78`, `toilet: 52`, `washing_machine: 51`, `verifiedNegativeImages: 68`.
4. **Task 4 — Dataset V2 Non-Mutating Recovery & Hard-Neg Visual Purification (`codex-evidence/v2-dataset-recovery-summary.json`)**: Resolved `108/135` Flickr oEmbed (`stopReason=null`), added `+136` OI train + `13` LVIS + **`63` clean hard negatives** (excluding `21` unboxed FixGo/bad OI train tiles identified visually in `v2-hard-neg` sheets via `BAD_V2_HARD_NEG_IDS`), `freshHoldoutOverlap=0`, `crossSplitOverlapCount=0` -> `v2CombinedCommercial=1,536` imgs (`1,051 train / 258 val / 227 test`, `AC: 16`, `blender: 180`, `fan: 468`, `faucet: 103`, `microwave: 98`, `outlet: 153`, `fridge: 90`, `sink: 100`, `toilet: 81`, `washer: 360`, `negatives: 85`), keeping `exportAndTrainingReady=false` and `multiclass-v1` unchanged (`FT-015` reverted to `IN_PROGRESS`).
5. **Task 5 & Task 6 — Single-Shot Locked Evaluation, Registry & Verification (`.detector-data/gpu-final/gpu-mc10-stage2-v1-eval/evaluation/evaluation-report.json`, `codex-evidence/gpu-mc10-release-assessment.json`)**: Evaluated GPU 45ep `best.pt` ONCE under sealed disclosure ledger against all `529` fresh-v3 images (`461` pos + `68` OOD): **`P=0.6806`, `R=0.5609`, `mAP50=0.5897`, `mAP50-95=0.3547`, `OOD FPR=0.2206` (`77.94%` rejection), `meanLatencyMs=45.33 ms`**. All release gates remain enforced (`acceptancePassed=false`, `metricTargetsPassed=false`); registered `fixgo-verified-selection-b85ebbd82a0c` as **`EXPERIMENTAL`**, **`activated=false`**, **`OBJECT_DETECTOR_ENABLED=false`**. `85/85` detection/data/intake/lock/v2 tests & `14/14` AI runtime tests PASS (`continuation-regression.txt`, `continuation-ai-regression.txt`).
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

# MASTER IMPLEMENTATION REPORT — CURRENT RECOVERY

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

Bảng đầy đủ với target IDs, keywords, URL, version, license, annotation type, download availability và giới hạn số ảnh nằm tại [coverage-matrix.json](recovery/coverage-matrix.json) và [COVERAGE-MATRIX.md](recovery/COVERAGE-MATRIX.md). Project image totals không được coi là số ảnh độc lập theo class. Số `uniqueImages` để null khi chưa download/review. READY_FOR_REVIEW không đồng nghĩa READY_FOR_TRAINING.

## Discovery: nguyên nhân và cách sửa

CLI/SDK local Roboflow 1.7.5 được kiểm tra cùng [source CLI chính thức](https://github.com/roboflow/roboflow-python/blob/main/roboflow/cli/handlers/universe.py). CLI help mô tả `type=dataset/model`, nhưng pass nguyên giá trị vào search API. Probe có giới hạn, cùng key/cùng query: không filter trả HTTP 200/1 result; `dataset` trả HTTP 200/0; `object-detection` trả HTTP 200/1. Bằng chứng: [authenticated probes](recovery/evidence/search-probes-authenticated.json). Script đã đổi filter sang `object-detection`.

50 kết quả rỗng cũ vì vậy **không đủ cơ sở kết luận không có dataset**. Không khẳng định mọi query cũ chắc chắn có nguồn tốt. Với 28 CLI failures cũ, logger đã bỏ chi tiết HTTP nên không thể hồi tố tách chính xác auth/permission/timeout; đây là thiếu bằng chứng, không tự gán nguyên nhân.

Cơ chế mới tách AUTHENTICATION_FAILURE (401), PERMISSION_FAILURE (403), RATE_LIMIT (429), HTTP_ERROR, TIMEOUT, NETWORK_ERROR, RESPONSE_SCHEMA_ERROR và EMPTY_CONFIRMED. Probe không auth nhận 401. Trong lần chạy mới có 429 ở query thứ 48: dừng ngay, giữ cache và resume sau khi làm việc khác, không spam retry. Sau resume, cả 76 canonical queries có HTTP 200/results. Có thêm 15 synonym queries cho các class thiếu; metadata source đa class được SDK xác minh versions 1–4. Nguồn này có 16 nhãn nhưng chưa download/approve hàng loạt.

Search còn trả kết quả gần từ khóa nhưng sai nghĩa: lightning thay lightning rod, gas regulator thay voltage stabilizer, hair dryer thay clothes dryer, contents/parts thay whole appliance. Các kết quả này được giữ trong evidence và loại khỏi semantic coverage. Public web tìm được thêm dự án nhưng search snippets/related tags chưa đủ xác minh annotation, license và export; không chuyển thành approved. Không dùng endpoint tự đoán hay bypass quyền truy cập.

## Dữ liệu cũ và 22 ảnh review

11.458 ảnh AIR/OUTLET cũ được tái sử dụng tại chỗ, không download lại và không sửa raw labels. Các báo cáo cũ về 11.430 ảnh pixel-unique structurally valid vẫn là **candidate**, không phải bằng chứng ảnh gốc độc lập: source công bố các augmented variants, grouping còn heuristic.

Đã đọc cả 22 ảnh và nhãn gốc. **7 AIR** có máy lạnh nhưng label rỗng: cách ly, không negative, không đoán bbox. **15 OUTLET** thực tế chứa YOLO polygons (nhiều cặp tọa độ), không phải YOLO detection five-field boxes. Đã xác minh polygon hữu hạn, nằm trong [0,1], có diện tích; tạo envelope bbox chính xác về hình học thành proposal riêng. Không sửa source và chưa đưa vào main vì completeness/lineage toàn nguồn chưa approved. Một số ảnh chứa nhiều outlet: việc chuyển một polygon không chứng minh mọi instance đã được gán nhãn.

[Contact sheet cuối](recovery/evidence/legacy-review-final.jpg) thể hiện ID, source, nhãn rỗng hoặc class, envelope của original polygon, nguyên nhân và quyết định. [Quyết định từng ảnh](recovery/legacy-review-final.json) giữ nguyên toàn văn original labels và proposed boxes. Các sheet/JSON nháp trước được giữ để kiểm toán; bản `final` có ưu tiên.

Quality gate đã sửa để ảnh bị loại/cách ly không chặn accepted subset độc lập. Không bỏ gate source/mapping/completeness cho ảnh thực sự được export. Test xác nhận accepted subset đủ mẫu/negative có thể chạy dù review queue chứa ảnh excluded.

## Nguồn mới, completeness và chia tập

Dùng [Open Images official downloads](https://storage.googleapis.com/openimages/web/download_v7.html), [annotation protocol](https://storage.googleapis.com/openimages/web/factsfigures_v7.html) và downloader upstream công khai. Download ảnh qua boto3 unsigned vào bucket/key layout được official downloader sử dụng. Không gọi inference trả phí.

Sink MID `/m/0130jx` được đối chiếu class CSV. Validation/test publisher dùng human boxes và exhaustive annotation cho positive class; negative lấy từ human verification Confidence=0, không suy từ thiếu bbox. Chỉ chọn metadata có image license CC BY 2.0 và creator profile; annotation CC BY 4.0. Per-image author/license/landingURL trong manifest; checksum toàn CSV và attribution được giữ. Thông tin license từ publisher không bảo đảm tuyệt đối quyền nguồn gốc từng ảnh.

Chỉ train Sink nên các class khác không được biến thành target âm tính một cách vô thức. Loại toàn ảnh có target boxes group/depiction/inside hoặc geometry/source không phù hợp. Từ metadata chọn được 163 positive + 77 negative candidates, tải đủ 240 ảnh khoảng 55 MB. Agent xem 6 positive sheets và 3 negative sheets trước split: loại 12 positive có crop/extent/class/depiction mơ hồ và 18 negative chứa Sink hoặc không chắc absence. Publisher human negatives vẫn có lỗi; không approve mù theo metadata. Đây là screening thumbnail có giới hạn, không phải reannotation chuyên gia ở full resolution.

Giữ cùng creator profile trong một lineage; union SHA, pixel và dHash Hamming <=4 trước split. Chọn 40 negative-only groups làm OOD, không chia nhóm sang main; main dùng 15 negative (~9,9% positive). Deterministic split seed 42 cho main đạt 69,3%/15,1%/15,7%. [Quality/counts](recovery/sink-quality.json), [manifest](recovery/sink-dataset-manifest.json), [ontology subset](recovery/sink-ontology.json). Export `data.yaml`, labels, attribution, checksum pins tại `.detector-data/recovery/sink-yolo-v1/`.

Mục tiêu 500 positive/class chưa đạt: 151 ảnh đủ chạy trial với gate mẫu tối thiểu hiện có, không đủ kết luận sẵn sàng release. Không hạ gate release. Creator grouping/dHash không chứng minh độc lập tuyệt đối về scene/video hoặc so với pretraining COCO/CLIP. Các ảnh test mới độc lập với project train/val theo các trường đã audit, không tuyên bố chưa từng có trong pretraining.

## Training và kết quả độc lập

Pretrained YOLOv8n chính thức đã xác minh SHA `f59b3d833e2ff32e194b5bb8e08d211dc7c5bdf144b90d2c8412c47ccfc83b36`. CUDA/XPU không khả dụng, không có phiên cloud free đã đăng nhập. Dataset nhỏ nên main run CPU có kiểm soát, không chờ cloud; CPU 2 threads, workers 0, cache false, batch 2, 640 px. Augmentation chỉ train. Config fixed seed/early stop/checkpoints; không tuning bằng test.

Train hoàn tất 9 epochs, best chọn bằng validation. Có lỗi bookkeeping do Ultralytics resolve relative project dưới `runs/detect`: sau training, checkpoints/figures được chuyển nguyên vẹn vào experiment cô lập và bổ sung provenance từ results.csv/checksums. Runner đã sửa dùng absolute project để tránh tái diễn. Đây không phải chạy training giả hay resume lại smoke. [Training record](recovery/sink-training-result.json), [loss/chart](recovery/evidence/training-results.png), [CSV](recovery/evidence/training-results.csv).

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

[Evaluation JSON](recovery/sink-test-v1/evaluation-report.json), [PR curve](recovery/sink-test-v1/BoxPR_curve.png), [confusion matrix](recovery/sink-test-v1/confusion_matrix.png), [test predictions](recovery/sink-test-v1/test-predictions.json), [OOD errors](recovery/evidence/ood-false-positives.jpg). OOD union gồm 2 test negatives và 40 reserved OOD: 0/2 và 10/40 ảnh false positive. Post-test rerender lỗi giữ nguyên model/threshold, không tuning. Test này đã được tiết lộ: nếu cải tiến dựa vào lỗi này, lần release sau phải lấy holdout mới.

Scale audit: train có 18/123 boxes dưới 1% diện tích ảnh, test 5/24; low recall không chỉ được giải thích bằng tiny objects. Ít ảnh, domain/annotation ambiguity và head adaptation là giả thuyết cần thí nghiệm validation, chưa chứng minh nguyên nhân bằng ablation. Không kết luận thêm epochs hay GPU tự động sửa chất lượng.

## Baseline CLIP

CLIP ViT-B/32 cache local, 66 active visual targets từ snapshot, cùng prompts và gates hiện hành (.20 cosine, .01 margin, negative-prompt rejection), không sửa serving code hay gọi DB để train. [Baseline JSON](recovery/clip-baseline.json).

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

Đã chuẩn bị bundle `.detector-data/recovery/sink-reviewed-colab-v1.zip` (54.254.886 bytes, SHA trong [colab-bundle.json](recovery/colab-bundle.json)) và notebook `ai-service/training/detection/sink_recovery_colab.ipynb`. NOT RUN in cloud; chỉ tái lập frozen trial, đánh giá lại test cũ được gắn **reused benchmark, independentTest=false, acceptancePassed=false**. Notebook có install, checksum, rebase manifest/parent version, train/validation, checkpoints/resume, metrics, mapping và export artifacts. Không cần Roboflow key cho bundle đã tải. Nếu chọn tái lập free GPU: mở notebook Colab, chọn free GPU nếu có, Run all, upload đúng bundle khi được hỏi; không cần tự viết code. Cloud template tổng quát vẫn dành cho nguồn mới/holdout mới. Việc tái lập không phải dependency cho app đang chạy.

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


---

# Historical initial implementation snapshot (superseded by recovery above)

The following retained evidence describes the earlier smoke-only phase. Its pending statuses and null metrics are historical, not current.

# MASTER IMPLEMENTATION REPORT — FIXGO OBJECT DETECTION

Ngày05/12/2026 Asia/Ho_Chi_Minh. **OverallDoD:INCOMPLETE.** Nguồn dữ liệu thật đã tải và smoke training đã chạy, nhưng main training/independent evaluation/qualified candidate activation chưa hoàn thành. Nội dung dưới đây tổng hợp độc lập toàn bộ báo cáo0–17 và checklist38tasks; không chỉ là liên kết.



<!-- Source 00-executive-summary.md -->

# Tổng kết triển khai và trạng thái thật

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

Pipeline tổng thể **CHƯA đạt Definition of Done**. Đã triển khai và chạy các phần có thể xác minh; model hiện có chỉ là **smoke experiment**, không phải candidate để khách nghiệm thu.

## Kết quả thực thi

- DB đọc bằng Prisma transaction READ ONLY: **6 category, 70 target, 693 service**. Snapshot có checksum; không ghi DB/migration.
- Ontology hiện tại: **76 concept thị giác đề xuất**, liên hệ **59 target**; 11 target còn lại không có detector concept trong phiên bản này. Các concept được tách/gộp theo hình dạng, không mặc định 70 target=70 classes. 78 concept ban đầu đã được sửa còn76; lịch sử v1/v2 được giữ. Semantic mapping chưa được phê duyệt hàng loạt.
- SDK Roboflow1.7.5 trong môi trường riêng. Key chỉ ở process, không ghi báo cáo/code. Metadata4 nguồn đọc thành công qua SDK; Universe shell403 không ngăn API download hợp lệ. Search78 queries ban đầu:50 response rỗng,28lỗi; chưa có candidate mới đủ bằng chứng ngoài4 nguồn khảo sát.
- **Đã tải thật 2 nguồn**, AIRv1 và OUTLETv1: **11.458 ảnh +11.458 file label**, **11.451 SHA-256 ảnh khác nhau**. Sau loại cấu trúc lỗi và duplicate pixel còn11.430 ảnh dương tính structurally valid; không phải11.430 ảnh gốc độc lập.
- Cả2README công bố tạo3 versions/source image. Có22 ảnh trong review queue:7label rỗng nhưng có máy lạnh và15box không hợp lệ. Không coi ảnh thiếu nhãn là negative. Đã inspect2contact sheet và sheet riêng7label rỗng; chưa review thủ công toàn bộ dữ liệu.
- **Training thật1 epoch CPU** trên4 ảnh AIR được agent kiểm tra trực quan:2train/1val/1held-out chưa đánh giá. Wall time **5,884 giây**, YOLOv8n320,batch2,2CPUthreads. best.pt/last.pt có thật, task detect,class air_conditioner. Đây chỉ là kiểm tra hạ tầng; full train/independent evaluation chưa chạy.
- Official YOLOv8n downloaded từ release Ultralytics có checksum trùng byte với artifact local. Không ghi đè deployed weights/classifier.
- Đã có detector lifecycle adapter, manifest/hash/task/class checks, một worker/bounded inference, feature flag, rollback, backend UUID/category validation và UI box/multiple-instance selection. CLIP cosine và detection confidence tách biệt. Detector hiện **DISABLED**, CLIP/classifier vẫn online; model smoke EXPERIMENTAL bị loader từ chối.
- Test:31 new Python +15previous selected PASS; backend66PASS; Customer55PASS; backend build, Customer typecheck và web export PASS. Lint3 file backend mới PASS; lint phạm vi gồm resolver hiện có còn lỗi định dạng Prettier, không được báo PASS.

## Phạm vi chưa hoàn tất

Không có class đủ điều kiện main training/acceptance, không có detector target được công bố hỗ trợ. Negative/OOD đúng nhãn, source/device lineage, nguồn gốc từng ảnh và benchmark độc lập chưa đủ. Không kích hoạt smoke model để giả vờ đã bàn giao detector chất lượng. Full metrics Precision/Recall/F1/mAP/OOD/baseline là UNKNOWN, không lấy số validation một ảnh để thay thế. Người dùng vẫn có thể chạy app kiểm CLIP hiện tại; chưa thể nghiệm thu model mới đạt chuẩn.

Không commit/push/merge, không sửa Worker FaceID/payment/order lifecycle, không xóa artifact cũ. Source data/checkpoints ở .detector-data và bị Git ignore. Notebook cloud đã tạo, **NOT RUN**.


<!-- Source 01-detector-ontology.md -->

# Detection ontology và mapping

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

## Cách sinh và kiểm tra

`server/scripts/snapshot-detector-catalog.cjs` đọc catalog đang active bằng Prisma READ ONLY. `training/detection/ontology.py` sử dụng lexicon visual concepts/alias, không hardcode UUID hay danh sách70 target. Fixture target ID hoàn toàn khác vẫn map đúng. New target không khớp concept sẽ được báo CLIP_MANUAL, không tự đoán.

Class ID là chỉ số trong ontology version; dataset training subset có thứ tự riêng, registry remap bằng canonical name. Mỗi mapping có UUID/slug/category, alias, inclusion/exclusion, annotation guidelines, eligibility/readiness và mappingReviewed. V1 có78 class; v2 còn76 do loại carpet→thảm cỏ và gộp induction/infrared thành electric_cooktop. Class groups khó phân biệt vẫn cần review. Không gán label hư hỏng/nguyên nhân.

One-to-many ví dụ water_pump liên hệ target phần điện và nhóm bồn nước/máy bơm/phao; power_outlet liên hệ nhiều business contexts. Khách xác nhận target. Many-to-one ví dụ blender/juicer/food_mixer cùng target nhóm. Không tạo hai visual pump class chỉ vì hai category.

## Ontology hiện tại — PROPOSED

| ID | Canonical name | Tiếng Việt / aliases | Target UUID(s) | Eligibility / readiness |
|---|---|---|---|---|
| 0 | air_conditioner | Máy lạnh / Điều hòa | 3d946ff9-d116-4d07-9f38-c175669f74ed (may-lanh-dieu-hoa); 8e1a07e4-134d-4214-8841-ad2969a584fa (may-lam-mat-quat-dieu-hoa) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 1 | air_fryer | Nồi chiên không dầu | a289a9b0-6cb9-4d94-b3a3-3ff6dd55e1f7 (lo-nuong-noi-chien-khong-dau) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 2 | air_purifier | Máy lọc không khí | 31a46f93-b19d-46e0-89ec-de97705944e4 (may-loc-khong-khi-may-hut-am) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 3 | automatic_gate | Cổng tự động | 2fe406ed-6aae-4f00-b90f-b262e69645e5 (dien-cua-cuon-cong-tu-dong) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 4 | blender | Máy xay | 812864e5-2682-4d13-bbd4-5c22aba656cd (may-xay-may-ep-may-danh-trung) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 5 | ceiling_fan | Quạt trần | 492a7d40-96f6-4b1a-8146-34956f8a95f8 (quat-tran-quat-treo-tuong) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 6 | chandelier | Đèn chùm / Đèn trang trí | 667cd41a-d6ab-42fa-808c-08898ba947dc (den-trang-tri-den-chum) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 7 | circuit_breaker | Aptomat / CB / MCB / Thiết bị chống rò / Chống giật | 484e7b6f-469e-4b22-acd8-bae2b7ea60a1 (aptomat-cb-mcb); 9a3f2d63-e61b-4d6c-8ff0-15e179c15d02 (thiet-bi-chong-ro-chong-giat) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 8 | coffee_machine | Máy pha cà phê | f37e014f-c25d-4bcf-a5de-af804d32bd40 (may-pha-ca-phe-am-sieu-toc) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 9 | dehumidifier | Máy hút ẩm | 31a46f93-b19d-46e0-89ec-de97705944e4 (may-loc-khong-khi-may-hut-am) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 10 | dishwasher | Máy rửa chén / Máy rửa bát | 44c6d84b-0c8c-44f0-855b-36aff9d8222a (may-rua-chen-may-rua-bat) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 11 | display_refrigerator | Tủ mát | 5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea (tu-dong-tu-mat) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 12 | doorbell | Chuông cửa / Nút nhấn | b5e21dc2-ed41-4aaa-9f0f-8f5f5aaf025c (chuong-cua-nut-nhan) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 13 | electric_cooktop | Bếp từ / Bếp hồng ngoại | 79d5736c-c8e1-4514-a9ce-e01899beffa9 (bep-tu-bep-hong-ngoai) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 14 | electric_kettle | Ấm siêu tốc | f37e014f-c25d-4bcf-a5de-af804d32bd40 (may-pha-ca-phe-am-sieu-toc) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 15 | electric_meter | Công tơ điện / Thiết bị đo điện | 93797cd8-e539-456e-a38f-f76316e84107 (thiet-bi-do-dien-cong-to-dien) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 16 | electric_pressure_cooker | Nồi áp suất điện | 65f531cd-165d-4feb-b69f-922398fde6db (noi-com-dien-noi-ap-suat-dien) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 17 | electrical_panel | Tủ điện / Bảng điện | 470acb27-41b1-4d36-9ee3-84b9bbc857de (tu-dien-bang-dien) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 18 | electrical_wire | Dây điện / Cáp điện | 36d41107-3c4a-4a4e-9aa1-22cba07aed57 (day-dien-cap-dien) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 19 | emergency_light | Đèn sự cố | 8e1b308f-a8cd-4de8-9a30-6db52cfdb32c (den-su-co-den-thoat-hiem) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 20 | ev_charger | Bộ sạc xe điện | 34f7d2f7-e63f-4081-b968-2b8275cab527 (bo-sac-xe-dien-o-cam-sac) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 21 | evaporative_cooler | Máy làm mát / Quạt điều hòa | 8e1a07e4-134d-4214-8841-ad2969a584fa (may-lam-mat-quat-dieu-hoa) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 22 | exit_sign | Đèn thoát hiểm | 8e1b308f-a8cd-4de8-9a30-6db52cfdb32c (den-su-co-den-thoat-hiem) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 23 | faucet | Vòi nước | 520cae18-9d24-4109-850f-1752f26f05ee (voi-nuoc-voi-sen) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 24 | float_valve | Phao nước | 47c02e77-5604-49ae-8ca7-a38f619acd0d (bon-nuoc-may-bom-phao-nuoc) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 25 | floor_drain | Phễu thoát sàn | 3a9061ae-55b0-4130-b48c-7b6f1c281247 (pheu-thoat-san-khu-vuc-phong-tam) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 26 | flower_bed | Bồn hoa | 059da690-c6be-46a8-83d5-d96e250cbe4f (hang-rao-cay-bon-hoa-vuon-rau) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 27 | food_mixer | Máy đánh trứng | 812864e5-2682-4d13-bbd4-5c22aba656cd (may-xay-may-ep-may-danh-trung) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 28 | freezer | Tủ đông | 2fe406ed-6aae-4f00-b90f-b262e69645e5 (dien-cua-cuon-cong-tu-dong); 56725529-2a0c-4bdf-a437-4f18d98b5939 (cam-bien-thiet-bi-tu-dong); 5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea (tu-dong-tu-mat) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 29 | gas_stove | Bếp gas | 863b2a1d-05f2-4792-beaa-4073e6197141 (bep-gas-bep-gas-am) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 30 | hedge | Hàng rào cây | 059da690-c6be-46a8-83d5-d96e250cbe4f (hang-rao-cay-bon-hoa-vuon-rau) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 31 | inverter | Inverter | 72afafec-8d91-4ed9-b153-238d314ddfdf (dien-mat-troi-inverter) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 32 | iron | Bàn ủi / Bàn là | a265bdb4-3c9f-4d0a-bcba-1f0722c8b420 (ban-ui-ban-la-hoi-nuoc) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 33 | irrigation_sprinkler | Hệ thống tưới | cc0ab115-0758-4fd3-a4ad-b10a68cd0cdb (he-thong-tuoi-san-vuon-tong-the) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 34 | juicer | Máy ép | 812864e5-2682-4d13-bbd4-5c22aba656cd (may-xay-may-ep-may-danh-trung) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 35 | junction_box | Hộp nối điện / Hộp kỹ thuật | 56d03ad1-b3a0-469a-bf79-ec9e83d23e08 (hop-noi-dien-hop-ky-thuat) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 36 | lawn | Thảm cỏ / Bãi cỏ | 32acffd8-6255-49b1-8035-eb34a5dff180 (tham-co-bai-co) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 37 | light_bulb | Bóng đèn / Đèn LED | b45c19d2-93d2-43ac-8330-87d223d941b4 (bong-den-den-led) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 38 | light_switch | Công tắc | 1c1b61c3-be55-4d27-8a32-46410e2a2017 (cong-tac-thong-minh-relay); f2b5a73e-b1e3-45c2-97c1-a09015ad18b6 (cong-tac-dien) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 39 | lightning_rod | Chống sét | aa15b0ce-a9e6-4faf-9c87-1d5102d339f5 (tiep-dia-chong-set) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 40 | manhole | Hố ga / Cống thoát | d9924692-19d1-4185-9e35-b381953c42a3 (be-tu-hoai-ho-ga-cong-thoat) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 41 | microwave | Lò vi sóng | c3e13154-aeb8-4c3f-a6d3-6fa4f20566df (lo-vi-song) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 42 | outdoor_light | Đèn ngoài trời | 2f246a0e-3617-4083-83da-2713460741cb (den-ngoai-troi-san-vuon) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 43 | oven | Lò nướng | a289a9b0-6cb9-4d94-b3a3-3ff6dd55e1f7 (lo-nuong-noi-chien-khong-dau) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 44 | potted_plant | Cây cảnh / Chậu cây | fbcd5b31-5530-43ba-b35b-a32d25479477 (cay-canh-chau-cay) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 45 | power_adapter | Adapter / Bộ nguồn | 199c79fa-7e5d-424f-bb45-f2fd9242024f (nguon-dien-adapter-bo-nguon) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 46 | power_outlet | Ổ cắm | 215bc4ef-6d9d-49ec-841f-4a9fb91868f5 (o-cam-thong-minh-hen-gio); 34f7d2f7-e63f-4081-b968-2b8275cab527 (bo-sac-xe-dien-o-cam-sac); ca1e389e-6302-4a19-a086-5c815a836473 (o-cam-dien) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 47 | range_hood | Máy hút mùi | 42c03e7a-0da1-446a-ae1e-db7783716016 (may-hut-mui) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 48 | refrigerator | Tủ lạnh | 521d7ce8-9e72-492e-b0cd-4eb88508f58d (tu-lanh-tu-lanh-side-by-side) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 49 | relay | Relay | 1c1b61c3-be55-4d27-8a32-46410e2a2017 (cong-tac-thong-minh-relay) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 50 | rice_cooker | Nồi cơm điện | 65f531cd-165d-4feb-b69f-922398fde6db (noi-com-dien-noi-ap-suat-dien) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 51 | robot_vacuum | Robot hút bụi | ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 (may-hut-bui-robot-hut-bui) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 52 | roller_shutter | Cửa cuốn | 2fe406ed-6aae-4f00-b90f-b262e69645e5 (dien-cua-cuon-cong-tu-dong) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 53 | sensor | Cảm biến | 56725529-2a0c-4bdf-a437-4f18d98b5939 (cam-bien-thiet-bi-tu-dong) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 54 | septic_tank | Bể tự hoại | d9924692-19d1-4185-9e35-b381953c42a3 (be-tu-hoai-ho-ga-cong-thoat) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 55 | shower_head | Vòi sen | 520cae18-9d24-4109-850f-1752f26f05ee (voi-nuoc-voi-sen) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 56 | sink | Lavabo / Chậu rửa / Bồn rửa | 4f2dd034-f575-49b6-a913-cea3a620b618 (lavabo-chau-rua-bon-rua) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 57 | solar_panel | Điện mặt trời | 72afafec-8d91-4ed9-b153-238d314ddfdf (dien-mat-troi-inverter) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 58 | standing_fan | Quạt điện / Quạt đứng / Quạt bàn | a9f91e3c-16d5-484d-92bf-68c526ac9606 (quat-dien-quat-dung-quat-ban) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 59 | toilet | Bồn cầu | 78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3 (bon-cau-ket-nuoc) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 60 | toilet_cistern | Két nước | 78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3 (bon-cau-ket-nuoc) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 61 | tree | Cây bóng mát / Cây lớn | e6e9a725-4058-4af4-83b7-a35fc91af354 (cay-bong-mat-cay-lon) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 62 | tumble_dryer | Máy sấy quần áo | 1746c918-2fb7-41ac-a111-5c3e807616bf (may-say-quan-ao) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 63 | ups | UPS / Bộ lưu điện | ec503642-d273-4742-bf35-e8b3d509e7e5 (on-ap-ups-bo-luu-dien) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 64 | vacuum_cleaner | Máy hút bụi | ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 (may-hut-bui-robot-hut-bui) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 65 | vegetable_garden | Vườn rau | 059da690-c6be-46a8-83d5-d96e250cbe4f (hang-rao-cay-bon-hoa-vuon-rau) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 66 | ventilation_fan | Quạt thông gió / Quạt hút | 9b5276c6-9692-46be-a8ad-f3e1afdac569 (quat-thong-gio-quat-hut) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 67 | voltage_stabilizer | Ổn áp | ec503642-d273-4742-bf35-e8b3d509e7e5 (on-ap-ups-bo-luu-dien) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 68 | wall_fan | Quạt treo tường | 492a7d40-96f6-4b1a-8146-34956f8a95f8 (quat-tran-quat-treo-tuong) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 69 | washing_machine | Máy giặt | eaa18ae1-41b8-4588-bcdb-96192e5a2da8 (may-giat-may-giat-say) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 70 | water_dispenser | Máy nước uống nóng lạnh | 043e30bc-6493-4f96-82b6-e6a2f26e4bf2 (may-nuoc-uong-nong-lanh) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 71 | water_filter | Máy lọc nước | 82430f58-a332-4d4f-aa99-5c27f888a0e7 (may-loc-nuoc-ro-nano) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 72 | water_heater | Bình nóng lạnh | 8c5b11b7-adfe-4c5d-a3b6-fd7afbf53636 (binh-nong-lanh-dien) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 73 | water_pipe | Đường ống | f27226de-570a-4c1e-84b5-dc419fe9c32e (duong-ong-cap-thoat-nuoc) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 74 | water_pump | Máy bơm | 47c02e77-5604-49ae-8ca7-a38f619acd0d (bon-nuoc-may-bom-phao-nuoc); bc70283c-4093-4574-aa3f-f5ef1fcdb353 (may-bom-nuoc-phan-dien) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 75 | water_tank | Bồn nước | 47c02e77-5604-49ae-8ca7-a38f619acd0d (bon-nuoc-may-bom-phao-nuoc) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |

Inclusion: vật thể nhìn thấy với extent xác định; box chặt toàn vật thể nhìn thấy, annotation mọi instance. Exclusion: tác vụ, thành phần ẩn, tình trạng điện/triệu chứng suy đoán. Scene/hệ thống không rõ box giữ CLIP/manual. 76 là concept proposal, không phải số class đã đủ data hoặc được model nhận diện tốt. `smoke-ontology.json` pin phiên bản riêng đã dùng cho1 class smoke, không được tráo với mapping main v2.

## Toàn bộ70target và phạm vi detector

| Target UUID | Tên DB | Category | Visual proposal(s) | Detector support hiện tại |
|---|---|---|---|---|
| 043e30bc-6493-4f96-82b6-e6a2f26e4bf2 | Máy nước uống nóng lạnh | Điện lạnh | water_dispenser | NONE — chưa independent approval |
| 059da690-c6be-46a8-83d5-d96e250cbe4f | Hàng rào cây / Bồn hoa / Vườn rau | Làm vườn | flower_bed, hedge, vegetable_garden | NONE — chưa independent approval |
| 07174301-9fd2-4a3e-b3da-2b43303663e6 | Khu vực bếp / Thiết bị bếp bên ngoài | Giúp việc | CLIP/manual | NONE — chưa independent approval |
| 1746c918-2fb7-41ac-a111-5c3e807616bf | Máy sấy quần áo | Điện lạnh | tumble_dryer | NONE — chưa independent approval |
| 199c79fa-7e5d-424f-bb45-f2fd9242024f | Nguồn điện / Adapter / Bộ nguồn | Sửa điện | power_adapter | NONE — chưa independent approval |
| 1c1b61c3-be55-4d27-8a32-46410e2a2017 | Công tắc thông minh / Relay | Sửa điện | light_switch, relay | NONE — chưa independent approval |
| 215bc4ef-6d9d-49ec-841f-4a9fb91868f5 | Ổ cắm thông minh / Hẹn giờ | Sửa điện | power_outlet | NONE — chưa independent approval |
| 2e1b524a-80c8-409d-aa30-e4c8ca71bfbd | Sofa / Nệm / Thảm / Rèm | Giúp việc | CLIP/manual | NONE — chưa independent approval |
| 2f246a0e-3617-4083-83da-2713460741cb | Đèn ngoài trời / Sân vườn | Sửa điện | outdoor_light | NONE — chưa independent approval |
| 2fe406ed-6aae-4f00-b90f-b262e69645e5 | Điện cửa cuốn / Cổng tự động | Sửa điện | automatic_gate, freezer, roller_shutter | NONE — chưa independent approval |
| 31a46f93-b19d-46e0-89ec-de97705944e4 | Máy lọc không khí / Máy hút ẩm | Thiết bị gia dụng | air_purifier, dehumidifier | NONE — chưa independent approval |
| 32acffd8-6255-49b1-8035-eb34a5dff180 | Thảm cỏ / Bãi cỏ | Làm vườn | lawn | NONE — chưa independent approval |
| 349b1f3b-5664-4ba4-a3c4-567c16c58ca0 | Văn phòng / Cửa hàng | Giúp việc | CLIP/manual | NONE — chưa independent approval |
| 34f7d2f7-e63f-4081-b968-2b8275cab527 | Bộ sạc xe điện / Ổ cắm sạc | Sửa điện | ev_charger, power_outlet | NONE — chưa independent approval |
| 36d41107-3c4a-4a4e-9aa1-22cba07aed57 | Dây điện / Cáp điện | Sửa điện | electrical_wire | NONE — chưa independent approval |
| 3a9061ae-55b0-4130-b48c-7b6f1c281247 | Phễu thoát sàn / Khu vực phòng tắm | Sửa nước | floor_drain | NONE — chưa independent approval |
| 3d946ff9-d116-4d07-9f38-c175669f74ed | Máy lạnh / Điều hòa | Điện lạnh | air_conditioner | NONE — chưa independent approval |
| 42c03e7a-0da1-446a-ae1e-db7783716016 | Máy hút mùi | Thiết bị gia dụng | range_hood | NONE — chưa independent approval |
| 44c6d84b-0c8c-44f0-855b-36aff9d8222a | Máy rửa chén / Máy rửa bát | Thiết bị gia dụng | dishwasher | NONE — chưa independent approval |
| 470acb27-41b1-4d36-9ee3-84b9bbc857de | Tủ điện / Bảng điện | Sửa điện | electrical_panel | NONE — chưa independent approval |
| 47c02e77-5604-49ae-8ca7-a38f619acd0d | Bồn nước / Máy bơm / Phao nước | Sửa nước | float_valve, water_pump, water_tank | NONE — chưa independent approval |
| 481e60aa-a20b-466e-8ae0-c581284e67ee | Hệ thống điện toàn nhà | Sửa điện | CLIP/manual | NONE — chưa independent approval |
| 484e7b6f-469e-4b22-acd8-bae2b7ea60a1 | Aptomat / CB / MCB | Sửa điện | circuit_breaker | NONE — chưa independent approval |
| 492a7d40-96f6-4b1a-8146-34956f8a95f8 | Quạt trần / Quạt treo tường | Sửa điện | ceiling_fan, wall_fan | NONE — chưa independent approval |
| 4f2dd034-f575-49b6-a913-cea3a620b618 | Lavabo / Chậu rửa / Bồn rửa | Sửa nước | sink | NONE — chưa independent approval |
| 520cae18-9d24-4109-850f-1752f26f05ee | Vòi nước / Vòi sen | Sửa nước | faucet, shower_head | NONE — chưa independent approval |
| 521d7ce8-9e72-492e-b0cd-4eb88508f58d | Tủ lạnh / Tủ lạnh side-by-side | Điện lạnh | refrigerator | NONE — chưa independent approval |
| 53a59ef2-9ffe-4206-940f-bc364951b917 | Kiểm tra / Khảo sát sự cố điện | Sửa điện | CLIP/manual | NONE — chưa independent approval |
| 56725529-2a0c-4bdf-a437-4f18d98b5939 | Cảm biến / Thiết bị tự động | Sửa điện | freezer, sensor | NONE — chưa independent approval |
| 56d03ad1-b3a0-469a-bf79-ec9e83d23e08 | Hộp nối điện / Hộp kỹ thuật | Sửa điện | junction_box | NONE — chưa independent approval |
| 5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea | Tủ đông / Tủ mát | Điện lạnh | display_refrigerator, freezer | NONE — chưa independent approval |
| 5ef7b978-d4dc-4287-b119-19926b473bac | Nhà vệ sinh / Phòng tắm | Giúp việc | CLIP/manual | NONE — chưa independent approval |
| 65f531cd-165d-4feb-b69f-922398fde6db | Nồi cơm điện / Nồi áp suất điện | Thiết bị gia dụng | electric_pressure_cooker, rice_cooker | NONE — chưa independent approval |
| 667cd41a-d6ab-42fa-808c-08898ba947dc | Đèn trang trí / Đèn chùm | Sửa điện | chandelier | NONE — chưa independent approval |
| 72afafec-8d91-4ed9-b153-238d314ddfdf | Điện mặt trời / Inverter | Sửa điện | inverter, solar_panel | NONE — chưa independent approval |
| 78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3 | Bồn cầu / Két nước | Sửa nước | toilet, toilet_cistern | NONE — chưa independent approval |
| 79d5736c-c8e1-4514-a9ce-e01899beffa9 | Bếp từ / Bếp hồng ngoại | Thiết bị gia dụng | electric_cooktop | NONE — chưa independent approval |
| 812864e5-2682-4d13-bbd4-5c22aba656cd | Máy xay / Máy ép / Máy đánh trứng | Thiết bị gia dụng | blender, food_mixer, juicer | NONE — chưa independent approval |
| 82430f58-a332-4d4f-aa99-5c27f888a0e7 | Máy lọc nước RO / Nano | Thiết bị gia dụng | water_filter | NONE — chưa independent approval |
| 863b2a1d-05f2-4792-beaa-4073e6197141 | Bếp gas / Bếp gas âm | Thiết bị gia dụng | gas_stove | NONE — chưa independent approval |
| 8c5b11b7-adfe-4c5d-a3b6-fd7afbf53636 | Bình nóng lạnh điện | Thiết bị gia dụng | water_heater | NONE — chưa independent approval |
| 8e1a07e4-134d-4214-8841-ad2969a584fa | Máy làm mát / Quạt điều hòa | Điện lạnh | air_conditioner, evaporative_cooler | NONE — chưa independent approval |
| 8e1b308f-a8cd-4de8-9a30-6db52cfdb32c | Đèn sự cố / Đèn thoát hiểm | Sửa điện | emergency_light, exit_sign | NONE — chưa independent approval |
| 8ea8b042-3418-4ec9-8cd7-5c71b899a183 | Cửa kính / Cửa sổ / Ban công | Giúp việc | CLIP/manual | NONE — chưa independent approval |
| 93797cd8-e539-456e-a38f-f76316e84107 | Thiết bị đo điện / Công tơ điện | Sửa điện | electric_meter | NONE — chưa independent approval |
| 9a3f2d63-e61b-4d6c-8ff0-15e179c15d02 | Thiết bị chống rò / Chống giật | Sửa điện | circuit_breaker | NONE — chưa independent approval |
| 9b5276c6-9692-46be-a8ad-f3e1afdac569 | Quạt thông gió / Quạt hút | Sửa điện | ventilation_fan | NONE — chưa independent approval |
| 9e70ad4f-39e3-44f9-90d6-cb70c8ce9fbe | Nguồn cấp cho thiết bị cố định | Sửa điện | CLIP/manual | NONE — chưa independent approval |
| a265bdb4-3c9f-4d0a-bcba-1f0722c8b420 | Bàn ủi / Bàn là hơi nước | Thiết bị gia dụng | iron | NONE — chưa independent approval |
| a289a9b0-6cb9-4d94-b3a3-3ff6dd55e1f7 | Lò nướng / Nồi chiên không dầu | Thiết bị gia dụng | air_fryer, oven | NONE — chưa independent approval |
| a9f91e3c-16d5-484d-92bf-68c526ac9606 | Quạt điện / Quạt đứng / Quạt bàn | Thiết bị gia dụng | standing_fan | NONE — chưa independent approval |
| aa15b0ce-a9e6-4faf-9c87-1d5102d339f5 | Tiếp địa / Chống sét | Sửa điện | lightning_rod | NONE — chưa independent approval |
| ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 | Máy hút bụi / Robot hút bụi | Thiết bị gia dụng | robot_vacuum, vacuum_cleaner | NONE — chưa independent approval |
| b45c19d2-93d2-43ac-8330-87d223d941b4 | Bóng đèn / Đèn LED | Sửa điện | light_bulb | NONE — chưa independent approval |
| b5e21dc2-ed41-4aaa-9f0f-8f5f5aaf025c | Chuông cửa / Nút nhấn | Sửa điện | doorbell | NONE — chưa independent approval |
| bc70283c-4093-4574-aa3f-f5ef1fcdb353 | Máy bơm nước – Phần điện | Sửa điện | water_pump | NONE — chưa independent approval |
| c3e13154-aeb8-4c3f-a6d3-6fa4f20566df | Lò vi sóng | Thiết bị gia dụng | microwave | NONE — chưa independent approval |
| ca1e389e-6302-4a19-a086-5c815a836473 | Ổ cắm điện | Sửa điện | power_outlet | NONE — chưa independent approval |
| cc0ab115-0758-4fd3-a4ad-b10a68cd0cdb | Hệ thống tưới / Sân vườn tổng thể | Làm vườn | irrigation_sprinkler | NONE — chưa independent approval |
| cc357a32-647e-4598-9c0c-86c6d62f2427 | Hệ thống điện phòng | Sửa điện | CLIP/manual | NONE — chưa independent approval |
| cf864eb2-ba2a-4dd8-8b8f-d13602981783 | Nhà ở / Căn hộ | Giúp việc | CLIP/manual | NONE — chưa independent approval |
| d9924692-19d1-4185-9e35-b381953c42a3 | Bể tự hoại / Hố ga / Cống thoát | Sửa nước | manhole, septic_tank | NONE — chưa independent approval |
| e6e9a725-4058-4af4-83b7-a35fc91af354 | Cây bóng mát / Cây lớn | Làm vườn | tree | NONE — chưa independent approval |
| eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Máy giặt / Máy giặt sấy | Điện lạnh | washing_machine | NONE — chưa independent approval |
| ec503642-d273-4742-bf35-e8b3d509e7e5 | Ổn áp / UPS / Bộ lưu điện | Sửa điện | ups, voltage_stabilizer | NONE — chưa independent approval |
| ee850727-ccde-4173-8b16-41e7be8065ca | Sàn nhà / Tường / Trần / Nội thất | Giúp việc | CLIP/manual | NONE — chưa independent approval |
| f27226de-570a-4c1e-84b5-dc419fe9c32e | Đường ống cấp / thoát nước | Sửa nước | water_pipe | NONE — chưa independent approval |
| f2b5a73e-b1e3-45c2-97c1-a09015ad18b6 | Công tắc điện | Sửa điện | light_switch | NONE — chưa independent approval |
| f37e014f-c25d-4bcf-a5de-af804d32bd40 | Máy pha cà phê / Ấm siêu tốc | Thiết bị gia dụng | coffee_machine, electric_kettle | NONE — chưa independent approval |
| fbcd5b31-5530-43ba-b35b-a32d25479477 | Cây cảnh / Chậu cây | Làm vườn | potted_plant | NONE — chưa independent approval |



<!-- Source 02-dataset-discovery.md -->

# Dataset discovery

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

## Truy cập thực tế

Official SDK/CLI đã cài vào .venv-detector, pip check PASS. Metadata AIR/OUTLET/Plumbing/Indoor đọc được bằng API/key. Search official CLI thực thi78 queries cho ontology v1:50 response empty,28failure. Không xem [] là tìm được dataset; evidence/discovery-interpretation.json sửa nghĩa log METADATA_FOUND ban đầu. Không bypass403 hoặc dùng proxy; không scrape endpoint nội bộ.

4candidate cũ được tái sử dụng, có metadata URL/license ban đầu và SDK class/version thật. Plumbing API hiện liệt kê v4; Indoor liệt kê5,3,2,1. Không đoán version1 khi API không trả. dataset-candidate-ranking.json chấm metadata detection/license/version và trace target associations; relevance vẫn partial/chưa approval, không lấy project count làm class count.

API/key đã dùng được, do đó **thiếu key không còn blocker hiện tại**. Key không persist; lần chạy khác cần cấu hình môi trường hoặc nhập qua getpass (không echo). Search không có nguồn mới đủ bằng chứng là blocker coverage, không phải chứng minh dataset không tồn tại.

Evidence: roboflow-auth-v3.json,source-metadata.json,discovery/summary.json,download reports.


<!-- Source 03-dataset-sources-and-license.md -->

# Nguồn, license và provenance

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

| Source | Version | Published license | Downloaded images | URL |
|---|---|---|---|---|
| air | 1 | CC BY 4.0 | 254 | https://universe.roboflow.com/sut-nzvsb/air-conditioner-q7pxp/dataset/1 |
| outlet | 1 | CC BY 4.0 | 11204 | https://universe.roboflow.com/outletv2/outlet-4xvv4 |

Cả2archive thực tế có README.dataset.txt ghi CC BY4.0 và data.yaml source metadata. Giữ raw archive, raw files và file-checksum inventory. SourceChecksum/archive SHA ở downloaded-source-manifest.json; bản raw report có checksum từng file. Không ghi signed download URL/token. Download Date là thời điểm retrieval, khác thời điểm export ghi README.

CC BY4.0 công bố không chứng minh đầy đủ quyền gốc cấp từng ảnh, watermark hoặc lineage. Mẫu AIR có nhiều quảng cáo/stock watermark; chưa phê duyệt toàn bộ cho production/training chính thức. Attribution đã ghi cho smoke experiment và model bundle; exporter tạo ATTRIBUTION.json cho dataset mới. Original/augmented counts chính xác UNKNOWN; filename families không được trình bày như số ảnh gốc.

Ultralytics artifact có metadata AGPL-3.0. [Trang license chính thức](https://www.ultralytics.com/license) mô tả lựa chọn AGPL/Enterprise; chưa có quyết định license cho triển khai sản phẩm đóng. Không mua license/cloud hoặc tuyên bố đã đáp ứng production legal review. Dẫn nguồn dataset cùng license khi chia sẻ dữ liệu/output theo điều khoản áp dụng.


<!-- Source 04-dataset-preprocessing.md -->

# Preprocessing và quality gates

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

## Triển khai

Module `annotations.py` kiểm ảnh decode/dimensions/EXIF, missing labels, class ID mapping, finite normalized bbox; không biến label thiếu thành negative. `raw_integrity.py` đối chiếu inventory download trước normalize; class chưa được map bị quarantine, không tự bỏ annotation của target. Source completeness/negative review là explicit gate. Mapping không dùng fuzzy keyword để tự approve.

`grouping.py`: SHA256, decoded pixel hash, dHash Hamming<=4, source/original lineage và filename .rf grouping; hợp nhất connected components trước split. Source/session lineage không biết không được xem là đã xác minh. Near-dHash có thể over-group do nền tường tương tự, hoặc miss rotation/occlusion; không là chứng minh mọi near duplicate đã tìm đủ. Chưa có pHash rotation/source-device audit đầy đủ trong phiên này; toolkit AI01 có thể tái dùng thêm khi xử lý raw.

## Actual audit

| Metric | Value |
|---|---|
| downloadedImages | 11458 |
| uniqueEncodedSha256 | 11451 |
| structurallyValidPositiveImages | 11436 |
| uniquePixelsAfterStructuralExclusion | 11430 |
| duplicatePixelImagesExcluded | 6 |
| reviewQueueImages | 22 |
| validUniqueImageBoxes | 11449 |
| groupingObservedGroups | 324 |
| approvedNegativeImages | 0 |
| approvedMainTrainingClasses | 0 |

11.430 pixel-unique positives vẫn gồm augmented variants. 324 nhóm là kết quả heuristic grouping, không phải324thiết bị độc lập. Không xóa raw;6pixelduplicate bị loại khỏi candidate pool, không xóa file.22vấn đề ghi review-queue.json. AIR7label rỗng thực tế có AC trong ảnh — không negative. OUTLET15box lỗi. Contact sheets đã được agent xem:72 samples positive +7empty-label images; không ghi mọi ảnh HUMAN_VERIFIED.

Prepare chính thức hiện trả BLOCKED_DATA; dữ liệu2 nguồn chưa được approve completeness/session lineage. Chưa có negative/hard negative nào được duyệt. Không tải hàng loạt nguồn khác để che các lỗi quality này.

Raw cache định danh theo workspace/project/version; thay review hoặc class mapping không tải lại archive. Cache reuse trên cả2nguồn đã chạy thật và verify hash toàn bộrawfiles, evidence/cache-reuse-runtime.json.


<!-- Source 05-dataset-split-and-leakage.md -->

# Split, leakage và augmentation

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

Splitter chạy deterministic seed42 theo group với target70/15/15 và balancing class/negative counts. Exact SHA/pixel/lineage/group không được giao split. Các group lớn có thể làm tỷ lệ lệch; min class support được kiểm lại. Không giữ nguyên Roboflow split khi merge. Conflicting exact duplicate labels vào review, không chọn ngẫu nhiên.

**Main:** chưa có dataset được approve, root dataset-version-manifest.json records rỗng, independentTestLocked=false, main leakage NOT_EVALUATED. Không được suy full leakage PASS từ structural audit.

**Smoke:**4 ảnh thật từ4nhóm,2train/1val/1 test; group-disjoint check PASS, test1 ảnh chưa được dùng đánh giá/tune. Tỷ lệ này chỉ phục vụ kiểm hạ tầng, không thay main70/15/15, không benchmark độc lập đủ quy mô.

Training code dùng augmentation Ultralytics ở train; validation/test không bật random augmentation. Nguồn tải có augmentation sẵn, cần xác định lineage/original và chọn tập đánh giá phù hợp trước main readiness; không coi generated variants là ảnh gốc mới. Exact/near grouping hữu ích nhưng không thay provenance/device/session review. Không dùng classification dataset1200 ảnh leak cho training/test lần này.


<!-- Source 06-training-environment.md -->

# Môi trường training

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

| Property | Value |
|---|---|
| Python | 3.14.4 |
| Torch | 2.14.1 |
| Ultralytics | 8.4.188 |
| Roboflow | 1.7.5 |
| CUDA usable | False |
| XPU usable | False |
| Free disk bytes snapshot | 16302477312 |
| Available RAM bytes snapshot | 5395337216 |

Inference .venv không bị pip install SDK. .venv-detector dùng overlay .pth đọc các dependency nặng hiện có, cài riêng roboflow/toolbelt/filetype/avif/typer; đây không phải environment hoàn toàn hermetic vì tái dùng heavy packages. requirements-detector.txt pin package và environment-report.json ghi versions thật. pip check đã chạy không broken requirements.

Resource guard giữ6GiBdisk reserve, kiểm RAM/disk trước tải và train, bounded source archives128/512MiB, expanded2GiB/source. Data hiện khoảng739MiB lúc đo; không xóa dataset/model cũ. Local CPU-only, không chạy100 epochs full catalog. Smoke CPU2threads320batch2; wall5.884s chỉ cho2training images. Peak RSS đo ở tiến trình load+onevalimage khoảng756MiB, không phải peak training. Cloud notebook chưa chạy, không có GPU cloud hay chi phí được tạo.


<!-- Source 07-training-methodology.md -->

# Phương pháp training và smoke execution

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

Training runner thực hiện detection-task check, pretrained checksum/source, immutable data pins, ontology match, group-disjoint check, new experiment output, resource gate. Main configuration đề xuất100 epochs640,early stopping,seed42,checkpoint,không test selection. Smoke budget bị giới hạn1 epoch<=320,batch<=2,<=36images; không được dùng nhãn SMOKE để chạy full100 epochs qua data gate.

Artifact YOLOv8n local đã so byte với download release chính thức: SHA256 `f59b3d833e2ff32e194b5bb8e08d211dc7c5bdf144b90d2c8412c47ccfc83b36`,6.549.796bytes. Không ghi đè artifact local/classifier. New model chỉ được load từ nguồn đã xác minh hoặc LOCAL_TRAINED manifest.

## Actual execution

YOLOv8n detection fine-tune1 epoch,320,batch2,cpu,2threads,seed42;2train/1val,1 test untouched.4 ảnh được agent nhìn trong contact sheet, không giả lập dataset. Runtime5.88393653s gồm train+validation/plots. Experiment `.detector-data/experiments/ac-smoke-v1/` có best.pt,last.pt,args.yaml,results.csv,results.png,training-record.json; log ở evidence/smoke-training.txt. best.pt6.460.458bytes,sha `3289688b37bdbb12fecdda0ba56077f302b4718368add79402d8a6db8b2d6d20`. last checksum trong record. Không main train, không cloud train.

Resume runner yêu cầu unfinished local experiment,expected checkpoint SHA và data pins không đổi. Notebook hoàn chỉnh ở ai-service/training/detection/train_colab.ipynb, code/config bundle .detector-data/detector-tools.zip; import, resource, safe download, prepare/export, training/resume/evaluate/register/export cells. Data/criteria gates vẫn chặn khi chưa ready; notebook không bỏ qua review và không được báo là đã chạy.


<!-- Source 08-model-evaluation.md -->

# Evaluation và giới hạn số liệu

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

**Independent evaluation NOT RUN.** Precision/Recall/F1/mAP50/mAP50-95/OOD/baseline/per-class acceptance là UNKNOWN, giữ null trong evaluation-report.json. Không dùng validation1 ảnh để báo đạt mục tiêu85/80/85/60. acceptance-policy.json approved=false và threshold chưa chọn.

Smoke CSV chứa số validation thực nhưng không đại diện: epoch1 precision.03908,recall1,mAP50.04146,mAP50-95.00415 trên1 ảnh. Số này không kết luận model có chất lượng; no promotion. Model smoke load/infer thành công với class air_conditioner, không đồng nghĩa nhận diện đạt.

Evaluator code có locked-test gate, per-class zero handling, P/R/F1/AP, Ultralytics confusion/PR/F1plots, reviewed test negative false-positive image rate và latency. Smoke dataset bị từ chối acceptance evaluation. Business mapping/OOD approval bắt buộc; dữ liệu không đủ thì không có acceptancePassed. Baseline CLIP chưa đo trên independent set cùng nhiệm vụ; có thể tái dùng benchmark-object-recognition.py sau khi tạo holdout mới, không cộng cosine với detection confidence.

Giới hạn còn lại: chưa benchmark small/occluded/lookalike/multi-instance trên dữ liệu độc lập; chưa có per-instance FP/FN export riêng hoặc chất lượng nhóm business target. OOD runner/code chỉ được syntax/import kiểm, chưa có OOD thật để đo. Không auto tune threshold trên test; nếu dùng test để cải tiến phải có final holdout mới.

Evaluator còn kiểm checkpoint best.pt từ local training-record, checksum model đã được chọn bằng validation, dataset version và exported data pins trước model load. Không load arbitrary .pt chỉ vì policyapproved.


<!-- Source 09-hybrid-ai-architecture.md -->

# Hybrid architecture

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

```mermaid
flowchart LR
 A[Ảnh đã validate/crop] --> G{Feature flag + manifest hợp lệ?}
 G -->|yes| D[YOLO detector một lần load]
 D -->|supported detections| M[Instance boxes + mapped target candidates]
 D -->|empty/unavailable/timeout| C[CLIP object ranking]
 G -->|no| C
 C --> R[Object-first API]
 M --> R
 R --> B[Backend UUID/category active validation]
 B --> U[Khách xác nhận target rồi chọn dịch vụ]
```

Detector trả kết quả hợp lệ thì không gọi thêm CLIP/category classifier trên request đó. Khi detector disabled/unavailable/no supported detection dùng luồng CLIP cũ. Không fuse các score. Candidate identities và object instances có trường riêng; one-to-many target luôn cần xác nhận.

Load duy nhất trong FastAPI lifespan. Manifest hash/task/class/source/license/evaluation/release status được kiểm trước load. Feature flag mặc địnhfalse, không tự promote từ training. Một executor worker,không queue khi BUSY; timeout4s giới hạn chờ response. Timeout không kill native kernel; worker vẫn busy đến khi xong, request khác fallback, process restart nếu native inference treo. Không phải hard real-time guarantee. Flagoff+restart rollback.

Ảnh vẫn đi qua decode_scan_image/SSRF protections hiện có, không thêm unsafe fetch. Face/observer/category artifacts giữ nguyên. Live health hiện objectDetector.DISABLED,CLIP/yolo_cls true.


<!-- Source 10-backend-integration.md -->

# Backend integration

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

Không thêm endpoint. Existing /api/orders/diagnose và diagnose-upload giữ object-first flow. detector-result.js parse optional boxes/confidence/targets, kiểm finite normalizedxyxy/max20instances/max10 targetchoices,UUID/category active từ DB, bỏ forged/inactive targets và canonicalize tên. similarity=null cho detector, detectionConfidence riêng, không đổi semantics CLIP.

Chưa có answers.targetId thì không query dịch vụ để tự chọn. Khách xác nhận target→service query active đúng target/category→khách chọn service; giá từ DB. resolveDiagnosis chỉ thêm branch adapter, không sửa order lifecycle/payment/FaceID. target/service active filters vẫn được66regression tests kiểm. No real order creation; tests fixtures/mocks.

Thay đổi: schema Python optional fields; lifespan loader; recognize detector-first conditional; backend detector-result + resolver; Customer optional types/UI. FastApiAiClient giữ cơ chế transport/timeout cũ. Guard/upload/SSRF checks không vô hiệu hóa. Metadata mới backward-compatible, contract cũ vẫn chạy khi flagfalse.


<!-- Source 11-customer-app-integration.md -->

# Customer App integration

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

Tái dùng camera/library/focus/upload/scan/candidate/manual/service/booking. DetectionPreview được gắn vào preview hiện có, không redesign. Box normalized overlay theo aspect ratio ảnh thực; reset component khi imageUrl đổi. Multiple instances hiển thị số box + lựa chọn target theo từng instance; một instance có nhiều business targets hiển thị cần xác nhận nhóm dịch vụ. Press chọn target gọi cùng workflow answers.targetId, không trực tiếp tạo đơn.

Không hiển thị confidence như xác suất thiết bị hỏng. API types thêm detections/recognitionSource/detectorSupportStatus/detectionConfidence/detectionId; similarity vẫn cosine|null. Result chưa đủ confidence vẫn CLIP/manual/retry/focus.

55automated tests PASS, typecheck và Expo web export PASS. Chưa có live detector candidate được phép load; current app runtime dùng CLIP. Physical Android/iOS E2E NOT RUN; không tuyên bố mới đã scan trên điện thoại.

AiScanResultStep phân biệt header nhiều instance với ambiguity giữa các identity; global aiTargetOptions dedup UUID, còn detections giữ từng instance riêng.


<!-- Source 12-testing-results.md -->

# Testing results

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

## Executed

|Scope|Command|Result|Evidence|
|---|---|---|---|
|New Python gates/adapter|PYTHONDONTWRITEBYTECODE=1 ai-service/.venv-detector/bin/python -m unittest discover -s ai-service/eval -p 'test_detect*.py'|31 PASS|evidence/python-tests-final.txt|
|Previous selected object tests|unittest.TestSuite15 case, excluding training/before_after/legacy_routes|15 PASS|evidence/previous15-tests.txt|
|Backend regression|cd server; npm test -- --runInBand src/modules/orders/diagnosis|66 PASS/9 suites|evidence/backend-regression-final.txt|
|Customer regression|cd customer-app; npm run test:ci -- --testPathPattern='diagnosis\|aiScanUi\|objectRecognitionFlow\|aiService'|55 PASS/11 suites|evidence/customer-regression-final.txt|
|Backend build|cd server; npm run build|PASS|evidence/backend-build-final.txt|
|Customer types|cd customer-app; node_modules/.bin/tsc --noEmit|PASS|evidence/customer-typecheck-final.txt|
|Customer web export|cd customer-app; node_modules/.bin/expo export --platform web --output-dir /tmp/fixgo-detector-customer-web-final|PASS|evidence/customer-build-final.txt|
|New backend file lint|eslint detector-result.js detector-result.spec.js scripts/snapshot-detector-catalog.cjs|PASS|evidence/new-files-lint.txt|
|Lint including existing resolver|eslint scope included diagnosis-resolver.js|FAIL formatting|evidence/resolver-lint-final.txt|

Tests dùng fixtures/mocks để chứng minh gates và API/business behavior; không thay independent model evaluation. New Python tests cover missing/invalid/unmapped labels,negative semantics,zip traversal/symlinks/budgets/duplicate members,resume ranges,grouping/conflicting labels/split leakage,source approval,ontology IDs,loader task/class/hash/release/flag,boxes/timeout/multi-business-target/CLIP fallback. Runtime real key/download/normalization/smoke training có evidence riêng.

Không full repository suite, Android/iOS build, physical E2E hoặc line coverage. Không chạy npm run lint --fix toàn repository vì có nhiều thay đổi user; resolver compact formatting giữ nguyên, không tuyên bố lint toàn phạmvi PASS. No new lint script invented for Customer project.


<!-- Source 13-customer-app-acceptance.md -->

# Customer acceptance và lệnh khởi động

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

## Trạng thái nghiệm thu

Chưa có candidate đạt data/evaluation gates; supported detector visual classes=0,target=0. Model fixgo-ac-smoke-v1 EXPERIMENTAL phải giữ disabled. Khách có thể mở app kiểm CLIP hiện tại nhưng chưa phải nghiệm thu model mới. customer-acceptance.csv chỉ có header,không tự đánh dấu Pass.

Sau khi cóPclass thật được release,cân nhắc10–20 ảnh mới/class cộng independent OOD/hard negatives,multi-object,thiếu sáng,occlusion và lookalikes. Không mặc định100–150 ảnh đủ cho mọi quy mô. Dữ liệu nghiệm thu không lấy từ train/val/test hoặc contact sheet đã dùng. Nếu dùng ảnh nghiệm thu cải tiến, giữ holdout mới cho lượt chấp nhận cuối.

## Lệnh từ project hiện tại

Từ repo root, sử dụng các terminal riêng khi các port tương ứng chưa có listener. Không chạy chồng lên service đang hoạt động.

```bash
# AI với detector disabled hiện tại
OBJECT_DETECTOR_ENABLED=false node scripts/start-usb-ai.cjs

# Backend (terminal riêng)
cd server
npm run dev

# Customer Android USB (từ repo root, terminal riêng)
bash build-run/run-customer-app.sh
```

Launcher Customer gọi scripts/dev-usb-connect.sh rồi expo start --dev-client --port8081 --localhost. Không dùng dev-local.sh có thao tác DB ngoài phạmvi. scripts/start-usb-ai.cjs dùng .venv inference,đọc hai setting FaceID cũ và kế thừa env; không chuyển key Roboflow vào serving process.

Sau này khi có bundle CANDIDATE đã được gate chấp nhận:

```bash
NODE_ENV=development OBJECT_DETECTOR_ENABLED=true \
OBJECT_DETECTOR_MANIFEST=/absolute/path/to/evaluated-candidate/model-manifest.json \
node scripts/start-usb-ai.cjs
curl -s http://127.0.0.1:8000/health
```

Đường dẫn trên là placeholder có chủ ý, không phải artifact đang ready. Không dùng smoke manifest (loader từ chối). Kiểm health.objectDetector.status=READY và modelVersion đúng; kiểm source/target từ resultdebug/optionalmetadata,one/multiobject,manual fallback,service scope từ DB. Flagfalse+restart để so với CLIP. Người dùng tự nghiệm thu mới ghi Pass/Fail,không tạo đơn thật chỉ để chứng minh automated tests.


<!-- Source 14-model-versioning-and-rollback.md -->

# Versioning và rollback

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

Registry filesystem, không DB migration. smoke model bundle `.detector-data/models/ac-smoke-v1` pin best.pt SHA,datasetVersion,ontologyVersion,classes→targets,pretrainedsource,config và trạng thái EXPERIMENTAL. Bản docs/model-manifest.json bổ sung toàn70unsupportedtargets/metricsnull để handover; không phải serving candidate. Source registry manifest là .detector-data/models/.../model-manifest.json; không nhầm đường dẫn artifactPath tương đối ở bản docs copy.

register() chỉ tạo version mới,không overwrite/promotion. promotion.candidate() yêu cầu independent acceptance report và validation-selected perclass thresholds,copy immutable bundle mới. Loader chỉ CANDIDATE trong dev/test hoặc APPROVED/ACTIVE;check file hash/eval model+dataset/task/names/mapping/license/provenance. Không chuyển CANDIDATE→APPROVED tự động. Supported targets hiện0,unsupported70; cấu hình smoke map1 target không là measured support.

Rollback: OBJECT_DETECTOR_ENABLED=false rồi restart AI; CLIP/manual hoạt động như trước. Hoặc trỏ manifest về evaluated version cũ đã duyệt và restart. Giữ tất cảweights/history,không xóa/rewrite classification .pt. Loader invalid artifact → UNAVAILABLE→CLIP fallback,không tải model ngoài mạng trong request.


<!-- Source 15-retraining-guide.md -->

# Feedback và retraining

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

Development acceptance CSV không lưu ảnh mặc định. Khi ghi lỗi: record expected class/target,detected class/target,box,score semantics,modelVersion/source,latency và service scope. Chỉ thêm ảnh retraining khi có consent/source rights,không tự thu mọi ảnh khách hoặc dùng raworderimages.

Verify labels/exhaustive annotations→review queue→pin source/version/rights/lineage→dedup exact/pixel/near/group trước split→giữ independentholdout→train cảold+newclasses→val chọn config/threshold→one-time independenttest/OOD/business mapping→registry experimental→release review→candidate dev acceptance→approved release. Không online learning từ ảnh chưa xác minh.

Hiện22 ảnh/source flags cần review; gợi ý ưu tiên xử lý missing labels/invalid boxes và nguồn negative thực trước nâng sốepoch. Có thể loại ảnh lỗi khỏi candidatepool thay vì gán bừa; không đổi source raw hoặc đánh HUMAN_VERIFIED hàng loạt. Nếu test bị dùng để sửa model,pin holdout mới cho chấp nhậncuối.


<!-- Source 16-limitations-and-blockers.md -->

# Limitations và blockers

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

## Blocker còn thực tế

1. Main dataset chưa đủ completeness/source-session lineage và ảnh âm tính; không có class approved main-training. Nguồn augment3 versions/cùng bối cảnh không được tính là ảnh gốc độc lập. AIR7missinglabels/OUTLET15invalidboxes đã phát hiện,không âm thầm bỏ qua.
2. Search official CLI chưa trả candidate mới đủ bằng chứng;4 nguồn metadata bao phủ một phần ontology76 classes. Không yêu cầu người dùng tự tìm ảnh hàng nghìn nhưng cần tiếp tục discovery/curation hợp lệ cho các class thiếu.
3. Semantic ontology v2 còn đề xuất,nhất là thiết bị nhìn giống nhau/hệ thống/one-to-many business contexts. Không tự chọn dịch vụ từ vật thể.
4. Main independenttest/negativeOOD/businessmapping evaluation chưa có; acceptance criteria/threshold chưa được phê duyệt,chưa trainfull. Smokeval1 ảnh không thay thế.
5. Local CPU-only;full640/100 epochs/catalog cần benchmark/data gate hoặc freeGPU notebook do user đăng nhập nếu chọncloud. Notebook NOTRUN;không mua dịch vụ.
6. Live candidate/E2E mới blocked bởi chất lượng;flag giữfalse. Physical-device acceptance do user làm sau khi có model đủ điều kiện.

## Giới hạn implementation cần giữ minh bạch

Dedup dùngdHash+lineageheuristic,không chứng minh mọi resized/rotated/video-sessionduplicate được xử lý;source-groupreview phải làm trướcfinalsplit. OOD evaluator chưa chạy dữ liệu thật. Timeoutboundedresponsekhông killnativeinference,workerbusyđếnkhixong;restartnếu treo. Registry promotion/OOD path đã code nhưng chưa có realpassingmodel để testfull lifecycle. LintincludingexistingresolverFAILformatting;không fullsuite/Androidbuild/linecoverage. main.py và AiScanResultStep.tsx giữ sizefile exceptions cho orchestration/layout hiện có; chỉ thay detector lifecycle và wording nhiều instance, không refactor FaceID.

## Hỗ trợ tối thiểu cần từ user ở bước tiếp theo

Không cần gửi lại key vào chat. Key đã dùng thành công nhưng không persist;đặt ROBOFLOW_API_KEY trong môi trường chạy hoặc nhậpgetpass khi chạy CLI. Ưu tiên xác nhận phạm vi ontology và cách xử lý những nguồn/ảnh được gắn cờ;review queue chỉ22 ảnh kỹ thuật và các quyết định lineage/nguồn,không yêu cầu gán lại hàng nghìnảnh. Khi chọncloud,chỉ cần đăng nhậpColab,uploadbundle và reviewed manifests,thiết lậpsecret,gpu free nếu có;gates vẫn phải qua. Chưa đủ điều kiện để đề nghị nghiệm thu detector mới ngay.


<!-- Source 17-evidence-index.md -->

# Evidence index

05/12/2026 Asia/Ho_Chi_Minh. Trạng thái thực thi nằm trong test-summary.json, không dùng log mock làm model accuracy.

| Code file | Line | Symbol/declaration |
|---|---|---|
| ai-service/eval/test_detection_data.py | 20 | def record(key, dhash, **extra): |
| ai-service/eval/test_detection_data.py | 25 | class DetectionDataTests(unittest.TestCase): |
| ai-service/eval/test_detection_data.py | 26 | def test_missing_labels_not_negative(self): |
| ai-service/eval/test_detection_data.py | 30 | def test_invalid_and_unmapped_boxes(self): |
| ai-service/eval/test_detection_data.py | 40 | def test_empty_labels_are_only_format_valid_not_reviewed(self): |
| ai-service/eval/test_detection_data.py | 45 | def test_zip_traversal_and_symlink(self): |
| ai-service/eval/test_detection_data.py | 55 | def test_archive_expansion_budget(self): |
| ai-service/eval/test_detection_data.py | 61 | def test_near_duplicates_and_lineage_never_cross_splits(self): |
| ai-service/eval/test_detection_data.py | 69 | def test_conflicting_duplicate_labels_quarantined(self): |
| ai-service/eval/test_detection_data.py | 75 | def test_manual_cross_split_rejected(self): |
| ai-service/eval/test_detection_data.py | 79 | def test_source_approval_and_version_gates(self): |
| ai-service/eval/test_detection_data.py | 83 | def test_disk_guard(self): |
| ai-service/eval/test_detection_data.py | 87 | def test_ontology_uses_input_ids_not_hardcoded_catalog(self): |
| ai-service/eval/test_detection_download.py | 17 | class DetectionDownloadTests(unittest.TestCase): |
| ai-service/eval/test_detection_download.py | 18 | def response(self, status=200, data=b'zip', headers=None): |
| ai-service/eval/test_detection_download.py | 24 | def test_resume_accepts_correct_content_range(self): |
| ai-service/eval/test_detection_download.py | 32 | def test_resume_restarts_when_server_ignores_range(self): |
| ai-service/eval/test_detection_download.py | 39 | def test_download_budget_stops_stream(self): |
| ai-service/eval/test_detection_download.py | 45 | def test_resume_invalid_range_never_appends(self): |
| ai-service/eval/test_detection_download.py | 52 | def test_identical_archive_members_allowed_conflicts_rejected(self): |
| ai-service/eval/test_detection_download.py | 64 | def test_prepare_blocked_sources_reports_unknown_not_fake_data(self): |
| ai-service/eval/test_detection_download.py | 72 | def test_training_gate_rejects_invalid_data_before_loading_model(self): |
| ai-service/eval/test_detection_download.py | 78 | def test_evaluation_rejects_untracked_checkpoint_before_load(self): |
| ai-service/eval/test_detection_download.py | 86 | def test_smoke_never_becomes_independent_acceptance(self): |
| ai-service/eval/test_detection_download.py | 91 | def test_promotion_requires_real_acceptance(self): |
| ai-service/eval/test_detection_download.py | 102 | def test_sdk_error_details_never_escape_into_pipeline_log(self): |
| ai-service/eval/test_detection_download.py | 113 | def test_review_changes_reuse_raw_cache_without_network(self): |
| ai-service/eval/test_detector_runtime.py | 12 | from recommendation.detector.response import detection_response |
| ai-service/eval/test_detector_runtime.py | 15 | def fixture(root): |
| ai-service/eval/test_detector_runtime.py | 29 | class DetectorRuntimeTests(unittest.TestCase): |
| ai-service/eval/test_detector_runtime.py | 30 | def test_flag_off_does_not_load(self): |
| ai-service/eval/test_detector_runtime.py | 36 | def test_checksum_and_task_rejected_before_load(self): |
| ai-service/eval/test_detector_runtime.py | 43 | def test_unapproved_release_not_production(self): |
| ai-service/eval/test_detector_runtime.py | 49 | def test_loader_class_mismatch_and_valid_factory(self): |
| ai-service/eval/test_detector_runtime.py | 57 | def test_invalid_outputs(self): |
| ai-service/eval/test_detector_runtime.py | 62 | def test_timeout_does_not_queue_unbounded_work(self): |
| ai-service/eval/test_detector_runtime.py | 69 | def test_one_instance_many_business_targets_ambiguous(self): |
| ai-service/eval/test_detector_runtime.py | 74 | result = detection_response(runtime,None,state) |
| ai-service/eval/test_detector_runtime.py | 78 | self.assertEqual(detection_response(runtime,None,state).recognitionStatus,'RECOGNIZED') |
| ai-service/eval/test_detector_runtime.py | 80 | self.assertEqual(detection_response(runtime,None,state).recognitionStatus,'AMBIGUOUS') |
| ai-service/eval/test_detector_runtime.py | 82 | def test_unavailable_or_empty_uses_clip_fallback(self): |
| ai-service/eval/test_detector_runtime.py | 83 | self.assertIsNone(detection_response(None,None,{})) |
| ai-service/eval/test_detector_runtime.py | 85 | self.assertIsNone(detection_response(runtime,None,{})) |
| ai-service/main.py | 78 | def decode_image_to_cv2(image_input: Union[bytes, str, None]) -> Optional[np.ndarray]: |
| ai-service/main.py | 122 | def compute_ssim_opencv(img1: np.ndarray, img2: np.ndarray) -> float: |
| ai-service/main.py | 156 | def compute_hist_correlation(img1: np.ndarray, img2: np.ndarray) -> float: |
| ai-service/main.py | 236 | app.state.object_detector, app.state.object_detector_status = load_runtime() |
| ai-service/main.py | 243 | if app.state.object_detector is not None: |
| ai-service/main.py | 244 | app.state.object_detector.close() |
| ai-service/main.py | 279 | class CompareBeforeAfterRequest(BaseModel): |
| ai-service/main.py | 284 | class CompareBeforeAfterResponse(BaseModel): |
| ai-service/main.py | 309 | def analyze_before_after_opencv( |
| ai-service/main.py | 596 | "objectDetector": {"status": getattr(request.app.state, "object_detector_status", "DISABLED"), |
| ai-service/main.py | 597 | "modelVersion": getattr(getattr(request.app.state, "object_detector", None), "manifest", {}).get("modelVersion")}, |
| ai-service/recommendation/detector/manifest.py | 8 | def sha256(path): |
| ai-service/recommendation/detector/manifest.py | 16 | def pinned(root, relative, checksum): |
| ai-service/recommendation/detector/manifest.py | 23 | def validate_manifest(path, environment='production'): |
| ai-service/recommendation/detector/response.py | 5 | def detection_response(runtime, image, catalog): |
| ai-service/recommendation/detector/runtime.py | 9 | class DetectorRuntime: |
| ai-service/recommendation/detector/runtime.py | 10 | def __init__(self, model, manifest, timeout=4): |
| ai-service/recommendation/detector/runtime.py | 16 | def predict(self, image): |
| ai-service/recommendation/detector/runtime.py | 30 | def _predict(self, image): |
| ai-service/recommendation/detector/runtime.py | 51 | def close(self): |
| ai-service/recommendation/detector/runtime.py | 55 | def valid_output(box, confidence, threshold): |
| ai-service/recommendation/detector/runtime.py | 61 | def load_runtime(factory=None): |
| ai-service/recommendation/router.py | 14 | def recognize(app,image): |
| ai-service/recommendation/router.py | 15 | from recommendation.detector.response import detection_response |
| ai-service/recommendation/router.py | 16 | detection = detection_response(getattr(app.state, "object_detector", None), image, get_catalog_state()) |
| ai-service/recommendation/router.py | 46 | detectorSupportStatus=getattr(app.state, 'object_detector_status', 'DISABLED'), |
| ai-service/recommendation/router.py | 100 | def _artifact_sha256(path,mtime_ns=None,size=None): |
| ai-service/recommendation/schemas.py | 4 | class CategoryCandidate(BaseModel): |
| ai-service/recommendation/schemas.py | 11 | class TargetCandidate(BaseModel): |
| ai-service/recommendation/schemas.py | 23 | class DiagnosisV2Request(BaseModel): |
| ai-service/recommendation/schemas.py | 27 | class DiagnosisV2Response(BaseModel): |
| ai-service/recommendation/schemas.py | 48 | class CatalogSyncResponse(BaseModel): |
| ai-service/training/detection/annotations.py | 7 | def boxes(label, source_names, mapping): |
| ai-service/training/detection/annotations.py | 31 | def image_record(image, label, source, source_names): |
| ai-service/training/detection/archive.py | 10 | def members(package, output, max_bytes, max_files): |
| ai-service/training/detection/archive.py | 31 | def extract_archive(archive, output, max_bytes=2 * 1024**3, max_files=30000): |
| ai-service/training/detection/cli.py | 8 | def load(path): |
| ai-service/training/detection/cli.py | 12 | def parser(): |
| ai-service/training/detection/cli.py | 38 | def main(): |
| ai-service/training/detection/contact_sheet.py | 5 | def contact_sheet(records, output, limit=36): |
| ai-service/training/detection/discovery.py | 9 | def search(query, limit=3): |
| ai-service/training/detection/discovery.py | 24 | def discover(ontology, output): |
| ai-service/training/detection/discovery_request.py | 12 | def main(): |
| ai-service/training/detection/discovery_request.py | 21 | def query(row): |
| ai-service/training/detection/download.py | 12 | def transfer(url, partial, max_bytes, session=None): |
| ai-service/training/detection/download.py | 38 | def download(source, root, max_bytes=512 * 1024**2): |
| ai-service/training/detection/download_request.py | 11 | def main(): |
| ai-service/training/detection/evaluate.py | 7 | def evaluate(weights, dataset, manifest, policy, output): |
| ai-service/training/detection/evaluate.py | 39 | def evaluation_report(manifest, weights, rows, passed, policy, ood, started, metrics): |
| ai-service/training/detection/evaluation_inputs.py | 7 | def validate_evaluation(weights, dataset, manifest, policy): |
| ai-service/training/detection/execute_request.py | 6 | def load(path): |
| ai-service/training/detection/execute_request.py | 10 | def execute_request(stage, request): |
| ai-service/training/detection/export_dataset.py | 8 | def export_dataset(manifest, root): |
| ai-service/training/detection/grouping.py | 6 | def group_records(records, distance=4): |
| ai-service/training/detection/grouping.py | 8 | def find(i): |
| ai-service/training/detection/grouping.py | 13 | def union(a, b): |
| ai-service/training/detection/grouping.py | 42 | def deduplicate(records): |
| ai-service/training/detection/ontology.py | 9 | def normalized(value): |
| ai-service/training/detection/ontology.py | 14 | def related(alias, target): |
| ai-service/training/detection/ontology.py | 18 | def concept(name, aliases, targets, index): |
| ai-service/training/detection/ontology.py | 31 | def build(snapshot, output): |
| ai-service/training/detection/ood_evaluation.py | 5 | def evaluate_negatives(model, manifest, threshold, image_size): |
| ai-service/training/detection/prepare.py | 12 | def scan_source(folder, source): |
| ai-service/training/detection/prepare.py | 40 | def prepare(sources, raw_root, ontology, output, seed=42): |
| ai-service/training/detection/prepare.py | 77 | def quality_report(split, classes, removed, review): |
| ai-service/training/detection/promotion.py | 7 | def candidate(experimental, evaluation, thresholds, output): |
| ai-service/training/detection/ranking.py | 3 | def rank_candidates(classes, sources, target_source_links): |
| ai-service/training/detection/raw_integrity.py | 6 | def verify_raw(folder): |
| ai-service/training/detection/records.py | 9 | def digest(path): |
| ai-service/training/detection/records.py | 17 | def version(value): |
| ai-service/training/detection/records.py | 22 | def write_json(path, value): |
| ai-service/training/detection/records.py | 29 | def resources(root, planned_bytes=0, reserve_bytes=6 * 1024**3, min_ram=512 * 1024**2): |
| ai-service/training/detection/records.py | 42 | def within(root, relative): |
| ai-service/training/detection/registry.py | 7 | def register(run, manifest, ontology, output, model_version, catalog_targets=None): |
| ai-service/training/detection/resume_run.py | 7 | def resume(run, exported, expected_last_sha256): |
| ai-service/training/detection/secure_access.py | 13 | def main(): |
| ai-service/training/detection/source_cache.py | 7 | def source_identity(source): |
| ai-service/training/detection/source_cache.py | 11 | def cached_source(root, source): |
| ai-service/training/detection/source_cache.py | 26 | def verify_cache(folder, report): |
| ai-service/training/detection/source_metadata.py | 12 | def main(): |
| ai-service/training/detection/sources.py | 7 | def source_records(discovery): |
| ai-service/training/detection/sources.py | 23 | def validate_source(source): |
| ai-service/training/detection/sources.py | 35 | def export_link(source): |
| ai-service/training/detection/splitting.py | 6 | def split_records(records, seed=42): |
| ai-service/training/detection/splitting.py | 33 | def assert_disjoint(records): |
| ai-service/training/detection/train_run.py | 9 | def validate_training(manifest, quality, exported, ontology, config): |
| ai-service/training/detection/train_run.py | 32 | def train(manifest, quality, exported, ontology, config, output): |
| customer-app/src/components/diagnosis/DetectionPreview.jsx | 6 | export default function DetectionPreview({ imageUrl, detections = [], onSelectTarget, busy }) { |
| customer-app/src/components/diagnosis/DetectionPreview.test.jsx | 3 | import DetectionPreview from './DetectionPreview'; |
| customer-app/src/components/diagnosis/DetectionPreview.test.jsx | 8 | const select=jest.fn();const view=render(<DetectionPreview imageUrl="https://example.invalid/x.jpg" detections={[object,{...object,id:'object-1'}]} onSelectTarget={select} />); |
| customer-app/src/components/diagnosis/DetectionPreview.test.jsx | 14 | const view=render(<DetectionPreview imageUrl="file:///x.jpg" />); |
| customer-app/src/components/diagnosis/DetectionPreview.test.jsx | 18 | const view=render(<DetectionPreview imageUrl="file:///x.jpg" detections={[object]} />); |
| customer-app/src/components/diagnosis/DetectionPreview.test.jsx | 23 | const select=jest.fn();const view=render(<DetectionPreview imageUrl="file:///x.jpg" detections={[object]} busy onSelectTarget={select} />); |
| customer-app/src/components/diagnosis/DiagnosisChoices.jsx | 6 | import DetectionPreview from './DetectionPreview'; |
| customer-app/src/components/diagnosis/DiagnosisChoices.jsx | 10 | export default function DiagnosisChoices({ result, imageUrl, description = '', onResult, onReset, onRetake, onCategoryPickerToggle }) { |
| customer-app/src/components/diagnosis/DiagnosisChoices.jsx | 27 | {!!(result?.imageUrl \|\| imageUrl) && <DetectionPreview key={result?.imageUrl \|\| imageUrl} imageUrl={result?.imageUrl \|\| imageUrl} detections={result?.detections \|\| []} busy={busy}  |
| customer-app/src/features/home/components/ai-scan/AiScanResultStep.tsx | 20 | export function AiScanResultStep({ |
| customer-app/src/features/home/components/ai-scan/AiScanResultStep.tsx | 28 | const multipleInstances = (result.detections?.length \|\| 0) > 1; |
| customer-app/src/features/home/components/ai-scan/AiScanResultStep.tsx | 29 | const statusEyebrow = multipleInstances ? 'NHIỀU ĐỐI TƯỢNG TRONG ẢNH' : objectTitle |
| customer-app/src/features/home/components/ai-scan/AiScanResultStep.tsx | 32 | const statusTitle = multipleInstances ? 'Chọn đối tượng cần dịch vụ' : objectTitle \|\| (result.recognitionStatus === 'AMBIGUOUS' |
| customer-app/src/features/home/components/ai-scan/AiScanResultStep.tsx | 34 | const statusSub = multipleInstances ? 'Ảnh có nhiều vật thể. Chọn đối tượng bên dưới để xác nhận.' : objectTitle |
| customer-app/src/services/api/ai.types.ts | 1 | export interface FocusBox { |
| customer-app/src/services/api/ai.types.ts | 8 | export interface CandidateItem { |
| customer-app/src/services/api/ai.types.ts | 16 | export interface TargetCandidateItem { |
| customer-app/src/services/api/ai.types.ts | 28 | export interface SuggestedServiceItem { |
| customer-app/src/services/api/ai.types.ts | 43 | export interface ObjectDetection { |
| customer-app/src/services/api/ai.types.ts | 51 | export interface AiDiagnosisResponse { |
| server/scripts/snapshot-detector-catalog.cjs | 11 | async function readCatalog(prisma) { |
| server/scripts/snapshot-detector-catalog.cjs | 30 | async function snapshot(output) { |
| server/src/modules/orders/diagnosis/detector-result.js | 13 | function targetCandidate(candidate, detection, targets, categories, index) { |
| server/src/modules/orders/diagnosis/detector-result.js | 36 | function detectionRow(d, index, targets, categories) { |
| server/src/modules/orders/diagnosis/detector-result.js | 65 | export function detectorResult(ai, targets, categories) { |
| server/src/modules/orders/diagnosis/detector-result.spec.js | 1 | import { detectorResult } from './detector-result'; |
| server/src/modules/orders/diagnosis/detector-result.spec.js | 32 | const r = detectorResult(aiResult([detection]), [target], [category]); |
| server/src/modules/orders/diagnosis/detector-result.spec.js | 43 | detectorResult( |
| server/src/modules/orders/diagnosis/detector-result.spec.js | 50 | detectorResult( |
| server/src/modules/orders/diagnosis/detector-result.spec.js | 57 | detectorResult( |
| server/src/modules/orders/diagnosis/detector-result.spec.js | 64 | detectorResult( |
| server/src/modules/orders/diagnosis/detector-result.spec.js | 72 | const r = detectorResult( |
| server/src/modules/orders/diagnosis/detector-result.spec.js | 82 | detectorResult( |
| server/src/modules/orders/diagnosis/diagnosis-resolver.js | 5 | import { detectorResult } from './detector-result'; |
| server/src/modules/orders/diagnosis/diagnosis-resolver.js | 8 | export async function resolveDiagnosis(prisma, aiClient, input) { |
| server/src/modules/orders/diagnosis/diagnosis-resolver.js | 45 | const detector = detectorResult(ai, targets, categories); |


## Outputs

| Path | Bytes at index generation |
|---|---|
| docs/ai-object-detection-implementation/00-executive-summary.md | 3769 |
| docs/ai-object-detection-implementation/01-detector-ontology.md | 25487 |
| docs/ai-object-detection-implementation/02-dataset-discovery.md | 1373 |
| docs/ai-object-detection-implementation/03-dataset-sources-and-license.md | 1651 |
| docs/ai-object-detection-implementation/04-dataset-preprocessing.md | 2470 |
| docs/ai-object-detection-implementation/05-dataset-split-and-leakage.md | 1434 |
| docs/ai-object-detection-implementation/06-training-environment.md | 1252 |
| docs/ai-object-detection-implementation/07-training-methodology.md | 1873 |
| docs/ai-object-detection-implementation/08-model-evaluation.md | 1900 |
| docs/ai-object-detection-implementation/09-hybrid-ai-architecture.md | 1563 |
| docs/ai-object-detection-implementation/10-backend-integration.md | 1236 |
| docs/ai-object-detection-implementation/11-customer-app-integration.md | 1300 |
| docs/ai-object-detection-implementation/12-testing-results.md | 2262 |
| docs/ai-object-detection-implementation/13-customer-app-acceptance.md | 2436 |
| docs/ai-object-detection-implementation/14-model-versioning-and-rollback.md | 1449 |
| docs/ai-object-detection-implementation/15-retraining-guide.md | 1206 |
| docs/ai-object-detection-implementation/16-limitations-and-blockers.md | 2851 |
| docs/ai-object-detection-implementation/17-evidence-index.md | 26482 |
| docs/ai-object-detection-implementation/MASTER-IMPLEMENTATION-REPORT.md | 80406 |
| docs/ai-object-detection-implementation/README.md | 4838 |
| docs/ai-object-detection-implementation/TASK-CHECKLIST.md | 8790 |
| docs/ai-object-detection-implementation/acceptance-policy.json | 432 |
| docs/ai-object-detection-implementation/air-conditioner-download-request.json | 1007 |
| docs/ai-object-detection-implementation/catalog-snapshot.json | 530173 |
| docs/ai-object-detection-implementation/class-distribution.json | 265 |
| docs/ai-object-detection-implementation/class-mapping.json | 78153 |
| docs/ai-object-detection-implementation/customer-acceptance.csv | 196 |
| docs/ai-object-detection-implementation/data-quality-report.json | 1113 |
| docs/ai-object-detection-implementation/dataset-candidate-ranking.json | 14724 |
| docs/ai-object-detection-implementation/dataset-readiness-per-class.json | 14778 |
| docs/ai-object-detection-implementation/dataset-source-manifest.json | 6673 |
| docs/ai-object-detection-implementation/dataset-version-manifest.json | 707 |
| docs/ai-object-detection-implementation/detector-ontology.json | 78275 |
| docs/ai-object-detection-implementation/downloaded-source-manifest.json | 2094 |
| docs/ai-object-detection-implementation/duplicate-report.json | 7070 |
| docs/ai-object-detection-implementation/environment-report.json | 615 |
| docs/ai-object-detection-implementation/evaluation-report.json | 386 |
| docs/ai-object-detection-implementation/evidence/air-download-recovery.json | 361 |
| docs/ai-object-detection-implementation/evidence/air-download.json | 97 |
| docs/ai-object-detection-implementation/evidence/air-empty-label-review.jpg | 46963 |
| docs/ai-object-detection-implementation/evidence/air-preview-records.json | 259947 |
| docs/ai-object-detection-implementation/evidence/air-samples-boxes.jpg | 243453 |
| docs/ai-object-detection-implementation/evidence/air-structural-audit.json | 2139 |
| docs/ai-object-detection-implementation/evidence/backend-build-final.txt | 97 |
| docs/ai-object-detection-implementation/evidence/backend-build.txt | 97 |
| docs/ai-object-detection-implementation/evidence/backend-lint.txt | 66951 |
| docs/ai-object-detection-implementation/evidence/backend-regression-final.txt | 1329 |
| docs/ai-object-detection-implementation/evidence/backend-regression.txt | 1312 |
| docs/ai-object-detection-implementation/evidence/backend-tests.txt | 1135 |
| docs/ai-object-detection-implementation/evidence/cache-reuse-runtime.json | 429 |
| docs/ai-object-detection-implementation/evidence/catalog-snapshot-after.json | 530173 |
| docs/ai-object-detection-implementation/evidence/cloud-bundle.json | 213 |
| docs/ai-object-detection-implementation/evidence/customer-build-final.txt | 6658 |
| docs/ai-object-detection-implementation/evidence/customer-build.txt | 6652 |
| docs/ai-object-detection-implementation/evidence/customer-regression-final.txt | 5154 |
| docs/ai-object-detection-implementation/evidence/customer-regression.txt | 8290 |
| docs/ai-object-detection-implementation/evidence/customer-tests.txt | 1177 |
| docs/ai-object-detection-implementation/evidence/customer-typecheck-final.txt | 0 |
| docs/ai-object-detection-implementation/evidence/customer-typecheck.txt | 0 |
| docs/ai-object-detection-implementation/evidence/discovery/air_conditioner.json | 110 |
| docs/ai-object-detection-implementation/evidence/discovery/air_fryer.json | 98 |
| docs/ai-object-detection-implementation/evidence/discovery/air_purifier.json | 104 |
| docs/ai-object-detection-implementation/evidence/discovery/automatic_gate.json | 108 |
| docs/ai-object-detection-implementation/evidence/discovery/blender.json | 94 |
| docs/ai-object-detection-implementation/evidence/discovery/carpet.json | 92 |
| docs/ai-object-detection-implementation/evidence/discovery/ceiling_fan.json | 102 |
| docs/ai-object-detection-implementation/evidence/discovery/chandelier.json | 100 |
| docs/ai-object-detection-implementation/evidence/discovery/circuit_breaker.json | 110 |
| docs/ai-object-detection-implementation/evidence/discovery/coffee_machine.json | 108 |
| docs/ai-object-detection-implementation/evidence/discovery/dehumidifier.json | 104 |
| docs/ai-object-detection-implementation/evidence/discovery/dishwasher.json | 100 |
| docs/ai-object-detection-implementation/evidence/discovery/display_refrigerator.json | 120 |
| docs/ai-object-detection-implementation/evidence/discovery/doorbell.json | 96 |
| docs/ai-object-detection-implementation/evidence/discovery/electric_kettle.json | 110 |
| docs/ai-object-detection-implementation/evidence/discovery/electric_meter.json | 108 |
| docs/ai-object-detection-implementation/evidence/discovery/electric_pressure_cooker.json | 128 |
| docs/ai-object-detection-implementation/evidence/discovery/electrical_panel.json | 112 |
| docs/ai-object-detection-implementation/evidence/discovery/electrical_wire.json | 110 |
| docs/ai-object-detection-implementation/evidence/discovery/emergency_light.json | 110 |
| docs/ai-object-detection-implementation/evidence/discovery/ev_charger.json | 100 |
| docs/ai-object-detection-implementation/evidence/discovery/evaporative_cooler.json | 116 |
| docs/ai-object-detection-implementation/evidence/discovery/exit_sign.json | 98 |
| docs/ai-object-detection-implementation/evidence/discovery/faucet.json | 92 |
| docs/ai-object-detection-implementation/evidence/discovery/float_valve.json | 102 |
| docs/ai-object-detection-implementation/evidence/discovery/floor_drain.json | 102 |
| docs/ai-object-detection-implementation/evidence/discovery/flower_bed.json | 100 |
| docs/ai-object-detection-implementation/evidence/discovery/food_mixer.json | 100 |
| docs/ai-object-detection-implementation/evidence/discovery/freezer.json | 94 |
| docs/ai-object-detection-implementation/evidence/discovery/gas_stove.json | 98 |
| docs/ai-object-detection-implementation/evidence/discovery/hedge.json | 90 |
| docs/ai-object-detection-implementation/evidence/discovery/induction_cooktop.json | 114 |
| docs/ai-object-detection-implementation/evidence/discovery/infrared_cooktop.json | 112 |
| docs/ai-object-detection-implementation/evidence/discovery/inverter.json | 96 |
| docs/ai-object-detection-implementation/evidence/discovery/iron.json | 88 |
| docs/ai-object-detection-implementation/evidence/discovery/irrigation_sprinkler.json | 120 |
| docs/ai-object-detection-implementation/evidence/discovery/juicer.json | 92 |
| docs/ai-object-detection-implementation/evidence/discovery/junction_box.json | 104 |
| docs/ai-object-detection-implementation/evidence/discovery/lawn.json | 88 |
| docs/ai-object-detection-implementation/evidence/discovery/light_bulb.json | 100 |
| docs/ai-object-detection-implementation/evidence/discovery/light_switch.json | 104 |
| docs/ai-object-detection-implementation/evidence/discovery/lightning_rod.json | 106 |
| docs/ai-object-detection-implementation/evidence/discovery/manhole.json | 94 |
| docs/ai-object-detection-implementation/evidence/discovery/microwave.json | 98 |
| docs/ai-object-detection-implementation/evidence/discovery/outdoor_light.json | 106 |
| docs/ai-object-detection-implementation/evidence/discovery/oven.json | 88 |
| docs/ai-object-detection-implementation/evidence/discovery/potted_plant.json | 104 |
| docs/ai-object-detection-implementation/evidence/discovery/power_adapter.json | 106 |
| docs/ai-object-detection-implementation/evidence/discovery/power_outlet.json | 104 |
| docs/ai-object-detection-implementation/evidence/discovery/range_hood.json | 100 |
| docs/ai-object-detection-implementation/evidence/discovery/refrigerator.json | 118 |
| docs/ai-object-detection-implementation/evidence/discovery/relay.json | 104 |
| docs/ai-object-detection-implementation/evidence/discovery/rice_cooker.json | 116 |
| docs/ai-object-detection-implementation/evidence/discovery/robot_vacuum.json | 118 |
| docs/ai-object-detection-implementation/evidence/discovery/roller_shutter.json | 122 |
| docs/ai-object-detection-implementation/evidence/discovery/sensor.json | 106 |
| docs/ai-object-detection-implementation/evidence/discovery/septic_tank.json | 116 |
| docs/ai-object-detection-implementation/evidence/discovery/shower_head.json | 116 |
| docs/ai-object-detection-implementation/evidence/discovery/sink.json | 102 |
| docs/ai-object-detection-implementation/evidence/discovery/solar_panel.json | 116 |
| docs/ai-object-detection-implementation/evidence/discovery/standing_fan.json | 118 |
| docs/ai-object-detection-implementation/evidence/discovery/summary.json | 10444 |
| docs/ai-object-detection-implementation/evidence/discovery/toilet.json | 106 |
| docs/ai-object-detection-implementation/evidence/discovery/toilet_cistern.json | 122 |
| docs/ai-object-detection-implementation/evidence/discovery/tree.json | 102 |
| docs/ai-object-detection-implementation/evidence/discovery/tumble_dryer.json | 118 |
| docs/ai-object-detection-implementation/evidence/discovery/ups.json | 100 |
| docs/ai-object-detection-implementation/evidence/discovery/vacuum_cleaner.json | 122 |
| docs/ai-object-detection-implementation/evidence/discovery/vegetable_garden.json | 126 |
| docs/ai-object-detection-implementation/evidence/discovery/ventilation_fan.json | 124 |
| docs/ai-object-detection-implementation/evidence/discovery/voltage_stabilizer.json | 130 |
| docs/ai-object-detection-implementation/evidence/discovery/wall_fan.json | 110 |
| docs/ai-object-detection-implementation/evidence/discovery/washing_machine.json | 124 |
| docs/ai-object-detection-implementation/evidence/discovery/water_dispenser.json | 124 |
| docs/ai-object-detection-implementation/evidence/discovery/water_filter.json | 118 |
| docs/ai-object-detection-implementation/evidence/discovery/water_heater.json | 118 |
| docs/ai-object-detection-implementation/evidence/discovery/water_pipe.json | 114 |
| docs/ai-object-detection-implementation/evidence/discovery/water_pump.json | 114 |
| docs/ai-object-detection-implementation/evidence/discovery/water_tank.json | 114 |
| docs/ai-object-detection-implementation/evidence/discovery-inputs.json | 3506 |
| docs/ai-object-detection-implementation/evidence/discovery-interpretation.json | 267 |
| docs/ai-object-detection-implementation/evidence/new-files-format.txt | 154 |
| docs/ai-object-detection-implementation/evidence/new-files-lint.txt | 0 |
| docs/ai-object-detection-implementation/evidence/official-pretrained-metadata.json | 297 |
| docs/ai-object-detection-implementation/evidence/outlet-download.json | 133 |
| docs/ai-object-detection-implementation/evidence/outlet-sample-records.json | 38482 |
| docs/ai-object-detection-implementation/evidence/outlet-samples-boxes.jpg | 177913 |
| docs/ai-object-detection-implementation/evidence/outlet-structural-audit.json | 3562 |
| docs/ai-object-detection-implementation/evidence/output-validation.json | 1466 |
| docs/ai-object-detection-implementation/evidence/preflight.json | 1146 |
| docs/ai-object-detection-implementation/evidence/pretrained-integrity.json | 325 |
| docs/ai-object-detection-implementation/evidence/previous15-tests.txt | 2211 |
| docs/ai-object-detection-implementation/evidence/python-tests-final.txt | 278 |
| docs/ai-object-detection-implementation/evidence/python-tests.txt | 273 |
| docs/ai-object-detection-implementation/evidence/resolver-lint-final.txt | 41175 |
| docs/ai-object-detection-implementation/evidence/roboflow-auth-v2.json | 193 |
| docs/ai-object-detection-implementation/evidence/roboflow-auth-v3.json | 222 |
| docs/ai-object-detection-implementation/evidence/roboflow-auth.json | 159 |
| docs/ai-object-detection-implementation/evidence/roboflow-help.txt | 36334 |
| docs/ai-object-detection-implementation/evidence/runtime-after.json | 956 |
| docs/ai-object-detection-implementation/evidence/runtime-final.json | 718 |
| docs/ai-object-detection-implementation/evidence/sdk-install.txt | 1614 |
| docs/ai-object-detection-implementation/evidence/secret-scan.json | 55 |
| docs/ai-object-detection-implementation/evidence/smoke-model-load.json | 347 |
| docs/ai-object-detection-implementation/evidence/smoke-results.csv | 294 |
| docs/ai-object-detection-implementation/evidence/smoke-training-result.json | 1104 |
| docs/ai-object-detection-implementation/evidence/smoke-training.txt | 8114 |
| docs/ai-object-detection-implementation/evidence/source-metadata.json | 3783 |
| docs/ai-object-detection-implementation/evidence/task-owned-code.json | 2622 |
| docs/ai-object-detection-implementation/evidence/test-summary.json | 524 |
| docs/ai-object-detection-implementation/evidence/workspace-before.txt | 6330 |
| docs/ai-object-detection-implementation/feature-flags.json | 335 |
| docs/ai-object-detection-implementation/main-readiness/class-distribution.json | 2 |
| docs/ai-object-detection-implementation/main-readiness/data-quality-report.json | 312 |
| docs/ai-object-detection-implementation/main-readiness/dataset-version-manifest.json | 707 |
| docs/ai-object-detection-implementation/main-readiness/duplicate-report.json | 2 |
| docs/ai-object-detection-implementation/main-readiness/review-queue.json | 305 |
| docs/ai-object-detection-implementation/main-readiness/split-manifest.json | 2 |
| docs/ai-object-detection-implementation/model-manifest.json | 14569 |
| docs/ai-object-detection-implementation/ontology-report.md | 14699 |
| docs/ai-object-detection-implementation/ontology-v1/class-mapping.json | 80107 |
| docs/ai-object-detection-implementation/ontology-v1/detector-ontology.json | 80229 |
| docs/ai-object-detection-implementation/ontology-v1/target-coverage.csv | 10773 |
| docs/ai-object-detection-implementation/ontology-v2/class-mapping.json | 78153 |
| docs/ai-object-detection-implementation/ontology-v2/detector-ontology.json | 78275 |
| docs/ai-object-detection-implementation/ontology-v2/target-coverage.csv | 10748 |
| docs/ai-object-detection-implementation/outlet-download-request.json | 898 |
| docs/ai-object-detection-implementation/review-queue.json | 5507 |
| docs/ai-object-detection-implementation/smoke-data-quality.json | 306 |
| docs/ai-object-detection-implementation/smoke-dataset-manifest.json | 5999 |
| docs/ai-object-detection-implementation/smoke-ontology.json | 80241 |
| docs/ai-object-detection-implementation/smoke-training-config.json | 573 |
| docs/ai-object-detection-implementation/smoke-training-request.json | 678 |
| docs/ai-object-detection-implementation/source-license-report.md | 509 |
| docs/ai-object-detection-implementation/split-manifest.json | 2 |
| docs/ai-object-detection-implementation/target-coverage.csv | 10748 |
| docs/ai-object-detection-implementation/training-configuration.json | 393 |


## Các bằng chứng chính

- Catalog trước/sau cùng checksum;READ ONLY=on.
- SDK auth-v3,metadata4nguồn,2downloadthật và cache-reuse có nguyên vẹn raw hashes.
- Source/readme licenses,quality/duplicates/review queue và contact sheets được tách khỏi training approval.
- Smoke log,training-record,CSV và real model-load;không independent metrics.
- python-tests-final,previous15-tests,backend-regression-final,customer-regression-final,build/typecheck/lint logs có trạng thái thật;resolver-lint-final FAIL formatting được giữ.
- runtime-final detector DISABLED,CLIP/classifieronline;output-validation xác nhận không đổi reports/weights cũ.
- secret-scan:không lưu key vào code/docs.
- task-owned-code.json phân biệt phạm vi task với những thay đổi sẵn có;không commit/push.


# Task checklist

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

COMPLETED chỉ áp dụng tiêu chí thực thi được ghi; không nghĩa toàn bộ DoDđạt. IN_PROGRESS/BLOCKED giữ nguyên cho phần pipeline chưa có dữ liệu/modelđạt.

| Task | Scope | Dependency | Priority | Status | Acceptance Criteria | Evidence | Output | Blocker |
|---|---|---|---|---|---|---|---|---|
| DET-01 | Catalog snapshot | PHASE0 | P0 | COMPLETED | User-request task criteria;execution evidence required | catalog-snapshot.json;READONLYon | Catalog snapshot | None in executed scope |
| DET-02 | Ontology generation | DET-01 | P0 | COMPLETED | User-request task criteria;execution evidence required | detector-ontology.json,v2,76 concepts | Ontology generation | None in executed scope |
| DET-03 | Versioned class mapping | DET-02 | P0 | IN_PROGRESS | User-request task criteria;execution evidence required | class-mapping.json;UUIDfixturetests | Versioned class mapping | Data/approval/independent evaluation or live candidate pending;see16 |
| DET-04 | Roboflow access | DET-01 | P0 | COMPLETED | User-request task criteria;execution evidence required | auth-v3;2downloads | Roboflow access | None in executed scope |
| DET-05 | Dataset discovery | DET-04 | P0 | BLOCKED | User-request task criteria;execution evidence required | 78 queries:50empty/28failure | Dataset discovery | Data/approval/independent evaluation or live candidate pending;see16 |
| DET-06 | Source approval | DET-05 | P0 | IN_PROGRESS | User-request task criteria;execution evidence required | READMECCBY4;perimageunknown | Source approval | Data/approval/independent evaluation or live candidate pending;see16 |
| DET-07 | Data/resource plan | DET-06 | P0 | COMPLETED | User-request task criteria;execution evidence required | 500positive/class,.1negativegoals;notunique-totalclaim | Data/resource plan | None in executed scope |
| DET-08 | Bounded downloads | DET-07 | P0 | COMPLETED | User-request task criteria;execution evidence required | air/outletdownloadreports;resumeziptests | Bounded downloads | None in executed scope |
| DET-09 | Resource guards | DET-08 | P0 | COMPLETED | User-request task criteria;execution evidence required | environment-report;budgetsmoke | Resource guards | None in executed scope |
| DET-10 | Annotation normalization | DET-09 | P0 | IN_PROGRESS | User-request task criteria;execution evidence required | 11,436validpositivecandidates;22review | Annotation normalization | Data/approval/independent evaluation or live candidate pending;see16 |
| DET-11 | Annotation completeness | DET-10 | P0 | BLOCKED | User-request task criteria;execution evidence required | 7emptylabelscontainAC | Annotation completeness | Data/approval/independent evaluation or live candidate pending;see16 |
| DET-12 | Dedup/grouping | DET-11 | P0 | IN_PROGRESS | User-request task criteria;execution evidence required | 6pixeldups;324heuristicgroups | Dedup/grouping | Data/approval/independent evaluation or live candidate pending;see16 |
| DET-13 | Negatives | DET-12 | P0 | BLOCKED | User-request task criteria;execution evidence required | 0approvednegative | Negatives | Data/approval/independent evaluation or live candidate pending;see16 |
| DET-14 | Quality report/contact sheets | DET-13 | P0 | COMPLETED | User-request task criteria;execution evidence required | data-quality-report;3sheets | Quality report/contact sheets | None in executed scope |
| DET-15 | Independent split | DET-14 | P0 | BLOCKED | User-request task criteria;execution evidence required | mainNOT_EVALUATED;smokeonly | Independent split | Data/approval/independent evaluation or live candidate pending;see16 |
| DET-16 | Train-only augmentation | DET-15 | P0 | IN_PROGRESS | User-request task criteria;execution evidence required | trainertrainaugment;rawaugunknown | Train-only augmentation | Data/approval/independent evaluation or live candidate pending;see16 |
| DET-17 | Model source selection | DET-16 | P0 | COMPLETED | User-request task criteria;execution evidence required | officialchecksumbyteidentical | Model source selection | None in executed scope |
| DET-18 | Compute/smoke | DET-17 | P0 | COMPLETED | User-request task criteria;execution evidence required | isolatedenv;CPU1 epoch | Compute/smoke | None in executed scope |
| DET-19 | Training strategy | DET-18 | P0 | IN_PROGRESS | User-request task criteria;execution evidence required | 76proposed,0mainready | Training strategy | Data/approval/independent evaluation or live candidate pending;see16 |
| DET-20 | Actual training | DET-14,DET-15 | P0 | IN_PROGRESS | User-request task criteria;execution evidence required | 1 epoch4images,notmain | Actual training | Data/approval/independent evaluation or live candidate pending;see16 |
| DET-21 | Baseline | DET-14,DET-15 | P0 | BLOCKED | User-request task criteria;execution evidence required | noindependentbaseline | Baseline | Data/approval/independent evaluation or live candidate pending;see16 |
| DET-22 | Independent evaluation | DET-14,DET-15 | P0 | BLOCKED | User-request task criteria;execution evidence required | evaluation-report=null | Independent evaluation | Data/approval/independent evaluation or live candidate pending;see16 |
| DET-23 | Acceptance criteria | DET-22 | P0 | IN_PROGRESS | User-request task criteria;execution evidence required | policyapprovedfalse | Acceptance criteria | Data/approval/independent evaluation or live candidate pending;see16 |
| DET-24 | Registry | DET-23 | P0 | IN_PROGRESS | User-request task criteria;execution evidence required | smokeregistryEXPERIMENTAL | Registry | Data/approval/independent evaluation or live candidate pending;see16 |
| DET-25 | Detector integration | DET-24 | P0 | IN_PROGRESS | User-request task criteria;execution evidence required | loader31 tests,liveflagoff | Detector integration | Data/approval/independent evaluation or live candidate pending;see16 |
| DET-26 | Conditional hybrid | DET-25 | P0 | IN_PROGRESS | User-request task criteria;execution evidence required | fallbacktests,unbenchmarkedrealcandidate | Conditional hybrid | Data/approval/independent evaluation or live candidate pending;see16 |
| DET-27 | Object-first backend | DET-26 | P0 | COMPLETED | User-request task criteria;execution evidence required | 66backendtests;noautoselection | Object-first backend | None in executed scope |
| DET-28 | Compatible API | DET-27 | P0 | COMPLETED | User-request task criteria;execution evidence required | optionalfields;55mobiletests | Compatible API | None in executed scope |
| DET-29 | Reuse Customer UI | DET-28 | P1 | COMPLETED | User-request task criteria;execution evidence required | previewinserted,existingflowtests | Reuse Customer UI | None in executed scope |
| DET-30 | Detection UI | DET-25,DET-28 | P1 | IN_PROGRESS | User-request task criteria;execution evidence required | box/multicardsmocktests;realcandidateblocked | Detection UI | Data/approval/independent evaluation or live candidate pending;see16 |
| DET-31 | Service boundary | DET-30 | P1 | COMPLETED | User-request task criteria;execution evidence required | 66 tests;servicepriceDB | Service boundary | None in executed scope |
| DET-32 | Data tests | DET-31 | P1 | IN_PROGRESS | User-request task criteria;execution evidence required | 31 fixture tests;rawaudits | Data tests | Data/approval/independent evaluation or live candidate pending;see16 |
| DET-33 | Model adapter tests | DET-25,DET-28 | P1 | IN_PROGRESS | User-request task criteria;execution evidence required | loaderhash/class/task/timeouttests;nocandidate | Model adapter tests | Data/approval/independent evaluation or live candidate pending;see16 |
| DET-34 | Backend tests | DET-33 | P1 | IN_PROGRESS | User-request task criteria;execution evidence required | 66logicregression;liveuploadnotrun | Backend tests | Data/approval/independent evaluation or live candidate pending;see16 |
| DET-35 | Customer automated checks | DET-25,DET-28 | P1 | COMPLETED | User-request task criteria;execution evidence required | 55 tests;tsc;webexport | Customer automated checks | None in executed scope |
| DET-36 | Candidate activation | DET-25,DET-28 | P1 | BLOCKED | User-request task criteria;execution evidence required | healthDISABLED,norelease | Candidate activation | Data/approval/independent evaluation or live candidate pending;see16 |
| DET-37 | Acceptance template | DET-36 | P1 | COMPLETED | User-request task criteria;execution evidence required | customer-acceptance.csv;noautopass | Acceptance template | None in executed scope |
| DET-38 | Retraining guide | DET-37 | P1 | COMPLETED | User-request task criteria;execution evidence required | 15-retraining-guide.md | Retraining guide | None in executed scope |

