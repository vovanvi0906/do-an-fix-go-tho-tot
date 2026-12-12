# 16. GAP ANALYSIS AND SEVERITY (PHASE 15)

Tổng hợp toàn bộ vấn đề phát hiện qua kiểm tra mã nguồn, truy vấn PostgreSQL `READ ONLY` và chạy unit test. Mọi issue đều gắn tag bản chất rõ ràng (`CONFIRMED_BUG`, `MISSING_FEATURE`, `DESIGN_GAP`, `SECURITY_RISK`, `UX_ISSUE`, `NEEDS_RUNTIME_VERIFICATION`).

---

## Mức độ P0 — Critical (Nguy cơ thất thoát tiền, sai số dư, giả mạo hoặc không thể vận hành tiền thật)

### [GAP-P0-01] Không có cổng thanh toán online & webhook thật (`MISSING_FEATURE` / `MOCK_ONLY`)
- **Evidence:** `server/src/app.module.js:24-47`, `server/src/infrastructure/external/payment/payment.client.js:11-29`, `server/src/modules/payments/payments.controller.js:31-39`, `server/src/modules/payments/payments.repository.js:34,43-57`, `server/.env` (0 biến cấu hình gateway).
- **Điều kiện tái hiện:** Khách hàng muốn trả online bằng VNPay/MoMo/PayOS/VietQR động tại bất kỳ đơn hàng nào.
- **Expected:** Có cổng thanh toán thực (sandbox/production), xác thực chữ ký HMAC webhook, lưu webhook log idempotent, ghi `Payment(PAID)` và cộng `+net` vào ví thợ.
- **Actual:** `PaymentsModule` không được import; `PaymentClient` trả URL giả `example.com` và `verifyPaymentWebhook()` luôn trả `isValid: true`; `payments.repository.js` dùng sai field/model Prisma nên hỏng hoàn toàn.
- **Ảnh hưởng:** FixGo không thể nhận tiền thanh toán trực tuyến từ khách hàng; nếu ai bật nhầm `PaymentsModule` sẽ mở lỗ hổng webhook không xác thực (`SECURITY_RISK`).
- **Giải pháp & Module cần sửa:** Xây lại `PaymentsModule` mới tích hợp PayOS/VietQR Webhook hoặc VNPay IPN có signature verification & `WebhookEvent` table; giữ tách biệt luồng thu hộ online (`PAYOUT` `+net`) với tiền mặt (`COMMISSION` `-fee`).
- **Acceptance criteria:** Thanh toán online qua cổng sandbox hoàn tất đầu-cuối, chữ ký webhook sai bị từ chối `401/400`, webhook lặp trả `200` không cộng tiền 2 lần.
- **Trạng thái xác minh:** Đã xác minh qua đọc code & `.env`.

### [GAP-P0-02] 100% số dư `worker_wallets` trong PostgreSQL lệch +500.000 VNĐ so với `wallet_transactions` (`CONFIRMED_BUG`)
- **Evidence:** PostgreSQL Check 9 (`steps/228/output.txt`, `steps/235/output.txt:159-177`); `server/prisma/seed.ts:974-981`.
- **Điều kiện tái hiện:** Chạy `prisma db seed` (`seed.ts:974-981`) rồi tính `SUM(wallet_transactions.amount)` nhóm theo `walletId`.
- **Expected:** Với mọi ví: `worker_wallets.balance == SUM(wallet_transactions.amount)` tại mọi thời điểm.
- **Actual:** `6/6` ví đều lệch `+500.000,00 VNĐ` (`5` ví `500000` vs `0`; `1` ví `495000` vs `-5000`) vì `seed.ts` gán thẳng `balance: 500000` mà không ghi bút toán `WalletTransaction` mở ví.
- **Ảnh hưởng:** Mất khả năng kiểm toán cân đối sổ cái (ledger reconciliation fail 100%).
- **Giải pháp & Module:** Bổ sung `WalletTransactionType.OPENING_BALANCE` (hoặc `MIGRATION_SEED` / `DEPOSIT` với key `seed:<workerId>`) trong `seed.ts`, tạo script đối chiếu bù sổ cái an toàn cho môi trường hiện tại, không cho phép ghi thẳng `WorkerWallet.balance` bên ngoài `postLedger()`.
- **Acceptance criteria:** Query đối chiếu `ww.balance <> SUM(wt.amount)` trả về `0` dòng.
- **Trạng thái xác minh:** Đã xác minh bằng SQL `READ ONLY` trên `ondemand_db`.

