# 14. CONCRETE FINANCIAL SCENARIOS (PHASE 13)

Mô phỏng chi tiết dòng tiền và trạng thái cơ sở dữ liệu theo bài toán chuẩn **600.000 VNĐ** (`500.000 đ` giá dịch vụ + `100.000 đ` phí phát sinh, hoa hồng thực tế trong code = **15%** → `90.000 đ`, phần ròng thợ = `510.000 đ`), kết hợp đối chiếu với dữ liệu thật đang quan sát được trong PostgreSQL `ondemand_db` (đơn `9d037138` `100.000 đ` & cấu hình `workerMinimumBalance = 1 đ` vs mặc định `500.000 đ`).

> **Lưu ý về dữ liệu khởi tạo ví trước mô phỏng:** Theo `seed.ts:974-981`, ví thợ bắt đầu có `balance = 500.000 đ` (nhưng **lệch sổ cái `+500.000 đ`** do thiếu bút toán mở ví). Giả sử trước khi chạy Case A/B, thợ đã nạp thêm để có `510.000 đ` hoặc đang có `balance = 600.000 đ` với `minimumBalance = 500.000 đ`.

---

## Case A — Online Payment Success (`600.000 VNĐ`)

- **Expected Business Behavior:** Khách trả `600.000 đ` qua cổng thanh toán online (VNPay/PayOS/MoMo). Tiền thật vào tài khoản thu hộ/FixGo. FixGo ghi nhận `Payment(PAID, 600.000)`, hoa hồng `90.000 đ` (`15%`), cộng `+510.000 đ` vào số dư chờ quyết toán/khả dụng của thợ (`PAYOUT`), sau thời gian T+N hoặc nghiệm thu thợ được rút `510.000 đ`.
- **Actual Code Behavior:**
  - `AppModule` không import `PaymentsModule`. `DirectPaymentDto` chỉ chấp nhận `'CASH' | 'BANK_TRANSFER'` (`order-workflow.service.js:24-27`).
  - `PaymentClient` chỉ trả URL giả `example.com`; webhook mock và `payments.repository.js` bị lỗi schema (`workerProfile.walletBalance`, `type: 'CREDIT'`) không thể chạy.
- **Expected DB Changes vs Actual DB Behavior:**
  - Expected: `Payment(PAID, 600000)` + `CommissionRecord(90000)` + `WalletTransaction(PAYOUT, +510000)`.
  - Actual: **Không thực thi được trong hệ thống đang chạy** (PostgreSQL hiện có `0` giao dịch online, `4/4` là `CASH`).
- **Kết quả:** **`NOT_IMPLEMENTED`** (`server/src/app.module.js:24-47`, `server/src/infrastructure/external/payment/payment.client.js:11-29`, `server/src/modules/payments/payments.repository.js:43-57`).

---

## Case B — Cash Payment Success (`600.000 VNĐ`)

*Giả sử trước đơn: `worker_wallets.balance = 600.000 đ`, `workerMinimumBalance = 500.000 đ`, và giả định đơn đã được `adjustPrice` (nếu có UI/API call) lên `finalPrice = 600.000 đ` (`500k + 100k`).*

