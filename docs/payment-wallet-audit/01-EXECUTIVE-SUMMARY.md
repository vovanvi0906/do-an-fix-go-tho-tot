# 01. EXECUTIVE SUMMARY — TRẢ LỜI 15 CÂU HỎI CỐT LÕI

> **Kết luận ngắn:** FixGo hiện vận hành theo mô hình **thu tiền trực tiếp giữa Khách và Thợ (`CASH` / `BANK_TRANSFER` ngoại tuyến)** kết hợp **Ví vận hành ký quỹ trả trước của Thợ (`WorkerWallet`)**. Hệ thống **CHƯA** có tích hợp cổng thanh toán online thật, **CHƯA** có chuyển tiền ngân hàng tự động (payout) và **CHƯA** có hoàn tiền/tranh chấp tài chính. Với mục tiêu đồ án tốt nghiệp minh họa luồng tiền mặt + ví ký quỹ, lõi kế toán `WorkerWallet` & `OrderWorkflowService` bảo vệ concurrency khá tốt; nhưng **chưa đủ điều kiện triển khai vận hành tiền thật ngoài thực tế**.

---

## Trả lời chi tiết 15 câu hỏi mục tiêu

### 1. Luồng thanh toán hiện tại của FixGo hoạt động như thế nào?
- Khi tạo đơn (`POST /api/orders`), giá được tính ở backend từ `service.basePrice` hoặc `category.basePrice`, tỷ lệ hoa hồng mặc định gắn cứng **15%** (`server/src/modules/orders/orders.service.js:160-180`). Khách hàng **không chọn** phương thức thanh toán lúc đặt đơn.
- Thợ hoàn tất sửa chữa → gửi ảnh nghiệm thu → đơn chuyển sang `AWAITING_ACCEPTANCE` (`server/src/modules/orders/order-workflow.service.js:130-149`).
- Trên `customer-app`, `OrderAcceptanceCard` hiển thị nút **“Xác nhận nghiệm thu”** và gọi trực tiếp `POST /api/orders/:id/accept-completion` (`customer-app/src/features/orders/components/OrderAcceptanceCard.jsx:23`).
- Backend `acceptCompletion` gọi `transition(..., 'COMPLETED', { directPayment: 'CASH' })` (`server/src/modules/orders/orders.service.js:617-622`), tự động nhảy thẳng `AWAITING_ACCEPTANCE → COMPLETED`, ghi nhận `Payment(method='CASH', status='PAID')`, `CommissionRecord`, và **trừ 15% hoa hồng** từ `WorkerWallet` (`server/src/modules/worker-wallet/wallet.domain.js:121-158`).
- Hệ thống cũng có module `PaymentsModule` (`/api/payments`) giả lập cổng thanh toán (`payment-gateway.example.com`) nhưng **không được import** vào `AppModule` (`server/src/app.module.js:24-47`).

### 2. Khách hàng thanh toán tại thời điểm nào?
- Theo luồng thực tế trên Customer App (`AWAITING_ACCEPTANCE`), khách trả tiền trực tiếp cho thợ ngoài đời thực (tiền mặt hoặc tự chuyển khoản cho thợ) **tại thời điểm/ngay trước khi bấm “Xác nhận nghiệm thu”** (`customer-app/app/(user)/order/[id].jsx:239`).
- Màn hình chọn `CASH` / `BANK_TRANSFER` (`DirectPaymentCard` hiển thị ở `AWAITING_PAYMENT`, `customer-app/app/(user)/order/[id].jsx:240`) hiện **không thể chạm tới (unreachable)** trong luồng bình thường vì không có endpoint nào đưa đơn sang `AWAITING_PAYMENT`.

### 3. Khi khách hàng thanh toán, tiền thực tế được chuyển đến đâu?
- **100% tiền dịch vụ** khách trả đi **trực tiếp vào tay Thợ** (tiền mặt hoặc chuyển khoản cá nhân ngoài hệ thống). Không có tiền nào của khách đi qua cổng thanh toán hay tài khoản ngân hàng của FixGo.
- Tiền hoa hồng của FixGo thực chất được **thu trước** khi Thợ chuyển khoản nạp tiền (`DEPOSIT`) vào `PlatformBankAccount` của FixGo (`Ngân hàng TMCP Quân đội ****7077`), sau đó hệ thống ghi nhận trừ dần số dư `WorkerWallet` mỗi khi đơn hoàn tất.

