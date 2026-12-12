# 20. EVIDENCE INDEX

Tổng hợp chỉ mục toàn bộ bằng chứng mã nguồn, truy vấn PostgreSQL `READ ONLY` và kết quả chạy unit test đã quan sát trực tiếp trong phiên audit.

---

## 1. Bằng chứng Mã nguồn trọng yếu (`file:lineStart-lineEnd`)

### Backend (`server/`)
- **App Bootstrap:** `server/src/app.module.js:24-47` (`PaymentsModule` không được import).
- **Dead / Mock Payment Module:**
  - `server/src/infrastructure/external/payment/payment.client.js:11-29` (URL `example.com`, `verifyPaymentWebhook` luôn trả `isValid: true`)
  - `server/src/modules/payments/payments.controller.js:16-48` (`webhook/mock-success` không có auth/signature)
  - `server/src/modules/payments/payments.service.js:52` (đọc `order.commissionPct || 0.15` không tồn tại)
  - `server/src/modules/payments/payments.repository.js:34,43-57` (field `workerPayout`, `workerProfile.walletBalance`, `type: 'CREDIT'` sai schema)
- **Order FSM & Workflow:**
  - `server/src/modules/orders/constants/order-status.js:26-62` (transitions, aliases, `DISPUTED: []`, `COMPLETED: []`)
  - `server/src/modules/orders/orders.controller.js:114-133,206-229,254-288,338-355,430-448,453-469,474-494,520-544,609-615`
  - `server/src/modules/orders/orders.service.js:160-180,447,617-631,720-766,902-904`
  - `server/src/modules/orders/order-workflow.service.js:24-27,84-105,124-128,130-149,150-173,263-275,321-326`
  - `server/src/modules/orders/orders.repository.js:161,185`
  - `server/src/modules/orders/radius-expansion.js:1-29`
  - `server/src/modules/orders/diagnosis/service-pricing.js:1-17`
- **Worker Wallet & Bank Accounts:**
  - `server/src/modules/worker-wallet/wallet.domain.js:3-158` (`orderAmounts`, `ensureWallet`, `postLedger`, `assertWalletCanAccept`, `settleDirectPayment`)
  - `server/src/modules/worker-wallet/worker-wallet.controller.js:44-198`
  - `server/src/modules/worker-wallet/worker-wallet.service.js:82-146,147-251,253-304,341-405,508-597,627-684`
  - `server/src/modules/worker-wallet/dto/wallet.dto.js:11-21,51-56`
  - `server/src/modules/bank-accounts/bank-accounts.controller.js:49-253`
  - `server/src/modules/bank-accounts/bank-accounts.service.js:179,400,546,585,613-666`
  - `server/src/modules/bank-accounts/bank-earnings.service.js:10-60` (`payoutSupported: false`)
  - `server/src/modules/bank-accounts/bank-account-otp.service.js:19-100`
  - `server/src/modules/bank-accounts/bank-privacy.interceptor.js:1-8`
  - `server/src/modules/bank-accounts/bank-database.filter.js:1-22`
- **Admin, Customer Home & Seed/Schema:**
  - `server/src/modules/admin/admin.controller.js:33-447`
  - `server/src/modules/admin/dashboard-v1.controller.js:27-97`
  - `server/src/modules/admin/admin.service.js:340-468,850-900,1712-1971,2081-2472`
  - `server/src/modules/customer-home/customer-home.service.js:38-75,126-138`
  - `server/src/modules/support/services/admin-support-workflow.service.js:51-116`
  - `server/prisma/schema.prisma:55-143,430-510,612-635,1130-1168`
  - `server/prisma/migrations/20261202000000_worker_operating_wallet/migration.sql:1-85`
  - `server/prisma/migrations/20261202010000_wallet_minimum_policy/migration.sql:1-5`
  - `server/prisma/seed.ts:974-991`
  - `server/.env.example:1-55` & `server/.env` (chỉ kiểm tra key `[SET]/[EMPTY]`, không lộ giá trị)

### Customer App (`customer-app/`)
- `customer-app/app/(user)/order/[id].jsx:1-364` (`239-240`, `363-364`)
- `customer-app/src/features/orders/components/OrderAcceptanceCard.jsx:7-23`
- `customer-app/src/features/orders/components/DirectPaymentCard.jsx:6-105`
- `customer-app/src/features/orders/hooks/useOrderDetailSync.js:1-83`
- `customer-app/src/services/api/orderService.js:3-117` (`104`)
- `customer-app/src/features/booking/hooks/useBooking.js:39,333,376,433`
- `customer-app/app/(user)/booking/create-booking.jsx:74,95,336`
- `customer-app/app/(user)/booking/select-service.jsx:42-83`
- `customer-app/app/(user)/profile/wallet.jsx:42-86` (hardcoded `850000` mock UI)
- `customer-app/app/(user)/profile/vouchers.jsx:43-56` (mock coupons)
- `customer-app/src/store/useOrderStore.js:1-133`

