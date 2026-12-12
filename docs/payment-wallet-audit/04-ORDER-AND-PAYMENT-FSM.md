# 04. ORDER AND PAYMENT STATE MACHINE (PHASE 03)

Tài liệu đối chiếu state machine thực tế trong mã nguồn (`OrderStatus`, `transition()`, `Payment.status`) với các cột mốc nghiệp vụ tài chính.

---

## 1. Enum & Alias State Machine trong Code

Theo `server/prisma/schema.prisma:612-635` và `server/src/modules/orders/constants/order-status.js:26-62`:

- **Canonical states đang dùng:** `PENDING_AI`, `AWAITING_CONFIRM`, `SEARCHING_WORKER`, `MATCHED`, `WORKER_EN_ROUTE`, `ARRIVED`, `IN_PROGRESS`, `AWAITING_ACCEPTANCE`, `AWAITING_PAYMENT`, `COMPLETED`, `DISPUTED`, `CANCELLED`.
- **Legacy aliases tự động map sang canonical (`normalizeOrderStatus`):**
  - `SEARCHING` → `SEARCHING_WORKER`
  - `ASSIGNED` → `MATCHED`
  - `WORKER_ARRIVING` → `WORKER_EN_ROUTE`
  - `AWAITING_CONFIRMATION` → `AWAITING_ACCEPTANCE`
  - `PAID` → `COMPLETED`
- **Biên chuyển tiếp (`ORDER_STATUS_TRANSITIONS`, `order-status.js:34-49`):**
  - `AWAITING_ACCEPTANCE` → `['COMPLETED', 'AWAITING_PAYMENT', 'DISPUTED']`
  - `AWAITING_PAYMENT` → `['COMPLETED', 'DISPUTED']`
  - `COMPLETED: []`, `DISPUTED: []`, `CANCELLED: []` (đều là **terminal states**).

```mermaid
stateDiagram-v2
  [*] --> SEARCHING_WORKER: POST /orders
  SEARCHING_WORKER --> CANCELLED: cancelOrder
  SEARCHING_WORKER --> MATCHED: acceptOrder (check wallet > min)
  MATCHED --> WORKER_EN_ROUTE: updateStatus (WORKER)
  MATCHED --> CANCELLED: cancelOrder
  WORKER_EN_ROUTE --> ARRIVED: updateStatus (WORKER)
  WORKER_EN_ROUTE --> CANCELLED: cancelOrder
  ARRIVED --> IN_PROGRESS: updateStatus + start-face (WORKER)
  ARRIVED --> CANCELLED: cancelOrder
  IN_PROGRESS --> AWAITING_ACCEPTANCE: completeWork (WORKER)
  AWAITING_ACCEPTANCE --> COMPLETED: acceptCompletion (CASH auto-settle)
  AWAITING_ACCEPTANCE --> AWAITING_PAYMENT: Rule cho phép nhưng NO CONTROLLER ROUTE
  AWAITING_ACCEPTANCE --> DISPUTED: disputeOrder (CUSTOMER)
  AWAITING_PAYMENT --> COMPLETED: payOrder (CASH | BANK_TRANSFER)
  AWAITING_PAYMENT --> DISPUTED: disputeOrder (CUSTOMER)
  COMPLETED --> [*]
  DISPUTED --> [*]
  CANCELLED --> [*]
```

---

## 2. Bảng chuyển trạng thái & tác động tài chính (State Transition Audit)

