# FIXGO — TÀI LIỆU AUDIT TOÀN DIỆN THANH TOÁN, VÍ THỢ & DÒNG TIỀN

> **Trạng thái thực hiện:** `AUDIT_COMPLETED` (Read-Only, không chỉnh sửa mã nguồn nghiệp vụ, không thay đổi schema/dữ liệu DB).  
> **Repository:** `/home/vanvi/Work/do-an-fix-go-tho-tot`  
> **Git branch tại thời điểm audit:** `feat/object-detection-pipeline` (kèm uncommitted changes thuộc nhánh nghiên cứu FaceID Review — không liên quan và không bị tác động bởi audit).  
> **Phạm vi:** Customer App (`customer-app/`), Worker App (`worker-app/`), Backend (`server/`), Admin Web (`client/`), PostgreSQL (`ondemand_db`) & Redis (`ondemand_redis`).

---

## Mục lục bộ tài liệu (23 files)

| STT | Tài liệu | Nội dung trọng tâm |
|---|---|---|
| 00 | [00-README.md](./00-README.md) | Tổng quan bộ tài liệu, phương pháp & nguyên tắc audit |
| 01 | [01-EXECUTIVE-SUMMARY.md](./01-EXECUTIVE-SUMMARY.md) | Trả lời trực diện 15 câu hỏi cốt lõi của audit |
| 02 | [02-CURRENT-PAYMENT-ARCHITECTURE.md](./02-CURRENT-PAYMENT-ARCHITECTURE.md) | Khảo sát kiến trúc thanh toán & bảng phân loại 8 trạng thái |
| 03 | [03-CUSTOMER-PAYMENT-FLOW.md](./03-CUSTOMER-PAYMENT-FLOW.md) | Truy vết E2E luồng đặt đơn, báo giá, nghiệm thu, thanh toán phía Khách |
| 04 | [04-ORDER-AND-PAYMENT-FSM.md](./04-ORDER-AND-PAYMENT-FSM.md) | Bảng chuyển trạng thái thực tế của `Order` và `Payment` |
| 05 | [05-PAYMENT-METHODS-AUDIT.md](./05-PAYMENT-METHODS-AUDIT.md) | Audit các phương thức thanh toán (`CASH`, `BANK_TRANSFER`, legacy `VNPAY`/`MOMO`/...) |
| 06 | [06-CURRENT-MONEY-FLOW.md](./06-CURRENT-MONEY-FLOW.md) | Phân biệt **Real Money Movement** vs **Internal Accounting** & sơ đồ AS-IS |
| 07 | [07-WORKER-WALLET-AUDIT.md](./07-WORKER-WALLET-AUDIT.md) | Audit DB, accounting, app UI và mọi code path thay đổi số dư `WorkerWallet` |
| 08 | [08-COMMISSION-AND-PLATFORM-REVENUE.md](./08-COMMISSION-AND-PLATFORM-REVENUE.md) | Cơ chế tính hoa hồng 15%, làm tròn & thực thu doanh thu nền tảng |
| 09 | [09-WITHDRAWAL-AND-PAYOUT.md](./09-WITHDRAWAL-AND-PAYOUT.md) | Audit luồng rút tiền, ngân hàng liên kết, OTP, `APPROVED` vs payout thật |
| 10 | [10-DATABASE-FINANCIAL-AUDIT.md](./10-DATABASE-FINANCIAL-AUDIT.md) | Kết quả 18 truy vấn PostgreSQL `READ ONLY` + phân tích schema & indexes |
| 11 | [11-ADMIN-FINANCIAL-OPERATIONS.md](./11-ADMIN-FINANCIAL-OPERATIONS.md) | Kiểm tra vận hành tài chính trên Admin Web, analytics & role guards |
| 12 | [12-FINANCIAL-SECURITY-AUDIT.md](./12-FINANCIAL-SECURITY-AUDIT.md) | Audit 7 nhóm rủi ro: double credit, race condition, amount manipulation, IDOR |
| 13 | [13-REFUND-CANCELLATION-DISPUTE.md](./13-REFUND-CANCELLATION-DISPUTE.md) | Đánh giá hủy đơn, phí hủy, hoàn tiền & xử lý tranh chấp (`DISPUTED`) |
| 14 | [14-FINANCIAL-SCENARIOS.md](./14-FINANCIAL-SCENARIOS.md) | Mô phỏng Case A–H với đơn hàng 600.000 VNĐ & cấu hình thực tế DB |
| 15 | [15-UI-UX-REVIEW.md](./15-UI-UX-REVIEW.md) | Đánh giá minh bạch tài chính & trải nghiệm cho Customer / Worker / Admin |
| 16 | [16-GAP-ANALYSIS.md](./16-GAP-ANALYSIS.md) | Danh mục các vấn đề phân loại `P0` – `P3` kèm root cause & acceptance criteria |
| 17 | [17-PROPOSED-ARCHITECTURE.md](./17-PROPOSED-ARCHITECTURE.md) | Kiến trúc `TO-BE` (MVP Đồ án vs Production) + 10 sơ đồ Mermaid |
| 18 | [18-IMPLEMENTATION-ROADMAP.md](./18-IMPLEMENTATION-ROADMAP.md) | Lộ trình triển khai 9 giai đoạn theo thứ tự dependency |
| 19 | [19-TASK-CHECKLIST.md](./19-TASK-CHECKLIST.md) | Checklist công việc chi tiết từng task (`FIN-xx`) cho phiên triển khai sau |
| 20 | [20-EVIDENCE-INDEX.md](./20-EVIDENCE-INDEX.md) | Chỉ mục toàn bộ bằng chứng source code, SQL & test outputs |
| 21 | [HANDOVER.md](./HANDOVER.md) | Tài liệu bàn giao bối cảnh & ràng buộc cho nhóm phát triển tiếp theo |
| 22 | [checkpoint.json](./checkpoint.json) | Snapshot máy đọc được toàn bộ trạng thái hoàn thành audit |

