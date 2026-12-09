<!-- CODEX_V2_RESEARCH_RECOVERY_2026_12_06 -->
Current evidence: [efficient QA](recovery/codex-evidence/v2-efficient-quality-audit.json), [content-versioned accepted manifest/counts](recovery/codex-evidence/v2-efficient-acceptance-summary.json), [46 full-frame decisions](recovery/codex-evidence/v2-efficient-manual-review.json), [136 OI rights restorations](recovery/codex-evidence/v2-efficient-rights-restoration.json), [source pilot policy/reassessment](recovery/codex-evidence/v2-efficient-source-reassessment.json), [actual annotation-assist pilot](recovery/codex-evidence/v2-annotation-assist-pilot.json), [105+14 tests/pins/resource/code verification](recovery/codex-evidence/v2-efficient-execution-verification.json). Script/file inventory extended in `recovery/codex-evidence/v2-execution-inventory.json`.

<!-- END_CODEX_V2_RESEARCH_RECOVERY_2026_12_06 -->

<!-- GEMINI_CONTINUATION_2026_12_06 -->
## Post-GPU Continuation Evidence Index — 06/12/2026

| Evidence / Script | Path | Measured Scope & Outcome |
|---|---|---|
| Task 1 GPU Export Intake | `recovery/codex-evidence/gpu-export-discovery.json`, `.detector-data/gpu-imports/e6c2639b90b887811f210d38637002d381354720358adaee2a5cbeff17cc64c7/import-verification.json` | `/home/vanvi/Downloads/fixgo-mc10-gpu-export-20261205T210636013420Z.zip` (`e6c2639b...`), `VERIFIED_EXPERIMENTAL_IMPORT`, `45/45` epochs T4, `best.pt` `b85ebbd8...`; all 6 immutable SHA-256 pins verified intact |
| Task 2 Val Quality Analysis | `ai-service/training/detection/gpu_val_quality_analysis.py`, `recovery/codex-evidence/gpu-val-quality-analysis.json` | Stage1 (`0.633`) vs Stage2 (`0.6699`) vs GPU 45ep `best.pt`/`last.pt` (`0.6712` AP50, `0.4705` AP50-95, `thr=0.35`); ep `1->45` loss plateau, `small` recall `143/349` (`outlet 16.7%`), COCO vs OI mismatch |
| Task 3 Fresh v3 Acquisition | `ai-service/training/detection/oi_fresh_expand_v4.py`, `oi_test_scarce_v6.py`, `oi_train_final_v7.py`, `lvis_scan_helper.py`, `lvis_fresh_acquire.py`, `lvis_scarce_v4.py`, `openverse_deep_v4.py`, `openverse_deep_v5.py`, `openverse_deep_v7.py`, `openverse_scarce_v8.py`, `openverse_final_v9.py`, `openverse_scarcest_v10.py` | Vis. verified OI/LVIS/Openverse scarcity expansion (incl. `+164` V3 hand-boxed images across verified proof sheets); `0` cross-cohort leakage; size-checked helpers (`<= 100`L) |
| Task 3 Fresh Holdout v3 Lock | `ai-service/training/detection/fresh_holdout_curate_v3.py`, `.detector-data/fresh-independent-v3-locked.json`, `recovery/codex-evidence/fresh-curated-holdout-v3.json` | **`529` images (`LOCKED`, `2026-12-06T00:14:19Z`, version `911efbeb...`)**: all 10 classes `50..87` pos + `68` OOD, `modelInferencePerformed=false`, `crossCohortLeakageCount=0` |
| Task 4 Dataset V2 Recovery | `ai-service/training/detection/v2_dataset_recover.py`, `v2_recover_helpers.py`, `v2_recover_sources.py`, `recovery/codex-evidence/v2-dataset-recovery-summary.json`, `rights-adjudication-v2.json`, `.detector-data/correction-proposals-v2/v2-additions/sheets/v2-hard-neg-000..054.jpg` | Non-mutating (`v1` SHA `82269b4d...` intact): `108/135` Flickr oEmbed, `+136 OI`, `+13 LVIS`, `+63` visually purified hard negs (`21` `BAD_V2_HARD_NEG_IDS` dropped) -> `v2CombinedCommercial=1,536` imgs (`AC=16`), `exportAndTrainingReady=false` |
| Task 6 Selection & Final Eval | `.detector-data/gpu-selection/selection-lock-post-holdout.json`, `.detector-data/gpu-final/gpu-mc10-stage2-v1-eval/evaluation/evaluation-report.json`, `recovery/codex-evidence/gpu-mc10-release-assessment.json` | Single-shot sealed eval on 529-img v3: `P=0.6806, R=0.5609, mAP50=0.5897, mAP50-95=0.3547, OOD FPR=0.2206, 45.33 ms`; `fixgo-verified-selection-b85ebbd82a0c` registered `EXPERIMENTAL`, `activated=false`, `OBJECT_DETECTOR_ENABLED=false` |
| FT-015 & V2 Overlay Prior | `recovery/codex-evidence/ft015-adjudication-50-cases.json`, `.detector-data/correction-proposals-v2/reviewed-v2-annotation-overlay.json`, `multiclass-v2-reviewed-overlay.json` | 50/50 train+eval adjudication; `FT-015` reverted to `IN_PROGRESS` as `v1` stays unchanged |
| Regression & Size Checks | `ai-service/eval/test_v2_continuation.py`, `recovery/codex-evidence/continuation-regression.txt`, `continuation-ai-regression.txt` | **`85/85`** detection/data/intake/lock/v2 tests (`.venv-detector`) & **`14/14`** AI runtime tests PASS |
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

