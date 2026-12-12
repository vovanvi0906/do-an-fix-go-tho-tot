# 07. WORKER WALLET AUDIT (PHASE 06)

Tài liệu khảo sát toàn diện cơ sở dữ liệu, ứng dụng Thợ (`worker-app`), mô hình kế toán và **tất cả code path có khả năng thay đổi số dư ví** trong hệ thống.

---

## 1. Cấu trúc Database liên quan đến Ví Thợ

Kết quả kiểm chứng từ `server/prisma/schema.prisma` và truy vấn trực tiếp `information_schema.columns` (`steps/228/output.txt:70-272`, `steps/244/output.txt:1-168`):

| Bảng DB | Kiểu tiền & Precision | Ràng buộc & Index chính | Ghi chú audit |
|---|---|---|---|
| **`worker_wallets`** (`WorkerWallet`) | `balance DECIMAL(12,2) DEFAULT 0` | `@unique workerId`, FK `workerId -> worker_profiles(id) ON DELETE CASCADE` | **Ví vận hành đang sử dụng.** Lưu trực tiếp số dư (có ledger đi kèm ở `wallet_transactions`). |
| **`wallets`** (`Wallet` - Legacy) | `balance DECIMAL(12,2) DEFAULT 0`, `currency='VND'` | `@unique workerId`, `@unique customerId`, `ON DELETE CASCADE` | **Bảng cũ còn sót.** Chứa `500.000 đ` cho 6 thợ & `1.000.000 đ` cho 2 khách từ `seed.ts:983-991`. `CustomerHomeService:38-75` & `AdminService.deleteUser:439` vẫn tham chiếu nhầm vào đây. |
| **`wallet_transactions`** (`WalletTransaction`) | `amount`, `balanceBefore`, `balanceAfter` đều `DECIMAL(12,2)` | `idempotencyKey @unique`, index `(walletId)`, `(orderId)`, FK `walletId -> worker_wallets(id) CASCADE`, FK `orderId -> orders(id) SET NULL` | Enum `WalletTransactionType` hiện có: `PAYOUT`, `WITHDRAW`, `DEPOSIT`, `COMMISSION`, `BONUS`, `FEE`, `WITHDRAW_REFUND`. **Thiếu `REFUND` / `OPENING_BALANCE`**. |
| **`worker_wallet_requests`** (`WorkerWalletRequest`) | `amount DECIMAL(12,2)` | `@unique transferCode`, `@unique bankTransferRef`, `@unique (workerId, clientRequestId)`, index `(status, createdAt)`, FK `RESTRICT` tới `worker_profiles`, `platform_bank_accounts`, `worker_bank_account_versions` | Quản lý vòng đời lệnh `DEPOSIT` và `WITHDRAW`. |
| **`worker_bank_accounts`** & **`_versions`** | Không chứa tiền | Partial unique index `worker_bank_accounts_one_active_default`, check `bank_default_requires_active_version`, `clientRequestId @unique` | Mã hóa `encryptedAccountNumber` AES-256-GCM gắn `workerId`, lưu `lastFour`, OTP Redis + Admin duyệt. |
| **`system_settings`** | `workerMinimumBalance INT DEFAULT 500000` | Bảng cấu hình đơn | Trong DB thực tế `ondemand_db` đang mang giá trị **`1`** VNĐ (cập nhật lúc `2026-12-02 09:30:10.909`). |

---

## 2. Đối chiếu Màn hình trên Worker App

