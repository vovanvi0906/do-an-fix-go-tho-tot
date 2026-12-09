# Bàn giao Codex → Gemini (Antigravity)

Thời điểm lưu: 2026-12-06T03:47:32.730409+07:00. Repository `/home/vanvi/Work/do-an-fix-go-tho-tot`, nhánh `feat/object-detection-pipeline`. Đọc tài liệu này trước; phần current evidence trong các báo cáo thay thế các số liệu lịch sử phía dưới. **Overall IN_PROGRESS**: chưa có passing model/candidate, detector disabled. Người dùng yêu cầu kết thúc Codex sau bàn giao, Gemini tiếp tục.

## Điều phải giữ nguyên

- Người dùng báo T4 Colab trong trình duyệt cá nhân đã kết nối, upload dataset 87% ở lần cập nhật gần nhất. Trạng thái training hiện tại không được agent quan sát. **Không mở browser/runtime mới, không khởi động training trùng, không dừng/can thiệp phiên cá nhân.** Chờ export, tiếp tục việc độc lập. Không đọc cookies, mật khẩu, profile hoặc token.
- Không training CPU dài, cloud trả phí, commit/push/merge, database write/migration, sửa Worker FaceID/payment/order lifecycle. Không kích hoạt failed detector hoặc hạ gate.
- Không ghi đè multiclass-v1, ZIP đang upload, notebook/kit đang dùng, Stage2 best/last hoặc checkpoint model. `checkpoint.json` chỉ là execution state được người dùng yêu cầu cập nhật.
- Workspace có nhiều thay đổi/deletions kế thừa từ trước Codex; **không reset/clean/revert**. Full status đã lưu ở `codex-evidence/gemini-workspace-status.txt`. Không nhận các thay đổi Worker FaceID/order vốn có là do đợt QA này.
- Giữ >=6 GiB trống, gần nhất ~13 GiB. Tuân thủ `.agents/rules/sizefile.md`: helpers<=100, hàm<=40, tests<=200.

## Kết quả và dữ liệu hiện tại

- Original v1: 3.932 ảnh; split 2658/581/573/120; 7.872 checksums PASS trước đó. Stage1/Stage2 chỉ là baseline/historical. Stage2 không đạt gate (historical macro P .6697/R .5995/AP50 .6492/AP95 .428/OOD FPR .0917), không được promote. Test/OOD cũ đã disclosed, không dùng làm fresh hoặc tuning.
- Fresh inventory **587 candidate rows / 587 SHA khác nhau**: 301 OI từ đợt fresh đầu, **255 Commons newly acquired**, **8 OI expansion**, **23 OOD lookalikes**. Combined audit 19.062 reference rows gồm tất cả split cũ, Sink dataset và cached raw variants, **10 rows quarantine overlap/group**. 19.062 là reference rows, không phải unique images. Không lấy ảnh cũ/augmentation vào fresh. Chưa model inference trên fresh; **holdout NOT LOCKED, quality gate FAILED**.
- Commons255 đã thumbnail screened. Sau bounded semantic/overlap triage riêng: visible canonical presence AC17/blender22/fan28/washer10/outlet16; đây không phải approved independent positives, chưa cộng thành qualified holdout. Bộ category ban đầu có remotes/components/illustrations/out-of-domain nên raw counts50/class là sai nếu coi positives. Commons expansion dừng HTTP429 sau5 ảnh AC. Không retry để vượt quota.
- 4 priority-positive OI cache còn lại (2 blender/1 washer/1 outlet) bị loại vì overlap dữ liệu cũ/raw. OI expansion8 negatives đã screen: index1 có partial sink, index5 sink/faucet, index7 microwave/outlet; index3 industrial/sanitary basin mơ hồ, index6 beer-tap scope mơ hồ. Không coi publisher absent labels là chứng minh global negative.
- OOD23 (kettle6/plant6/bulb5/coffee6) được xem cả thumbnail và full-frame review previews. 20 không thấy 10 target trong phần nhìn thấy, 3 ảnh background/partial fixture mơ hồ cách ly (indices0,5,22). Rights/independence chưa đủ để lock. OOD chỉ tương đối với 10 class, không phải toàn bộ catalog dịch vụ.
- **5 positive ảnh / 6 boxes** đã manually annotated, tọa độ và source evidence trong `manual-holdout-annotations.json`: commons-158259159 (AC + wall outlet), commons-148524268 (blender), commons-35051001 (clipped ceiling fan), commons-150137439 (washer), commons-169117474 (outlet). Overlay `.../manual-box-review.jpg` đã xem; structural checks PASS. Không nâng lineage/rights thành VERIFIED khi chưa đủ bằng chứng.

