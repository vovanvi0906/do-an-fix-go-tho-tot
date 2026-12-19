# Audit mức độ sẵn sàng khóa luận FixGo

Ngày đánh giá: **16/12/2026, Asia/Ho_Chi_Minh**. Branch `vanvi-hoan-thien-2-app`, commit `a625753468caff4bae1ece16c5a29e57beb3dd78`, cộng working tree ghi trong `evidence/source-snapshot.json`.

**Kết luận: NOT_READY để xác nhận sẵn sàng nộp/bảo vệ; có thể bắt đầu viết phần kiến trúc và hiện thực.** Thiếu đặc tả được duyệt, E2E thiết bị và báo cáo khóa luận; lỗi fallback nghiệm thu AI đã tái hiện. Không kết luận toàn bộ hệ thống không hoạt động chỉ vì chưa có runtime.

## Cách đọc

1. Đọc [kết luận](00-executive-summary.md), [điểm thử](13-scoring-assessment.md), [GAP](14-gap-analysis.md) và [kế hoạch](15-prioritized-action-plan.md).
2. Truy từng yêu cầu trong [RTM](02-requirement-traceability-matrix.md), rồi tới đánh giá [hiện thực](06-implementation-audit.md), [AI](07-ai-evaluation.md) và [kiểm thử](08-testing-evaluation.md).
3. Dùng [test case](09-test-cases.md), [câu hỏi phản biện](11-defense-questions.md) và [demo](12-defense-demo-script.md) khi chuẩn bị bảo vệ.
4. [Evidence index](17-evidence-index.md) dẫn tới raw logs, snapshot và các khảo sát thành phần. `working-*.md` là ghi chú khảo sát bổ trợ, không thay kết luận hợp nhất.

## Phạm vi và quy tắc chứng cứ

Đã inventory các root `customer-app`, `worker-app`, `client`, `server`, `ai-service`, Prisma/migrations, Docker, CI và tài liệu. Review sâu tập trung nghiệp vụ, auth, tài chính, AI, đồng bộ và các route quản trị. Không tuyên bố kiểm toán từng dòng CSS, mọi ảnh dataset hoặc toàn bộ dependency transitively.

- `VERIFIED`: bằng chứng kiểm thử đúng cấp độ; luôn ghi phạm vi unit/DB/runtime.
- `IMPLEMENTED`: có đường thực thi thật, chưa chứng minh đầy đủ runtime.
- `PARTIAL`: thiếu một phần acceptance hoặc evidence quan trọng.
- `MOCK`: dữ liệu/nghiệp vụ giả; `BROKEN`: lỗi có bằng chứng; `NOT_IMPLEMENTED`: chưa tìm thấy hiện thực cho acceptance được nêu.
- `NOT_VERIFIED`: thiếu chứng cứ; `OUT_OF_SCOPE`: chỉ dùng sau khi chốt đề cương.
- `BLOCKED` mô tả điều kiện thực thi kiểm tra; không thay thế trạng thái implementation.

Người dùng đã cung cấp tên và mô tả đề tài trong phiên audit; xem [baseline](18-user-provided-baseline.md). Chưa có bản SRS/acceptance đã duyệt hoặc mẫu khóa luận chính thức trong repository. Rubric LO01–LO08 lấy từ yêu cầu người dùng, chưa xác minh bản ban hành IUH. Tỷ lệ chính dùng 18 outcome truy về mô tả người dùng, vẫn cần nghiệm thu acceptance; không phải chứng nhận hoàn thành. Tài liệu/sơ đồ do audit tái dựng không phải chứng cứ sinh viên đã viết đặc tả hoặc được GVHD duyệt.

Không sửa application code, schema, dataset, weights, không chạy seed/migration trên database ứng dụng, không giao dịch thật, không commit/push/merge. Chỉ test GPS trong database QA tên ngẫu nhiên, tự tạo và xóa; unit dùng mock. Giữ thay đổi có sẵn `build-run/run-worker-app.sh`. Không ghi giá trị bí mật từ `.env`.