### 4. FixGo đã có giao dịch tiền thật hay chỉ thay đổi trạng thái và số dư trong Database?
- **Thanh toán đơn hàng (`Order`/`Payment`):** **100% là ghi nhận kế toán nội bộ (Database accounting)** cho giao dịch tiền mặt ngoài đời; chưa kết nối bất kỳ Payment Gateway hay Webhook ngân hàng nào (`server/.env` không có biến cấu hình VNPay/MoMo/ZaloPay/PayOS/VietQR API).
- **Nạp tiền ví thợ (`DEPOSIT`):** Thợ tự chuyển khoản ngân hàng thật ngoài app theo mã VietQR/nội dung `FG...`, nhưng FixGo **chưa tự động đối soát sao kê** — Admin phải kiểm tra tài khoản ngân hàng thủ công và bấm duyệt để cộng số dư DB (`server/src/modules/worker-wallet/worker-wallet.service.js:508-597`).
- **Rút tiền ví thợ (`WITHDRAW`):** Thợ gửi yêu cầu và bị trừ số dư DB ngay; khi Admin bấm `APPROVED`, hệ thống chỉ cập nhật trạng thái trong DB mà **không gọi API chuyển khoản ngân hàng thật** (`payoutSupported: false` tại `server/src/modules/bank-accounts/bank-earnings.service.js:56`). Admin phải tự chuyển tay ngoài app ngân hàng.

### 5. Khi nào thợ được ghi nhận doanh thu?
- Tại thời điểm `Order` chuyển sang `COMPLETED` với `Payment.status = 'PAID'` và `paidAt != null` trong cùng DB transaction với `settleDirectPayment` (`server/src/modules/orders/order-workflow.service.js:150-173`).
- API thu nhập `GET /api/workers/me/earnings` (`server/src/modules/bank-accounts/bank-earnings.service.js:10-60`) tổng hợp từ các bản ghi `Payment` có `status = 'PAID'` thuộc đơn `status = 'COMPLETED'`.

### 6. Khi nào tiền được cộng vào ví thợ?
- **Lưu ý quan trọng:** Với thanh toán đơn hàng (`CASH`/`BANK_TRANSFER`), tiền **KHÔNG ĐƯỢC CỘNG** vào ví thợ! Ngược lại, ví thợ bị **TRỪ (-fee)** khoản hoa hồng 15% (`COMMISSION`) vì thợ đã thu trực tiếp 100% từ khách (`server/src/modules/worker-wallet/wallet.domain.js:132-145`).
- Ví `WorkerWallet` chỉ được **cộng tiền** trong 3 trường hợp nội bộ:
  1. Admin duyệt yêu cầu nạp tiền `DEPOSIT` (`+amount`).
  2. Thợ tự hủy yêu cầu rút tiền `PENDING` hoặc Admin từ chối rút tiền (`WITHDRAW_REFUND`, `+amount`).
  3. Admin điều chỉnh thưởng `BONUS` (`+amount`).

### 7. Ví thợ có những loại số dư nào?
- Database `WorkerWallet` (`worker_wallets`) chỉ có **1 cột số dư duy nhất:** `balance DECIMAL(12,2)` (`server/prisma/schema.prisma:442-450`).
- Các khái niệm **số dư khả dụng để rút (`withdrawable`)** và **mức giữ tối thiểu (`minimumBalance`)** được tính động lúc đọc từ `SystemSetting.workerMinimumBalance` và trạng thái đơn đang hoạt động (`server/src/modules/worker-wallet/worker-wallet.service.js:82-146`).
- Hệ thống **chưa có** các bucket tách biệt trong DB như `pendingBalance`, `reservedBalance` (tiền đang chờ rút được trừ thẳng khỏi `balance`), `cashReceived`, `commissionDebt` hay `gross/net` ledger tổng hợp.
- Ngoài ra còn tồn tại bảng cũ **`Wallet` (`wallets`)** với `balance = 500,000` (thợ) và `1,000,000` (khách) từ seed/code legacy — không liên thông với `WorkerWallet`.

