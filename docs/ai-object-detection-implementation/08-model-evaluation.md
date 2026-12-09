## Current research recovery note —06/12/2026

The user approved graduation/noncommercial scope; model/data usage must remain RESEARCH_ONLY where NC data is used. Quality gates remain unchanged. Current v2 is NOT EXPORTED/TRAINED:350 new structurally valid images,5 positive manual repairs/13 boxes,2 full-image verified negatives, and a separate1946-row review/rights/quarantine preview. Recomputed grouping found protected/split issues; v4 has24 reserved candidates and is NOT LOCKED. Failed GPU model stays DISABLED; CLIP/customer-confirmation/database-service flow unchanged. Validation-only crop hybrid and640/960 diagnostics executed with tradeoffs, not release qualification. See [current master report](MASTER-IMPLEMENTATION-REPORT.md) and `recovery/codex-evidence/v2-research-quality-audit.json` for authoritative current numbers. Older measurements below are scoped historical evidence.

> **Recovery update:** main Sink training và independent evaluation đã chạy, candidate FAILED và detector DISABLED. Xem [kết quả mới và artifacts](recovery/RECOVERY-REPORT.md). Nội dung dưới đây giữ bằng chứng giai đoạn trước; các null/pending/smoke-only statements là lịch sử.

# Evaluation và giới hạn số liệu

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

**Independent evaluation NOT RUN.** Precision/Recall/F1/mAP50/mAP50-95/OOD/baseline/per-class acceptance là UNKNOWN, giữ null trong evaluation-report.json. Không dùng validation1 ảnh để báo đạt mục tiêu85/80/85/60. acceptance-policy.json approved=false và threshold chưa chọn.

Smoke CSV chứa số validation thực nhưng không đại diện: epoch1 precision.03908,recall1,mAP50.04146,mAP50-95.00415 trên1 ảnh. Số này không kết luận model có chất lượng; no promotion. Model smoke load/infer thành công với class air_conditioner, không đồng nghĩa nhận diện đạt.

Evaluator code có locked-test gate, per-class zero handling, P/R/F1/AP, Ultralytics confusion/PR/F1plots, reviewed test negative false-positive image rate và latency. Smoke dataset bị từ chối acceptance evaluation. Business mapping/OOD approval bắt buộc; dữ liệu không đủ thì không có acceptancePassed. Baseline CLIP chưa đo trên independent set cùng nhiệm vụ; có thể tái dùng benchmark-object-recognition.py sau khi tạo holdout mới, không cộng cosine với detection confidence.

Giới hạn còn lại: chưa benchmark small/occluded/lookalike/multi-instance trên dữ liệu độc lập; chưa có per-instance FP/FN export riêng hoặc chất lượng nhóm business target. OOD runner/code chỉ được syntax/import kiểm, chưa có OOD thật để đo. Không auto tune threshold trên test; nếu dùng test để cải tiến phải có final holdout mới.

Evaluator còn kiểm checkpoint best.pt từ local training-record, checksum model đã được chọn bằng validation, dataset version và exported data pins trước model load. Không load arbitrary .pt chỉ vì policyapproved.
