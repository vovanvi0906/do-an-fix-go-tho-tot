# 10. DATABASE FINANCIAL AUDIT (PHASE 09)

Báo cáo thực thi truy vấn kiểm toán **chỉ đọc (`BEGIN TRANSACTION READ ONLY; ... ROLLBACK;`)** trực tiếp trên PostgreSQL `ondemand_db` (container `ondemand_postgres`) và phân tích cấu trúc schema (`server/prisma/schema.prisma`). Mọi dữ liệu định danh nhạy cảm đều được che (`UUID` rút gọn 8 ký tự, STK `****7077`).

---

## 1. Thống kê tổng quan bảng tài chính & cấu hình đang chạy

| Bảng dữ liệu | Số bản ghi (`COUNT(*)`) | Ghi chú thực tế trong `ondemand_db` |
|---|---|---|
| `users` / `worker_profiles` / `customer_profiles` | `11` / `6` / `4` | Toàn bộ 6 thợ đều `APPROVED` |
| `orders` | `14` | `4 COMPLETED`, `7 CANCELLED`, `3 SEARCHING_WORKER` |
| `payments` | `4` | Cả 4 đều `status='PAID'`, `method='CASH'`, `paymentMethod=NULL`, tổng `100.003,00 đ` |
| `commission_records` | `4` | Tổng hoa hồng ghi nhận: `15.000,00 đ` (`1` đơn `100.000đ -> 15.000đ`, `3` đơn `1đ -> 0đ`) |
| `worker_wallets` | `6` | `5` ví giữ nguyên `500.000,00 đ`; `1` ví (`bf48ad88`) có `495.000,00 đ` |
| `wallets` *(legacy)* | `8` | `2` ví khách (`1.000.000 đ` mỗi ví), `6` ví thợ (`500.000 đ` mỗi ví) — không đồng bộ `worker_wallets` |
| `wallet_transactions` | `5` | `1 DEPOSIT (+10.000đ)`, `4 COMMISSION (-15.000đ, 0, 0, 0)` |
| `worker_wallet_requests` | `2` | `1 DEPOSIT APPROVED (10.000đ)`, `1 DEPOSIT CANCELLED (100.000đ)`, `0 WITHDRAW` |
| `platform_bank_accounts` | `1` | `MB` (`Ngân hàng TMCP Quân đội`, `****7077`, `isActive = true`) |
| `worker_bank_accounts` / `_versions` | `1` / `1` | `1` phiên bản đang `PENDING` |
| `system_settings` | `1` | **`defaultCommissionRate = 15`**, **`workerMinimumBalance = 1`** (đã bị hạ từ `500.000` lúc `2026-12-02 09:30:10.909`) |
| `vouchers` / `support_tickets` | `0` / `0` | Chưa phát sinh dữ liệu |

---

## 2. Kết quả 18 câu truy vấn kiểm tra chéo (Phase 09)

Tất cả truy vấn được thực thi an toàn trong giao dịch `READ ONLY` (`steps/228/output.txt`, `steps/235/output.txt`, `steps/244/output.txt`).

