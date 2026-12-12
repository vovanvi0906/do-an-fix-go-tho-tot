# DATABASE DEPENDENCIES & INTEGRITY CONSTRAINTS

Tài liệu xác định quan hệ bảng PostgreSQL (`ondemand_db`), chính sách giữ nguyên dữ liệu dự án, và đề xuất migration cho tương lai nếu cần tách bảng độc lập.

## 1. Số liệu Catalog & Thực thể kiểm chứng trực tiếp (READ ONLY)

| Bảng | Tổng dòng | Active / Chờ duyệt | Ghi chú nghiệp vụ |
|---|---:|---:|---|
| `service_categories` | `6` | `6` active | Không xóa cứng danh mục có dịch vụ/đơn |
| `service_targets` | `70` | `70` active | `66` visual + `4` non-visual. **Bảo toàn UUID cho AI Service** |
| `services` | `693` | `693` active | Khớp snapshot thiết kế catalog |
| `symptoms` / `symptom_services` | `0` / `0` | - | Chưa phát sinh dữ liệu |
| `orders` | `14` | `4 COMPLETED`, `7 CANCELLED`, `3 SEARCHING` | `totalPrice` có thể lệch nếu dùng `adjustPrice`; dùng `COALESCE(finalPrice, estimatedPrice)` làm giá trị đơn cuối |
| `payments` | `4` | `4 PAID (CASH)` | Tổng `100.003 đ` |
| `commission_records` | `4` | Tổng `15.000 đ` | `commissionRate = 0.15` (hệ số thập phân), không nhầm với `orders.commissionPercent = 15.0` |
| `worker_wallets` | `6` | Lệch `+500.000 đ/ví` vs `wallet_transactions` | **Không tự động sửa DB dự án** — chỉ cảnh báo ở tab Đối soát |
| `system_settings` | `1` | `workerMinimumBalance = 1`, `defaultCommissionRate = 15` | Không tự thay đổi cấu hình đang chạy |
| `worker_services` | `92` | `0 PENDING` | Chờ yêu cầu mới |
| `feedbacks` / `support_tickets` / `ai_analyses` | `0` / `0` / `0` | - | Hiển thị Empty State chuẩn khi chưa có dữ liệu |

## 2. Xử lý Khiếu nại & Tranh chấp không cần chạy migration DB dự án

- Tận dụng bảng hiện có **`SupportTicket`** (`category = 'DISPUTE'`, `status`: `OPEN | IN_PROGRESS | RESOLVED | CLOSED`, `technicalContext` JSONB lưu `disputeCategory`, `subStatus` = `IN_REVIEW | WAITING_RESPONSE`, `priority`, `internalNotes`, `resolutionType`), **`SupportMessage`**, **`SupportAttachment`**, **`SupportTicketHistory`**, kết hợp truy vấn thẳng các **`Order`** có `status = 'DISPUTED'` chưa gắn ticket!
- Nhờ vậy Admin Web vận hành đầy đủ toàn bộ luồng tranh chấp thực trên `ondemand_db` ngay lập tức **mà không vi phạm quy tắc cấm chạy migration khi chưa phê duyệt**.

## 3. Đề xuất Migration tùy chọn cho giai đoạn Production (Review trước khi chạy)

- Bảng `admin_audit_logs` riêng lưu mọi hành động khóa user, duyệt ngân hàng, đổi cấu hình, xử lý tranh chấp (hiện tại hệ thống đã có `BankAccountAudit`, `SupportTicketHistory`, `WorkerServiceAudit`, `BiometricAudit` theo từng miền).
- Cột `Refund` / `PaymentRefund` và thêm `WalletTransactionType.REFUND` khi bật hoàn tiền & cổng thanh toán online (chi tiết đã nêu trong [docs/payment-wallet-audit/17-PROPOSED-ARCHITECTURE.md](../payment-wallet-audit/17-PROPOSED-ARCHITECTURE.md)).