### 8. Hoa hồng nền tảng được tính và thu như thế nào?
- **Tỷ lệ:** Bị khóa cứng ở **15%** khi tạo đơn do `orders.service.js:160` đọc `category.commissionPercent ?? 15` (cột `commissionPercent` không tồn tại trên `ServiceCategory` trong `server/prisma/schema.prisma:123-143`, còn `SystemSetting.defaultCommissionRate` tại `schema.prisma:488` bị bỏ qua hoàn toàn).
- **Cơ sở tính:** `gross = finalPrice ?? estimatedPrice`, `fee = Math.round((gross * percent) / 100)`, `net = gross - fee` (`server/src/modules/worker-wallet/wallet.domain.js:17-22`). Phí phát sinh chỉ nằm trong `finalPrice` nếu đi qua `adjustPrice`, nhưng UI cho `adjustPrice` không có trên luồng app hiện hành.
- **Cách thu:** Trừ trực tiếp `WorkerWallet.balance` bằng bút toán `COMMISSION` khi đơn `COMPLETED`, idempotent qua key `order-fee:<orderId>`.

### 9. Thanh toán tiền mặt và thanh toán online khác nhau ra sao?
- Về bản chất xử lý trên Backend hiện tại: **chỉ hỗ trợ 2 giá trị ngoại tuyến** là `CASH` và `BANK_TRANSFER` trong `DirectPaymentDto` (`server/src/modules/orders/order-workflow.service.js:24-27`, `wallet.domain.js:121-158`). Cả hai **xử lý giống hệt nhau 100%**: khách tự trả thợ ngoài app, hệ thống trừ 15% ví thợ.
- Thanh toán online qua cổng thanh toán (cộng `+net` vào ví thợ sau khi nền tảng giữ hộ tiền) **chưa tồn tại** trong luồng hoạt động (`PaymentsModule` đã bị vô hiệu hóa).

### 10. Thợ có thể rút tiền về tài khoản ngân hàng thật không?
- **Không tự động.** Thợ có thể thêm tài khoản ngân hàng (được mã hóa AES-256-GCM + xác minh OTP + Admin duyệt), và gửi yêu cầu rút tiền (`WITHDRAW`, số dư giữ ngay lập tức).
- Tuy nhiên, khi Admin bấm duyệt `APPROVED`, backend không kết nối ngân hàng/Napas/PayOS để giải ngân. Admin phải tự chuyển khoản ngoài đời thực và (nếu nhớ) nhập mã tham chiếu `bankTransferRef` — hiện trên UI Admin Web (`PaymentsWalletPage.jsx:83-86`) trường này thậm chí còn không bắt buộc và không được gửi lên API!

### 11. Admin có thể kiểm soát toàn bộ dòng tiền không?
- **Kiểm soát tốt ví vận hành (`WorkerWallet`):** Xem danh sách ví thợ, nạp/rút chờ duyệt, điều chỉnh `BONUS`/`FEE`, đổi ngưỡng tối thiểu `workerMinimumBalance`, quản lý tài khoản ngân hàng nhận tiền nền tảng và duyệt ngân hàng thợ (`PaymentsWalletPage.jsx`, `BankAccountsPage.jsx`).
- **Kiểm soát yếu ở tầng Đơn hàng / Hoa hồng / Đối soát / Tranh chấp:**
  - `/admin/commissions` và `/admin/disputes` là trang placeholder rỗng (`client/src/routers/routes.jsx:76-77`).
  - Analytics/Dashboard (`admin.service.js:1748,1800,1952,2156,2380`) cộng `order.totalPrice` (tổng giá ban đầu, dễ lệch `finalPrice` và **nhầm tổng GMV với doanh thu nền tảng**), đồng thời **hardcode tỷ lệ tăng trưởng** `+15.8%`, `+10.0%`.
  - Không có đối soát giao dịch ngân hàng (bank reconciliation), không có quản lý hoàn tiền, không có audit tài chính tổng hợp cho đơn hàng/giao dịch thất bại.

