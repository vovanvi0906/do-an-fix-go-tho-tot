# 19. IMPLEMENTATION TASK CHECKLIST

Danh sách công việc có thể theo dõi tiến độ từng hạng mục khi bước vào giai đoạn sửa lỗi & nâng cấp (`Implementation Session`).

## Giai đoạn 1 — Integrity, FSM & Evidence
- [ ] **FIN-01 (`P0`):** Sửa `server/prisma/seed.ts` ghi `WalletTransaction` mở ví thay vì gán thẳng `500.000đ`, kèm script bù sổ cái cho 6 ví hiện tại (`balance == SUM(ledger)`).
- [ ] **FIN-02 (`P0`):** Bắt buộc `bankTransferRef` khi Admin `APPROVED` `DEPOSIT`/`WITHDRAW` ở backend (`wallet.dto.js`, `worker-wallet.service.js`) và `PaymentsWalletPage.jsx`.
- [ ] **FIN-03 (`P1`):** Tách `POST /orders/:id/accept-completion` về `AWAITING_PAYMENT`; giữ `POST /orders/:id/pay` chuyển `AWAITING_PAYMENT -> COMPLETED`; sửa/gỡ `PATCH /orders/:id/complete-payment`.
- [ ] **FIN-04 (`P1`):** Khôi phục `workerMinimumBalance = 500000` (từ `1` hiện tại) và phát socket trạng thái online khi `postLedger` tự động tắt nhận đơn.

## Giai đoạn 2 — Commission, AdjustPrice & Legacy Cleanup
- [ ] **FIN-05 (`P1`):** Đọc `SystemSetting.defaultCommissionRate` khi tạo đơn (`orders.service.js:160`) và thống nhất chuẩn `commissionPercent` vs `commissionRate`.
- [ ] **FIN-06 (`P1`):** Sửa `adjustPrice` khóa `worker_profiles FOR UPDATE`, sửa bug `||` với giá `0`, đồng bộ `totalPrice` và `finalPrice`.
- [ ] **FIN-07 (`P1`):** Sửa `CustomerHomeService` bỏ bảng cũ `wallets` & sửa sai FK `customerProfile.id`; chặn `AdminService.deleteUser` xóa chứng từ tài chính.

## Giai đoạn 3 — Cash & Offline Transfer UX
- [ ] **FIN-08 (`P1`):** Mở khóa `DirectPaymentCard` ở `AWAITING_PAYMENT` và tích hợp UI `adjustPrice` vào `customer-app/app/(user)/order/[id].jsx` & `worker-app/app/(worker)/job/[id].jsx`.

## Giai đoạn 4 — Online Payment Gateway
- [ ] **FIN-09 (`P0`):** Xóa `PaymentsModule` chết; xây mới Payment Gateway Adapter (VNPay / PayOS), Webhook HMAC verification, `PaymentWebhookEvent` log và luồng cộng `+net` (`PAYOUT`) vào `WorkerWallet`.
- [ ] **FIN-10 (`P1`):** Gắn lựa chọn thanh toán Online + polling/sync trạng thái vào `DirectPaymentCard.jsx`.

## Giai đoạn 5 — Withdrawal & Payout Reliability
- [ ] **FIN-11 (`P1`):** Thêm trạng thái `PROCESSING`, `FAILED_PAYOUT` hoàn ví `WITHDRAW_REFUND`, hỗ trợ Adapter chi hộ ngân hàng (hoặc quy trình 2 bước xác nhận).

## Giai đoạn 6 — Refund, Dispute & Cancellation Fee
- [ ] **FIN-12 (`P1`):** Tạo model `PaymentRefund`, thêm `WalletTransactionType.REFUND`, gắn `disputeOrder` với `SupportTicket` và màn hình xử lý tài chính cho Admin.
- [ ] **FIN-13 (`P2`):** Xử lý nhất quán phí hủy đơn (hoặc thu thật hoặc bỏ text gây hiểu nhầm).

## Giai đoạn 7 — Admin Operations & Accurate Reporting
- [ ] **FIN-14 (`P0`):** Refactor `AdminService` analytics/dashboard tách **GMV** và **Doanh thu hoa hồng thuần**, bỏ `%` tăng trưởng giả, sửa `customer.fullName -> name`.
- [ ] **FIN-15 (`P1`):** Hoàn thiện `/admin/commissions`, `/admin/disputes`, nâng cấp `OrderDetailModal` & bổ sung `FinancialAuditLog`.

## Giai đoạn 8 — Mobile App Polish
- [ ] **FIN-16 (`P0`):** Gỡ/thay thế `customer-app/app/(user)/profile/wallet.jsx` & `vouchers.jsx` giả lập; thêm màn hình Hóa đơn/Biên nhận.
- [ ] **FIN-17 (`P2`):** Nối số liệu thật lên Trang chủ Worker (`index.jsx:520,525`) và sửa `earnings.jsx:93` dùng `summary.count`.

## Giai đoạn 9 — Reconciliation & Verification
- [ ] **FIN-18 (`P2`):** Thêm cron đối soát sổ cái ví + cổng thanh toán hằng ngày; bổ sung E2E test trên disposable PostgreSQL.
