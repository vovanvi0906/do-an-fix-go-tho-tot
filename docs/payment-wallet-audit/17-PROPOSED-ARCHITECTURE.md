# 17. PROPOSED TO-BE ARCHITECTURE (PHASE 16)

Tài liệu đề xuất kiến trúc mục tiêu (**TO-BE**) cho hệ thống thanh toán, ví thợ và đối soát tài chính của FixGo theo 2 mức độ thực tế:
1. **Mức 1 — MVP Đồ án Tốt nghiệp (Vững nghiệp vụ, an toàn concurrency, demo trực quan):** Làm sạch và khép kín luồng `CASH` + `BANK_TRANSFER` + `WorkerWallet` + **01 cổng thanh toán online sandbox (PayOS / VietQR Webhook hoặc VNPay IPN)** + tách rõ `AWAITING_PAYMENT` + sửa toàn bộ P0/P1.
2. **Mức 2 — Production-Ready dài hạn:** Tách biệt `PendingBalance` (`T+N` giữ chống khiếu nại), Payout ngân hàng tự động (Napas/PayOS Payout), Webhook Event Outbox/Retry, Job đối soát hàng ngày và Double-Entry Accounting rút gọn.

---

## 1. Đánh giá: Có cần Ledger bất biến / Double-Entry Ledger không?

- **Bắt buộc có:** **Immutable Append-Only Wallet Transaction Ledger** trên `wallet_transactions` (tuyệt đối không `UPDATE`/`DELETE` dòng giao dịch; sai phải tạo bút toán điều chỉnh `ADJUSTMENT`/`REVERSAL` kèm `idempotencyKey`, `balanceBefore`, `balanceAfter`, `actorId`, `referenceType/Id`).
- **Đánh giá Double-Entry toàn phần (`Debit/Credit` đa tài khoản tổng hợp):**
  - Với quy mô **đồ án tốt nghiệp**: **KHÔNG BẮT BUỘC** xây dựng hệ thống kế toán kép tổng hợp (`accounts`, `journal_entries`, `ledger_lines`) quá nặng nề nếu không làm kế toán doanh nghiệp, vì sẽ tăng độ phức tạp schema/migration không cần thiết. Thay vào đó, chỉ cần **1 sổ cái giao dịch bất biến (`wallet_transactions`) cho ví thợ** kết hợp bảng **`payments`** và **`commission_records`** có liên kết khóa ngoại chặt (`RESTRICT`, `UNIQUE`) và 1 cột `paymentDirection` / `settlementType`.
  - Với hướng **Production dài hạn**: Khuyến nghị nâng cấp sang **Double-Entry Ledger thu gọn** (theo dõi tối thiểu 4 tài khoản hệ thống: `PLATFORM_CLEARING`, `PLATFORM_REVENUE`, `WORKER_PENDING_<id>`, `WORKER_AVAILABLE_<id>`) để tự động kiểm toán tổng `SUM(DEBIT) == SUM(CREDIT)` bằng `0` mỗi cuối ngày.

---

## 2. Thiết kế 14 trụ cột kiến trúc TO-BE

