## Current research recovery note —06/12/2026

The user approved graduation/noncommercial scope; model/data usage must remain RESEARCH_ONLY where NC data is used. Quality gates remain unchanged. Current v2 is NOT EXPORTED/TRAINED:350 new structurally valid images,5 positive manual repairs/13 boxes,2 full-image verified negatives, and a separate1946-row review/rights/quarantine preview. Recomputed grouping found protected/split issues; v4 has24 reserved candidates and is NOT LOCKED. Failed GPU model stays DISABLED; CLIP/customer-confirmation/database-service flow unchanged. Validation-only crop hybrid and640/960 diagnostics executed with tradeoffs, not release qualification. See [current master report](MASTER-IMPLEMENTATION-REPORT.md) and `recovery/codex-evidence/v2-research-quality-audit.json` for authoritative current numbers. Older measurements below are scoped historical evidence.

> **Recovery update:** main Sink training và independent evaluation đã chạy, candidate FAILED và detector DISABLED. Xem [kết quả mới và artifacts](recovery/RECOVERY-REPORT.md). Nội dung dưới đây giữ bằng chứng giai đoạn trước; các null/pending/smoke-only statements là lịch sử.

# Feedback và retraining

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

Development acceptance CSV không lưu ảnh mặc định. Khi ghi lỗi: record expected class/target,detected class/target,box,score semantics,modelVersion/source,latency và service scope. Chỉ thêm ảnh retraining khi có consent/source rights,không tự thu mọi ảnh khách hoặc dùng raworderimages.

Verify labels/exhaustive annotations→review queue→pin source/version/rights/lineage→dedup exact/pixel/near/group trước split→giữ independentholdout→train cảold+newclasses→val chọn config/threshold→one-time independenttest/OOD/business mapping→registry experimental→release review→candidate dev acceptance→approved release. Không online learning từ ảnh chưa xác minh.

Hiện22 ảnh/source flags cần review; gợi ý ưu tiên xử lý missing labels/invalid boxes và nguồn negative thực trước nâng sốepoch. Có thể loại ảnh lỗi khỏi candidatepool thay vì gán bừa; không đổi source raw hoặc đánh HUMAN_VERIFIED hàng loạt. Nếu test bị dùng để sửa model,pin holdout mới cho chấp nhậncuối.