## Annotation completeness và correction proposal

- Đã screen **690 thumbnail cases**:117 train OI outlet +24 faucet-without-sink +303 train negatives +246 legacy val/test/OOD negatives. Thumbnail screening không phải exhaustive ground truth; một số case có full-resolution check ghi trong evidence.
- **50 correction/quarantine cases =42 train +8 historical-evaluation**, có cả confirmed lỗi và ambiguity. Đọc từng `reason`, `confirmedError` (nếu có), split, SHA, sheet/tile; không coi cả50 là confirmed errors.
- Hai val negatives confirmed có wall outlet: `oi-validation-e6ec25328efef10a`, `oi-validation-5ec0b3f63b3695ab`. Ảnh thứ hai có urinal nhưng không tự gán canonical toilet. Kitchen kettle spout không chắc là faucet; counter bucket không chắc là sink. Bathtub không phải sink chỉ vì có faucet.
- Train outlet proposals có USB/RJ45/audio/male plugs/adapters/switches/computer ports, đôi khi cùng valid outlets. Reannotate all targets hoặc exclude; không tự chuyển thành negative. Training negatives có sink/faucet/fan hoặc fixtures mơ hồ. Original fresh OI cũng có negative chứa refrigerator, outlet scope errors và green sink thiếu box (`oi-test-05cbbf206ef2d1af`, box mới chỉ proposal).
- Draft riêng `.detector-data/correction-proposals-v2/multiclass-v2-correction-draft.json`: version `13f5fc108c4fbb73f67dc03811aa0d5a579917677ed8a75d9b5aac672419514b`, loại50 label proposals và2.595 rights records (có overlap), còn1.292 ảnh, AC0. **CORRECTION_DRAFT_NOT_TRAINING / BLOCKED_RIGHTS_COMPLETENESS_AND_COUNTS**. Không dùng cho GPU run hiện tại, không thay bundle hay silently repair old test metrics.

## License và attribution

- Official COCO image metadata/license lấy đủ cho **2.217 v1 COCO/LVIS ảnh** từ ~5.967.893 bytes S3 Range reads; metadata index `.detector-data/coco/image-license-index.json`. LVIS index119.979 metadata rows `.detector-data/lvis/image-license-index.json`. Range metadata đọc selected members, không claim CRC toàn bộ COCO archive.
- Full COCO download đã dừng, giữ `.detector-data/coco/annotations_trainval2017.zip.partial` (~48MB) không cần tải lại toàn bộ. Cached raw files không đổi.
- Flickr native public redirect + oEmbed:91 public attribution verified,17 unresolved attempts,108 cached records,2.088 deferred khi HTTP429; 3 workers đã kết thúc. Không kết luận 404 ban đầu trên noncanonical URL là ảnh bị xóa. **Không retry quota stop tự động**.
- v1 rights overlay:1.316 OI publisher per-image CC BY2+attribution verified;21 COCO per-image license+attribution đủ theo protocol; **2.595 quarantine** =399 RF insufficient original-image evidence +2.126 COCO attribution/license review +67 restriction-scope review +3 historical/current-license conflicts.
- Không coi CC BY4 annotation license là photo license. Không tuyên bố NC/ND/SA vi phạm khi chưa chốt usage scope. RF READMEs chỉ cho project license, không chứng minh từng original creator. Field `perImageCreatorEvidenceInReviewedReadmes` chỉ giới hạn ở READMEs đã đọc.
- Fresh OI301+8+23 có publisher per-image license/author evidence; Commons255 có per-file author/license/source metadata. Usage/creator aliases/lineage vẫn cần final review. Quarantine là overlay riêng; không xóa source files.