1. **Order FSM:** Tách rạch ròi `IN_PROGRESS → AWAITING_ACCEPTANCE` *(Khách kiểm tra chất lượng)* → `AWAITING_PAYMENT` *(Khách chọn `CASH`, `BANK_TRANSFER`, hoặc `ONLINE`)* → `COMPLETED`. Nếu có khiếu nại: `AWAITING_ACCEPTANCE / AWAITING_PAYMENT → DISPUTED → RESOLVED_COMPLETED | RESOLVED_REFUNDED | CANCELLED` (do Admin giải quyết qua `/admin/disputes`).
2. **Payment FSM:** Tách riêng `Payment.status` khỏi `Order.status`: `PENDING → PROCESSING → PAID | FAILED | EXPIRED` và từ `PAID → REFUND_PENDING → PARTIALLY_REFUNDED | REFUNDED`. Mỗi lần thử thanh toán online tạo 1 `PaymentAttempt` (hoặc `externalOrderCode` riêng) gắn với `Order`, nhưng chỉ tối đa 1 `PaymentAttempt` được `PAID` cho 1 `Order`.
3. **Wallet Model & Buckets (`WorkerWallet`):** Nâng cấp tối thiểu thêm `pendingBalance DECIMAL(12,2)` (tiền thu online đang chờ qua cửa sổ khiếu nại/T+1 trước khi chuyển sang `availableBalance`) và `lockedWithdrawBalance DECIMAL(12,2)` (hoặc giữ trừ thẳng nhưng theo dõi trạng thái `PROCESSING_PAYOUT` tách khỏi `APPROVED`). Loại bỏ hoàn toàn bảng cũ `wallets`.
4. **Commission Accounting:** Đọc `SystemSetting.defaultCommissionRate` (hoặc theo `ServiceCategory` nếu mở rộng), snapshot vào `Order.commissionPercent`, chuẩn hóa 1 đơn vị duy nhất (`percent 0..100` hoặc `rate 0..1` rõ tên cột), áp dụng trên `gross = COALESCE(finalPrice, estimatedPrice) - discountAmount`.
5. **Cash Collection Accounting (`CASH` / `BANK_TRANSFER` trực tiếp cho thợ):** Tiền đi thẳng Khách → Thợ. Hệ thống trừ `-fee` (`COMMISSION`) từ `WorkerWallet.balance` khi thợ hoặc khách+thợ hoàn tất xác nhận (khuyến nghị OTP/PIN 4 số hoặc bấm xác nhận 2 bên cho tiền mặt nếu làm production, MVP tối thiểu tách bước `AWAITING_PAYMENT`).
6. **Online Payment Integration (PayOS / VNPay):**
   - Tạo Payment Link / Dynamic VietQR tại Backend (`POST /orders/:id/payment-intent`).
   - Khách quét QR/redirect thanh toán vào tài khoản thu hộ của FixGo.
   - Gateway gọi Webhook IPN → xác thực chữ ký HMAC → lưu `PaymentWebhookEvent` (`provider + eventId` unique) → cập nhật `Payment(PAID)` → chuyển `Order(COMPLETED)` → ghi `CommissionRecord(fee)` → cộng **`+net` (`PAYOUT`)** vào `WorkerWallet`!
7. **Idempotency:** Áp dụng đồng bộ `clientRequestId` / `idempotencyKey` cho mọi mutation tài chính (`pay`, `webhook`, `deposit`, `withdraw`, `refund`, `adjust`) kèm `requestHash` kiểm tra payload nhất quán.
8. **Webhook Verification & Recovery:** Chữ ký HMAC SHA256/SHA512 kiểm bằng `timingSafeEqual`; lưu raw webhook event để chống replay; bổ sung API **Active Query Transaction Status** (`GET /payments/:id/sync`) để app/admin chủ động hỏi lại cổng thanh toán nếu khách đóng app hoặc rớt mạng khi webhook trễ.
9. **Settlement:** Tiền từ đơn Online ghi `PAYOUT (+net)` vào `pendingBalance`, tự động mở khóa sang `balance` khả dụng rút sau khi hết cửa sổ khiếu nại (hoặc ngay lập tức cho MVP đồ án kèm lịch sử rõ).
10. **Worker Withdrawal (`WITHDRAW`):** Giữ tiền ngay → Admin duyệt bắt buộc nhập `bankTransferRef` (hoặc gọi API chi hộ PayOS/Napas Payout ở Production) → trạng thái `PENDING → PROCESSING → COMPLETED | FAILED`. Nếu `FAILED`, tạo bút toán `WITHDRAW_REFUND`.
11. **Refund & Dispute:** Tạo bảng `Refund` + thêm `WalletTransactionType.REFUND` / `COMMISSION_REVERSAL`. Admin giải quyết tranh chấp trên `/admin/disputes` phải lựa chọn quyết định tài chính nguyên tử (chiết khấu thợ / hoàn tiền khách).
12. **Reconciliation:** Cronjob chạy mỗi đêm kiểm tra 2 bất biến: (a) `worker_wallets.balance == SUM(wallet_transactions.amount)`; (b) Đối chiếu `Payment(PAID)` online với giao dịch cổng thanh toán.
13. **Admin Financial Operations:** Hoàn thiện `/admin/commissions`, `/admin/disputes`, tách GMV vs Doanh thu thuần, bỏ % hardcode, tắt xóa cứng người dùng có lịch sử giao dịch.
14. **Financial Audit Log:** Ghi nhận bất biến mọi hành động tài chính của Admin (`review`, `adjust`, `policy`, `refund`, `dispute_resolve`, `reveal_bank`) kèm `actorId`, `ip`, `before`, `after`, `reason`.

