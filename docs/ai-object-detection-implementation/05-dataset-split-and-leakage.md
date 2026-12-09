## Current research recovery note —06/12/2026

The user approved graduation/noncommercial scope; model/data usage must remain RESEARCH_ONLY where NC data is used. Quality gates remain unchanged. Current v2 is NOT EXPORTED/TRAINED:350 new structurally valid images,5 positive manual repairs/13 boxes,2 full-image verified negatives, and a separate1946-row review/rights/quarantine preview. Recomputed grouping found protected/split issues; v4 has24 reserved candidates and is NOT LOCKED. Failed GPU model stays DISABLED; CLIP/customer-confirmation/database-service flow unchanged. Validation-only crop hybrid and640/960 diagnostics executed with tradeoffs, not release qualification. See [current master report](MASTER-IMPLEMENTATION-REPORT.md) and `recovery/codex-evidence/v2-research-quality-audit.json` for authoritative current numbers. Older measurements below are scoped historical evidence.

> **Recovery update:** main Sink training và independent evaluation đã chạy, candidate FAILED và detector DISABLED. Xem [kết quả mới và artifacts](recovery/RECOVERY-REPORT.md). Nội dung dưới đây giữ bằng chứng giai đoạn trước; các null/pending/smoke-only statements là lịch sử.

# Split, leakage và augmentation

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

Splitter chạy deterministic seed42 theo group với target70/15/15 và balancing class/negative counts. Exact SHA/pixel/lineage/group không được giao split. Các group lớn có thể làm tỷ lệ lệch; min class support được kiểm lại. Không giữ nguyên Roboflow split khi merge. Conflicting exact duplicate labels vào review, không chọn ngẫu nhiên.

**Main:** chưa có dataset được approve, root dataset-version-manifest.json records rỗng, independentTestLocked=false, main leakage NOT_EVALUATED. Không được suy full leakage PASS từ structural audit.

**Smoke:**4 ảnh thật từ4nhóm,2train/1val/1 test; group-disjoint check PASS, test1 ảnh chưa được dùng đánh giá/tune. Tỷ lệ này chỉ phục vụ kiểm hạ tầng, không thay main70/15/15, không benchmark độc lập đủ quy mô.

Training code dùng augmentation Ultralytics ở train; validation/test không bật random augmentation. Nguồn tải có augmentation sẵn, cần xác định lineage/original và chọn tập đánh giá phù hợp trước main readiness; không coi generated variants là ảnh gốc mới. Exact/near grouping hữu ích nhưng không thay provenance/device/session review. Không dùng classification dataset1200 ảnh leak cho training/test lần này.
