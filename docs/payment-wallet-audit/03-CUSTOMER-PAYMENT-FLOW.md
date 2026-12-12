# 03. CUSTOMER PAYMENT FLOW (PHASE 02)

Tài liệu truy vết chi tiết toàn bộ hành trình thanh toán từ phía Khách hàng (`customer-app`) đối chiếu xuống Backend (`server`) và PostgreSQL.

---

## 1. Truy vết từng bước E2E (AS-IS)

| Bước nghiệp vụ | Màn hình / Thành phần thực tế | Kiểm chứng code (`AS-IS`) | Nguồn dẫn |
|---|---|---|---|
| **1. Chọn dịch vụ** | `(user)/booking/select-service.jsx` / `(user)/price-list.jsx` / AI Diagnose | Chọn từ cây dịch vụ `category -> target -> service`, chuyển params sang `create-booking.jsx` | `select-service.jsx:42-83`<br>`PriceEstimateScreen.tsx:26-39` |
| **2. Xem giá dự kiến** | `create-booking.jsx` & `useBooking.js` | Hiển thị `service.basePrice` (nếu thiếu -> `category.basePrice`). Lưu ý: `create-booking.jsx` có nhập `proposedPrice` & `voucherCode` ở UI/hook (`useBooking.js:39,333`) | `create-booking.jsx:336`<br>`useBooking.js:39,333,376` |
| **3. Tạo đơn hàng** | `bookingService.createOrder` → `POST /api/orders` | Backend bỏ qua giá từ client (chỉ dùng `proposedPrice` làm fallback nếu dịch vụ chưa có giá), lấy `estimatedPrice` & `totalPrice` từ `service?.basePrice ?? category.basePrice` và bỏ qua `voucherCode`. | `orders.controller.js:114-133`<br>`orders.service.js:155-185` |
| **4. Chọn phương thức thanh toán** | **KHÔNG CÓ** khi đặt đơn | `useOrderStore` đặt mặc định `paymentMethod: 'CASH'` (`useOrderStore.js:34`), nhưng `create-booking.jsx` & `CreateOrderDto` không có trường chọn hay gửi `paymentMethod`. | `useOrderStore.js:34`<br>`create-order.dto.js:1-127` |
| **5. Thợ đến kiểm tra** | Worker chuyển `MATCHED → WORKER_EN_ROUTE → ARRIVED` | Khách xem qua socket `order:status_changed` / polling trên `order/[id].jsx` | `useOrderDetailSync.js:1-83`<br>`order/[id].jsx:1-240` |
| **6–8. Báo giá ban đầu / phát sinh / khách xác nhận** | Backend có `PATCH /orders/:id/adjust-price` (chỉ khi `ARRIVED`), nhưng **UI tích hợp trên app hiện hành BỊ THIẾU** | `orderService.js:104` định nghĩa `adjustPrice`, song nút gọi chỉ nằm ở legacy `TrackingScreen.jsx`, không có trên `order/[id].jsx` hay `worker-app/app/(worker)/job/[id].jsx`. Backend `adjustPrice` cập nhật `finalPrice` chứ **không cập nhật `totalPrice`**. | `orders.service.js:720-766`<br>`orderService.js:104` |
| **9. Thợ hoàn thành công việc** | `WorkTimerSection.jsx` (`worker-app`) | Thợ chụp ảnh `AFTER` và gọi chuyển sang `AWAITING_ACCEPTANCE` | `WorkTimerSection.jsx:1-97`<br>`order-workflow.service.js:130-149` |
| **10. Khách hàng nghiệm thu** | `OrderAcceptanceCard.jsx` trong `order/[id].jsx:239` | Hiển thị ảnh nghiệm thu và 2 hành động: **“Xác nhận nghiệm thu”** (`acceptCompletion`) hoặc **“Báo cáo sự cố”** (`disputeOrder`). | `OrderAcceptanceCard.jsx:23` |
| **11. Khách hàng thanh toán** | **Bị gộp thẳng vào bước 10** | Bấm “Xác nhận nghiệm thu” gọi `POST /api/orders/:id/accept-completion`, tự động coi như thanh toán `CASH` và chuyển thẳng `AWAITING_ACCEPTANCE → COMPLETED`. `DirectPaymentCard` (`CASH` / `BANK_TRANSFER`) ở dòng `:240` chỉ hiện nếu đơn ở `AWAITING_PAYMENT`, trạng thái mà luồng chuẩn **không bao giờ đi tới**. | `orders.service.js:617-622`<br>`order/[id].jsx:240`<br>`DirectPaymentCard.jsx:22-100` |
| **12–13. Xác nhận giao dịch & Hoàn tất** | `OrderWorkflowService.transition` → `settleDirectPayment` | Cùng transaction tạo `Payment(PAID)` + `CommissionRecord` + trừ `WorkerWallet`, sau đó phát socket `order:status_changed` & `wallet:updated`. | `order-workflow.service.js:150-173,321-326`<br>`wallet.domain.js:121-158` |
| **14. Xem lịch sử thanh toán** | `(tabs)/orders.jsx` & `profile/wallet.jsx` | Khách xem được danh sách/chi tiết đơn hàng (`orders.jsx`), nhưng màn hình **Ví FixGo (`profile/wallet.jsx`) toàn bộ là dữ liệu giả lập (`850.000 đ`)**, không nối lịch sử giao dịch thật và không có hóa đơn/biên nhận chính thức. | `wallet.jsx:54-86` |