## GPU intake và evaluation đã chuẩn bị

- Notebook/kit ban đầu đã sửa lỗi shadowing/safe extraction/version/resume và không tự mở Test/OOD. Pin Ultralytics8.4.188; warm start Stage2 + new AdamW optimizer, max45 epochs/patience18/lr.0003/batch16/640/seed42/freeze0/no mosaic; true interrupted optimizer resume + Drive epoch persistence. **Không sửa notebook/kit hiện tại trong lúc user upload/run.**
- `gpu_receive`: tìm `fixgo-mc10-gpu-export*.zip` ở Downloads/root/.detector-data (hoặc explicit ZIP path); hiện **NO_GPU_EXPORT_FOUND**. `gpu_import`: SHA, inventory exact/CRC, safe extraction, resource reserve, trusted architecture allowlist with weights_only, detect/names, dataset/mapping/provenance/config/args/CSV epochs/finite validation metrics. Inspect-only không đủ để select. Runtime GPU claims consistency được kiểm, không phải remote hardware attestation.
- `gpu_model_selection`: common Validation Stage1 best + Stage2 best + GPU best/last; chọn macroAP5095/AP50/macroF1 và val threshold, pin SHA/config/mapping. Không auto chọn run mới nhất. Đã sửa class-aware TP matching và explicit NMS.6; historical reports giữ nguyên, separate val review selects.30, không được mở disclosed v1 lần nữa để final acceptance.
- `fresh_holdout_lock`: all-class labels/rights/independence approved, min50 positives/class +20 negatives, hash/near/creator checks, no prior inference; lock không overwrite. Curated5 thử lock đã bị chặn đúng, không tạo locked manifest.
- `gpu_final_evaluation`: holdout phải lock trước selection, SHA fixed640/NMS.6/matching.5; recheck full references; disclosure ledger từng image SHA dưới `.detector-data/fresh-disclosure-ledger` chặn reopening kể cả đổi version/output. Claim bắt đầu trước inference, kể cả fail không auto xóa/retry. Gate vẫn unapproved và known data issues chặn acceptance. Chỉ prepare candidate nếu metrics+approval+data review pass; **không activate**.
- Chưa có actual GPU export: intake/evaluation integration được test bằng fixtures/local checkpoint guards, chưa được chứng minh end-to-end bằng T4 artifact.

## Bước tiếp theo Gemini phải làm

1. **Task đầu tiên FT-015:** đọc `annotation-correction-proposals.json` + `legacy-evaluation-negative-review.json`; mở original full images của42 train +8 eval quarantine cases; phân loại confirmed/ambiguous, sửa tất cả co-occurring canonical target boxes trong **reviewed v2 overlay riêng** hoặc giữ exclude. Bắt đầu hai wall-outlet val negatives và OI outlet USB/plug/audio cases. Không đổi v1, không dùng test QA để tune.
2. FT-017/018/039: đọc `fresh-inventory-audit.json`, giữ10 overlap rows ngoài holdout; resolve eligible per-image creator/source lineage/rights trước khi đầu tư complete boxes. Hoàn thiện all-class annotations/negative correctness cho ảnh hợp lệ. Thu thập tiếp AC/blender/fan/washer/outlet khi nguồn công khai hợp lệ sẵn sàng; Commons/Flickr đang429, không tự vượt quota hoặc tuyên bố đã cạn toàn bộ Internet. Chưa đủ50/class thì giữ NOT LOCKED.
3. Khi user tải export về, **không chạy training**: chạy lệnh receive dưới đây, xử lý rejection đúng evidence. Validation selection chỉ sau khi fresh holdout đã curated+locked theo protocol. Chưa có export thì tiếp tục1–2 và cập nhật tracker.
4. Chỉ final independent evaluation khi hai lock hợp lệ; approval/business gates phải được phê duyệt, không tự hạ. FT040/042/043/044/046 và physical Customer acceptance còn blocked qualified candidate/device.