### [GAP-P0-03] Duyệt nạp/rút ví không bắt buộc `bankTransferRef` & thiếu nút nhập trên Admin Web (`SECURITY_RISK` / `CONFIRMED_BUG`)
- **Evidence:** `server/src/modules/worker-wallet/dto/wallet.dto.js:51-56`, `client/src/features/payments/PaymentsWalletPage.jsx:83-86`, PostgreSQL `worker_wallet_requests` (`steps/235/output.txt:179-182`).
- **Điều kiện tái hiện:** Admin mở `PaymentsWalletPage` bấm duyệt yêu cầu `DEPOSIT` hoặc `WITHDRAW`.
- **Expected:** Khi `status === 'APPROVED'` (cả nạp tiền vào TK nền tảng và giải ngân rút tiền cho thợ), Admin **bắt buộc** phải nhập mã tham chiếu giao dịch ngân hàng (`bankTransferRef`) để DB chặn trùng qua `UNIQUE INDEX`.
- **Actual:** `bankTransferRef` đặt `@IsOptional()` và Admin Web không truyền trường này. Trong `ondemand_db`, lệnh `DEPOSIT` `FG7AB0E4C7AB` (`10.000 đ`) đã được `APPROVED` với `bankTransferRef = NULL` và ghi chú `'aDASDÀ'`.
- **Ảnh hưởng:** Nguy cơ duyệt trùng cùng một giao dịch chuyển khoản cho 2 yêu cầu nạp khác nhau (double credit thủ công) hoặc duyệt rút tiền mà không có bằng chứng chuyển tiền.
- **Giải pháp & Module:** Bắt buộc `bankTransferRef` (non-empty) khi `status === 'APPROVED'` ở backend DTO/service (`WorkerWalletService.review`) và thêm ô input bắt buộc trên modal duyệt của `PaymentsWalletPage.jsx`.
- **Acceptance criteria:** Request `APPROVED` thiếu `bankTransferRef` trả `400`; `bankTransferRef` trùng trả `409`.
- **Trạng thái xác minh:** Đã xác minh cả code và bản ghi thực tế trong DB.

### [GAP-P0-04] Ví khách hàng & Voucher trên Customer App là dữ liệu giả 100% (`MOCK_ONLY` / `UX_ISSUE`)
- **Evidence:** `customer-app/app/(user)/profile/wallet.jsx:42-86`, `customer-app/app/(user)/profile/vouchers.jsx:43-56`, `server/src/modules/customer-home/customer-home.service.js:38-75`.
- **Điều kiện tái hiện:** Khách mở *Hồ sơ → Ví FixGo* hoặc *Ưu đãi*, nạp/rút hoặc liên kết MoMo.
- **Expected:** Giao diện phản ánh số liệu thanh toán thật từ Backend hoặc thông báo chưa hỗ trợ ví trả trước, không hiển thị tiền giả.
- **Actual:** Hiển thị số dư cứng `850.000 đ`, lịch sử & ngân hàng MB `6868` giả trong state React; đồng thời `CustomerHomeService` vẫn âm thầm tạo bảng cũ `wallets` `1.000.000 đ` không dùng được.
- **Ảnh hưởng:** Khách hàng tưởng mình có `850.000 đ` / `1.000.000 đ` để thanh toán đơn hàng hoặc nghĩ đã nạp tiền thật qua QR icon tĩnh.
- **Giải pháp & Module:** Gỡ bỏ UI ví giả/voucher giả hoặc thay bằng màn hình "Lịch sử thanh toán đơn hàng" gọi API thật; xóa dần luồng tạo bảng cũ `wallets`.
- **Acceptance criteria:** Không còn state giả `850000` hay modal QR tĩnh trong `customer-app`.
- **Trạng thái xác minh:** Đã xác minh trực tiếp qua code.