| STT | Mục tiêu kiểm tra | SQL logic tóm tắt (Read-Only) | Số record phát hiện | Bằng chứng (Đã ẩn nhạy cảm) & Mức độ |
|---|---|---|---|---|
| **1** | Đơn `COMPLETED` nhưng không có `Payment(PAID)` & `paidAt` | `orders o LEFT JOIN payments p ... WHERE o.status='COMPLETED' AND p.id IS NULL` | **`0`** | Tất cả `4/4` đơn `COMPLETED` đều có `Payment(PAID, paidAt != NULL)`. *(OK)* |
| **2** | `Payment(PAID/SUCCESS)` nhưng đơn chưa `COMPLETED` | `payments p JOIN orders o ... WHERE p.status IN ('PAID','SUCCESS') AND o.status <> 'COMPLETED'` | **`0`** | Khớp trạng thái. *(OK)* |
| **3** | Đơn `COMPLETED`/`PAID` nhưng thiếu `CommissionRecord` | `orders LEFT JOIN commission_records WHERE ... c.id IS NULL` | **`0`** | Đủ `4/4` bản ghi. *(OK)* |
| **4** | Đơn chưa thanh toán/chưa hoàn tất đã có `wallet_transactions` | `wallet_transactions wt JOIN orders o LEFT JOIN payments p WHERE o.status <> 'COMPLETED' OR p.status NOT IN ('PAID','SUCCESS')` | **`0`** | Không có ghi nhận ví sớm. *(OK)* |
| **5** | Một đơn có nhiều `Payment(PAID/SUCCESS)` | `GROUP BY "orderId" HAVING COUNT(*) > 1` | **`0`** | Bảo vệ bằng unique index `payments_orderId_key`. *(OK)* |
| **6** | Trùng `CommissionRecord` theo `orderId` hoặc `paymentId` | `GROUP BY "orderId"` / `GROUP BY "paymentId" HAVING COUNT(*) > 1` | **`0`** | Bảo vệ bằng unique index `commission_records_orderId_key` & `_paymentId_key`. *(OK)* |
| **7** | Một đơn bị trừ/cộng ví lặp nhiều lần cùng `type` | `wallet_transactions WHERE "orderId" IS NOT NULL GROUP BY "orderId", type HAVING COUNT(*) > 1` | **`0`** | Bảo vệ bằng `idempotencyKey` duy nhất. *(OK)* |
| **8** | Số dư âm (`worker_wallets` / `wallets`) hoặc thợ `isOnline=true` nhưng `balance <= min` | `balance < 0` hoặc `wp."isOnline"=true AND ww.balance <= min_bal` | **`0`** | `balance` nhỏ nhất hiện là `495.000đ` (`workerMinimumBalance=1`), các thợ đang `isOnline=false`. *(OK)* |
| **9** | **`worker_wallets.balance` KHÔNG khớp tổng `wallet_transactions.amount`** | `ww LEFT JOIN (SELECT "walletId", COALESCE(SUM(amount),0) AS ledger_sum FROM wallet_transactions GROUP BY "walletId") WHERE ww.balance <> ledger_sum` | **`6 / 6` ví (100% ví)** | **PHÁT HIỆN NGHIÊM TRỌNG (`P0`):** Toàn bộ 6 ví đều lệch đúng **`+500.000,00 VNĐ`** (`500000 - 0 = 500000` ở 5 ví; `495000 - (-5000) = 500000` ở ví `bf48ad88` nơi `DEPOSIT +10000 - COMMISSION 15000 = -5000`). **Nguyên nhân gốc:** `seed.ts:974-981` gán thẳng `balance = 500000` mà không ghi bút toán khởi tạo vào `wallet_transactions`. Chain `balanceBefore + amount = balanceAfter` của `5` giao dịch thực có: `0` lỗi. |
| **10** | Yêu cầu `WITHDRAW` vượt khả dụng hoặc `PENDING`/`APPROVED` thiếu `bankAccountVersionId` | `worker_wallet_requests WHERE kind='WITHDRAW'` | **`0`** (`0` yêu cầu rút) | Chưa phát sinh dữ liệu runtime cho `WITHDRAW`. *(NEEDS_RUNTIME_VERIFICATION cho luồng thật)* |
| **11** | `DEPOSIT`/`WITHDRAW` `APPROVED` nhưng thiếu `bankTransferRef` | `worker_wallet_requests WHERE status='APPROVED' AND "bankTransferRef" IS NULL` | **`1 / 1` lệnh duyệt** (trên `DEPOSIT`) | **PHÁT HIỆN (`P0`):** Lệnh nạp `7ab0e4c7` (`FG7AB0E4C7AB`, `10.000 đ`, `APPROVED`) có `has_ref = false` (`bankTransferRef = NULL`) và ghi chú `'aDASDÀ'`. Chứng minh lỗ hổng Admin có thể duyệt cộng tiền mà không đối chiếu mã giao dịch ngân hàng. |
| **12** | Đơn `CANCELLED`/`DISPUTED` nhưng vẫn còn `Payment(PAID)` / `Commission` / `WalletTx` | `orders WHERE status IN ('CANCELLED','DISPUTED')` | **`0`** bất thường | `7/7` đơn hủy đều ở `SEARCHING_WORKER`, ghi text `(Phí hủy: 0 đ)`. |
| **13** | `Payment.amount` lệch `finalPrice`/`estimatedPrice` hoặc `totalPrice` lệch `finalPrice` | `payments JOIN orders ...` | **`0`** | Tất cả `14` đơn đều có `finalPrice = NULL` (chưa dùng `adjustPrice` trên DB thật). *(Rủi ro `totalPrice` stale khi dùng `adjustPrice` vẫn xác nhận ở code `orders.service.js:762`.)* |
| **14** | Sai số tách `gross = comm + net`, làm tròn hoa hồng, hoặc lệch `Payment` vs `CommissionRecord` | `bad_commission_split`, `bad_commission_rate_rounding`, `payment_vs_commission_mismatch` | **`0`** split/payment;<br>**`1`** khác công thức SQL | `steps/235/output.txt:94-101`: Thực chất cả `4/4` bản ghi lưu `commissionRate = 0.15` (dạng hệ số, **không phải** `15`). Đơn `9d037138` (`100.000 đ`) ghi `commissionAmount = 15.000 đ` (`= 100000 * 0.15`), nên công thức giả định phần trăm `/ 100` báo lệch (`150` vs `15000`). Còn 3 đơn test giá `1.00 VNĐ` có hoa hồng `0.00 VNĐ` do `Math.round(0.15) = 0`. |
| **15** | `WalletTransaction` thiếu `orderId` (khi là `PAYOUT`/`COMMISSION`), `idempotencyKey`, `actorId`, `balanceBefore`/`After` | Kiểm tra null trên `wallet_transactions` | **`0`** (`0 / 5` dòng) | Lưu ý phát hiện phụ: Query ban đầu dùng `'REFUND'` bị Postgres từ chối vì enum `WalletTransactionType` **không có giá trị `'REFUND'`**! |
| **16** | Bản ghi mồ côi (`paymentId IS NULL`, thiếu `platformBankAccountId`, nhiều `PlatformBankAccount` active) | Đếm bản ghi mồ côi | **`0`** | `active_platform_banks = 1`. |
| **17** | Trùng `bankTransferRef`, `transactionCode`, `idempotencyKey` | `GROUP BY ... HAVING COUNT(*) > 1` | **`0`** | Các cột có `UNIQUE INDEX` trong DB (`steps/244/output.txt:1-43`). |
| **18** | Đơn tiền mặt có bút toán dương `+PAYOUT` trong ví | `wallet_transactions JOIN payments WHERE method IN ('CASH','BANK_TRANSFER') AND (type='PAYOUT' OR amount > 0)` | **`0`** | Không bị cộng trùng thu nhập tiền mặt vào ví. *(OK)* |

