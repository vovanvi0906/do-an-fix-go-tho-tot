# 09. WITHDRAWAL AND PAYOUT AUDIT (PHASE 08)

Tài liệu khảo sát toàn diện chức năng liên kết tài khoản ngân hàng, yêu cầu rút tiền (`WITHDRAW`), duyệt rút tiền và giải ngân (`payout`).

---

## 1. Kết luận tổng quan

> **Phân loại chức năng Rút tiền / Giải ngân:** **`INTERNAL_ACCOUNTING_ONLY` + `MANUAL_BANK_TRANSFER`**.  
> Quy trình gửi yêu cầu, giữ số dư trên ví DB, hủy/từ chối hoàn số dư và xác minh OTP tài khoản ngân hàng **đã được triển khai chặt chẽ ở Backend & App**. Tuy nhiên **KHÔNG có kết nối chuyển tiền ngân hàng tự động (Bank Payout API / Napas / VietQR Payout)** — toàn bộ khâu chuyển tiền thật phụ thuộc hoàn toàn vào thao tác thủ công ngoài app của Admin.

---

## 2. Đối chiếu từng yêu cầu kiểm tra rút tiền

| Câu hỏi kiểm tra | Trả lời thực tế | Dẫn chứng |
|---|---|---|
| Có màn hình rút tiền không? | **Có.** Tab *"Rút tiền"* trong `WorkerWalletScreen.jsx` → `WalletActionForm.jsx` | `WorkerWalletScreen.jsx:1-83`<br>`WalletActionForm.jsx:40-81` |
| Có API tạo withdrawal request không? | **Có:** `POST /api/workers/me/wallet/requests` (`kind: 'WITHDRAW'`), kèm `clientRequestId` UUID idempotent | `worker-wallet.controller.js:64-75`<br>`worker-wallet.service.js:147-251` |
| Có xác minh tài khoản ngân hàng không? | **Có rất kỹ:** Nhập STK → mã hóa AES-256-GCM bound `workerId` → OTP 6 số gửi SMS qua Redis Lua atomic → upload ảnh minh chứng → Admin duyệt sang `VERIFIED`. Tuy nhiên `workerNameAtSubmission` cho phép khác tên hồ sơ thợ (có log audit). | `bank-accounts.service.js:179,400`<br>`bank-account-otp.service.js:19-100`<br>`bank-account.security.spec.js:80-95` |
| Có minimum / maximum withdrawal không? | **Có:** Giới hạn mỗi lần gửi từ **`10.000` VNĐ đến `100.000.000` VNĐ**. Phần dư rút không được làm `balance` tụt dưới `workerMinimumBalance` (`500.000` mặc định, DB thực tế đang set `1` VNĐ). | `wallet.dto.js:11-21`<br>`worker-wallet.service.js:210-220` |
| Có phí rút tiền không? | **Không.** `WITHDRAW` trừ đúng `dto.amount`. | `worker-wallet.service.js:221-225` |
| Có kiểm tra số dư & giữ tiền ngay khi tạo không? | **Có.** Trong cùng transaction khóa `worker_profiles FOR UPDATE`, kiểm tra không có `WALLET_ACTIVE_ORDERS`, kiểm tra `balance - amount >= minimumBalance`, và **trừ ngay `-amount`** (`type: 'WITHDRAW'`) khỏi `worker_wallets.balance`. | `worker-wallet.service.js:185-235` |
| Có cơ chế Admin duyệt / từ chối không? | **Có:** `POST /api/admin/wallet/requests/:id/review` (`APPROVED` hoặc `REJECTED`). Nếu `REJECTED`, tự động hoàn `+amount` (`WITHDRAW_REFUND`). | `worker-wallet.controller.js:166-175`<br>`worker-wallet.service.js:508-597` |
| Có chuyển tiền thật qua ngân hàng / payment provider không? | **KHÔNG.** `APPROVED` chỉ cập nhật `status = 'APPROVED'`, `reviewedAt`, `reviewedBy`. `BankEarningsService` khẳng định `payoutSupported: false`. | `worker-wallet.service.js:560-585`<br>`bank-earnings.service.js:56` |
| Có `external payout transaction ID` & callback không? | **Có cột `bankTransferRef` (`@unique`)** để Admin tự gõ tay mã tham chiếu chuyển khoản ngân hàng nếu muốn; **KHÔNG bắt buộc** (`@IsOptional`) và **Admin Web UI hiện tại không có ô gửi `bankTransferRef`** (`walletService.review` chỉ gửi `{ status, note }`). Không có callback từ ngân hàng. | `schema.prisma:1157`<br>`wallet.dto.js:51-56`<br>`PaymentsWalletPage.jsx:83-86` |
| Có nguy cơ rút tiền 2 lần (double withdrawal) hoặc race condition? | **Được phòng vệ tốt ở tầng DB:** Khóa `FOR UPDATE` trên dòng `worker_profiles` của thợ, `@unique (workerId, clientRequestId)`, idempotency key `withdraw:<requestId>` và `withdraw-refund:<requestId>`, cấm hủy khi đã khác `PENDING`. | `worker-wallet.service.js:155-304`<br>`schema.prisma:1158` |
| Có trạng thái `PROCESSING_PAYOUT` / `FAILED_PAYOUT` không? | **KHÔNG.** `WorkerWalletRequest.status` chỉ xoay quanh `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED`. Nếu Admin đã bấm `APPROVED` rồi ra app ngân hàng chuyển tiền bị lỗi/ngưng trệ, không có trạng thái `FAILED_PAYOUT` hay hoàn tiền lại sau `APPROVED`! | `worker-wallet.service.js:508-597` |

