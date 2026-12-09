# FixGo — Object Recognition Only

Ngày: 04/12/2026 (Asia/Ho_Chi_Minh).

Đã triển khai trên working tree hiện tại, không commit/checkout/reset/stash. AI Scan dùng **CLIP ViT-B/32 + YOLOv8n-cls FixGo**; backend kiểm canonical target và truy dịch vụ; khách chọn dịch vụ. FaceID/BEFORE-AFTER cùng dữ liệu lịch sử được giữ.

**Chất lượng chưa đạt chỉ tiêu 90–95%.** Benchmark ảnh thực AI/source-labeled đã exposed chỉ là regression/development evidence. Không training, không thay weights, không ghi ondemand_db. Xem kết quả thật và các test harness còn lỗi bên dưới.

## Tài liệu

1. [Kiến trúc](01-architecture.md)
2. [Models](02-model-inventory.md)
3. [Recognition pipeline](03-recognition-pipeline.md)
4. [API contracts](04-api-contracts.md)
5. [Catalog và prompts](05-catalog-and-prompts.md)
6. [Evaluation](06-evaluation-results.md)
7. [Thành phần đã loại/tách](07-removed-components.md)
8. [Kiểm thử](08-testing-report.md)
9. [Giới hạn và việc còn lại](09-remaining-tasks.md)

## Trạng thái từng phase

| Phase | Trạng thái | Kết quả |
| --- | --- | --- |
| 1. Model/runtime cleanup | IMPLEMENTED + RUNTIME_VERIFIED; RAM optimization PARTIAL | Không load observer; FaceID được giữ; COCO artifact giữ, loader bỏ sau khi chứng minh không dùng; RSS không giảm trong phép đo |
| 2. Object recognition | IMPLEMENTED + RUNTIME_VERIFIED; quality PARTIAL | Global cosine, neutral prompts, negative-prompt gate, abstention; chưa đạt quality targets |
| 3. Backend | IMPLEMENTED + RUNTIME_VERIFIED | Confirm target bypass inference; full active services; canonical booking validation |
| 4. Customer | IMPLEMENTED; device E2E NOT_VERIFIED | Target→services→booking callback tests, typecheck, web export; không tạo đơn live |
| 5. Admin | IMPLEMENTED; live authenticated UI NOT_VERIFIED | Two-model panel, real sync/status verified via service; build/unit tests |
| 6. Database compatibility | RUNTIME_VERIFIED | Schema/weights unchanged; READ ONLY counts 6/70/693; symptoms/mappings/history preserved |
| 7. YOLO data | Audit IMPLEMENTED; retraining BLOCKED_DATA | 210 cross-split hash groups; thiếu clean reviewed real labels; không train |
| 8. Benchmark | RUNTIME_VERIFIED preliminary; independent final quality BLOCKED | 75 real images;80 synthetic missing retained as errors; source/model evidence |
| 9. Regression | PARTIAL | Focused checks pass; full server/customer suites have unrelated harness failures; see testing report |

## Tiêu chí nghiệm thu

| AC | Trạng thái | Bằng chứng |
| --- | --- | --- |
| 01–03 | IMPLEMENTED + RUNTIME_VERIFIED | Only two scan models; no damage inference/fields; V1 aliases same handler |
| 04–06 | IMPLEMENTED + RUNTIME_VERIFIED | No hard category gate; neutral prompts; margin/absolute/OOD abstention |
| 07–10 | IMPLEMENTED + RUNTIME_VERIFIED backend; UI component verified | Confirmation/manual; target DB services; active/category/service validation |
| 11 | PARTIAL | UI callback+web build verified; physical mobile end-to-end order creation NOT_VERIFIED |
| 12 | RUNTIME_VERIFIED sync/status; UI PARTIAL | admin-runtime.json; no target CRUD write performed |
| 13 | PARTIAL regression evidence | Protected AST/hash checks, Python/worker tests; full backend harness has 6 setup failures |
| 14 | RUNTIME_VERIFIED preliminary | Baseline/final HTTP and isolated comparisons; not production accuracy |
| 15–16 | IMPLEMENTED + VERIFIED | No DB writes/migrations; no new model/dependency installed |

## Cách chạy lại (không training / không ghi database)

```bash
PYTHONDONTWRITEBYTECODE=1 ai-service/.venv/bin/python scripts/benchmark-object-recognition.py
python3 scripts/benchmark-object-http.py
PYTHONDONTWRITEBYTECODE=1 ai-service/.venv/bin/python scripts/summarize-object-benchmarks.py
python3 scripts/audit-object-category-data.py
PYTHONDONTWRITEBYTECODE=1 ai-service/.venv/bin/python scripts/prepare-object-prompts.py
```

Các benchmark dùng input ảnh có sẵn; model cache phải đã có local. Không cài/download tự động. Baseline HTTP đã khóa chống ghi đè. Chạy lại final/comparison tạo evidence mới trên bộ đã exposed, không biến chúng thành independent test. Báo cáo audit AS-IS cũ được giữ nguyên như snapshot lịch sử.

## Evidence index

| Artifact | Mục đích |
| --- | --- |
| admin-build.log | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| admin-runtime.json | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| admin-tests.log | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| backend-ai-http.json | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| backend-http.json | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| backend-integration.json | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| baseline-http.json | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| category-dataset-audit.json | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| comparison-run.log | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| comparison.json | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| customer-flow-tests.log | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| customer-full-tests.log | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| customer-tests.log | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| customer-typecheck.log | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| edge-http.json | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| final-http.json | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| final-source-sha256.json | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| http-summary.json | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| memory-run.log | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| original-prompts.json | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| preexisting-changes.json | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| preservation.json | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| prompt-update-proposal.json | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| python-tests.log | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| runtime-memory.json | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| server-build.log | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| server-object-tests.log | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| server-tests.log | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
| worker-regression.log | Raw evidence/log; xem các chương tương ứng để hiểu phạm vi |