| Màn hình | Đường dẫn | API / Dữ liệu nguồn | Phát hiện & Vấn đề thực tế |
|---|---|---|---|
| **Trang chủ Thợ** | `worker-app/app/(worker)/(tabs)/index.jsx:520,525` | Chưa nối API doanh thu | **CONFIRMED_BUG:** Hardcode cứng hiển thị **`0 đ`** cho *"Thu nhập hôm nay"* và **`0`** cho *"Hoàn thành"*! Chỉ thẻ ví ở home/profile mới điều hướng sang Ví. |
| **Ví tiền Thợ** | `worker-app/src/features/wallet/WorkerWalletScreen.jsx:1-83`<br>`useWorkerWallet.js:1-95` | `GET /api/workers/me/wallet` | Dữ liệu thật từ `WorkerWalletService.summary`. Hiển thị `balance`, `minimumBalance`, `withdrawable`, `canAcceptOrders`, trạng thái bận đơn (`busy`), presets nạp/rút, QR `img.vietqr.io`, lịch sử 4 loại filter (`ALL`, `DEPOSIT`, `WITHDRAW`, `COMMISSION`) và realtime socket `wallet:updated` + polling 30s. |
| **Thu nhập (Earnings)** | `worker-app/app/(worker)/(tabs)/earnings.jsx:1-154`<br>`useRecordedEarnings.js:1-33` | `GET /api/workers/me/earnings` | Nối thật tới `BankEarningsService`. Hiển thị tổng thu `totalGross`, hoa hồng `totalCommission`, thực nhận `totalNet` theo ngày/tuần/tháng/tất cả, kèm banner *"Chức năng chi trả tự động qua hệ thống chưa bật"*. **CONFIRMED_BUG (`earnings.jsx:93`):** Hiển thị số lượng đơn hoàn thành bằng `paid.length` (độ dài trang hiện tại tối đa 20) thay vì `data?.summary?.count`. |
| **Tài khoản ngân hàng** | `worker-app/src/features/bank-account/BankAccountScreen.jsx:35-300` | `/workers/me/bank-account*`, `/banks` | Hoàn chỉnh: thêm/sửa/xóa mềm/đặt mặc định, upload minh chứng, OTP eSMS, ẩn/hiện STK với cảnh báo không tự động giải ngân. |

---

## 3. Kiểm tra Kế toán Ví (Wallet Accounting Capabilities)

| Chỉ tiêu kế toán | Trạng thái trên `WorkerWallet` / `Earnings` | Giải thích chi tiết |
|---|---|---|
| `grossEarnings`, `platformCommission`, `netEarnings` | **Có trên `Payment` / `CommissionRecord`**, hiển thị ở `GET /workers/me/earnings` | Tính từ các đơn `COMPLETED` + `Payment(PAID)`, **không** nằm trong bảng `worker_wallets`. |
| `availableBalance` vs `minimumBalance` vs `withdrawableBalance` | **Tính động** (`worker-wallet.service.js:82-146`) | `withdrawable = busy ? 0 : Math.max(0, balance - minimumBalance)`. |
| `pendingSettlement` / `reservedBalance` | **Không có cột riêng (`MISSING`)** | Tiền chờ rút được **trừ thẳng khỏi `balance`** ngay khi tạo `WITHDRAW` (`postLedger(-amount, 'WITHDRAW')`), nếu hủy/từ chối thì `WITHDRAW_REFUND`. |
| `cashReceived` vs `onlineBalance` | **Không tách biệt (`MISSING`)** | Do chỉ có thu trực tiếp (`CASH`/`BANK_TRANSFER`), tiền thu khách không tách riêng trên ví; ví chỉ phản ánh phần ký quỹ. |
| `commissionDebt` (Công nợ hoa hồng) | **Không cho phép (`MISSING`)** | Ví bị chặn âm (`after >= 0` tại `wallet.domain.js:62`) và chặn giao dịch nếu không đủ tiền trả phí. |

---

## 4. TRUY VẾT TẤT CẢ CODE PATH THAY ĐỔI SỐ DƯ VÍ (BẮT BUỘC)

Mọi thay đổi `worker_wallets.balance` trong runtime hiện hành đều đi qua duy nhất hàm nguyên tử **`postLedger()`** (`server/src/modules/worker-wallet/wallet.domain.js:50-107`), ngoại trừ hàm khởi tạo trực tiếp trong `seed.ts` và code chết không dùng ở `payments.repository.js`:

