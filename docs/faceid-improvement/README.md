# FaceID improvement — kết quả 06/12/2026

Đã sửa software, thêm supervised enrollment theo quyết định người dùng và chạy model thật trên public benchmarks. **Chưa production-ready:** PAD accuracy/physical device còn thiếu. Migration supervised và remote-review đã apply DB local ngày 09/12/2026.

- [Kế hoạch và trạng thái](MASTER-PLAN.md), [checklist](TASK-CHECKLIST.md), [tracker](EXECUTION-TRACKER.md), [checkpoint](checkpoint.json).
- [Duyệt danh tính từ xa](REMOTE-IDENTITY-REVIEW.md): luồng hiện tại, ảnh đăng ký và giấy tờ mã hóa, admin xem cạnh nhau, hết hạn 24 giờ.
- [Supervised enrollment](SUPERVISED-ENROLLMENT.md): encrypted pending candidate → Admin đối chiếu đúng lượt → trusted; không Daily, giữ ARRIVED One-Scan.
- [Kết quả model/dataset](DATASET-AND-MODEL-DECISION.md): ORL400 ảnh/40 identities, FEI700/50; sharpness60/cosine.60 nguyên trạng. FEI matcher FNMR4/252 nhưng pair operational rejection89,07%; không so26,84% cũ.
- [Protocol đánh giá](EVALUATION-PROTOCOL.md), [PAD data/consent collection](PAD-DATA-AND-COLLECTION.md), [security operations](SECURITY-OPERATIONS.md).
- [Evidence/logs](EVIDENCE-INDEX.md), [handover](HANDOVER.md).

Latest selected checks: **461/461 pass**, gồm36 current-policy PostgreSQL integration; đó là software/protocol coverage, không PAD accuracy. [Machine summary](evidence/results-summary.json).

Không thay weights hoặc runtime thresholds/quality/PAD approval; không DB dự án/paid cloud/commit/push/merge; không ghi vùng Gemini. Chỉ các proof fixture tổng hợp trong container riêng được dùng cho security/transaction tests, không cấp proof thật cho worker/order dự án.