---

## 2. Trả lời nhóm câu hỏi xác minh Customer App

- **Chọn / đổi phương thức thanh toán:** Không có khi đặt đơn. Chỉ có component `DirectPaymentCard` cho phép chọn `CASH` / `BANK_TRANSFER` tại `AWAITING_PAYMENT`, nhưng luồng `OrderAcceptanceCard` đi tắt thẳng sang `COMPLETED` (`CASH`) nên khách hàng không có cơ hội chọn `BANK_TRANSFER`.
- **Tổng tiền tính ở đâu & giá cuối cùng lấy từ đâu:** Tính ở **Backend** (`finalPrice ?? estimatedPrice` trong `orderAmounts()` tại `wallet.domain.js:17`). Trên màn hình chi tiết khách `order/[id].jsx:363-364` hiển thị `order.finalPrice || order.estimatedPrice || order.price`.
- **Nút thanh toán thật / Redirect / QR thanh toán:**
  - Nút `"Xác nhận hoàn tất"` ở `DirectPaymentCard` gọi `POST /api/orders/:id/pay` (không redirect, không sinh QR giao dịch).
  - Nút QR ở `customer-app/app/(user)/profile/wallet.jsx` chỉ là `<Modal>` minh họa icon QR tĩnh, không gắn bất kỳ giao dịch/tài khoản nào.
- **App biết thanh toán thành công bằng cách nào / Đóng app giữa chừng / Đã trừ tiền nhưng app chưa cập nhật:**
  - App cập nhật qua response HTTP (`onUpdated={refetch}`) và Socket.IO (`useOrderDetailSync.js`). Nếu đóng app giữa lúc gọi API thành công, mở lại vẫn tải đúng `COMPLETED` từ `GET /api/orders/:id` vì DB đã commit atomic.
  - Ngược lại, **nếu khách trả tiền mặt hoặc chuyển khoản ngoài app** mà bị lỗi mạng trước khi bấm `acceptCompletion`, hoặc ví thợ không đủ hoa hồng làm rollback DB (`INSUFFICIENT_WALLET_BALANCE`), thì tiền ngoài đời đã trao nhưng đơn vẫn kẹt ở `AWAITING_ACCEPTANCE` — không có cơ chế pending verification/retry trung gian.
- **Nếu khách không thanh toán sau nghiệm thu:** Do hệ thống không tách bước nghiệm thu và bước thanh toán ở luồng `acceptCompletion`, khách không thể nghiệm thu xong rồi giữ nguyên `AWAITING_PAYMENT` để trả sau. Còn ngoài đời nếu khách từ chối trả tiền, thợ chỉ có thể không nhận được tiền hoặc khách bấm `dispute`, không có cơ chế khóa/nhắc nợ.
- **Hóa đơn / biên nhận:** **Không có** (`MISSING`).

---

## 3. Sequence Diagram — Luồng Khách hàng hiện tại (AS-IS)

```mermaid
sequenceDiagram
  autonumber
  actor C as Khách hàng (Customer App)
  participant OCtrl as OrdersController
  participant OSvc as OrdersService & Workflow
  participant WDom as wallet.domain.js
  participant DB as PostgreSQL
  actor W as Thợ (Worker App)

  C->>OCtrl: POST /api/orders (serviceId, address)
  OCtrl->>OSvc: createOrder()
  OSvc->>DB: INSERT orders (estimatedPrice, totalPrice, commissionPercent=15)
  DB-->>C: status = SEARCHING_WORKER

  W->>OCtrl: POST /orders/:id/accept -> ARRIVED -> IN_PROGRESS -> AWAITING_ACCEPTANCE
  OCtrl-->>C: Socket order:status_changed (AWAITING_ACCEPTANCE)

  Note over C,W: Khách tự kiểm tra & thanh toán tiền mặt / CK ngoài app cho Thợ
  C->>OCtrl: POST /orders/:id/accept-completion (OrderAcceptanceCard)
  OCtrl->>OSvc: transition(id, userId, "COMPLETED", { directPayment: "CASH" })
  OSvc->>DB: SELECT ... FOR UPDATE (worker_profiles -> orders)
  OSvc->>WDom: settleDirectPayment(tx, order, userId, "CASH")
  WDom->>DB: UPSERT payments (status="PAID", method="CASH")
  WDom->>DB: UPSERT commission_records (15%)
  WDom->>DB: UPDATE worker_wallets.balance (-fee) + INSERT wallet_transactions (COMMISSION)
  OSvc->>DB: UPDATE orders.status = "COMPLETED", completedAt = NOW()
  DB-->>OSvc: COMMIT
  OSvc-->>C: 200 OK (order COMPLETED + payment PAID)
  OSvc-->>W: Socket wallet:updated & order:status_changed
```
