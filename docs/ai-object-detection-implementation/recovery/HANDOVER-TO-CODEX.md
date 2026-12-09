<!-- CODEX_V2_RESEARCH_RECOVERY_2026_12_06 -->
## Current efficient recovery — 06/12/2026

Current **35 COMPLETED /15 IN_PROGRESS /5 BLOCKED**. This block supersedes historical snapshots below. Authoritative [current quality audit](codex-evidence/v2-efficient-quality-audit.json), [accepted manifest pointer/counts](codex-evidence/v2-efficient-acceptance-summary.json), [checkpoint](checkpoint.json).

Scope remains RESEARCH_ONLY. Current review version `e7be21356a0399319890e5294f0becfc7937c772b31e7319cb1b337b590922a6`; accepted version `2cef932cb80974f18f35b619041c9de903bf8d60d20eedc6f2236cedf06b6079`. Use `.detector-data/v2-recovery-20261206/accepted-images-2cef932cb809-e7be2135.json` and versioned rights `.detector-data/v2-recovery-20261206/research-rights-e7be21356a03.json`. Original 1946-row preview is an immutable input snapshot, not current acceptance. 33 APPROVED (30 positive +3 negative), 1721 REVIEW_REQUIRED, 130 EXCLUDED, 38 QUARANTINED, 24 RESERVED_HOLDOUT, 0 RAW_CANDIDATE.

Executed **46 native full-frame reviews**,26 new approvals (25 positive with36 manually replaced/refined boxes +1 corrected negative). Approved positives/class: AC13,outlet13,faucet5,sink5,fridge3,toilet2,microwave1,fan1,blender0,washer0. Multi-class counts overlap. Approved negatives3. Confirmed source error `oi-train-33c9e360f7518634`: Wii LAN adapter with Ethernet jack is not a mains outlet; corrected to hard negative in derived accepted manifest only.

All121 prior cases now have dispositions:4 repaired/approved,114 excluded from current export,3 RESERVED_V4 pending independent ground-truth review. Exclusion is not a repaired annotation. All25 protected-v3 matches quarantined. Ten conflicting groups/140 rows assigned wholly to training in derived V2;41 assignments changed,0 remaining cross-split conflicts in eligible derived pool. Original datasets/old splits untouched. Final export/split coverage gate is not passed.

Recovered136 per-image OI grants by exact author/profile/license join to cached official CSV; image rights only. Other13 legacy LVIS rights still need evidence. Versioned rights retain research/commercial image distinctions; no commercial release. Annotation assistant used existing official YOLOv8n on8 training-review images (17 proposals); all8 overlays visually reviewed,4 manually repaired/approved,4 excluded,0 automatic approvals. It misses6 target classes and made concrete false suggestions; no demonstrated human-time speedup. Grounding DINO/YOLO-World licenses/capability assessed, not benchmarked. **No V3/V4 inference**; the older350-image acquisition aggregate now discloses this later training-only pilot.

Roboflow current process and checked `.env` files have no API key. Public metadata reassessed9 candidates; no new photo-rights chain cleared. No key requested or printed, no new image download, no source retry after429. See [source reassessment/pilot protocol](codex-evidence/v2-efficient-source-reassessment.json). Do not download30–50 until original-image rights/lineage are established; then measure domain/annotation acceptance before expansion. Do not resume LVIS street-scale acquisition.

**Exact next work:**
1. Continue cached REVIEW_REQUIRED frames by domestic target fit; priority AC/outlet/faucet/sink/fridge. Review all10 co-occurring classes and native boxes. Record APPROVED or explicit EXCLUDED; no approval from an absent prediction.34 first targeted reviews plus12 further outlet reviews were not random source pilots; yields cannot be generalized.
2. Preserve current24 V4 IDs outside training/tuning.3 known cases belong there; independent visual ground truth may be completed without model assistance. V4 coverage remains incomplete/unlocked. Never re-open V3 images/predictions.
3. Preserve per-image rights and all creator components when expanding acceptance.13 legacy LVIS rights remain quarantined. Keep group assignment to train for the10 conflicted components, and require final full-pool leakage audit before export.
4. Re-run `PYTHONPATH=ai-service ai-service/.venv-detector/bin/python -m training.detection.v2_acceptance` only with matching parent review/manual evidence; produces content-versioned snapshots. Do not overwrite old manifests or assume original preview's1939 quarantine count is current. If parent pool changes, recompute grouping/protection and consciously rebase reviews.
5. No v2 ZIP/new notebook/GPU request until accepted counts/completeness/negative/rights/independence pass. No more V1 epochs; no activation. Existing model/CLIP app unchanged.

