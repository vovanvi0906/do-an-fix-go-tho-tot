# 18. IMPLEMENTATION ROADMAP (PHASE 17)

Lộ trình triển khai khắc phục và nâng cấp hệ thống thanh toán, ví thợ và đối soát tài chính được sắp xếp theo đúng **thứ tự phụ thuộc kỹ thuật (dependency order)** đã kiểm chứng qua audit.

---

## Thứ tự các Giai đoạn (9 Giai đoạn)

```mermaid
flowchart LR
  G1["G1: Wallet Ledger & BankRef & Order FSM"] --> G2["G2: Commission & Price Adjust & Legacy Cleanup"]
  G2 --> G3["G3: Cash Payment Two-Step UX"]
  G3 --> G4["G4: Online Payment Gateway (PayOS/VNPay)"]
  G4 --> G5["G5: Withdrawal / Payout State & Auto Bank"]
  G5 --> G6["G6: Refund & Dispute Resolution"]
  G2 --> G7["G7: Admin Analytics & Ops (GMV vs Net)"]
  G3 --> G8["G8: Mobile UI Cleanup (Remove Mock Wallet)"]
  G6 --> G9["G9: E2E Disposables & Daily Reconciliation"]
  G7 --> G9
  G8 --> G9
```

> **Điều chỉnh dependency so với thứ tự đề xuất ban đầu:** Đặt sửa **sổ cái ví thợ & `bankTransferRef` + Order FSM (`G1`)** và **Commission/AdjustPrice (`G2`)** trước khi nối Online Payment (`G4`) nhằm đảm bảo sổ cái bất biến (`balance == SUM(ledger)`) không bị lệch sẵn ngay từ gốc khi tiếp nhận thêm giao dịch online.

---

## Chi tiết các Task theo từng Giai đoạn

### Giai đoạn 1: Sửa toàn vẹn Sổ cái Ví, Order FSM & Bắt buộc Chứng từ

| Task ID | Priority | Mô tả & Scope | Files / Modules liên quan | Dependency | Acceptance Criteria | Test Cases | Risk | Status |
|---|---|---|---|---|---|---|---|---|
| **FIN-01** | `P0` | Sửa `seed.ts` tạo `OPENING_BALANCE` / `DEPOSIT` qua ledger thay vì ghi thẳng `balance = 500000`, và tạo script đối soát cân bằng 6 ví hiện có | `server/prisma/seed.ts`<br>`server/prisma/schema.prisma` | Không | `worker_wallets.balance == SUM(wallet_transactions.amount)` (`0` chênh lệch) | SQL check cân bằng sổ cái sau seed; test replay idempotent | Thấp | `NOT_STARTED` |
| **FIN-02** | `P0` | Bắt buộc `bankTransferRef` khi Admin `APPROVED` `DEPOSIT`/`WITHDRAW`, thêm input trên Admin Web | `server/src/modules/worker-wallet/dto/wallet.dto.js`<br>`worker-wallet.service.js`<br>`client/src/features/payments/PaymentsWalletPage.jsx` | `FIN-01` | Gửi `APPROVED` thiếu `bankTransferRef` → `400`; trùng mã → `409` | Unit test DTO & service + Vitest `PaymentsWalletPage` | Thấp | `NOT_STARTED` |
| **FIN-03** | `P1` | Tách `acceptCompletion` chỉ chuyển `AWAITING_ACCEPTANCE -> AWAITING_PAYMENT`; để `POST /orders/:id/pay` quyết định phương thức và sang `COMPLETED`. Sửa luôn `complete-payment` của Admin | `server/src/modules/orders/orders.controller.js`<br>`orders.service.js`<br>`order-workflow.service.js` | Không | `acceptCompletion` đưa về `AWAITING_PAYMENT`; chưa `pay` không thể lên `COMPLETED` | Spec FSM + `order-accept-completion.spec.js` cập nhật | Trung bình (thay đổi API contract với app) | `NOT_STARTED` |
| **FIN-04** | `P1` | Khôi phục `workerMinimumBalance = 500000` qua config/admin & phát socket `worker.status_changed` khi `postLedger` tự tắt `isOnline` | `server/src/modules/worker-wallet/wallet.domain.js`<br>`order-workflow.service.js` | `FIN-03` | Khi ví tụt `<= 500000`, socket bản đồ khách hàng cập nhật ẩn thợ ngay | Spec `worker-wallet-realtime.spec.js` | Thấp | `NOT_STARTED` |