```bash
# Từ repo root, Python không có tên `python` trên PATH: dùng venv rõ ràng.
PYTHONPATH=ai-service ai-service/.venv-detector/bin/python -m training.detection.gpu_receive --report docs/ai-object-detection-implementation/recovery/codex-evidence/gpu-export-discovery.json
# ZIP tên khác: thêm positional path. Có trusted external checksum: gpu_import ARCHIVE --sha256 EXPECTED_SHA.
PYTHONPATH=ai-service ai-service/.venv-detector/bin/python -m training.detection.correction_draft
# Snapshot audit có thể refresh atomically; immutable manifests/selection locks không overwrite.
PYTHONPATH=ai-service ai-service/.venv-detector/bin/python -m training.detection.fresh_inventory
```

Các bước có điều kiện, chưa chạy final inference:

```bash
PYTHONPATH=ai-service ai-service/.venv-detector/bin/python -m training.detection.fresh_holdout_lock APPROVED_CURATOR_MANIFEST --output .detector-data/fresh-independent-v2-locked.json
PYTHONPATH=ai-service ai-service/.venv-detector/bin/python -m training.detection.gpu_model_selection .detector-data/gpu-imports/ARCHIVE_SHA --output .detector-data/gpu-selection/selection-lock.json
PYTHONPATH=ai-service ai-service/.venv-detector/bin/python -m training.detection.gpu_final_evaluation --selection .detector-data/gpu-selection/selection-lock.json --holdout .detector-data/fresh-independent-v2-locked.json --output .detector-data/gpu-final/UNIQUE_RUN_ID
```

## Verification và giới hạn

- Latest **80/80 detector/data/intake/quality/disclosure tests PASS**,14 AI tests PASS. `autonomous-regression.txt`, `autonomous-ai-regression.txt`. Duplicate ZIP warning đến từ negative test có chủ ý. No CPU training trong đợt này.
- Trước đó66 backend tests/9 suites,214 Customer tests/45 suites, tsc/correctness lint/Expo export PASS; không rerun app/backend đợt data-only. Customer change của Codex chỉ mock `onClear` registration/unsubscribe trong `roleGuard.test.js`.
- Historical normalized10-target retrieval rerun:180pos+50OOD, CLIP top1.53333/top3.60556/FPR.14, YOLO.80556/.82222/.06. Restricted candidate universe, disclosed/historical, không phải fresh/AP benchmark. Read-only DB6 categories/70 targets/693 services;10 mappings119 linked services/prices verified; không writes.
- Code scope32 current Python files syntax/size PASS trong `autonomous-code-quality.json`; full `git diff --check` PASS. Không tuyên bố toàn workspace legacy file sizes/lint đều đạt.
- Local process + writable-FD scan đã hoàn tất: `gemini-process-verification.json`. Không còn observed local task writer vào dataset/weights; snapshot chỉ chứng minh local point-in-time, không đọc/đụng remote Colab. Không background watcher/download/training để Gemini phải stop. User Colab để nguyên.
- Status tracker:33 COMPLETED,17 IN_PROGRESS,5 BLOCKED; các task data readiness được reopen khi bằng chứng mới mâu thuẫn. **Các annotation/rights/fresh tasks chưa hoàn tất**, không đổ tất cả blocker cho GPU.

## File/script/artifact inventory

Danh sách đầy đủ đường dẫn/kích thước/SHA trong [`gemini-file-inventory.json`](codex-evidence/gemini-file-inventory.json), full inherited workspace status trong [`gemini-workspace-status.txt`](codex-evidence/gemini-workspace-status.txt). Candidate manifests chứa từng image path/SHA/source/creator/review; không cần liệt kê587 ảnh trong prose.

Scripts hiện tại (dưới `ai-service/training/detection/`):

- `commons_candidates.py`
- `commons_download.py`
- `annotation_proposals.py`
- `holdout_overlap_audit.py`
- `raw_reference_fingerprints.py`
- `image_rights_audit.py`
- `coco_image_rights.py`
- `flickr_attribution.py`
- `s3_range_reader.py`
- `coco_rights_metadata.py`
- `oi_holdout_expansion.py`
- `oi_ood_candidates.py`
- `gpu_import.py`
- `gpu_provenance.py`
- `gpu_checkpoint.py`
- `gpu_validation_contract.py`
- `gpu_receive.py`
- `gpu_validation.py`
- `gpu_model_selection.py`
- `fresh_holdout_lock.py`
- `gpu_final_evaluation.py`
- `release_data_review.py`
- `correction_draft.py`
- `fresh_inventory.py`
- `holdout_disclosure.py`
- `audit_snapshot.py`
- `evaluation_inputs.py`
- `evaluate.py`
- `export_dataset.py`