Verified: **105 detector/data tests +14 AI tests PASS**; code syntax/size PASS;8 immutable pins match; `git diff --check` PASS. No local dataset write descriptors at audit; 11.47 GiB free. [Verification](codex-evidence/v2-efficient-execution-verification.json).

<!-- END_CODEX_V2_RESEARCH_RECOVERY_2026_12_06 -->

<!-- GEMINI_CONTINUATION_2026_12_06 -->
## Post-GPU Continuation & Handover Update — 06/12/2026

- **Tracker & Integrity**: **38 COMPLETED / 12 IN_PROGRESS / 5 BLOCKED** (`FT-EXECUTION-TRACKER.md`, `checkpoint.json`; `FT-015` explicitly reverted to `IN_PROGRESS`; `FT-034` & `FT-052..054` `COMPLETED`). Personal Colab T4 untouched, zero duplicate training, all 6 immutable SHA-256 pins preserved bit-for-bit (`a2bc65ca...`, `ae1aa576...`, `c5b84289...`, `fd8ff59c...`, `f9b36cd6...`, `88abfbbb...`), `NO_ACTIVE_TRAINING`, `OBJECT_DETECTOR_ENABLED=false`.
- **Task 1 & 2 (GPU Export Intake & Validation Analysis)**: Imported & verified `/home/vanvi/Downloads/fixgo-mc10-gpu-export-20261205T210636013420Z.zip` (`archiveSha256: e6c2639b...`, `VERIFIED_EXPERIMENTAL_IMPORT`, `45/45` epochs T4, `best.pt` `b85ebbd8...`). `gpu-val-quality-analysis.json` (`581` val imgs) shows Stage1 `0.6330` -> Stage2 `0.6699` -> GPU 45ep `best.pt`/`last.pt` `0.6712` AP50 (`0.4705` AP50-95, `thr=0.35`, `microP=0.7282`, `microR=0.6220`, `macroF1=0.6865`), plateauing after ep 15 with small-object recall deficit (`143/349` small vs `287/355` large; `power_outlet:small=16.7%`), COCO-vs-OI gap (`16.3%` vs `77.8%`), and V1 `air_conditioner` scarcity (`175` train imgs).
- **Task 3 & 6 (Locked 529-Img Fresh v3 Holdout & Single-Shot Evaluation)**: Locked `.detector-data/fresh-independent-v3-locked.json` (`2026-12-06T00:14:19Z`, `version: 911efbeb...`, `529` imgs: `AC 50`, `blender 52`, `fan 57`, `faucet 87`, `microwave 62`, `outlet 66`, `fridge 66`, `sink 78`, `toilet 52`, `washer 51`, + `68` OOD, `0` leakage, `modelInferencePerformed=false`) and ran single-shot `gpu_final_evaluation` ONCE -> **`P=0.6806`, `R=0.5609`, `mAP50=0.5897`, `mAP50-95=0.3547`, `OOD FPR=0.2206` (`77.94%` rejection), `45.33 ms`**. Per-class `mAP50`: `faucet 28.86%`, `AC 36.12%` (`R=19.72%`), `sink 36.28%`, `outlet 42.31%`, `fan 65.33%`, `blender 71.75%`, `fridge 74.30%`, `microwave 77.54%`, `washer 77.97%`, `toilet 79.22%`. `acceptancePassed=false`, `fixgo-verified-selection-b85ebbd82a0c` stays **`EXPERIMENTAL`**, `activated=false`. **Never re-run on `fresh-independent-v3-locked.json`**; future V2 retraining requires a fresh holdout v4.
- **Task 4 & Next Actions**: `v2-dataset-recovery-summary.json` builds non-mutating V2 (`108/135` Flickr oEmbed, `+136` OI, `+13` LVIS, `+63` visually purified hard negs dropping `21` unboxed FixGo tiles -> `v2CombinedCommercial=1,536` imgs w/ `AC=16`, `exportAndTrainingReady=false`). Next iteration must expand clean commercial `air_conditioner` (`16` -> `>=150-250`) and screen OI partial labels before V2 export & GPU retrain. `85/85` detection/v2 tests & `14/14` AI tests PASS.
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

