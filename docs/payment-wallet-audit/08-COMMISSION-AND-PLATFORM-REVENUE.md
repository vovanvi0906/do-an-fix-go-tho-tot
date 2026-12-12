# 08. COMMISSION AND PLATFORM REVENUE (PHASE 07)

Tài liệu phân tích cách tính tỷ lệ hoa hồng, cơ sở tính, làm tròn, thời điểm ghi nhận doanh thu và sai lệch giữa giá thực tế với báo cáo quản trị.

---

## 1. Xác minh cấu hình & công thức tính Hoa hồng thực tế

1. **Tỷ lệ hoa hồng hiện tại bị gắn cứng 15% trong code:**
   - Trong `OrdersService.createOrder` (`server/src/modules/orders/orders.service.js:160`), hệ thống viết:
     `const commissionPercent = Number(category.commissionPercent ?? 15);`
   - Đối chiếu với `server/prisma/schema.prisma:123-143`, bảng `ServiceCategory` **không hề có cột `commissionPercent`**!
   - Trong khi đó, Admin Web (`SystemSettingsPage.jsx:397`) cập nhật trường **`SystemSetting.defaultCommissionRate`** (`schema.prisma:488`), nhưng không có dòng code nào trong `OrdersService` hay `wallet.domain.js` đọc `SystemSetting.defaultCommissionRate`. Vì vậy **Admin thay đổi tỷ lệ hoa hồng ở phần Cài đặt hệ thống không có tác dụng với đơn hàng mới**.
2. **Có lưu snapshot commission tại thời điểm tạo đơn không?**
   - **CÓ.** Bảng `orders` lưu hai cột song song: `commissionPercent` (`15.0`) và `commissionRate` (`0.15` = `15 / 100`) (`schema.prisma:55-58`).
   - Khi Admin sửa sau này (nếu được sửa code để đọc config), đơn hàng cũ vẫn giữ snapshot `order.commissionPercent` của mình.
3. **Cơ sở tính hoa hồng (`wallet.domain.js:17-22`):**
   - `gross = money(order.finalPrice ?? order.estimatedPrice)`
   - `percent = Number(order.commissionPercent ?? 15)`
   - `fee = Math.round((gross * percent) / 100)`
   - `net = gross - fee`
   - **Phí di chuyển / vật tư / phát sinh:** Chỉ được tính nếu nằm trong `order.finalPrice` thông qua `PATCH /orders/:id/adjust-price`. Hiện app không có trường tách riêng phí vật tư hay di chuyển, và bản thân UI `adjustPrice` đang thiếu trên luồng mobile chính.
   - **Voucher / Discount:** **Chưa được tích hợp.** `CreateOrderDto` / `createOrder()` bỏ qua `voucherCode`, bảng `vouchers` có `0` dòng và không có khóa ngoại gắn với `orders` hay `payments`.
4. **Làm tròn (`Math.round`):**
   - `fee = Math.round((gross * percent) / 100)` làm tròn về đơn vị **1 VNĐ** gần nhất.
   - Hệ quả thực nghiệm đã ghi nhận trong PostgreSQL (`steps/235/output.txt:94-101`): với 3 đơn test có `estimatedPrice = 1.00 VNĐ`, `Math.round(1 * 15 / 100) = 0`, dẫn đến `commissionAmount = 0.00`, `workerEarnings = 1.00`, bút toán `COMMISSION` ghi `0.00`!

---

## 2. Thời điểm ghi nhận & Khả năng trùng lặp Commission

- **Khi nào tạo `CommissionRecord`?** Ngay trong DB transaction của `settleDirectPayment()` khi `Order` sang `COMPLETED` (`wallet.domain.js:146-156`), cùng lúc với `Payment(PAID)` và bút toán trừ `-fee` khỏi `WorkerWallet`.
- **Cột `commissionRate` trong `commission_records` (`schema.prisma:115`):** Lưu dạng thập phân `0.15` (`Number(order.commissionRate ?? percent / 100)`), trong khi `orders` có cả `15` và `0.15`. Cần hết sức lưu ý khi viết query báo cáo (như đã thấy ở Check 14b tại `steps/235/output.txt:100`: nhân `100000 * 0.15 / 100 = 150` là sai nếu nhầm `commissionRate` là phần trăm!).
- **Có thể tạo trùng `CommissionRecord` cho cùng 1 đơn không?** **Không**, vì `commission_records.orderId` và `commission_records.paymentId` đều có `UNIQUE INDEX` trong DB (`steps/244/output.txt:8-9`). Tuy nhiên cần lưu ý chi tiết nhỏ: `commissionRecord.upsert({ where: { orderId }, update: {}, create: ... })` (`wallet.domain.js:155`) sẽ giữ nguyên bản ghi cũ nếu đã tồn tại trước đó thay vì báo lỗi nếu có sai lệch (dù `order-workflow.service.js:167-170` kiểm tra đối chiếu sau đó nên đã chặn rủi ro lệch dữ liệu ở bước `transition`).

---

## 3. Phân biệt 5 trạng thái Hoa hồng & Sai lệch Báo cáo Doanh thu Admin

| Khái niệm nghiệp vụ | Hiện trạng tại FixGo |
|---|---|
| **Hoa hồng dự kiến** | `estimatedPrice * 15%` ngay khi tạo đơn (lưu `commissionPercent = 15` trên `orders`). |
| **Hoa hồng đã ghi nhận** | Bản ghi `commission_records` tạo khi đơn `COMPLETED`. |
| **Hoa hồng thực tế nền tảng thu được** | Với đơn tiền mặt hiện tại: được trừ từ **tiền ký quỹ Thợ đã nạp trước** vào tài khoản MB `****7077` thông qua bút toán `COMMISSION` (`-fee`). *(Không đến từ tiền thanh toán của khách tại thời điểm hoàn thành đơn.)* |
| **Công nợ hoa hồng** | **Chưa hỗ trợ.** Hệ thống không cho thợ nợ hoa hồng (`after >= 0`). |
| **Hoa hồng bị hoàn / điều chỉnh** | **Chưa có (`MISSING`).** Khi đơn đã `COMPLETED`, không có luồng hoàn hoa hồng nếu phát sinh tranh chấp sau đó. |

> **CẢNH BÁO NGHIÊM TRỌNG VỀ DOANH THU NỀN TẢNG (`CONFIRMED_BUG`):**  
> Toàn bộ API thống kê doanh thu của Admin (`AdminService.getAnalyticsOverview`, `getAnalyticsRevenue`, `getDashboardOverview`, `getDashboardOverviewV1` tại `server/src/modules/admin/admin.service.js:1748,1800,1952,2156,2380`) đang cộng **`Order.totalPrice`** của các đơn `COMPLETED` rồi gọi đó là **"Doanh thu"**, đồng thời bỏ qua `CommissionRecord.commissionAmount` và bỏ qua `Order.finalPrice`! Hậu quả:
> 1. **Thổi phồng doanh thu FixGo lên 100% GMV** (gấp **6,67 lần** so với doanh thu hoa hồng 15% thực tế).
> 2. Nếu có điều chỉnh giá `finalPrice`, báo cáo vẫn cộng `totalPrice` cũ bị sai lệch!