Earlier Codex preparation: `colab_integrity.py`, `colab_resume.py`, `colab_setup.py`, `colab_export.py`, `operating_metrics.py`, `retrieval_metrics.py`, `multiclass_train_colab.ipynb`, `requirements-audit.txt`. New tests: `ai-service/eval/test_gpu_intake.py`, `test_holdout_quality.py`, `test_fresh_disclosure.py`; prior tests `test_colab_resume.py`, `test_detection_metrics.py`. Existing customer mock edit `customer-app/__tests__/roleGuard.test.js`.

New/review artifacts and evidence:

- Images/review sheets `.detector-data/fresh-holdout-v2-candidates/{images,commons,commons-sheets,openimages-expansion,ood-lookalikes}`; OOD full-review sheets dưới `ood-lookalikes/full-review/`; manual overlay `manual-box-review.jpg`.
- Training/eval review sheets `.detector-data/correction-proposals-v2/{sheets,evaluation-negative-sheets}`; v2 draft riêng và metadata indexes như trên.
- `codex-evidence/fresh-inventory-audit.json`, `commons-holdout-candidates.json`, `commons-holdout-expansion.json`, `commons-overlap-audit.json`, `commons-visual-curation.json`, `manual-holdout-annotations.json`, `openimages-holdout-expansion.json`, `ood-lookalike-candidates.json`, `annotation-correction-proposals.json`, `legacy-evaluation-negative-review.json`, `correction-draft-summary.json`, `per-image-rights-audit.json`, `roboflow-image-rights-evidence.json`, `flickr-image-attribution.{json,jsonl}`, quota acquisition logs, `coco-range-metadata.txt`, `gpu-export-discovery.json`, browser/Colab capability JSON, autonomous tests/integrity/code-quality logs, `ft-self-audit.json`.
- Docs cập nhật: `FT-EXECUTION-TRACKER.md`, `checkpoint.json`, `HANDOVER-TO-CODEX.md`, `RECOVERY-REPORT.md`, `../TASK-CHECKLIST.md`, `../MASTER-IMPLEMENTATION-REPORT.md`, `../16-limitations-and-blockers.md`, `../17-evidence-index.md` và handover này.
- Optional audit `ijson3.6.0` trong `/tmp/fixgo-audit-deps` không bền sau reboot: cài riêng theo `requirements-audit.txt` nếu cần; không đổi training/serving venv. Official Colab CLI0.8.1 trong `/tmp/fixgo-colab-cli-venv` chỉ help inspected; không cần gọi CLI/auth/runtime vì user đã có T4. Không copy private browser endpoint hay credentials sang Gemini.

Immutable pins:

| Artifact | SHA-256 |
|---|---|
| Dataset ZIP | `a2bc65ca36ba7bf675bd1da2c8e50f455627c4bd45da10d03a0cb2f1f23dda14` |
| Stage1 best | `ae1aa576ce18d805326c18fa9bfd94a257411e9dc860f85845c965a1c98d5120` |
| Stage2 best | `c5b8428985c80ff237e2c8ea6140884d6c55a0f17dbb1b2304fc10792434372f` |
| Stage2 last | `fd8ff59c7402b8b0b709b775ad4fe1f4a5ac89e4fa0cfb1b2a238a831415073d` |
| GPU kit | `f9b36cd60a4470f99e5b3ce4d14b9fe9578def2a4f6e334fc7b72e9c4f667fc9` |
| Notebook | `88abfbbbce40544df242885604da2b0839c1f1021f4da079a46987b27f75fa74` |

Pin evidence `autonomous-integrity-final.json`; last verification preserved all six. Dataset ZIP634.360.955 bytes; kit6.813.271 bytes. No model checkpoint overwritten. Codex dừng sau bàn giao theo yêu cầu; không có agent tự tiếp tục hoặc runtime mới.