Các lệnh chạy từ repository root, khi artifact mới đã tải về (không tạo training/runtime):

```bash
PYTHONPATH=ai-service ai-service/.venv-detector/bin/python -m training.detection.gpu_receive --report docs/ai-object-detection-implementation/recovery/codex-evidence/gpu-export-discovery.json
# Nếu tên ZIP khác pattern, truyền chính xác đường dẫn ZIP làm positional argument.
# Có SHA từ nguồn gửi độc lập: dùng gpu_import ARCHIVE --sha256 EXPECTED_SHA để đối chiếu.
```

`import-verification.json` trong `.detector-data/gpu-imports/<archiveSHA>/` phải có `VERIFIED_EXPERIMENTAL_IMPORT`; inspect-only không cho selection. SHA tự tính phát hiện thay đổi, không tự xác thực danh tính publisher. Runtime CUDA/GPU là consistency evidence từ export, không phải hardware attestation. Chưa có export thực tế: các guard được kiểm bằng fixtures và checkpoint local, không giả lập GPU outcome.

Sau khi đã có curator manifest thực sự đủ quality gate, khóa holdout trước chọn model/threshold. Các lệnh dưới đây là bước có điều kiện, **chưa thực thi trên fresh**:

```bash
PYTHONPATH=ai-service ai-service/.venv-detector/bin/python -m training.detection.fresh_holdout_lock PATH_TO_APPROVED_CURATOR_MANIFEST --output .detector-data/fresh-independent-v2-locked.json
PYTHONPATH=ai-service ai-service/.venv-detector/bin/python -m training.detection.gpu_model_selection .detector-data/gpu-imports/ARCHIVE_SHA --output .detector-data/gpu-selection/selection-lock.json
PYTHONPATH=ai-service ai-service/.venv-detector/bin/python -m training.detection.gpu_final_evaluation --selection .detector-data/gpu-selection/selection-lock.json --holdout .detector-data/fresh-independent-v2-locked.json --output .detector-data/gpu-final/UNIQUE_RUN_ID
```

Lock từ chối thiếu approved all-class labels, rights VERIFIED, independence VERIFIED, dưới 50 positives/class hoặc 20 negatives, hash/near/group overlap, prior inference. Lock không ghi đè file cũ. Disclosure ledger `.detector-data/fresh-disclosure-ledger` tiêu thụ image identities trước inference kể cả lần chạy lỗi; không tự xóa ledger/retry. Final workflow giữ proposed gates, khóa fixed640/NMS.6/match.5; chỉ chuẩn bị CANDIDATE khi metrics + approval + data review đều pass; không activate.

Tái tạo correction draft riêng bằng `PYTHONPATH=ai-service ai-service/.venv-detector/bin/python -m training.detection.correction_draft`; tái tạo combined overlap inventory bằng module `training.detection.fresh_inventory`. Không chạy lại network acquisition khi nguồn đang rate limited. Optional metadata parser: dependencies riêng `ai-service/training/detection/requirements-audit.txt`; không đổi training runtime.

Evidence mới trong `recovery/codex-evidence/`: `fresh-inventory-audit.json` (587 records/19.062 references/10 overlap rows), `commons-visual-curation.json`, `manual-holdout-annotations.json`, `ood-lookalike-candidates.json`, `openimages-holdout-expansion.json`, `legacy-evaluation-negative-review.json`, `annotation-correction-proposals.json`, `correction-draft-summary.json`, `per-image-rights-audit.json`, `roboflow-image-rights-evidence.json`, `flickr-image-attribution.json`, `flickr-attribution-acquisition.txt`, `coco-range-metadata.txt`, `browser-cloud-capability-audit.json`, `colab-upload-probe.json`, `gpu-export-discovery.json`, `autonomous-regression.txt`, `autonomous-ai-regression.txt`, `autonomous-integrity-final.json`, `autonomous-code-quality.json`. Cached metadata: `.detector-data/coco/image-license-index.json`; LVIS metadata: `.detector-data/lvis/image-license-index.json`; draft: `.detector-data/correction-proposals-v2/multiclass-v2-correction-draft.json`. Original reports phía dưới là lịch sử, không chứng minh current release readiness.