## Current Codex evidence — 06/12/2026

Current execution is IN_PROGRESS. Historical evidence below is preserved; it does not establish a passing GPU model or phone acceptance. Full command/exit-code inventory: [execution-commands.json](recovery/codex-evidence/execution-commands.json). The initial root unittest import failure and original roleGuard failure are retained separately from the passing corrected runs.

| Evidence | Measured scope |
|---|---|
| [Artifact verification](recovery/codex-evidence/artifact-verification.json) | Stage1/2 hashes/load/classes; original ZIP and 7,872 SHA checks; split integrity |
| [Current workspace](recovery/codex-evidence/workspace-current.json) | GPU absent, disk reserve, branch, disabled default |
| [GPU kit manifest](recovery/codex-evidence/gpu-kit.json) | Small checkpoint kit path/bytes/SHA, config and dataset/mapping provenance |
| [Notebook local verification](recovery/codex-evidence/notebook-validation.txt) | 7 AST-parsed cells, real extraction/checksums/paths/mapping, fixture export; no GPU claim |
| [Python regression](recovery/codex-evidence/detection-final.txt) | 53 tests PASS including true-resume control mocks; not actual CUDA resume |
| [AI regression](recovery/codex-evidence/ai.txt) | 14 tests PASS |
| [Backend regression](recovery/codex-evidence/backend.txt) | 9 suites/66 tests PASS |
| [Customer regression](recovery/codex-evidence/customer.txt) | 45 suites/214 tests PASS |
| [Typecheck](recovery/codex-evidence/typecheck.txt), [correctness lint](recovery/codex-evidence/customer-lint-final.txt), [web export](recovery/codex-evidence/web.txt) | Exit0; lint uses a standalone correctness config because app has no lint script |
| [Original roleGuard failure](recovery/codex-evidence/roleGuard-before.txt) | Reproduced missing onClear mock; only mock changed |
| [Read-only DB snapshot](recovery/codex-evidence/catalog-readonly.json), [UUID/services/prices](recovery/codex-evidence/target-services-readonly.json) | transaction_read_only=on; 10 active target mappings, 119 linked services; no order creation |
| [Fail-closed rerun](recovery/codex-evidence/fail-closed.json) | Failed Stage2 rejected by promotion and runtime validator |
| [Validation/data audit](recovery/codex-evidence/validation-data-audit.json), [new validation-only policy](recovery/fixgo-mc10-stage2-v1-codex-review-val-policy.json) | Error/source/scale evidence; 581-image review selects .30 at NMS .60, explicitly forbidden for fresh final evaluation |
| [Normalized historical comparison](recovery/codex-evidence/clip-yolo-normalized-historical.json) | Same 180 positive/50 OOD, 10-target pool, expected IDs/top-k; model-specific gates fixed before evaluation; disclosed benchmark |
| [Fresh candidates](recovery/codex-evidence/fresh-holdout-candidates.json) | 301 candidates/checksums/source/creator/near-duplicate groups; REVIEW_REQUIRED, no model inference, no final holdout lock |
| [Device inventory](recovery/codex-evidence/device-inventory.txt) | No Android device connected; no physical-device acceptance claimed |
| [55-task self audit](recovery/codex-evidence/ft-self-audit.json), [checkpoint](recovery/checkpoint.json) | 40 COMPLETED / 10 IN_PROGRESS / 5 BLOCKED; FT-015 reopened |
| [Size/syntax](recovery/codex-evidence/code-size-and-syntax.json) | Changed modules <=100, tests <=200, functions <=40; generated notebook JSON is a container exception with bounded code cells |

Reproduction: small GPU kit only: `PYTHONPATH=ai-service ai-service/.venv-detector/bin/python -m training.detection.mc_gpu_kit`. Do not rebuild the original dataset ZIP. The old bundle builder now reuses the audited notebook rather than regenerating unsafe cells. Old notebook embedded in the unchanged ZIP is obsolete. See [current handover](recovery/HANDOVER-TO-CODEX.md) for minimal Colab steps.

Source checks used [Open Images official download/schema](https://storage.googleapis.com/openimages/web/download_v7.html) and [Ultralytics training/resume documentation](https://docs.ultralytics.com/modes/train/); installed trainer source was also inspected for actual resume behavior. Per-image attribution/license and all-class completeness remain review items. No proof of pretraining-disjointness is claimed.

## Historical evidence index

> **Recovery update:** main Sink training và independent evaluation đã chạy, candidate FAILED và detector DISABLED. Xem [kết quả mới và artifacts](recovery/RECOVERY-REPORT.md). Nội dung dưới đây giữ bằng chứng giai đoạn trước; các null/pending/smoke-only statements là lịch sử.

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

<!-- V2_FINAL_EXECUTION_VERIFICATION -->

Final verification: [phase file inventory](recovery/codex-evidence/v2-execution-inventory.json), [local process/resource audit](recovery/codex-evidence/v2-final-execution-state.json), [five additional full-frame negative reviews](recovery/codex-evidence/v2-negative-full-frame-adjudication.json). All five remain excluded; no additional approvals. Local writable dataset/artifact descriptors:0 at audit; free space11.48 GiB.