---

## 3. Phân tích Schema, Ràng buộc Khóa ngoại & Rủi ro Xóa Dữ liệu

1. **Ràng buộc tốt đã có:** `payments.orderId`, `commission_records.orderId`, `commission_records.paymentId`, `wallet_transactions.idempotencyKey`, `worker_wallet_requests.transferCode`, `bankTransferRef`, `(workerId, clientRequestId)` đều có `UNIQUE INDEX` (`steps/244/output.txt:8-42`). Tiền tệ dùng `NUMERIC(12,2)` (không bị sai số dấu phẩy động của `float`).
2. **Bất nhất kiểu tỷ lệ hoa hồng:** `orders` chứa cả `commissionPercent` (`15.0`) lẫn `commissionRate` (`0.15`), trong khi `commission_records.commissionRate` lưu `0.15` nhưng cùng kiểu `double precision` (`steps/228/output.txt:67,84,92`). Rất dễ nhầm lẫn khi query hoặc báo cáo.
3. **Bất đồng bộ `ON DELETE` khi Admin xóa user (`AdminService.deleteUser`):**
   - `orders.customerId` là `ON DELETE RESTRICT` (`steps/244/output.txt:71`), `worker_bank_accounts.workerId` và `worker_wallet_requests.*` là `ON DELETE RESTRICT` (`steps/244/output.txt:144,156-158`).
   - Nhưng `payments.orderId` & `commission_records.orderId` lại là **`CASCADE`**, còn `wallet_transactions.orderId` là **`SET NULL`** (`steps/244/output.txt:54,85,103`).
   - Nếu có công cụ/code xóa đơn hàng hoặc `AdminService.deleteUser` (`admin.service.js:340-449`) cố xóa, lịch sử giao dịch tài chính sẽ bị đứt gãy hoặc văng lỗi khóa ngoại `RESTRICT`.
4. **Cấu hình dev rơi vào DB:** `system_settings.workerMinimumBalance = 1` VNĐ khiến cơ chế ký quỹ tối thiểu 500.000đ thực tế bị vô hiệu hóa nếu không reset lại trước khi demo/vận hành.