<!-- END_CODEX_CURRENT -->

## Historical record (superseded for current status)

# FixGo Object Detection — Handover to Codex

**Ngày bàn giao:** 2026-12-06 (Asia/Ho_Chi_Minh)  
**Nhánh Git:** `feat/object-detection-pipeline` (`133` modified/untracked files; chưa commit, chưa push, không sửa DB)  
**Dung lượng đĩa trống:** `14G` (`>= 6 GiB` buffer đạt)  
**Trạng thái phục vụ hiện tại:** `OBJECT_DETECTOR_ENABLED=false` (giữ nguyên CLIP ViT-B/32 + YOLOv8n-cls FixGo đang phục vụ). Mô hình Stage 2 chỉ ở trạng thái `EXPERIMENTAL`, bị từ chối fail-closed khi thử promote thành `CANDIDATE`.

---

## 1. Xác minh tiến trình Training Stage 2 (ĐÃ KẾT THÚC HOÀN TOÀN)

- **Kiểm tra tiến trình thực tế:** `ps -ef | grep -E "yolo|ultralytics|mc_train|train_run"` -> `NO_ACTIVE_TRAINING_PROCESS`, `manage_task list` -> `No background tasks are currently running`.
- **Stage 1 (`fixgo-mc10-stage1-v1`, 4 epochs, `freeze=10`, `640px`, `AdamW`, `lr0=0.002`, `warmup_epochs=0.5`, `warmup_bias_lr=0.002`, `mosaic=0.0`):**
  - Thời lượng: `2303.37s` (`38m26s`), exit code `0`.
  - Validation `581` ảnh: epoch 1→4 `mAP50`: `0.2787 → 0.4899 → 0.5901 → 0.6133`; `mAP50-95`: `0.1369 → 0.2649 → 0.3658 → 0.3969`; `P=0.6354`, `R=0.5976`.
- **Stage 2 (`fixgo-mc10-stage2-v1`, 4 epochs, `freeze=0`, `640px`, `AdamW`, `lr0=0.0006`, `warmup_epochs=0.5`, `warmup_bias_lr=0.0006`, `mosaic=0.0`, khởi tạo từ Stage 1 `best.pt`):**
  - Thời lượng: `3216.38s` (`53m40s`), exit code `0`.
  - Validation `581` ảnh: epoch 1→4 `mAP50`: `0.4438 → 0.5478 → 0.5899 → 0.6534`; `mAP50-95`: `0.2630 → 0.3480 → 0.3891 → 0.4427`; `P=0.7230`, `R=0.5747`; `val/cls_loss`: `2.1895 → 1.4684`.

---

## 2. Xác minh Checkpoints, Training Configs & Registry Artifacts

Tất cả file dưới đây đã được kiểm tra tồn tại, kích thước byte và SHA-256 trước khi bàn giao:

| Artifact | Đường dẫn | Kích thước (bytes) | SHA-256 |
|---|---|---:|---|
| Base pretrained `yolov8n.pt` | `ai-service/weights/yolov8n.pt` | - | `f59b3d833e2ff32e194b5bb8e08d211dc7c5bdf144b90d2c8412c47ccfc83b36` |
| Stage 1 `best.pt` | `.detector-data/experiments/fixgo-mc10-stage1-v1/weights/best.pt` | 6,481,834 | `ae1aa576ce18d805326c18fa9bfd94a257411e9dc860f85845c965a1c98d5120` |
| Stage 1 `last.pt` | `.detector-data/experiments/fixgo-mc10-stage1-v1/weights/last.pt` | 6,481,834 | `22b33ac0fa49e928d6c52c788c566d7620d64bad1e025517c1acbcd9de1c64d4` |
| Stage 1 `results.csv` / `args.yaml` | `.detector-data/experiments/fixgo-mc10-stage1-v1/results.csv`, `args.yaml` | 644 / 1,853 | `5f9fcbf7...` / `83ca5202...` |
| **Stage 2 `best.pt`** | `.detector-data/experiments/fixgo-mc10-stage2-v1/weights/best.pt` | **6,481,962** | `c5b8428985c80ff237e2c8ea6140884d6c55a0f17dbb1b2304fc10792434372f` |
| **Stage 2 `last.pt`** | `.detector-data/experiments/fixgo-mc10-stage2-v1/weights/last.pt` | **6,481,962** | `fd8ff59c7402b8b0b709b775ad4fe1f4a5ac89e4fa0cfb1b2a238a831415073d` |
| Stage 2 `results.csv` | `.detector-data/experiments/fixgo-mc10-stage2-v1/results.csv` | 658 | `6223cb7d975e9179c10d81b48e46d427b3af3e7233d84378f274eeddebf90581` |
| Stage 2 `args.yaml` | `.detector-data/experiments/fixgo-mc10-stage2-v1/args.yaml` | 1,888 | `584d113b4e92315cbaeb2509740f1049dc7eecf5998bc0edfc75c15ce09c5c99` |
| Stage 2 `training-record.json` | `.detector-data/experiments/fixgo-mc10-stage2-v1/training-record.json` | 1,333 | `851ef9aebe84d829b6a0b87e946ca52b8efee0cec1e40cc1ea6bd8980efe43d3` |
| Registry EXPERIMENTAL `best.pt` | `.detector-data/models/fixgo-mc10-stage2-v1-experimental/best.pt` | 6,481,962 | `c5b8428985c80ff237e2c8ea6140884d6c55a0f17dbb1b2304fc10792434372f` |
| Registry `model-manifest.json` | `.detector-data/models/fixgo-mc10-stage2-v1-experimental/model-manifest.json` | 5,690 | `4a6252ccb7f12d801da42a9730bacf7a4844e2b641daf6895c1ef3c9bb1d6031` |
| Release Assessment | `docs/ai-object-detection-implementation/recovery/mc10-release-assessment.json` | - | `EXPERIMENTAL`, fail-closed |
| Colab Main Config (60ep GPU) | `docs/ai-object-detection-implementation/recovery/mc-train-config.json` | 673 | `4e84c9afde4cfb7909d8c06d63e1674cd401d689fa84810c61d330c4dfaedeec` |
| **Colab Dataset Bundle Zip** | `.detector-data/multiclass-v1/fixgo-multiclass-colab-v1.zip` | **634,360,955** | `a2bc65ca36ba7bf675bd1da2c8e50f455627c4bd45da10d03a0cb2f1f23dda14` |
| **Colab Notebook (GPU)** | `ai-service/training/detection/multiclass_train_colab.ipynb` | 6,052 | `7884795e9f39b59c26faa67e8d87a1333261c3b25ceeab884ce598f970cea61b` |

---

## 3. Dataset Manifest, Class Mapping, Ontology & Phân bố 10 lớp