---

## 3. Bộ 10 Sơ đồ Mermaid (AS-IS vs TO-BE)

### Sơ đồ 1: Current Payment Architecture (`AS-IS`)

```mermaid
flowchart TB
  C["Customer App\nOrderAcceptanceCard / DirectPaymentCard (unreachable)\nprofile/wallet.jsx (MOCK)"] -->|"POST /orders/:id/accept-completion"| OC["OrdersController"]
  W["Worker App\nWorkerWalletScreen / BankAccountScreen / earnings.jsx"] -->|"GET|POST /workers/me/wallet*"| WC["WorkerWalletController"]
  W -->|"GET|POST /workers/me/bank-account* & /earnings"| BC["BankAccountsController"]
  A["Admin Web\nPaymentsWalletPage / BankAccountsPage\nAnalyticsPage (totalPrice) / commissions (STUB)"] -->|"admin/wallet* & admin/banking*"| WC
  A --> BC
  A -->|"admin/analytics* & v1/dashboard*"| AC["AdminController / DashboardV1Controller"]

  OC --> OS["OrdersService & OrderWorkflowService"]
  OS -->|"settleDirectPayment (-COMMISSION)"| WD["wallet.domain.js"]
  WC --> WS["WorkerWalletService"] --> WD
  WD --> PG[("PostgreSQL (ondemand_db)")]
  BC --> PG
  AC -->|"SUM(Order.totalPrice)"| PG

  PC["PaymentsModule & PaymentClient\n(example.com, isValid: true)"] -.->|"NOT IMPORTED in AppModule"| PG
```

### Sơ đồ 2: Current Money Flow (`AS-IS`)

```mermaid
flowchart LR
  C["Khach hang"] -->|"TIEN THAT 100%: Tien mat/CK cho tho"| W["Tho"]
  W -->|"TIEN THAT: CK nap ky quy (QR tinh)"| FixGoBank["MB Bank FixGo (****7077)"]
  FixGoBank -.->|"Admin duyet tay (khong webhook, thieu bankTransferRef)"| WW["DB: worker_wallets (+DEPOSIT)"]
  C -->|"acceptCompletion (auto CASH)"| API["OrderWorkflowService"]
  API -->|"CHI GHI DB: Tru -15% (-fee)"| WW
  W -->|"Yeu cau rut phan du"| WW
  WW -.->|"Admin tu CK tay ngoai ngan hang"| WBank["Ngan hang cua Tho"]
```

### Sơ đồ 3: Proposed Payment Architecture (`TO-BE`)

```mermaid
flowchart TB
  C["Customer App"] -->|"acceptCompletion -> AWAITING_PAYMENT"| OC["OrdersController"]
  C -->|"pay CASH / BANK_TRANSFER / ONLINE"| PayCtrl["PaymentsController (V2)"]
  W["Worker App"] --> WC["WorkerWalletController"]
  A["Admin Web\nWallet + Commissions + Disputes + Recon"] --> AdmFin["AdminFinancialController"]

  PayCtrl -->|"Create Intent / Query Status"| GW["Payment Gateway Adapter (PayOS / VNPay)"]
  GW -->|"Signed IPN / Webhook"| WH["Webhook Controller (HMAC Verify + Event Log)"]
  WH -->|"Atomic Tx"| Ledger["Ledger & Settlement Service"]
  OC --> Ledger
  WC -->|"Deposit / Withdraw / Bank Payout"| Payout["Payout Adapter (Manual Verified Ref -> Auto API)"]
  AdmFin -->|"Refund / Dispute / Recon"| Ledger
  Ledger --> PG[("PostgreSQL\nImmutable WalletTransaction\nPayment / PaymentAttempt / Refund\nCommissionRecord / AuditLog")]
  Cron["Reconciliation Cron Job"] -->|"Balance == Sum(Ledger) & Gateway Sync"| PG
```

### Sơ đồ 4: Cash Payment Sequence Diagram (`TO-BE`)