---

## Phương pháp kiểm chứng đã sử dụng

1. **Static Code Inspection:** Đọc trực tiếp module, controller, service, repository, DTO, domain helper, gateway, Prisma schema/migrations và toàn bộ màn hình liên quan trên 4 sub-projects (`server`, `customer-app`, `worker-app`, `client`).
2. **Read-Only Database Verification:** Thực thi truy vấn trong `BEGIN TRANSACTION READ ONLY; ... ROLLBACK;` trên PostgreSQL `ondemand_db` (container `ondemand_postgres`) với dữ liệu nhạy cảm được che (`****7077`, UUID prefix 8 ký tự).
3. **Isolated Mocked Test Execution:** Chạy các unit test có sẵn dùng mock (`6` suites / `43` tests backend, `4` suites / `18` tests `customer-app`, `4` suites / `42` tests `worker-app`, `3` files / `12` tests `client`) — **không** chạy script đụng DB thật hay tạo giao dịch thật.

## Quy ước phân loại trạng thái

- `IMPLEMENTED`: Đã hoàn chỉnh từ UI → API → Service → DB → side-effects và xác minh được luồng hoạt động.
- `PARTIALLY_IMPLEMENTED`: Hoạt động được một phần luồng, còn thiếu bước hoặc mâu thuẫn giữa các lớp.
- `MOCK_ONLY`: Chỉ trả dữ liệu giả lập hoặc trạng thái UI cục bộ, không gọi hệ thống tài chính thật.
- `UI_ONLY`: Có màn hình/nút bấm nhưng không nối API thực hoặc route điều hướng chưa gắn.
- `BACKEND_ONLY`: Backend có endpoint/logic nhưng app/web chưa nối vào luồng chính.
- `UNUSED`: Có code/module tồn tại nhưng không được import hoặc không thể chạm tới (`dead code`).
- `MISSING`: Chưa có trong codebase và database.
- `NOT_VERIFIED`: Có code nhưng chưa thể kiểm chứng runtime thực tế do giới hạn audit.