- **Expected Business Behavior:** Khách đưa trực tiếp cho thợ **`600.000 đ` tiền mặt**. Thợ cầm đủ `600.000 đ`. FixGo thu `90.000 đ` hoa hồng bằng cách **trừ `-90.000 đ`** từ ví ký quỹ `WorkerWallet` (`600.000 → 510.000 đ`), **KHÔNG cộng `510.000 đ`** vào ví rút.
- **Actual Code Behavior:**
  1. **Điểm gãy UX trên app chính:** Khách hàng & thợ không có màn hình gọi `adjustPrice` trên `customer-app/app/(user)/order/[id].jsx` hay `worker-app/app/(worker)/job/[id].jsx`, nên nếu dùng UI app hiện hành đơn sẽ vẫn giữ `estimatedPrice = 500.000 đ` (`totalPrice = 500.000 đ`), chứ không lên được `600.000 đ`! (Nếu gọi API `PATCH /orders/:id/adjust-price` lúc `ARRIVED`, `finalPrice` lên `600.000 đ`, nhưng **`order.totalPrice` vẫn đứng ở `500.000 đ`**!).
  2. Khi khách bấm *"Xác nhận nghiệm thu"* (`acceptCompletion`): `settleDirectPayment` tính `gross = 600.000`, `fee = Math.round(600000 * 15 / 100) = 90.000`, `net = 510.000` (`wallet.domain.js:17-22`).
  3. Hệ thống trừ `worker_wallets.balance`: `600.000 - 90.000 = 510.000 đ` (`type = 'COMMISSION'`), **không cộng `510.000 đ`**, đúng với bản chất thu tiền mặt.
  4. Đồng thời tạo `Payment(method='CASH', status='PAID', amount=600000, commissionAmount=90000, workerPayoutAmount=510000)` và `CommissionRecord(grossAmount=600000, commissionRate=0.15, commissionAmount=90000, workerEarnings=510000)`.
  5. **Sai lệch báo cáo Admin:** `AdminService` analytics (`admin.service.js:1748`) lấy `order.totalPrice` (`500.000 đ` cũ!) báo làm doanh thu thay vì `90.000 đ` hoa hồng thực thu!
- **Actual DB Behavior (đối chiếu từ đơn thật `9d037138` = `100.000 đ` trong `ondemand_db`):**
  - Với đơn `9d037138` (`estimatedPrice = 100.000 đ`), DB thực tế đã ghi nhận `Payment(CASH, PAID, 100000)`, `CommissionRecord(15000)`, `WalletTransaction(COMMISSION, -15000, balanceBefore=510000, balanceAfter=495000)`. Tuy nhiên do `after = 495000 <= 500000` (nếu threshold là 500k) hệ thống tắt `isOnline`, nhưng trong DB lúc test `workerMinimumBalance` đã bị đặt bằng `1 đ`.
- **Kết quả:** **`PARTIAL`** (lõi trừ hoa hồng ví thợ hoạt động đúng chuẩn kế toán `CASH`, nhưng thiếu UI `adjustPrice`, lệch `order.totalPrice`, và báo cáo doanh thu Admin sai).

---

## Case C — Online Payment Failed

- **Expected Business Behavior:** Giao dịch tại cổng thanh toán thất bại/hết hạn → `Payment` giữ `FAILED`/`PENDING`, đơn giữ `AWAITING_PAYMENT` cho phép khách thử lại hoặc đổi sang `CASH`, **không tạo** `CommissionRecord`, **không thay đổi** `WorkerWallet`.
- **Actual Code Behavior:** Luồng online không tồn tại. Nếu chuyển sang `COMPLETE` thất bại ở `OrderWorkflowService.transition` (ví dụ `INSUFFICIENT_WALLET_BALANCE`), toàn bộ DB transaction rollback: đơn giữ nguyên trạng thái cũ, không ghi `Payment`/`Commission`/`WalletTransaction`.
- **Kết quả:** **`NOT_IMPLEMENTED`** (cho online gateway failure); **`PASS`** (cho rollback nguyên tử ở backend cash completion).

---

## Case D — Duplicate Payment Callback / Retry Settlement

- **Expected Business Behavior:** Gateway gửi webhook 2 lần hoặc client retry `accept-completion` / `pay` hai lần → hệ thống chỉ ghi nhận thanh toán & cộng/trừ ví **đúng 1 lần** (idempotent).
- **Actual Code Behavior:**
  - Nếu client gửi lặp `POST /orders/:id/accept-completion` hoặc `POST /orders/:id/pay` với cùng `method = 'CASH'`:
    - `OrderWorkflowService.transition` khóa `worker_profiles` + `orders` bằng `FOR UPDATE` (`order-workflow.service.js:84-105`).
    - Lần 2 thấy `order.status === 'COMPLETED'`, `ORDER_STATUS_TRANSITIONS.COMPLETED` cho phép idempotent qua `allowDirectReplay` (`order-workflow.service.js:150-156`) và `settleDirectPayment` thấy `order.payment.status === 'PAID'` cùng `amount` & `method` nên trả về bản ghi cũ, **không trừ tiền ví lần 2** (`wallet.domain.js:124-131`), lại còn được bảo vệ lớp 2 bởi `idempotencyKey = 'order-fee:<orderId>'` (`@unique`).
  - **Cảnh báo:** Nếu là callback webhook của code cũ `PaymentsController.webhook/mock-success` (code chết) → không có auth, không có signature check, không có transaction/idempotency event table!