### [GAP-P0-05] Báo cáo Doanh thu Admin dùng `Order.totalPrice` (GMV thô) & hardcode tăng trưởng (`CONFIRMED_BUG`)
- **Evidence:** `server/src/modules/admin/admin.service.js:1748,1761-1763,1800,1952,2156,2380,2396-2399`, `client/src/features/analytics/components/RevenueChart.jsx:60`.
- **Điều kiện tái hiện:** Gọi `GET /admin/analytics/overview`, `/revenue`, `/dashboard/overview`, `/v1/dashboard/overview` sau khi có đơn `COMPLETED`.
- **Expected:** Phân tách rõ **GMV** (`SUM(COALESCE(Payment.amount, Order.finalPrice, Order.estimatedPrice))`) và **Doanh thu nền tảng thực tế** (`SUM(CommissionRecord.commissionAmount)`), tính tăng trưởng theo kỳ trước thật.
- **Actual:** Cộng `Order.totalPrice` gọi làm doanh thu (cao gấp `~6.67` lần thực tế hoa hồng 15%, lại sai khi có `finalPrice`), và hardcode cứng `+15.8%`, `+10.0%`, `+28.4%`.
- **Giải pháp & Module:** Refactor các hàm tổng hợp trong `AdminService` và UI `AnalyticsPage`/`DashboardPage`/`RevenueChart` sử dụng `CommissionRecord` + `Payment`.
- **Acceptance criteria:** Đơn `100.000 đ` (hoa hồng 15%) báo GMV = `100.000 đ`, Doanh thu nền tảng = `15.000 đ`; khi không có kỳ trước tăng trưởng là `0%` hoặc `null`.
- **Trạng thái xác minh:** Đã xác minh trực tiếp trong code.

---

## Mức độ P1 — High (Thiếu nghiệp vụ hoặc luồng vận hành gãy)

### [GAP-P1-01] `DirectPaymentCard` không thể tiếp cận; Khách không chọn được phương thức thanh toán (`CONFIRMED_BUG` / `DESIGN_GAP`)
- **Evidence:** `customer-app/app/(user)/order/[id].jsx:239-240`, `customer-app/src/features/orders/components/OrderAcceptanceCard.jsx:23`, `server/src/modules/orders/orders.service.js:617-622`, `server/src/modules/orders/order-workflow.service.js:124-128`.
- **Mô tả:** `OrderAcceptanceCard` gọi `acceptCompletion`, nhảy thẳng `AWAITING_ACCEPTANCE → COMPLETED` kèm `{ directPayment: 'CASH' }`. Không có API nào đưa đơn sang `AWAITING_PAYMENT`, khiến `DirectPaymentCard` (`CASH` / `BANK_TRANSFER`) bị vô hiệu hóa hoàn toàn.
- **Giải pháp:** Sửa `acceptCompletion` chuyển `AWAITING_ACCEPTANCE → AWAITING_PAYMENT`, sau đó khách mới dùng `DirectPaymentCard` gọi `/orders/:id/pay` (hoặc thanh toán online) để sang `COMPLETED`.

### [GAP-P1-02] Thiếu UI báo giá phát sinh (`adjustPrice`) trên luồng app chính & lệch `order.totalPrice` (`PARTIALLY_IMPLEMENTED` / `CONFIRMED_BUG`)
- **Evidence:** `server/src/modules/orders/orders.service.js:720-766`, `customer-app/src/services/api/orderService.js:104`, thiếu trên `customer-app/app/(user)/order/[id].jsx` & `worker-app/app/(worker)/job/[id].jsx` (chỉ có ở legacy `TrackingScreen.jsx`). Ngoài ra `adjustPrice` chỉ ghi `finalPrice` mà không đồng bộ `totalPrice` và check `wallet.balance < fee` không khóa `worker_profiles`.
- **Giải pháp:** Đưa modal/form báo giá & xác nhận giá phát sinh vào `job/[id].jsx` & `order/[id].jsx` ở trạng thái `ARRIVED`; sửa backend khóa `worker_profiles FOR UPDATE` khi `ACCEPT`, bỏ lỗi truthy `||` (`finalPrice ?? estimatedPrice`) và đồng bộ/loại bỏ sự phụ thuộc vào `totalPrice`.

### [GAP-P1-03] Chưa có luồng hoàn tiền (`Refund`), xử lý tranh chấp (`DISPUTED`), và phạt hủy đơn thực tế (`MISSING_FEATURE`)
- **Evidence:** `server/src/modules/orders/constants/order-status.js:34-49` (`DISPUTED: []`), `server/src/modules/orders/orders.service.js:624-627`, `order-workflow.service.js:263-275`, `client/src/routers/routes.jsx:77`, `AdminSupportWorkflowService`.
- **Mô tả:** Đơn `DISPUTED` bị khóa vĩnh viễn không ai mở được; hủy đơn sau khi thợ nhận chỉ ghi text `Phí hủy: X đ` vào `cancellationReason`; không có `Refund` hay `WalletTransactionType.REFUND`.
- **Giải pháp:** Thiết kế luồng `DISPUTED` mở bởi Customer/Worker → tạo `SupportTicket` → Admin xử lý (`/admin/disputes`) dẫn tới hoàn tất, hủy hoặc hoàn tiền kèm bút toán `WorkerWallet`.