```mermaid
sequenceDiagram
  autonumber
  actor C as Khach hang
  actor W as Tho
  participant API as Backend (Orders & Payment)
  participant DB as PostgreSQL

  Note over C,W: 1. ARRIVED: Neu co phat sinh, Tho de xuat & Khach duyet adjustPrice -> cap nhat finalPrice
  W->>API: Hoan tat sua chua + Anh AFTER
  API-->>C: status = AWAITING_ACCEPTANCE
  C->>API: POST /orders/:id/accept-completion
  API->>DB: UPDATE status = AWAITING_PAYMENT
  Note over C,W: 2. Khach chon Tien mat va tra truc tiep cho Tho 600.000 d
  C->>API: POST /orders/:id/pay (method="CASH", idempotencyKey)
  API->>DB: Lock worker_profiles & orders FOR UPDATE
  API->>DB: Verify worker_wallets.balance >= fee (90.000 d)
  API->>DB: UPSERT Payment(CASH, PAID, 600k) & CommissionRecord(90k)
  API->>DB: INSERT WalletTransaction(COMMISSION, -90k) & UPDATE balance
  API->>DB: UPDATE order status = COMPLETED
  API-->>C: Bien nhan thanh toan (Receipt)
  API-->>W: Socket wallet:updated (-90k hoa hong)
```

### Sơ đồ 5: Online Payment Sequence Diagram (`TO-BE`)

```mermaid
sequenceDiagram
  autonumber
  actor C as Khach hang
  participant API as Backend (Payments)
  participant GW as Gateway (VNPay / PayOS)
  participant DB as PostgreSQL
  actor W as Tho

  C->>API: POST /orders/:id/payment-intent (method="PAYOS", idempotencyKey)
  API->>DB: INSERT PaymentAttempt(PENDING, externalRef)
  API->>GW: Create Payment Link / Dynamic QR (600.000 d)
  GW-->>C: Redirect / QR WebView
  C->>GW: Thanh toan 600.000 d (TIEN THAT -> TK FixGo)
  GW->>API: POST /payments/webhook (HMAC Signature, externalRef, SUCCESS)
  API->>API: Verify HMAC Signature (timingSafeEqual)
  API->>DB: Lock order & Insert PaymentWebhookEvent (unique eventId)
  API->>DB: UPSERT Payment(PAID, 600k, externalTxId)
  API->>DB: INSERT CommissionRecord(gross=600k, fee=90k, net=510k)
  API->>DB: UPDATE WorkerWallet (+510k PAYOUT) & INSERT WalletTransaction
  API->>DB: UPDATE Order status = COMPLETED
  API-->>GW: 200 OK
  API-->>C: Socket payment:succeeded
  API-->>W: Socket wallet:updated (+510k thu nhap)
```

### Sơ đồ 6: Worker Wallet Lifecycle (`AS-IS` mở rộng `TO-BE`)

```mermaid
stateDiagram-v2
  [*] --> Created_Zero: Tao WorkerProfile (balance = 0 + Ledger OPENING)
  Created_Zero --> Active_Eligible: DEPOSIT APPROVED (+amount >= min) hoac Online PAYOUT (+net)
  Active_Eligible --> Active_Eligible: Don CASH -> Tru COMMISSION (-fee) van > min
  Active_Eligible --> Active_Eligible: Don Online -> Cong PAYOUT (+net)
  Active_Eligible --> LowBalance_Offline: Balance <= workerMinimumBalance (auto isOnline = false)
  LowBalance_Offline --> Active_Eligible: DEPOSIT (+amount) hoac BONUS (+amount) > min
  Active_Eligible --> PendingWithdraw: Tao WITHDRAW (giu -amount khoi available)
  PendingWithdraw --> Active_Eligible: Worker huy hoac Admin tu choi (+WITHDRAW_REFUND)
  PendingWithdraw --> Withdrawn: Admin duyet (+bankTransferRef / Payout API OK)
  Active_Eligible --> DebtOrHold: Tranh chap / Refund sau khi rut tien (TO-BE Debt/Hold)
```

### Sơ đồ 7: Withdrawal Sequence Diagram (`TO-BE`)

