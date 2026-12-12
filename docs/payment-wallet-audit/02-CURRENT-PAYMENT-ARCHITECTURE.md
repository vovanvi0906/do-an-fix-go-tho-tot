# 02. CURRENT PAYMENT ARCHITECTURE (PHASE 01)

Tài liệu này thống kê toàn bộ module, controller, service, UI screen, DTO, schema và gate bảo mật liên quan đến thanh toán, ví, hoa hồng, ngân hàng và báo cáo tài chính trong repository tại thời điểm audit.

---

## 1. Sơ đồ kiến trúc thanh toán AS-IS

```mermaid
flowchart TB
  subgraph MobileApps["Mobile Apps (Expo / React Native)"]
    CApp["Customer App\nOrderAcceptanceCard / DirectPaymentCard\nprofile/wallet.jsx (MOCK)"]
    WApp["Worker App\nWorkerWalletScreen / BankAccountScreen\nearnings.jsx / index.jsx"]
  end

  subgraph AdminWeb["Admin Web (React + Vite)"]
    AdmWallet["PaymentsWalletPage\nBankAccountsPage"]
    AdmAnalytics["AnalyticsPage / DashboardPage\nRoutes /commissions & /disputes (STUB)"]
  end

  subgraph NestBackend["NestJS Backend (server/src)"]
    AppMod["AppModule\n(PaymentsModule NOT IMPORTED)"]
    DeadPay["PaymentsModule & PaymentClient\n(DEAD / MOCK_ONLY)"]
    OrdersMod["OrdersModule\nOrdersController / OrdersService\nOrderWorkflowService"]
    WalletMod["WorkerWalletModule\nWorkerWalletController\nWorkerWalletService / wallet.domain.js"]
    BankMod["BankAccountsModule\nBankAccountsService / BankEarningsService\nBankAccountOtpService / BankAccountCrypto"]
    AdminMod["AdminModule\nAdminController / DashboardV1Controller\nAdminService"]
  end

  subgraph DataLayer["PostgreSQL & Redis"]
    PG[("PostgreSQL (ondemand_db)\norders, payments, commission_records\nworker_wallets, wallet_transactions\nworker_wallet_requests, wallets (legacy)\nplatform_bank_accounts, worker_bank_accounts*")]
    RD[("Redis (ondemand_redis)\nOTP challenge, lock, offer TTL")]
  end

  CApp -->|"acceptCompletion / payOrder"| OrdersMod
  WApp -->|"summary / requests / cancel"| WalletMod
  WApp -->|"bank / earnings"| BankMod
  AdmWallet -->|"admin/wallet/* & admin/banking/*"| WalletMod
  AdmWallet -->|"admin/banking/*"| BankMod
  AdmAnalytics -->|"admin/analytics/* & v1/dashboard/*"| AdminMod

  OrdersMod -->|"settleDirectPayment / assertWalletCanAccept"| WalletMod
  OrdersMod --> PG
  WalletMod --> PG
  BankMod --> PG
  BankMod --> RD
  AdminMod --> PG
  DeadPay -.->|"not mounted in AppModule"| AppMod
```

---

## 2. Bảng kiểm kê thành phần & Phân loại trạng thái