### [GAP-P1-04] Rút tiền `WITHDRAW` chưa giải ngân tự động & thiếu trạng thái `FAILED_PAYOUT` (`MISSING_FEATURE`)
- **Evidence:** `server/src/modules/worker-wallet/worker-wallet.service.js:508-597`, `server/src/modules/bank-accounts/bank-earnings.service.js:56` (`payoutSupported: false`).
- **Mô tả:** Admin duyệt `APPROVED` nhưng không có callback hay API payout thật; nếu chuyển khoản thủ công thất bại sau khi đã bấm `APPROVED`, không có bước chuyển sang `FAILED_PAYOUT` để hoàn lại số dư bị giữ.
- **Giải pháp:** Thêm trạng thái `PROCESSING` / `PAID` / `FAILED_PAYOUT` (hoàn tiền ví khi `FAILED_PAYOUT`) và tích hợp API chi hộ (hoặc quy trình 2 bước duyệt → xác nhận đã chuyển kèm `bankTransferRef` bắt buộc).

### [GAP-P1-05] Tỷ lệ hoa hồng 15% bị hardcode, phớt lờ cấu hình Admin `SystemSetting.defaultCommissionRate` (`CONFIRMED_BUG`)
- **Evidence:** `server/src/modules/orders/orders.service.js:160`, `server/prisma/schema.prisma:123-143,488`, `client/src/features/settings/pages/SystemSettingsPage.jsx:397`.
- **Mô tả:** `orders.service.js:160` đọc `category.commissionPercent ?? 15` (cột không tồn tại) mà bỏ qua `systemSetting.defaultCommissionRate`.

### [GAP-P1-06] `AdminService.deleteUser` sai FK & có nguy cơ phá hỏng dữ liệu tài chính (`CONFIRMED_BUG` / `SECURITY_RISK`)
- **Evidence:** `server/src/modules/admin/admin.service.js:340-449`, `steps/244/output.txt:71,144,156-158`.
- **Mô tả:** Xóa đơn theo `customerId: custId` (`CustomerProfile.id` thay vì `User.id`), cố xóa bảng cũ `wallets` + `walletTransaction` sai ID và bỏ qua `WorkerWallet`, `WorkerWalletRequest`, `WorkerBankAccount` (`RESTRICT`). Nếu customer thực sự có đơn khớp, hàm sẽ xóa sạch `Payment`, `CommissionRecord`, `WalletTransaction` — trái quy tắc kiểm toán kế toán.
- **Giải pháp:** Thay xóa cứng người dùng có phát sinh giao dịch bằng khóa mềm (`status: BLOCKED` / soft-delete/anonymize), tuyệt đối không xóa `Order`, `Payment`, `CommissionRecord`, `WalletTransaction`.

### [GAP-P1-07] Endpoint Admin `PATCH /orders/:id/complete-payment` bị hỏng & trang `/admin/commissions` chỉ là stub (`CONFIRMED_BUG` / `UI_ONLY`)
- **Evidence:** `server/src/modules/orders/orders.controller.js:609-615`, `orders.service.js:629-631,902-904`, `client/src/routers/routes.jsx:76`.
- **Mô tả:** `complete-payment` gọi `processPayment` không truyền `directPayment`, luôn ném `PAYMENT_NOT_SETTLED` nếu đơn chưa trả. Trang hoa hồng chưa triển khai.

### [GAP-P1-08] Giá trị cấu hình dev `workerMinimumBalance = 1` tồn tại trong DB (`DESIGN_GAP` / `CONFIRMED_BUG`)
- **Evidence:** PostgreSQL `system_settings` (`steps/228/output.txt` & `steps/235/output.txt`), `worker-app` logic ngưỡng `500.000 đ`.
- **Mô tả:** Trong `ondemand_db`, `workerMinimumBalance` đang là `1 đ` thay vì `500.000 đ`, khiến cơ chế ký quỹ chống bùng hoa hồng không còn tác dụng nếu triển khai với DB này.

---

## Mức độ P2 — Medium (Thiếu nhất quán, phục hồi, sai lệch phụ hoặc mã chết)