### Giai đoạn 2: Chuẩn hóa Hoa hồng, Báo giá phát sinh & Dọn bảng cũ

| Task ID | Priority | Mô tả & Scope | Files / Modules liên quan | Dependency | Acceptance Criteria | Test Cases | Risk | Status |
|---|---|---|---|---|---|---|---|---|
| **FIN-05** | `P1` | Đọc `SystemSetting.defaultCommissionRate` (hoặc theo `ServiceCategory`) thay cho `?? 15` hardcode; đồng bộ `commissionPercent` vs `commissionRate` | `server/src/modules/orders/orders.service.js`<br>`wallet.domain.js`<br>`schema.prisma` | Không | Admin đổi tỷ lệ hoa hồng → đơn tạo mới áp dụng ngay; đơn cũ giữ snapshot | Unit test đổi settings & tạo đơn mới | Thấp | `NOT_STARTED` |
| **FIN-06** | `P1` | Sửa `adjustPrice`: khóa `worker_profiles FOR UPDATE` khi `ACCEPT`, sửa bug `||` với giá `0`, đồng bộ `order.totalPrice` với `finalPrice` | `server/src/modules/orders/orders.service.js` | Không | `adjustPrice` cập nhật đồng bộ `finalPrice` và `totalPrice`; check số dư dưới lock | Race test đồng thời `adjustPrice` & `withdraw` | Thấp | `NOT_STARTED` |
| **FIN-07** | `P1` | Gỡ luồng dùng nhầm bảng cũ `wallets` trong `CustomerHomeService` (sửa luôn `customerId: userId` ở `getActiveOrder`) & vô hiệu hóa xóa cứng dữ liệu tài chính ở `AdminService.deleteUser` | `server/src/modules/customer-home/customer-home.service.js`<br>`server/src/modules/admin/admin.service.js` | Không | Không tạo/đọc nhầm bảng `wallets`; xóa user có đơn chuyển sang khóa mềm `BLOCKED` | Spec `deleteUser` chặn xóa khi có giao dịch; `getActiveOrder` test | Trung bình | `NOT_STARTED` |

### Giai đoạn 3: Hoàn chỉnh Luồng Tiền mặt & Chuyển khoản trực tiếp trên App

| Task ID | Priority | Mô tả & Scope | Files / Modules liên quan | Dependency | Acceptance Criteria | Test Cases | Risk | Status |
|---|---|---|---|---|---|---|---|---|
| **FIN-08** | `P1` | Kích hoạt luồng `OrderAcceptanceCard → AWAITING_PAYMENT → DirectPaymentCard` (`CASH` / `BANK_TRANSFER`) và thêm UI `adjustPrice` lên `customer-app/app/(user)/order/[id].jsx` & `worker-app/app/(worker)/job/[id].jsx` | `customer-app/app/(user)/order/[id].jsx`<br>`worker-app/app/(worker)/job/[id].jsx`<br>`ArrivedStepSection.jsx` | `FIN-03`, `FIN-06` | Khách chọn được `CASH` hoặc `BANK_TRANSFER`; cả hai bên đề xuất/duyệt được giá phát sinh khi `ARRIVED` | Jest tests `directPayment`, `orderAcceptance` | Thấp | `NOT_STARTED` |