### Worker App (`worker-app/`)
- `worker-app/src/features/wallet/WorkerWalletScreen.jsx:1-83`
- `worker-app/src/features/wallet/walletApi.js:7-67`
- `worker-app/src/features/wallet/WalletBalanceCard.jsx:39-103`
- `worker-app/src/features/wallet/WalletActionForm.jsx:40-81`
- `worker-app/src/features/wallet/WalletPendingQrBox.jsx:7-79`
- `worker-app/src/features/bank-account/BankAccountScreen.jsx:35-300`
- `worker-app/app/(worker)/(tabs)/earnings.jsx:93`
- `worker-app/app/(worker)/(tabs)/index.jsx:520,525` (`0 đ` hardcode)
- `worker-app/src/utils/orderFsm.js:1-73`

### Admin Web (`client/`)
- `client/src/routers/routes.jsx:76-77` (`/commissions`, `/disputes` stub)
- `client/src/features/payments/PaymentsWalletPage.jsx:1-1208` (`83-86` thiếu `bankTransferRef`)
- `client/src/features/payments/walletService.js:7-45`
- `client/src/features/banking/BankAccountsPage.jsx:1-300`
- `client/src/features/orders/components/OrderDetailModal.jsx:25-142` (`totalPrice`)
- `client/src/features/analytics/components/RevenueChart.jsx:60` (`+28.4%` / `+15.8%`)
- `client/src/features/settings/pages/SystemSettingsPage.jsx:397` (`defaultCommissionRate`)

---

## 2. Bằng chứng PostgreSQL `READ ONLY` (`ondemand_db`)

Thực thi qua `docker exec -i ondemand_postgres psql -U postgres -d ondemand_db` bên trong `BEGIN TRANSACTION READ ONLY; ... ROLLBACK;`:
- **Tổng quan bản ghi:** `orders: 14`, `payments: 4` (cùng `CASH`, `PAID`, tổng `100.003đ`), `commission_records: 4` (`15.000đ`), `worker_wallets: 6`, `wallets (legacy): 8`, `wallet_transactions: 5` (`1 DEPOSIT +10.000đ`, `4 COMMISSION -15.000đ, 0, 0, 0`), `worker_wallet_requests: 2` (`1 DEPOSIT APPROVED`, `1 DEPOSIT CANCELLED`), `platform_bank_accounts: 1` (`MB ****7077`), `vouchers: 0`, `support_tickets: 0`.
- **Phát hiện bất thường đã xác nhận từ DB thật:**
  - `6/6` `worker_wallets` lệch **`+500.000,00 VNĐ`** so với `SUM(wallet_transactions.amount)` (`500000 vs 0` ở 5 ví; `495000 vs -5000` ở ví `bf48ad88`).
  - `system_settings.workerMinimumBalance = 1` (đã sửa lúc `2026-12-02 09:30:10.909`).
  - Lệnh nạp `7ab0e4c7` (`FG7AB0E4C7AB`, `10.000 đ`) được `APPROVED` với `bankTransferRef = NULL` và `note = 'aDASDÀ'`.
  - Enum PostgreSQL `WalletTransactionType` gồm 7 giá trị: `PAYOUT`, `WITHDRAW`, `DEPOSIT`, `COMMISSION`, `BONUS`, `FEE`, `WITHDRAW_REFUND` (**không có `REFUND`**).

---

## 3. Bằng chứng Kiểm thử Unit Test (Mocked / An toàn, Không chạm DB chính)

| Sub-project | Lệnh đã chạy | Kết quả quan sát thực tế |
|---|---|---|
| **Backend (`server/`)** | `npx jest --runInBand src/modules/orders/order-accept-completion.spec.js src/modules/worker-wallet/worker-wallet-realtime.spec.js src/modules/orders/validators/order-transition.validator.spec.js src/modules/orders/orders.service.spec.js src/modules/bank-accounts/bank-account.security.spec.js src/modules/orders/worker-offers.spec.js` | **`6 passed, 6 total` suites; `43 passed, 43 total` tests** (1.22s) |
| **Customer App (`customer-app/`)** | `npx jest --runInBand --watch=false __tests__/directPayment.test.js __tests__/orderAcceptance.test.js __tests__/orderDetailActions.test.js __tests__/orderDetailSync.test.js` | **`4 passed, 4 total` suites; `18 passed, 18 total` tests** (4.769s) |
| **Worker App (`worker-app/`)** | `npx jest --runInBand --watch=false __tests__/workerWallet.test.js __tests__/workerWalletRealtimeFlow.test.js __tests__/orderFsm.test.js __tests__/workerEligibility.test.js` | **`4 passed, 4 total` suites; `42 passed, 42 total` tests** (4.37s) |
| **Admin Web (`client/`)** | `npx vitest run src/features/payments/PaymentsWalletPage.test.jsx src/features/payments/PaymentsWalletPolicy.test.jsx src/features/banking/BankAccountsPage.test.jsx` | **`3 passed (3)` test files; `12 passed (12)` tests** (2.26s) |

*(Tổng: `17` unit test suites/files, `115` tests PASS với dữ liệu mock. Không chạy `wallet.integration.js` / `test:wallet:disposable` / `concurrency-order-race.test.js` để tuân thủ tuyệt đối quy tắc không ghi DB/không thao tác schema trong phiên audit.)*
