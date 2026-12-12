# 15. BUSINESS AND UI/UX REVIEW (PHASE 14)

Đánh giá tính minh bạch, khả năng tự phục hồi và trải nghiệm nghiệp vụ tài chính cho cả 3 vai trò dựa trên các vấn đề **thực tế đã kiểm chứng trong code**.

---

## 1. Góc nhìn Khách hàng (`Customer App`)

| Tiêu chí | Đánh giá | Evidence vấn đề thực tế |
|---|---|---|
| **Biết rõ mình phải thanh toán bao nhiêu?** | **Trung bình.** Xem được giá ước tính lúc đặt (`create-booking.jsx:336`) và `finalPrice || estimatedPrice` ở chi tiết đơn (`order/[id].jsx:363`). | Khi phát sinh chi phí tại hiện trường, **app hiện hành thiếu UI `adjustPrice`** (chỉ có trong màn hình cũ `TrackingScreen.jsx`), nên khách & thợ không thương lượng và chốt lại tổng tiền minh bạch ngay trên app. |
| **Biết đã thanh toán thành công & trả cho ai?** | **Kém / Gây hiểu nhầm.** Bấm *"Xác nhận nghiệm thu"* (`OrderAcceptanceCard.jsx:23`) không hề nhắc rõ mình đang chốt phương thức **`CASH`** hay tiền trả trực tiếp cho thợ! Màn hình `DirectPaymentCard` nói rõ *"bằng tiền mặt / bằng chuyển khoản cho thợ"* nhưng **không thể mở được**. | `customer-app/app/(user)/order/[id].jsx:239-240`<br>`DirectPaymentCard.jsx:65,100` |
| **Xem ví, voucher, hóa đơn?** | **Gây hiểu lầm nghiêm trọng.** Tab *"Ví FixGo"* (`profile/wallet.jsx:54`) hiển thị **số dư ảo `850.000 đ`**, danh sách ngân hàng/MoMo giả và lịch sử giao dịch giả; *"Voucher"* (`profile/vouchers.jsx`) giả 100%; **không có hóa đơn/biên nhận**. | `profile/wallet.jsx:54-86`<br>`profile/vouchers.jsx:43-56` |
| **Xử lý thanh toán thất bại / mở lại app giữa chừng?** | Không có thanh toán online nên không có màn hình retry/quay lại cổng thanh toán. Nếu mất mạng khi bấm nghiệm thu, reload `order/[id].jsx` sẽ lấy lại đúng `AWAITING_ACCEPTANCE` để bấm lại. | `useOrderDetailSync.js:1-83` |

### Đề xuất cải thiện UI/UX cho Customer App
1. **Tách rõ 2 bước trên `order/[id].jsx`:** `AWAITING_ACCEPTANCE` chỉ làm nhiệm vụ nghiệm thu → chuyển sang `AWAITING_PAYMENT` để hiển thị `DirectPaymentCard` (chọn `CASH`, `BANK_TRANSFER` hoặc cổng online `PAYOS`/`VNPAY`).
2. **Đưa nút/dialog xác nhận báo giá phát sinh (`adjustPrice`) vào `order/[id].jsx`** khi `status === 'ARRIVED'`.
3. **Ẩn hoặc thay thế `profile/wallet.jsx` & `vouchers.jsx` giả** bằng *"Lịch sử thanh toán đơn hàng"* đọc dữ liệu thật từ API `orders`/`payments` và màn hình biên nhận đơn hàng (`Invoice/Receipt`).

---

## 2. Góc nhìn Đối tác Thợ (`Worker App`)