- **Kết quả:** **`PASS`** (cho idempotency trực tiếp trên `settleDirectPayment` theo code audit); **`FAIL`** (cho webhook ở `PaymentsModule` dead code).

---

## Case E — Withdrawal (`510.000 VNĐ` khả dụng, rút `300.000 VNĐ`)

*Lưu ý điều kiện kích hoạt trong code: muốn có **`510.000 VNĐ` khả dụng (`withdrawable`)** với ngưỡng mặc định `workerMinimumBalance = 500.000 VNĐ`, số dư thực trên `WorkerWallet` phải là **`1.010.000 VNĐ`**. Còn nếu `balance = 510.000 VNĐ` với `minimumBalance = 500.000 VNĐ`, thợ chỉ rút được **`10.000 VNĐ`**, không rút được `300.000 đ`! (Trừ khi `workerMinimumBalance` bị hạ xuống `<= 210.000 đ`, như hiện tại trong DB đang là `1 đ` → rút được tối đa `509.999 đ`).*

- **Expected Business Behavior (`balance = 1.010.000`, `min = 500.000`, `withdrawable = 510.000`, rút `300.000`):**
  1. Tạo request: Khóa/trừ tạm `300.000` (còn `710.000`).
  2. Duyệt thành công (`APPROVED` + Payout ngân hàng thành công): Tiền thật `300.000` chuyển về STK thợ, lưu mã giao dịch ngân hàng, số dư ví giữ ở `710.000`.
  3. Giải ngân thất bại (`REJECTED` / `FAILED_PAYOUT`): Hoàn `+300.000` về ví thợ (`710.000 → 1.010.000`).
- **Actual Code Behavior (`worker-wallet.service.js:147-304,508-597`):**
  1. Tạo `WITHDRAW` (`300.000`): Check có TK ngân hàng `VERIFIED`, 0 đơn active, `1.010.000 - 300.000 = 710.000 >= 500.000` → gọi `postLedger(-300000, 'WITHDRAW')` → **`balance` giảm còn `710.000` ngay lập tức**, tạo `WorkerWalletRequest(PENDING)`.
  2. Admin bấm `REJECTED`: Gọi `postLedger(+300000, 'WITHDRAW_REFUND')` → **`balance` hoàn về `1.010.000`**.
  3. Admin bấm `APPROVED`: **KHÔNG gọi API chuyển tiền ngân hàng**, chỉ sửa `status = 'APPROVED'` trong DB (và Admin Web UI không gửi `bankTransferRef`). Nếu chuyển tay ngoài app ngân hàng bị lỗi sau khi đã bấm `APPROVED`, hệ thống **không có `FAILED_PAYOUT` hay hoàn tiền lại**.
- **Actual DB Behavior:** Hiện `ondemand_db` có `0` bản ghi `WITHDRAW` nên chưa kiểm chứng runtime trên dữ liệu thật.
- **Kết quả:** **`PARTIAL`** (kế toán giữ tiền & hoàn trả nội bộ hoạt động đúng thiết kế; **thiếu hoàn toàn giải ngân ngân hàng thật & trạng thái `FAILED_PAYOUT`**).

---

## Case F — Refund (Hoàn tiền toàn bộ `600.000` & một phần `200.000`)

- **Expected Business Behavior:** Khi Admin duyệt hoàn tiền toàn bộ `600k` (hoặc một phần `200k`), khách nhận lại tiền qua cổng thanh toán/chuyển khoản; hoa hồng `90k` (hoặc `30k`) và thu nhập thợ `510k` (hoặc `170k`) được điều chỉnh tương ứng kèm bản ghi kiểm toán.
- **Actual Code Behavior:** Không có module/endpoint/UI/bảng `Refund`, enum `WalletTransactionType` thiếu `REFUND`, đơn `COMPLETED` là trạng thái kết thúc vĩnh viễn (`order-status.js:48`).
- **Kết quả:** **`NOT_IMPLEMENTED`**.