---

## 3. Sequence Diagram — Luồng Rút Tiền Hiện Tại (AS-IS)

```mermaid
sequenceDiagram
  autonumber
  actor W as Tho (Worker App)
  participant WCtrl as WorkerWalletController
  participant WSvc as WorkerWalletService
  participant WDom as wallet.domain.js
  participant DB as PostgreSQL
  actor A as Admin (Admin Web)

  W->>WCtrl: POST /workers/me/wallet/requests (WITHDRAW, amount, bankAccountId, clientRequestId)
  WCtrl->>WSvc: createRequest()
  WSvc->>DB: SELECT worker_profiles FOR UPDATE
  WSvc->>DB: Check active orders = 0 & bank VERIFIED & balance - amount >= minimumBalance
  WSvc->>WDom: postLedger(-amount, "WITHDRAW", "withdraw:" + id)
  WDom->>DB: UPDATE worker_wallets.balance (-amount) & INSERT wallet_transactions
  WSvc->>DB: INSERT worker_wallet_requests (status="PENDING")
  DB-->>W: 201 Created (balance da bi tru ngay)

  alt Tho huy truoc khi Admin duyet
    W->>WCtrl: POST /workers/me/wallet/requests/:id/cancel
    WSvc->>WDom: postLedger(+amount, "WITHDRAW_REFUND", "withdraw-refund:" + id)
    WSvc->>DB: UPDATE status = "CANCELLED"
  else Admin tu choi (REJECTED)
    A->>WCtrl: POST /admin/wallet/requests/:id/review (REJECTED)
    WSvc->>WDom: postLedger(+amount, "WITHDRAW_REFUND", "withdraw-refund:" + id)
    WSvc->>DB: UPDATE status = "REJECTED"
  else Admin duyet (APPROVED)
    Note over A: Admin tu mở app ngan hang ngoai he thong de chuyen tien cho Tho (hoac quen)
    A->>WCtrl: POST /admin/wallet/requests/:id/review (APPROVED, note) - KHONG GUI bankTransferRef
    WSvc->>DB: Check currentVersion VERIFIED & UPDATE status = "APPROVED" (KHONG GOI API NGAN HANG)
    DB-->>W: Socket wallet:updated (chi cap nhat trang thai DB)
  end
```