### Giai đoạn 4: Tích hợp Cổng Thanh toán Online (PayOS / VNPay) & Webhook Bảo mật

| Task ID | Priority | Mô tả & Scope | Files / Modules liên quan | Dependency | Acceptance Criteria | Test Cases | Risk | Status |
|---|---|---|---|---|---|---|---|---|
| **FIN-09** | `P0` | Xóa bỏ dead code `PaymentsModule`/`PaymentClient` lỗi schema; xây mới `PaymentIntent`, `PaymentAttempt`, `PaymentWebhookEvent` & `PayOS/VNPay Adapter` có verify chữ ký HMAC | `server/src/modules/payments/*`<br>`server/src/infrastructure/external/payment/*`<br>`server/prisma/schema.prisma` | `FIN-01`, `FIN-03`, `FIN-05` | Chữ ký sai bị từ chối `401`; webhook trùng bỏ qua an toàn; đơn online cộng `+net` (`PAYOUT`) vào `WorkerWallet` | Mock gateway signature test, webhook replay test, query status fallback test | Cao (Gateway & Network timeout) | `NOT_STARTED` |
| **FIN-10** | `P1` | Tích hợp nút *"Thanh toán Online / Quét VietQR"* vào `DirectPaymentCard` kèm WebView/Deep Link & polling/socket recover khi đóng app | `customer-app/src/features/orders/components/DirectPaymentCard.jsx` | `FIN-09` | Khách thoát app rồi mở lại vẫn đồng bộ đúng `PAID/COMPLETED` qua `GET /payments/:id/sync` | Mobile component test | Trung bình | `NOT_STARTED` |

### Giai đoạn 5: Rút tiền nâng cao (`PROCESSING` / `FAILED_PAYOUT`) & Đóng gói Settlement

| Task ID | Priority | Mô tả & Scope | Files / Modules liên quan | Dependency | Acceptance Criteria | Test Cases | Risk | Status |
|---|---|---|---|---|---|---|---|---|
| **FIN-11** | `P1` | Thêm trạng thái `PROCESSING`, `FAILED_PAYOUT` hoàn ví `WITHDRAW_REFUND`, và kiến trúc adapter Payout (manual 2-step verified hoặc auto PayOS Payout) | `server/src/modules/worker-wallet/*`<br>`schema.prisma` | `FIN-02`, `FIN-09` | Payout fail sau duyệt tự động hoàn đúng số dư ví thợ kèm ledger | Integration test `WITHDRAW` -> `FAILED_PAYOUT` | Trung bình | `NOT_STARTED` |

### Giai đoạn 6: Hoàn tiền (`Refund`), Phí hủy & Xử lý Tranh chấp (`DISPUTED`)

| Task ID | Priority | Mô tả & Scope | Files / Modules liên quan | Dependency | Acceptance Criteria | Test Cases | Risk | Status |
|---|---|---|---|---|---|---|---|---|
| **FIN-12** | `P1` | Thêm `PaymentRefund`, `WalletTransactionType.REFUND`, gắn `disputeOrder` tự động tạo `SupportTicket`, và xây quy trình Admin giải quyết `/admin/disputes` | `server/src/modules/orders/*`<br>`support/*`<br>`payments/*`<br>`client/src/features/*` | `FIN-09`, `FIN-11` | Đơn `DISPUTED` không bị kẹt terminal; hoàn tiền một phần/toàn phần cập nhật đúng Payment, Commission & WorkerWallet | Test dispute -> refund toàn phần & một phần | Cao (phân xử công nợ nếu ví rỗng) | `NOT_STARTED` |
| **FIN-13** | `P2` | Thực thi tài chính cho phí hủy đơn (hoặc bỏ tính text 20% giả nếu không thu tiền) | `server/src/modules/orders/order-workflow.service.js` | `FIN-09` | Phí hủy ghi nhận đúng bằng bút toán thật hoặc loại bỏ text gây hiểu nhầm | Unit test `cancelOrder` | Thấp | `NOT_STARTED` |