- **Dataset Manifest:** `docs/ai-object-detection-implementation/recovery/multiclass-dataset-manifest.json` (4,941,696 bytes, SHA-256 `82269b4db0a907525a4385e87e8bab5bf98918dba02926058461222b1e906c5a`, internal `version: dff27d1b65b3903119ae5b310173287ba231a8f75f98878033e29e377b518445`)
- **Ontology:** `docs/ai-object-detection-implementation/recovery/multiclass-ontology.json` (78,767 bytes, SHA-256 `772451b1438fdcd369a81635b2e37091a4369f1f3cffc03ac8209ecc094476e7`, internal `version: 5330d72fb0e5623d2734c1dee7cb60eb37c522354dbad2211fe2001eafee3900`)
- **Class Mapping (contiguous `0..9`, đã đối chiếu 10/10 target active trong PostgreSQL read-only):** `docs/ai-object-detection-implementation/recovery/multiclass-class-mapping.json` (5,454 bytes, SHA-256 `d9e2350302db24b9b6526adefbd7999858efa85b9e464a6ac67f45c444b41008`, internal `version: fde477cd51a6ee92072b5c5f82b3f0fcc33d77d39563bfb4e74143a53e283269`)
- **YOLO Export (`7,872` files SHA-256 verified):** `.detector-data/multiclass-v1/yolo/data.yaml` & `checksums.sha256`
- **Tổng hợp số liệu (`multiclass-audit.json` / `MULTICLASS-DATASET-AUDIT.md`):**
  - Tổng ảnh duy nhất: **3,932** (Dương tính: **3,383**, Main negative: **429** [~12.7%], OOD holdout: **120**). Tổng instances: **6,778**.
  - Splits (group-disjoint, `leakageAudit: PASS`, 0 trùng lặp với test Sink v1 cũ): `train=2,658`, `val=581`, `test=573`, `ood=120`.
  - Đã kiểm tra trực quan 17 contact sheets (`docs/ai-object-detection-implementation/recovery/expansion-evidence/sheets/`), loại **284** ảnh (`252 VISUAL_OR_DOWNLOAD_EXCLUDED`, `31 VISUAL_EXCLUSION_HH`, `1 ReadTimeoutError`), trong đó `air_conditioner` đã lọc thủ công toàn bộ 226 ứng viên COCO-LVIS còn 74 ảnh thật + 92 Roboflow AIR + 92 Household = **258 ảnh sạch**, loại bỏ `cid=5` Household Appliances bị gắn nhãn sai thành `microwave`.
  - 10 lớp đã kích hoạt (`0..9`): `air_conditioner` (258 pos: 175/41/42), `blender` (483: 314/87/82), `ceiling_fan` (468: 318/75/75), `faucet` (726: 457/133/136), `microwave` (492: 338/76/78), `power_outlet` (543: 350/100/93), `refrigerator` (499: 327/86/86), `sink` (687: 436/127/124), `toilet` (500: 327/89/84), `washing_machine` (397: 233/83/81).

---

## 4. CẢNH BÁO BẮT BUỘC: TRẠNG THÁI SỬ DỤNG TEST SET & OOD HOLDOUT

> **TEST SET (`573` ảnh) VÀ OOD HOLDOUT (`120` ảnh + `62` test negatives) ĐÃ ĐƯỢC SỬ DỤNG / MỞ MỘT LẦN.**

- **Chi tiết sử dụng:** Sau khi khóa ngưỡng validation (`validationSelectedThreshold = 0.35`, `validationSelectedModelSha256 = c5b84289...`) ở `fixgo-mc10-stage2-v1-val-policy.json`, script `mc_eval_test` & `mc_clip_bench` đã chạy đánh giá chính thức trên `test` (`573`), `ood` (`120`) và tập đối chiếu CLIP (`180 pos + 50 OOD`).
- **Kết quả đo thực trên Stage 2 (`mc10-stage2-test-v1/evaluation-report.json` & `ood-and-gate-summary.json`):**
  - **Macro 10 lớp (test, `conf=0.35`, `6.48 MB`, `65.56ms` inference):** `Precision = 66.97%`, `Recall = 59.95%`, `F1 = 62.41%`, `mAP50 = 64.92%`, `mAP50-95 = 42.80%`.
  - **Per-class mAP50 (test):** `ceiling_fan` **90.44%**, `washing_machine` **78.41%**, `toilet` **71.47%**, `microwave` **70.24%**, `air_conditioner` **65.58%**, `blender` **64.41%**, `refrigerator` **60.46%**, `sink` **58.39%** (tăng 4.75× so với Sink v1 `12.29%`), `faucet` **50.17%**, `power_outlet` **39.62%**.
  - **OOD & Negatives:** OOD-only (`120` ảnh) `FPR = 9.17%` (reject `90.83%`); Test negatives (`62` ảnh) `FPR = 11.29%`; Tổng hợp `182` ảnh `FPR = 9.89%` (so với Sink v1 `23.81%`).
  - **So sánh công bằng với CLIP ViT-B/32 (`mc10-clip-comparison.json`, `180 pos + 50 OOD`):**
    - CLIP đang phục vụ: `top1MatchRate = 22.22%`, `top3MatchRate = 59.44%`, `OOD FPR = 32.00%`, `81.31 ms/img`.
    - YOLOv8n Stage 2: `positiveTargetPresence = 82.22%`, `OOD FPR = 6.00%` (tập OOD shared), `62.91 ms/img`.
  - **Acceptance Gate Verdict (`FT-036`):** **`acceptancePassed = false`**, `metricTargetsPassed = false`, `releaseBlocker = "METRIC_TARGETS_FAILED; CRITERIA_NOT_APPROVED"`. `promotion.candidate()` và `validate_manifest()` đã được kiểm chứng từ chối fail-closed (`CANDIDATE_ACCEPTANCE_REQUIRED`, `DETECTOR_RELEASE_NOT_APPROVED`).