---

## Case G — Insufficient Balance for Cash Commission (`balance = 50.000`, đơn `600.000` → hoa hồng `90.000`)

- **Expected Business Behavior:** Không cho phép thợ nhận đơn có hoa hồng vượt khả năng ký quỹ; nếu xảy ra phát sinh giá làm `fee > balance`, chặn hoàn tất hoặc ghi nhận công nợ hoa hồng có kiểm soát.
- **Actual Code Behavior:**
  1. Lúc nhận đơn (`acceptOrder` → `assertWalletCanAccept`, `wallet.domain.js:108-120`): Chặn ngay với lỗi `400` nếu `balance <= minimumBalance` hoặc `balance < fee`.
  2. Lúc điều chỉnh giá (`adjustPrice ACCEPT`, `orders.service.js:754-757`): Chặn nếu `wallet.balance < newFee` (`400 BadRequestException`).
  3. Lúc khách hoàn tất đơn (`acceptCompletion` → `postLedger(-90000)`): Vì `50.000 - 90.000 = -40.000 < 0`, `postLedger` ném lỗi `INSUFFICIENT_WALLET_BALANCE` (`wallet.domain.js:61-65`) và rollback toàn bộ transaction.
  4. **Hệ quả UX:** Do không có khái niệm `commissionDebt` và không cho nợ tạm/thanh toán online thay thế, nếu bằng cách nào đó thợ rơi vào thiếu số dư (`50k < 90k`), **khách hàng cũng bị chặn không bấm hoàn tất đơn được** trên app!
- **Kết quả:** **`PASS`** (về mặt chặn âm ví ở tầng kỹ thuật DB); **`PARTIAL`** (về mặt nghiệp vụ xử lý ngoại lệ & trải nghiệm khách hàng).

---

## Case H — Concurrent Withdrawal (2 yêu cầu rút `300.000 đ` gửi đồng thời khi chỉ có `510.000 đ` khả dụng)

- **Expected Business Behavior:** Tổng tiền giữ/rút không được vượt `510.000 đ`; tối đa **1 yêu cầu `300.000 đ` thành công**, yêu cầu thứ 2 phải bị từ chối vì phần khả dụng còn lại chỉ là `210.000 đ < 300.000 đ` (hoặc `<= minimumBalance`).
- **Actual Code Behavior (`worker-wallet.service.js:155-235`):**
  1. Cả 2 request đều thực hiện `SELECT id FROM worker_profiles WHERE id = ... FOR UPDATE` ngay đầu transaction (`worker-wallet.service.js:161`). PostgreSQL serialize 2 transaction này tuần tự.
  2. Request #1 lấy lock, đọc `balance` (ví dụ `1.010.000` với `min = 500.000`), kiểm tra `1.010.000 - 300.000 >= 500.000` → trừ `-300.000` → `balance = 710.000` → COMMIT & nhả lock.
  3. Request #2 lấy lock sau khi #1 commit, đọc `balance` mới nhất là `710.000`, kiểm tra `710.000 - 300.000 = 410.000 < 500.000` → ném `BadRequestException` (`Số dư tối thiểu...`), ROLLBACK.
  4. Nếu là retry cùng `clientRequestId` và cùng `requestHash`, `@unique (workerId, clientRequestId)` giúp trả lại kết quả cũ idempotent.
- **Lưu ý xác minh:** Đã verify logic khóa ở code nguồn (`worker-wallet.service.js:161`) và `wallet.integration.js:1-529` có test case concurrency; trong phiên audit này **không chạy trực tiếp `wallet.integration.js`** trên DB chính để giữ nguyên tắc READ-ONLY.
- **Kết quả:** **`NOT_VERIFIED` ở runtime phiên audit (được chứng minh tĩnh từ khóa `FOR UPDATE` trong code)**.