| Tiêu chí | Đánh giá | Evidence vấn đề thực tế |
|---|---|---|
| **Biết giá trị đơn & thực nhận & hoa hồng?** | **Tốt ở tab Thu nhập; Hỏng ở Trang chủ.** Tab `earnings.jsx` hiển thị `totalGross`, `totalCommission`, `totalNet` theo ngày/tuần/tháng rõ ràng và ghi chú *"Chưa bật chi trả tự động"*. Nhưng **Trang chủ (`index.jsx:520,525`) hardcode `0 đ` và `0` đơn hoàn thành**, còn `earnings.jsx:93` hiển thị nhầm `paid.length` thay vì `summary.count`. | `worker-app/app/(worker)/(tabs)/index.jsx:520,525`<br>`worker-app/app/(worker)/(tabs)/earnings.jsx:93` |
| **Biết số dư ví, khả dụng & tiền bị giữ?** | **Tốt.** `WorkerWalletScreen` + `WalletBalanceCard` tách rõ số dư ví hiện tại, ngưỡng tối thiểu bắt buộc (`minimumBalance`), số tiền có thể rút (`withdrawable`), lý do bị khóa rút khi đang có đơn active (`busy`), QR VietQR nạp tiền và chi tiết mã `FG...`. | `WalletBalanceCard.jsx:39-103`<br>`WalletPendingQrBox.jsx:7-79` |
| **Phân biệt tiền mặt đã thu vs tiền nền tảng giữ?** | **Khá rõ ở từng dòng giao dịch** (`Phí FixGo 15% · Khách trả trực tiếp cho thợ`), nhưng trên màn hình tổng quan dễ nhầm *"Thu nhập"* ở `earnings.jsx` (tiền khách đã trả thợ + 1 phần ký quỹ?) với *"Số dư ví"* ở `WorkerWalletScreen` (chỉ là tiền ký quỹ nạp trước trừ hoa hồng). | `wallet.domain.js:132-145` |

### Đề xuất cải thiện UI/UX cho Worker App
1. Sửa ngay Trang chủ `index.jsx:520,525` lấy số liệu hôm nay từ `GET /workers/me/earnings?period=day` (thay cho `0 đ`), và sửa `earnings.jsx:93` dùng `data?.summary?.count`.
2. Bổ sung UI đề xuất điều chỉnh giá (`adjustPrice`) trong `ArrivedStepSection.jsx` khi thợ ở trạng thái `ARRIVED`.
3. Hiển thị nhãn giải thích rõ trên `WorkerWalletScreen`: *"Ví vận hành (ký quỹ nhận đơn & trừ hoa hồng)"* khác với *"Doanh thu đơn hàng đã thu từ khách"*.

---

## 3. Góc nhìn Quản trị viên (`Admin Web`)

| Tiêu chí | Đánh giá | Evidence vấn đề thực tế |
|---|---|---|
| **Kiểm soát ví nạp/rút & ngân hàng?** | **Tốt về quy trình duyệt**, có tìm kiếm, policy threshold, tài khoản nhận tiền MB `****7077`, lịch sử audit ngân hàng. **Thiếu ô nhập `bankTransferRef`** khi duyệt nạp/rút tiền (`PaymentsWalletPage.jsx:83-86`). | `PaymentsWalletPage.jsx:83-86`<br>`BankAccountsPage.jsx:1-300` |
| **Kiểm soát dòng tiền & phát hiện chênh lệch?** | **Kém.** Doanh thu ở `AnalyticsPage` & `DashboardPage` bị cộng theo `Order.totalPrice` (GMV thô, sai số liệu nếu `adjustPrice`), cộng thêm số tăng trưởng giả `+15.8%`, `+10.0%` (`admin.service.js:1761-1763`). | `admin.service.js:1748-1952,2156-2380`<br>`RevenueChart.jsx:60` |
| **Truy vết giao dịch, tranh chấp, hoàn tiền?** | **Thiếu.** Hai trang cốt lõi `/admin/commissions` và `/admin/disputes` trong `routes.jsx:76-77` chỉ là placeholder. `OrderDetailModal.jsx:142` chỉ hiện `totalPrice` mà không show bảng `Payment`, `CommissionRecord` và bút toán `WalletTransaction` liên quan. | `client/src/routers/routes.jsx:76-77`<br>`OrderDetailModal.jsx:142` |

### Đề xuất cải thiện UI/UX cho Admin Web
1. Bắt buộc ô nhập **Mã giao dịch ngân hàng (`bankTransferRef`)** khi Admin bấm `APPROVED` yêu cầu `DEPOSIT` hoặc `WITHDRAW`.
2. Tách rõ **GMV (Tổng giá trị đơn đã thanh toán)** và **Doanh thu nền tảng (Tổng `CommissionRecord.commissionAmount`)** trên `DashboardPage` và `AnalyticsPage`, bỏ số `%` hardcode.
3. Triển khai thật `/admin/commissions` (sổ cái giao dịch `Payment` + `CommissionRecord` + bộ lọc trạng thái) và `/admin/disputes` (gắn đơn `DISPUTED` với `SupportTicket` + hành động điều chỉnh ví/hoàn tiền).