### Giai đoạn 7: Admin Operations & Báo cáo Doanh thu Chuẩn

| Task ID | Priority | Mô tả & Scope | Files / Modules liên quan | Dependency | Acceptance Criteria | Test Cases | Risk | Status |
|---|---|---|---|---|---|---|---|---|
| **FIN-14** | `P0` | Sửa `AdminService` analytics & dashboard: tách **GMV** (`Payment.amount`) vs **Doanh thu nền tảng** (`CommissionRecord.commissionAmount`), bỏ `%` hardcode, kiểm tra & sửa `customer.fullName -> name` | `server/src/modules/admin/admin.service.js`<br>`client/src/features/analytics/*`<br>`dashboard/*` | `FIN-05`, `FIN-06` | Dashboard & Analytics gọi HTTP thành công `200`, số liệu khớp SQL đối soát | Unit + HTTP test `v1/dashboard` & `admin/analytics` | Thấp | `NOT_STARTED` |
| **FIN-15** | `P1` | Triển khai thật trang `/admin/commissions`, nâng cấp `OrderDetailModal` hiện `Payment` + `Commission` + `WalletTransaction`, thêm `FinancialAuditLog` | `client/src/routers/routes.jsx`<br>`client/src/features/payments/*`<br>`orders/*` | `FIN-14` | Không còn stub `<div>` ở `/commissions` & `/disputes`; tìm kiếm theo `orderId` & `transactionCode` hoạt động | Vitest component tests | Thấp | `NOT_STARTED` |

### Giai đoạn 8: Dọn dẹp UI/UX Mobile (Loại bỏ Mock & Sửa Dashboard Thợ)

| Task ID | Priority | Mô tả & Scope | Files / Modules liên quan | Dependency | Acceptance Criteria | Test Cases | Risk | Status |
|---|---|---|---|---|---|---|---|---|
| **FIN-16** | `P0` | Thay `profile/wallet.jsx` (`850.000 đ` mock) và `profile/vouchers.jsx` (hoặc gắn API voucher thật) + thêm màn hình Hóa đơn/Biên nhận (`Receipt`) | `customer-app/app/(user)/profile/wallet.jsx`<br>`vouchers.jsx`<br>`order/[id].jsx` | `FIN-08` | Zero mock balance trên Customer App; xem được lịch sử thanh toán thật | Jest UI tests | Thấp | `NOT_STARTED` |
| **FIN-17** | `P2` | Sửa `worker-app/(tabs)/index.jsx:520,525` lấy thu nhập hôm nay & số đơn hoàn thành từ `GET /workers/me/earnings?period=day` và sửa `earnings.jsx:93` dùng `summary.count` | `worker-app/app/(worker)/(tabs)/index.jsx`<br>`earnings.jsx` | Không | Trang chủ thợ hiển thị đúng doanh thu & số đơn thực tế | Jest tests `workerTabsData` | Thấp | `NOT_STARTED` |

### Giai đoạn 9: End-to-End Testing, Disposable DB CI & Reconciliation Job

| Task ID | Priority | Mô tả & Scope | Files / Modules liên quan | Dependency | Acceptance Criteria | Test Cases | Risk | Status |
|---|---|---|---|---|---|---|---|---|
| **FIN-18** | `P2` | Tạo Cron đối soát ví (`worker_wallets.balance == SUM(wallet_transactions)`) + đối soát Gateway định kỳ; bổ sung E2E test cho Online/Cash/Withdraw/Refund trên disposable PostgreSQL | `server/src/modules/worker-wallet/*`<br>`server/test/*` | Tất cả giai đoạn `G1–G8` | Job đối soát phát hiện ngay chênh lệch `0.01 đ`; bộ test disposable PASS 100% | `npm run test:wallet:disposable` + Online/Refund integration suites | Trung bình | `NOT_STARTED` |