- **Hệ quả cho Codex:**
  1. Nếu Codex chạy đúng cấu hình đã khóa từ trước (`mc-train-config.json` trong `multiclass_train_colab.ipynb` vốn thiết kế **trước khi mở test**), hãy ghi rõ `test/ood` này là **đo lường trên holdout đã mở ở vòng Stage 2** — hoặc tốt nhất để nghiệm thu release độc lập chuẩn mực sau huấn luyện/cải tiến trên GPU, hãy **bổ sung holdout kiểm chứng mới tách biệt hoàn toàn (undisclosed fresh test + OOD)** theo đúng quy tắc `FT-039`!

---

## 5. Trạng thái các Task (`FT-001..FT-055` & `DET-01..DET-38`)

Xem bảng đầy đủ trong [FT-EXECUTION-TRACKER.md](FT-EXECUTION-TRACKER.md) và [TASK-CHECKLIST.md](../TASK-CHECKLIST.md):
- **COMPLETED (`40` FT tasks):** `FT-001..FT-038` (gồm audit 76 lớp, tải/lọc 3,932 ảnh, YOLO export 7,872 checksums, RCA Sink v1, chẩn đoán overfit, Colab bundle, Stage 1 + Stage 2 CPU 8 epochs, val policy, locked test/OOD/CLIP comparison, fail-closed gate check), `FT-048` (Python pipeline tests), `FT-050` (Backend Jest diagnosis tests). Lưu ý: `FT-031` COMPLETED phạm vi CPU 2-stage thực nghiệm (cần GPU 60 epochs để hội tụ đạt gate).
- **IN_PROGRESS (`5` FT tasks):** `FT-041` (đã đăng ký `EXPERIMENTAL`, chờ `CANDIDATE`), `FT-049` (`14/14` AI unit tests PASS, chờ live candidate inference), `FT-051` (`customer-app` `tsc` PASS, Jest 44/45 PASS với 1 lỗi mock sẵn ở `roleGuard.test.js`, chưa chạy lint/web export), `FT-052` (đã cập nhật trackers & handover, chờ đồng bộ `MASTER-IMPLEMENTATION-REPORT.md` & `16-limitations-and-blockers.md` sau GPU), `FT-055` (tổng thể `IN_PROGRESS` / bị chặn cục bộ bởi thiếu CUDA GPU).
- **BLOCKED (`5` FT tasks — chờ model GPU đạt `P>=0.85, R>=0.80, mAP50>=0.85, mAP50-95>=0.60, OOD FPR<=0.05`):** `FT-040`, `FT-042`, `FT-043`, `FT-044`, `FT-046`.
- **TODO (`5` FT tasks — phần việc tiếp theo cho Codex):** `FT-039` (retrain GPU 60ep + fresh undisclosed holdout nếu cải tiến thêm), `FT-045` (verify Customer App E2E UI với model đạt chuẩn), `FT-047` (User Acceptance Guide chuẩn xác cho candidate đạt chuẩn), `FT-053` (`17-evidence-index.md` final pass), `FT-054` (Final Self-Audit FT-001..FT-055).

---

## 6. Kết quả Kiểm thử Tự động Mới Nhất (Observed Pre-Handover)