```mermaid
sequenceDiagram
  autonumber
  actor W as Tho
  participant API as WorkerWalletService
  participant DB as PostgreSQL
  actor A as Admin
  participant Bank as Payout Provider / Bank

  W->>API: POST /workers/me/wallet/requests (WITHDRAW, 300k, clientRequestId)
  API->>DB: Lock worker_profiles FOR UPDATE -> Check 0 active orders & bank VERIFIED
  API->>DB: Check availableBalance - 300k >= minimumBalance
  API->>DB: Deduct available (-300k WITHDRAW) & INSERT request (PENDING)
  A->>API: POST /admin/wallet/requests/:id/review (APPROVED, bankTransferRef [BAT BUOC])
  API->>DB: Update status = APPROVED/PROCESSING + unique bankTransferRef + AuditLog
  opt Production Auto Payout
    API->>Bank: Execute Disbursement (300k -> WorkerBankAccount)
    Bank-->>API: Webhook Payout SUCCESS / FAILED
    alt FAILED
      API->>DB: status = FAILED & postLedger(+300k WITHDRAW_REFUND)
    end
  end
  API-->>W: Socket wallet:updated
```

### Sơ đồ 8: Refund Sequence Diagram (`TO-BE`)

```mermaid
sequenceDiagram
  autonumber
  actor C as Khach hang
  actor A as Admin
  participant API as Dispute & Refund Service
  participant GW as Payment Gateway
  participant DB as PostgreSQL

  C->>API: POST /orders/:id/dispute (tao SupportTicket + chuyen DISPUTED)
  A->>API: Review Dispute -> Quyet dinh Hoan tien (Toan phan 600k / Mot phan 200k)
  API->>DB: Lock Order & WorkerWallet FOR UPDATE
  API->>DB: INSERT PaymentRefund(PENDING, amount)
  alt Don da tra Online (FixGo dang giu tien)
    API->>GW: Call Refund API (externalTxId, amount)
    GW-->>API: Refund SUCCEEDED
    API->>DB: Tru nguoc WorkerWallet (-netRefund) & Ghi reversal Commission (-feeRefund)
  else Don tien mat (Tho da cam tien)
    API->>DB: Hoan tra phi hoa hong (+feeRefund) hoac ghi nhan cong no thu hoi tu Tho
  end
  API->>DB: UPDATE Order(REFUNDED / RESOLVED), Payment(REFUNDED), FinancialAuditLog
  API-->>C: Thong bao & hoan tien thanh cong
```

### Sơ đồ 9: Payment State Machine (`TO-BE`)

```mermaid
stateDiagram-v2
  [*] --> UNPAID: Order created
  UNPAID --> PENDING: Tao PaymentIntent / Pay CASH
  PENDING --> PROCESSING: Chuyen sang cong thanh toan / Cho doi soat
  PROCESSING --> PAID: Webhook Verified / Xac nhan tien mat
  PROCESSING --> FAILED: Het han / Tu choi / Sai chu ky
  FAILED --> PENDING: Khach thu thanh toan lai
  PAID --> REFUND_PENDING: Admin duyet hoan tien
  REFUND_PENDING --> PARTIALLY_REFUNDED: Hoan mot phan thanh cong
  REFUND_PENDING --> REFUNDED: Hoan toan phan thanh cong
```

### Sơ đồ 10: Financial Entity Relationship Diagram (`TO-BE`)

```mermaid
erDiagram
  ORDER ||--o| PAYMENT : "has settlement"
  ORDER ||--o| COMMISSION_RECORD : "has commission"
  PAYMENT ||--o{ PAYMENT_ATTEMPT : "has gateway attempts"
  PAYMENT ||--o{ PAYMENT_REFUND : "has refunds"
  PAYMENT_ATTEMPT ||--o{ WEBHOOK_EVENT : "logged from gateway"
  WORKER_PROFILE ||--|| WORKER_WALLET : "owns 1:1"
  WORKER_WALLET ||--o{ WALLET_TRANSACTION : "immutable ledger"
  ORDER ||--o{ WALLET_TRANSACTION : "references"
  WORKER_PROFILE ||--o{ WORKER_WALLET_REQUEST : "deposit or withdraw"
  PLATFORM_BANK_ACCOUNT ||--o{ WORKER_WALLET_REQUEST : "receives deposit"
  WORKER_BANK_ACCOUNT_VERSION ||--o{ WORKER_WALLET_REQUEST : "payout destination"
  ORDER ||--o{ SUPPORT_TICKET : "linked dispute"
  ADMIN_USER ||--o{ FINANCIAL_AUDIT_LOG : "audits actions"
```