| Current State | Action | Actor | Endpoint | Preconditions | Next State | Payment Effect | Wallet Effect | Evidence |
|---|---|---|---|---|---|---|---|---|
| `-` | Create Order | Customer | `POST /api/orders` | JWT + `@Roles('CUSTOMER')`, service hợp lệ | `SEARCHING_WORKER` | Không tạo `Payment` | Chưa giữ/trừ ví | `orders.controller.js:114-133`<br>`orders.service.js:140-210` |
| `SEARCHING_WORKER` | Accept Order | Worker | `POST\|PATCH /orders/:id/accept` | `approvalStatus='APPROVED'`, `faceVerifiedAt`, `wallet.balance > minimumBalance && >= fee` | `MATCHED` | Không | Không trừ ví lúc nhận | `orders.controller.js:254-288`<br>`wallet.domain.js:108-120` |
| `ARRIVED` | Adjust Price | Worker / Customer | `PATCH /orders/:id/adjust-price` | `order.status === 'ARRIVED'` | `ARRIVED` | Cập nhật `order.finalPrice` (lệch `totalPrice`) | Kiểm tra `wallet.balance >= fee` (nếu `ACCEPT`) | `orders.controller.js:520-544`<br>`orders.service.js:720-766` |
| `IN_PROGRESS` | Finish Work | Worker | `PATCH /orders/:id/status` | Có ảnh `AFTER`, `actor.id === order.workerId` | `AWAITING_ACCEPTANCE` | Chưa có `Payment` | Chưa cộng/trừ ví | `order-workflow.service.js:130-149` |
| `AWAITING_ACCEPTANCE` | Accept Completion | Customer | `POST /orders/:id/accept-completion` | `actor.id === order.customerId`, `wallet.balance >= fee` | `COMPLETED` | Upsert `Payment(status='PAID', method='CASH')`, `CommissionRecord` | **Trừ `-fee` (`COMMISSION`)** khỏi `WorkerWallet` | `orders.controller.js:430-448`<br>`orders.service.js:617-622`<br>`wallet.domain.js:121-158` |
| `AWAITING_ACCEPTANCE` | Request Payment | Customer | **KHÔNG CÓ ROUTE** | `order-workflow.service.js:124-128` đòi `CUSTOMER` | `AWAITING_PAYMENT` | N/A | N/A | `order-workflow.service.js:124-128` |
| `AWAITING_ACCEPTANCE` / `AWAITING_PAYMENT` | Pay Order | Customer / Admin | `POST /orders/:id/pay` | `DirectPaymentDto` (`CASH` hoặc `BANK_TRANSFER`) | `COMPLETED` | Upsert `Payment(PAID)` + `CommissionRecord` | **Trừ `-fee` (`COMMISSION`)** khỏi `WorkerWallet` | `orders.controller.js:474-494`<br>`order-workflow.service.js:150-173` |
| `AWAITING_ACCEPTANCE` / `AWAITING_PAYMENT` | Dispute Order | Customer | `POST /orders/:id/dispute` | `actor.id === order.customerId` | `DISPUTED` | Không tạo / không hoàn `Payment` | Không khóa hay điều chỉnh ví | `orders.controller.js:453-469`<br>`orders.service.js:624-627` |
| `*` (trước `IN_PROGRESS`) | Cancel Order | Customer / Worker / Admin | `PATCH /orders/:id/cancel` | Theo `assertTransitionAllowed` | `CANCELLED` | Tính `cancellationFee` (20% nếu sau `SEARCHING_WORKER`), **chỉ lưu vào text** | **Không trừ customer / không cộng thợ** | `orders.controller.js:206-229`<br>`order-workflow.service.js:263-275` |
| `AWAITING_ACCEPTANCE` / `AWAITING_PAYMENT` | Admin Complete Payment (Broken) | Admin | `PATCH /orders/:id/complete-payment` | `@Roles('ADMIN')`, nhưng truyền `method = undefined` | Lỗi `PAYMENT_NOT_SETTLED` nếu chưa có `Payment(PAID)` | Không gọi `settleDirectPayment` | Không | `orders.controller.js:609-615`<br>`orders.service.js:629-631,902-904` |

---

## 3. Trả lời các câu hỏi trọng tâm về FSM

1. **Thợ hoàn thành sửa chữa chuyển sang trạng thái gì?** → `AWAITING_ACCEPTANCE` (`order-workflow.service.js:130-149`).
2. **Khách nghiệm thu có đồng nghĩa đã thanh toán không?** → **CÓ trong code hiện tại!** `acceptCompletion` ép `{ directPayment: 'CASH' }` nên bấm nghiệm thu = thanh toán tiền mặt = hoàn tất đơn (`orders.service.js:617-622`).
3. **Khi nào chuyển `AWAITING_PAYMENT`?** → **Không bao giờ** trong luồng API đang gắn vì không có controller endpoint nào gọi `transition(..., 'AWAITING_PAYMENT')`. Chỉ có thể xảy ra nếu một đơn bị sửa trực tiếp DB sang `AWAITING_PAYMENT` (hoặc test mock).
4. **Khi nào chuyển `COMPLETED` và có thể bỏ qua thanh toán không?** → Không thể bỏ qua thanh toán khi đi qua `OrderWorkflowService.transition(..., 'COMPLETED')` vì guard dòng `150-173` kiểm tra chặt `payment.status === 'PAID'`, `paidAt`, `ledger` (`PAYOUT` hoặc `COMMISSION`), khớp `amount` và `commission`. **Lỗ hổng tiềm ẩn:** Admin có route `PATCH /admin/orders/:id/status` (`admin.controller.js:208-211`) cần kiểm tra xem có đi qua `OrderWorkflowService` hay `prisma.order.update` trực tiếp (ở `admin.service.js:874` nó gọi `orderWorkflowService` hoặc cập nhật trực tiếp — sẽ nêu ở Báo cáo 11).
5. **Có thể thanh toán trước khi nghiệm thu không?** → Không, `['AWAITING_ACCEPTANCE', 'AWAITING_PAYMENT', 'COMPLETED']` mới được gọi `settleDirectPayment`.
6. **Phân biệt 7 mốc nghiệp vụ tài chính tại FixGo hiện tại:**
   - *Công việc hoàn thành (`IN_PROGRESS → AWAITING_ACCEPTANCE`)*: **Tách biệt**.
   - *Khách nghiệm thu* + *Thanh toán thành công* + *Ghi nhận doanh thu (`CommissionRecord`)* + *Thu hoa hồng (`COMMISSION`)* + *Đơn hoàn tất (`COMPLETED`)*: **Bị gộp thành 1 điểm nguyên tử** khi khách bấm `acceptCompletion`.
   - *Ghi nhận thu nhập thợ*: Thực tế thợ nhận tiền mặt trực tiếp ngoài app; trong DB được tổng hợp qua `Payment(PAID)` + `Order(COMPLETED)`.
   - *Tiền khả dụng để rút (`withdrawable`)*: **Không sinh ra từ đơn hàng**, chỉ đến từ tiền Thợ đã tự `DEPOSIT` trước trừ đi các lần bị cắt `COMMISSION` và ngưỡng `workerMinimumBalance`.