### 12. Hiện tại còn lỗi, lỗ hổng hoặc nghiệp vụ nào chưa hoàn thiện?
- **P0:** (1) Thiếu hoàn toàn cổng thanh toán online & webhook thật (`PaymentsModule` là dead mock); (2) Toàn bộ `6/6` ví `worker_wallets` trong PostgreSQL hiện lệch **+500.000 VNĐ** so với tổng `wallet_transactions` do `seed.ts` khởi tạo số dư mà không ghi bút toán mở ví; (3) Customer Wallet (`profile/wallet.jsx`) & Vouchers (`profile/vouchers.jsx`) là UI giả 100%; (4) `admin/wallet/requests/:id/review` không bắt buộc `bankTransferRef` khi duyệt nạp/rút (trong DB đã ghi nhận 1 lệnh nạp `APPROVED` với `bankTransferRef = NULL` và ghi chú `'aDASDÀ'`).
- **P1:** `DirectPaymentCard` unreachable; `adjustPrice` thiếu trên app hiện hành và làm lệch `order.totalPrice`; Dashboard thợ hardcode thu nhập hôm nay = `0 đ`; `WorkerMinimumBalance` trong DB thực tế đang bị hạ xuống `1` VNĐ; hủy đơn có tính phí hủy 20% nhưng chỉ lưu text chứ không thu/chi thật; tranh chấp (`DISPUTED`) và hoàn tiền chưa có cơ chế xử lý dòng tiền; `SystemSetting.defaultCommissionRate` không được sử dụng.

### 13. Có nguy cơ cộng tiền trùng, thất thoát tiền hoặc ghi nhận sai doanh thu không?
- **Nguy cơ cộng tiền trùng ví (`WorkerWallet`) từ luồng hoàn tất đơn:** **Thấp / được kiểm soát tốt**, nhờ khóa `FOR UPDATE` theo thứ tự cố định (`worker_profiles` → `orders`), `idempotencyKey` duy nhất trên `WalletTransaction`, và `@unique orderId` trên `Payment` & `CommissionRecord` (`wallet.domain.js:50-158`, `order-workflow.service.js:84-173`).
- **Nguy cơ thất thoát tiền / sai lệch tài chính lớn nhất hiện nay đến từ:**
  1. **Nạp/rút thủ công thiếu đối chiếu `bankTransferRef` bắt buộc** → Admin dễ duyệt nhầm/duyệt lặp 1 giao dịch chuyển khoản.
  2. **Không đối soát được sổ cái (`ledger drift` +500.000 VNĐ/ví)** ngay từ lúc khởi tạo dữ liệu gốc.
  3. **Ghi nhận sai doanh thu Admin:** lấy `Order.totalPrice` làm doanh thu thay vì `CommissionRecord.commissionAmount`, dẫn tới báo cáo doanh thu cao hơn thực tế ít nhất **6.67 lần** (100% GMV thay vì 15% hoa hồng) và sai khi có `finalPrice`.
  4. **Customer Payment bypass choice & `complete-payment` API lỗi** (`AdminController` `PATCH /orders/:id/complete-payment` gọi `processPayment` với `method = undefined` nên ném `PAYMENT_NOT_SETTLED` nếu dùng).

### 14. Luồng hiện tại đã đủ để triển khai thực tế chưa?
- **Chưa.** Đáp ứng tốt cho **demo đồ án** đối với luồng đơn tiền mặt + ví ký quỹ thợ + duyệt ngân hàng/ví có OTP & khóa concurrency, nhưng **chưa sẵn sàng vận hành tiền thật (production)** nếu chưa khắc phục các lỗ hổng P0–P1 (cổng thanh toán online hoặc đối soát VietQR thật, chuẩn hóa sổ cái opening balance, bắt buộc `bankTransferRef`, nối `adjustPrice`, xử lý tranh chấp/hủy đơn có phí và sửa báo cáo doanh thu Admin).

### 15. Cần chỉnh sửa và bổ sung những chức năng nào?
1. Chốt phạm vi đồ án / production: Sửa ngay lỗi sổ cái khởi tạo ví, bắt buộc `bankTransferRef`, sửa báo cáo doanh thu dùng `CommissionRecord`, gỡ/sửa UI giả (`profile/wallet.jsx`, dashboard `0 đ`), nối lại `DirectPaymentCard` (`AWAITING_PAYMENT`) & `adjustPrice`.
2. Bổ sung cổng thanh toán online thật (ví dụ **PayOS / VietQR webhook** hoặc **VNPay sandbox/production**) có xác thực chữ ký HMAC, lưu log webhook idempotent, phân biệt luồng tiền **nền tảng thu hộ (+net vào ví thợ)** với **tiền mặt (-fee khỏi ví thợ)**.
3. Hoàn thiện quy trình **Hoàn tiền / Tranh chấp**, xuất biên nhận cho khách, và kiểm toán số dư (opening balance + reconciliation job).