### [GAP-P2-01] Dashboard Trang chủ Worker App hardcode `0 đ` và `earnings.jsx` đếm sai số đơn (`CONFIRMED_BUG`)
- **Evidence:** `worker-app/app/(worker)/(tabs)/index.jsx:520,525`, `worker-app/app/(worker)/(tabs)/earnings.jsx:93`.
- **Mô tả:** Màn hình chính của thợ luôn hiện Thu nhập hôm nay `0 đ` và Hoàn thành `0`; tab thu nhập dùng `paid.length` (tối đa 20 của 1 trang) thay vì `summary.count`.

### [GAP-P2-02] `CustomerHomeService` query sai bảng ví cũ `wallets` & sai khóa ngoại `orders.customerId` (`CONFIRMED_BUG`)
- **Evidence:** `server/src/modules/customer-home/customer-home.service.js:38-75,126-138`.
- **Mô tả:** Tạo bản ghi `wallets` balance `1.000.000 đ` cho khách và tìm `activeOrder` với `customerId: customerProfile.id` (trong khi `orders.customerId` tham chiếu `users.id`), dẫn tới luôn trả về không có đơn đang hoạt động qua endpoint home summary.

### [GAP-P2-03] Khả năng lỗi runtime trên `AdminService.getDashboardOverview` & `getDashboardActivitiesV1` (`NEEDS_RUNTIME_VERIFICATION`)
- **Evidence:** `server/src/modules/admin/admin.service.js:2175,2415` vs `server/prisma/schema.prisma` (`User` có cột `name`, không có `fullName`).
- **Mô tả:** Truy vấn `customer: { select: { fullName: true } }` trên quan hệ `Order.customer -> User` có thể gây `PrismaClientValidationError` khi gọi runtime `/admin/dashboard/overview` hoặc `/v1/dashboard/activities`. Chưa gọi HTTP trực tiếp trong pha Audit Only.

### [GAP-P2-04] `postLedger` tắt `isOnline = false` không phát socket đồng bộ bản đồ/trạng thái (`DESIGN_GAP`)
- **Evidence:** `server/src/modules/worker-wallet/wallet.domain.js:69-73`, `server/src/modules/orders/order-workflow.service.js:321-326`.
- **Mô tả:** Khi hoa hồng làm ví tụt xuống `<= minimumBalance`, DB set `isOnline = false` nhưng chỉ phát `wallet:updated` mà không phát `worker.status_changed` / `workers:nearby_changed` như `WorkersService`.

### [GAP-P2-05] Nhập `voucherCode` ở Customer App nhưng Backend phớt lờ & bảng `vouchers` cô lập (`DESIGN_GAP`)
- **Evidence:** `customer-app/src/features/booking/hooks/useBooking.js:39,333`, `server/src/modules/orders/dto/create-order.dto.js:1-127`, `server/prisma/schema.prisma:501`.

### [GAP-P2-06] Hai thế hệ màn hình & song song hai bảng ví (`wallets` vs `worker_wallets`) gây nhiễu bảo trì (`DESIGN_GAP`)
- **Evidence:** `customer-app/src/screens/order/{TrackingScreen,PaymentReviewScreen}.jsx` không gắn route; `client/src/features/customer/*`; `schema.prisma:430-450`.

---

## Mức độ P3 — Low (UI/UX, biên nhận, chi tiết cột dữ liệu)

### [GAP-P3-01] Chưa có Biên nhận / Hóa đơn điện tử tải về hoặc xem lại cho Khách & Thợ (`MISSING_FEATURE` / `UX_ISSUE`)
- **Evidence:** `customer-app/app/(user)/order/[id].jsx`, `client/src/features/orders/components/OrderDetailModal.jsx:142` (chỉ show `order.totalPrice` và `pickupAddress`).

### [GAP-P3-02] Lưu song song `commissionPercent` (`15.0`) và `commissionRate` (`0.15`) dễ gây nhầm lẫn (`DESIGN_GAP`)
- **Evidence:** `server/prisma/schema.prisma:55-58,115`, `steps/228/output.txt:67,84,92`.

### [GAP-P3-03] Chưa có đối soát định kỳ (`Reconciliation Cron`) kiểm tra `worker_wallets.balance == SUM(wallet_transactions)` (`MISSING_FEATURE`)
- **Evidence:** Không có job đối soát ví hoặc gateway trong `server/src/modules/`.