| STT | Code Path (Module & Method) | Điều kiện kích hoạt | Loại `WalletTransactionType` | Biến động `balance` | Khóa / Idempotency | Source Citation |
|---|---|---|---|---|---|---|
| 1 | `settleDirectPayment()` (gọi từ `OrderWorkflowService.transition`) | Khách hoàn tất đơn (`acceptCompletion` hoặc `payOrder` với `CASH`/`BANK_TRANSFER`) | `COMMISSION` | **`-fee`** (15%) | `FOR UPDATE` (`worker_profiles` → `orders`), key `order-fee:<orderId>`, tự động `isOnline = false` nếu `after <= minimum` | `wallet.domain.js:121-158`<br>`order-workflow.service.js:84-173` |
| 2 | `WorkerWalletService.createRequest()` (`kind = 'WITHDRAW'`) | Thợ tạo yêu cầu rút tiền (`>= 10.000đ`, có NH `VERIFIED`, không có đơn active, còn `>= minimumBalance`) | `WITHDRAW` | **`-amount`** (giữ tiền ngay) | `FOR UPDATE` (`worker_profiles`), check `WALLET_ACTIVE_ORDERS`, key `withdraw:<requestId>` | `worker-wallet.service.js:147-251` |
| 3 | `WorkerWalletService.cancelRequest()` (`kind = 'WITHDRAW'`) | Thợ tự hủy yêu cầu rút đang `PENDING` | `WITHDRAW_REFUND` | **`+amount`** | `FOR UPDATE` (`worker_profiles` → `worker_wallet_requests`), key `withdraw-refund:<requestId>` | `worker-wallet.service.js:253-304` |
| 4 | `WorkerWalletService.review()` (`DEPOSIT` + `APPROVED`) | Admin duyệt lệnh nạp tiền `PENDING` | `DEPOSIT` | **`+amount`** | `FOR UPDATE` (`worker_wallet_requests` → `worker_profiles`), key `deposit:<requestId>` | `worker-wallet.service.js:508-597` |
| 5 | `WorkerWalletService.review()` (`WITHDRAW` + `REJECTED`) | Admin từ chối lệnh rút tiền `PENDING` | `WITHDRAW_REFUND` | **`+amount`** | `FOR UPDATE` (`worker_wallet_requests` → `worker_profiles`), key `withdraw-refund:<requestId>` | `worker-wallet.service.js:508-597` |
| 6 | `WorkerWalletService.adjust()` (`type = 'BONUS'`) | Admin cộng thưởng thủ công | `BONUS` | **`+amount`** | `FOR UPDATE` (`worker_profiles`), `@IsUUID` `clientRequestId` → key `admin-adjust:<workerId>:<clientRequestId>` | `worker-wallet.service.js:627-684` |
| 7 | `WorkerWalletService.adjust()` (`type = 'FEE'`) | Admin trừ phí thủ công (cấm khi thợ có đơn active) | `FEE` | **`-amount`** | `FOR UPDATE` (`worker_profiles`), key `admin-adjust:<workerId>:<clientRequestId>`, check `after >= 0` | `worker-wallet.service.js:627-684` |
| 8 | *(Khởi tạo không qua ledger)* `seed.ts` | Chạy script `prisma db seed` | **KHÔNG GHI `wallet_transactions`** | Gán thẳng `balance = 500000` | `prisma.workerWallet.upsert(...)` | `server/prisma/seed.ts:974-981` |
| 9 | *(Code chết - Không chạy)* `PaymentsRepository.completePaymentTransaction()` | Chỉ ở `PaymentsModule` không import | `CREDIT` (sai enum) | Cố cập nhật `workerProfile.walletBalance` (sai bảng) | Không dùng | `payments.repository.js:43-57` |

### Nhận xét trọng yếu về Wallet Lifecycle
- **Khi nào tạo ví?** Tự động tạo `balance = 0` trong `ensureWallet()` nếu thợ mở màn hình ví hoặc giao dịch (`wallet.domain.js:35-48`), hoặc gán `500.000` khi chạy `seed.ts`.
- **Có thể âm ví không?** Hàm `postLedger` chặn tuyệt đối `after < 0` (`INVALID_WALLET_BALANCE` / `INSUFFICIENT_WALLET_BALANCE`, `wallet.domain.js:61-65`).
- **Có thể đối chiếu số dư ví với `wallet_transactions` không?** Trong vận hành bình thường (`postLedger`), mọi giao dịch đều lưu `balanceBefore`, `balanceAfter`, `actorId`, `idempotencyKey` khớp 100%. Tuy nhiên do lỗi `seed.ts` tạo số dư ban đầu `500.000 đ` mà **không ghi giao dịch opening balance**, **6/6 ví trong PostgreSQL hiện tại đều lệch +500.000 VNĐ** so với tổng `SUM(wallet_transactions.amount)` (`steps/228/output.txt`, Check 9).