| Thành phần | Đường dẫn & Lines | Endpoint / Method chính | Phụ thuộc / Bảng DB | Phân loại |
|---|---|---|---|---|
| **AppModule (Bootstrap)** | `server/src/app.module.js:24-47` | Imports `OrdersModule`, `AdminModule`, `BankAccountsModule`, `WorkerWalletModule` | Không import `PaymentsModule` | `IMPLEMENTED` |
| **PaymentsController** | `server/src/modules/payments/payments.controller.js:16-48` | `POST /payments/checkout-url`, `POST /payments/webhook/mock-success`, `GET /payments/order/:orderId` | `PaymentsService` | `UNUSED` |
| **PaymentsService & Repo** | `server/src/modules/payments/payments.service.js:1-73`<br>`server/src/modules/payments/payments.repository.js:1-63` | `createPayment`, `handleWebhook`, dùng sai schema (`workerProfile.walletBalance`, `type: 'CREDIT'`) | `Payment`, `Order`, `CommissionRecord` | `UNUSED` / `MOCK_ONLY` |
| **PaymentClient** | `server/src/infrastructure/external/payment/payment.client.js:11-29` | `createPaymentUrl()` (`example.com`), `verifyPaymentWebhook()` (`isValid: true`) | Không gọi gateway thật | `MOCK_ONLY` |
| **OrdersController (Payment/Lifecycle)** | `server/src/modules/orders/orders.controller.js:114-615` | `POST /orders`, `POST /orders/:id/accept-completion`, `POST /orders/:id/pay`, `POST /orders/:id/dispute`, `PATCH /orders/:id/adjust-price`, `PATCH /orders/:id/complete-payment` | `OrdersService`, `OrderWorkflowService` | `IMPLEMENTED` (trừ `complete-payment` & `AWAITING_PAYMENT`) |
| **OrderWorkflowService** | `server/src/modules/orders/order-workflow.service.js:84-326` | `transition()` với khóa `FOR UPDATE`, verify thanh toán & `settleDirectPayment` | `Order`, `WorkerProfile`, `Payment`, `CommissionRecord`, `WorkerWallet`, `WalletTransaction` | `IMPLEMENTED` |
| **WorkerWalletController & Service** | `server/src/modules/worker-wallet/worker-wallet.controller.js:44-198`<br>`server/src/modules/worker-wallet/worker-wallet.service.js:1-685` | `/workers/me/wallet/*`, `/admin/wallet/*` | `WorkerWallet`, `WalletTransaction`, `WorkerWalletRequest`, `PlatformBankAccount`, `SystemSetting` | `IMPLEMENTED` (nội bộ, không có payout API thật) |
| **Wallet Domain Ledger** | `server/src/modules/worker-wallet/wallet.domain.js:3-158` | `orderAmounts()`, `postLedger()`, `assertWalletCanAccept()`, `settleDirectPayment()` | `WorkerWallet`, `WalletTransaction`, `Payment`, `CommissionRecord` | `IMPLEMENTED` |
| **BankAccountsModule** | `server/src/modules/bank-accounts/bank-accounts.controller.js:49-253`<br>`server/src/modules/bank-accounts/bank-accounts.service.js:1-824` | `/workers/me/bank-account*`, `/banks`, `/admin/banking/*` | `Bank`, `WorkerBankAccount`, `WorkerBankAccountVersion`, `BankAccountEvidence`, `BankAccountAudit`, Redis | `IMPLEMENTED` |
| **BankEarningsService** | `server/src/modules/bank-accounts/bank-earnings.service.js:10-60` | `GET /workers/me/earnings` | `Payment` (`PAID`), `Order` (`COMPLETED`), trả `payoutSupported: false` | `IMPLEMENTED` |
| **BankAccountCrypto & OTP** | `server/src/modules/bank-accounts/bank-account.crypto.js:1-58`<br>`server/src/modules/bank-accounts/bank-account-otp.service.js:1-105` | AES-256-GCM bound owner + Lua atomic OTP claim | `EsmsService`, `RedisService` | `IMPLEMENTED` |
| **CustomerHomeService (Legacy)** | `server/src/modules/customer-home/customer-home.service.js:38-75,126-138` | `getHomeSummary`, `getActiveOrder` | Truy vấn bảng cũ `wallets`, dùng sai `customerProfile.id` cho `orders.customerId` | `PARTIALLY_IMPLEMENTED` |
| **Admin Analytics & Dashboard** | `server/src/modules/admin/admin.controller.js:347-447`<br>`server/src/modules/admin/dashboard-v1.controller.js:27-97`<br>`server/src/modules/admin/admin.service.js:1712-2472` | `GET /admin/analytics/*`, `GET /admin/dashboard/overview`, `GET /v1/dashboard/*` | Cộng `Order.totalPrice`, hardcode tăng trưởng, chọn `customer.fullName` | `PARTIALLY_IMPLEMENTED` |
| **AdminSupportWorkflowService** | `server/src/modules/support/services/admin-support-workflow.service.js:51-116` | Xử lý `SupportTicket` | Không liên kết thay đổi trạng thái `Order`/`Payment`/`Refund` | `PARTIALLY_IMPLEMENTED` |
| **Customer App — Ví & Voucher** | `customer-app/app/(user)/profile/wallet.jsx:42-250`<br>`customer-app/app/(user)/profile/vouchers.jsx:43-150` | Màn hình Ví khách hàng & Mã ưu đãi | State cục bộ (`useState(850000)`), dữ liệu giả lập | `MOCK_ONLY` / `UI_ONLY` |
| **Customer App — Order Acceptance / DirectPayment** | `customer-app/app/(user)/order/[id].jsx:239-240`<br>`OrderAcceptanceCard.jsx:23`, `DirectPaymentCard.jsx:6-105` | Gọi `acceptCompletion()`, `disputeOrder()`, `payOrder()` | `DirectPaymentCard` unreachable từ `OrderAcceptanceCard` | `PARTIALLY_IMPLEMENTED` |
| **Customer App — Legacy Order Screens** | `customer-app/src/screens/order/{PaymentReviewScreen,TrackingScreen,AcceptanceScreen}.jsx` | Màn hình cũ không gắn vào Expo Router `(user)/` | `adjustPrice` UI nằm ở `TrackingScreen` cũ | `UNUSED` |
| **Worker App — Ví & Ngân hàng & Thu nhập** | `worker-app/src/features/wallet/WorkerWalletScreen.jsx:1-83`<br>`BankAccountScreen.jsx:35-300`, `earnings.jsx:1-154` | Gọi `/workers/me/wallet*`, `/workers/me/bank-account*`, `/workers/me/earnings` | Thực thi thật qua API | `IMPLEMENTED` (riêng `index.jsx:520,525` hardcode `0 đ`, `earnings.jsx:93` dùng `paid.length`) |
| **Admin Web — Ví & Ngân hàng** | `client/src/features/payments/PaymentsWalletPage.jsx:1-1208`<br>`client/src/features/banking/BankAccountsPage.jsx:1-300` | Gọi `/admin/wallet/*`, `/admin/banking/*` | `PaymentsWalletPage` thiếu input gửi `bankTransferRef` khi review | `IMPLEMENTED` |
| **Admin Web — Hoa hồng & Tranh chấp** | `client/src/routers/routes.jsx:76-77` | Route `/admin/commissions`, `/admin/disputes` | Placeholder `<div>` | `UI_ONLY` / `MISSING` |
| **Refund / Settlement / Bank Auto-Payout / Gateway Webhook** | Toàn hệ thống | Chưa có module, schema hoặc provider | Không có `PaymentRefund`, không có `BankWebhookEvent` | `MISSING` |