1. **AI Service Runtime (`ai-service/.venv/bin/python -m unittest eval/test_diagnose_contract.py eval/test_visual_detector.py eval/test_target_matcher.py`):** **14/14 PASS** (`0.059s`).
2. **Detection & Multiclass Pipeline (`ai-service/.venv-detector/bin/python -m unittest eval/test_detection_data.py eval/test_detection_download.py eval/test_detector_runtime.py eval/test_detection_recovery.py eval/test_multiclass_pipeline.py`):** **41/41 PASS** (`0.076s`) — lưu ý đã sửa `ai-service/eval/test_multiclass_pipeline.py` dùng đường dẫn tuyệt đối tương đối theo `__file__` để chạy được cả từ `ai-service/` lẫn root repo.
3. **Backend NestJS Diagnosis (`cd server && npx jest src/modules/orders/diagnosis/ --runInBand`):** **9 suites / 66 tests PASS** (`2.009s`).
4. **Customer App (`cd customer-app`):**
   - `npx tsc --noEmit`: **exit 0** (0 lỗi TypeScript).
   - `npx jest --runInBand --silent`: **44 passed, 1 failed (45 suites total), 209 passed tests** (`13.032s`). Toàn bộ test màn hình diagnosis/AI (`DetectionPreview.test.jsx`, `aiService.test.js`, `aiScanUi.test.js`, `DiagnosisChoices*.test.jsx`, `objectRecognitionFlow.test.jsx`, ...) **PASS**. 1 suite fail có sẵn từ trước: `__tests__/roleGuard.test.js` (`TypeError: _tokenStorage.tokenStorage.onClear is not a function` tại `src/services/storage/orderStorage.js:109`).

---

## 7. Hướng dẫn Tiếp tục Cho Codex (Exact Next Steps)

1. **Huấn luyện GPU 60 epochs (`FT-039`):**
   - Đẩy `.detector-data/multiclass-v1/fixgo-multiclass-colab-v1.zip` (634 MB, `sha256: a2bc65ca...`) lên Google Colab GPU (T4/L4) và chạy `ai-service/training/detection/multiclass_train_colab.ipynb` (Stage 1 `freeze=10` 15ep + Stage 2 `freeze=0` 45ep cosine `patience=20`, hoặc điều chỉnh tăng dữ liệu thêm cho `air_conditioner` từ 258→400+ và mining hard negatives cho `faucet`/`power_outlet` nếu cần vượt gate).
2. **Holdout Độc lập Mới (nếu có tuning hoặc thêm dữ liệu từ lỗi Test v1):**
   - Tải/tách một tập **test + OOD holdout mới 100% chưa từng dùng** để đánh giá nghiệm thu cuối cùng trước khi promote.
3. **Thẩm định Gate & Promote (`FT-040`, `FT-041`):**
   - Dùng `ai-service/training/detection/mc_select_threshold.py` (strictly `val`) -> `mc_eval_test.py` -> `mc_clip_bench.py`.
   - Chỉ khi **tất cả 10 lớp + aggregate** đạt `P>=0.85, R>=0.80, mAP50>=0.85, mAP50-95>=0.60, OOD FPR<=0.05` VÀ được user approve criteria mới gọi `promotion.candidate()` (tuyệt đối không hạ ngưỡng!).
4. **Kích hoạt Development & Kiểm thử End-to-End Thực tế (`FT-042..FT-047`, `FT-049`, `FT-051`):**
   - Bật `OBJECT_DETECTOR_ENABLED=true` + `OBJECT_DETECTOR_MANIFEST=<path>` chỉ ở môi trường dev, test `/health`, live `/ai/v2/diagnose`, live Backend `/api/orders/diagnose-upload`, read-only DB `ServiceTarget`/`Service`/price, multi-object/OOD/invalid/timeout fallback/rollback (`OBJECT_DETECTOR_ENABLED=false`), Customer App live flow + `expo export --platform web`, cập nhật docs còn lại (`MASTER-IMPLEMENTATION-REPORT.md`, `16-limitations-and-blockers.md`, `17-evidence-index.md`) và chạy Final Self-Audit `FT-054`/`FT-055`.
5. **Quy tắc dự án bắt buộc giữ nguyên:** Không xóa dữ liệu; không tự động commit/push; không sửa DB migration; mọi file code mới/sửa phải tuân thủ `.agents/rules/sizefile.md` (helper <= 100 dòng, function <= 40 dòng).

<!-- V2_FINAL_EXECUTION_VERIFICATION -->

Final verification: [file/artifact inventory](codex-evidence/v2-execution-inventory.json), [local process/resource audit](codex-evidence/v2-final-execution-state.json), [five additional full-frame negative reviews](codex-evidence/v2-negative-full-frame-adjudication.json). No new approvals from these five ambiguous frames; keep excluded. Total prior V2 negative full-frame checks:11. Local writable dataset/artifact descriptors:0 at audit; free space11.48 GiB.
