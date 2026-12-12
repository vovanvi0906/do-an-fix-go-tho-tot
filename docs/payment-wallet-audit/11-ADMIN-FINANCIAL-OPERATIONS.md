# 11. ADMIN FINANCIAL OPERATIONS AUDIT (PHASE 10)

Tài liệu khảo sát khả năng kiểm soát và vận hành tài chính của quản trị viên trên Admin Web (`client/`) và Backend (`AdminController`, `DashboardV1Controller`, `WorkerWalletController`, `BankAccountsController`).

---

## 1. Bảng đối chiếu năng lực vận hành Admin Web

| Chức năng kiểm soát | Giao diện Admin Web | API Backend & Guard | Tác động DB / Tài chính | Trạng thái |
|---|---|---|---|---|
| **Xem & Duyệt nạp/rút ví thợ** | `PaymentsWalletPage.jsx:1-1208` (`/admin/payments`) | `GET /admin/wallet`, `POST /admin/wallet/requests/:id/review` (`@Roles('ADMIN')`) | `DEPOSIT + APPROVED` → cộng `WorkerWallet` (`DEPOSIT`); `WITHDRAW + REJECTED` → hoàn ví (`WITHDRAW_REFUND`); `WITHDRAW + APPROVED` → **chỉ đổi status DB, không chuyển tiền thật**. **Lỗ hổng:** UI không có ô gửi `bankTransferRef`. | `IMPLEMENTED` *(thiếu đối soát bank ref & payout thật)* |
| **Điều chỉnh số dư ví (`BONUS` / `FEE`)** | `PaymentsWalletPage.jsx` + `WalletDialog.jsx:1-88` | `POST /admin/wallet/adjustments` (`@Roles('ADMIN')`) | Ghi `wallet_transactions` với `idempotencyKey`, `actorId`, chặn `FEE` khi có đơn active | `IMPLEMENTED` |
| **Cấu hình ngưỡng số dư tối thiểu ví** | `PaymentsWalletPage.jsx` | `PATCH /admin/wallet/policy` (`@Roles('ADMIN')`) | Khóa advisory lock, cập nhật `systemSetting.workerMinimumBalance`, ép `isOnline = false` cho thợ dưới ngưỡng | `IMPLEMENTED` |
| **Quản lý TK ngân hàng nhận tiền nền tảng** | `PaymentsWalletPage.jsx` | `POST /admin/wallet/accounts`, `PATCH /admin/wallet/accounts/:id` | CRUD `PlatformBankAccount` (hỗ trợ lọc ngân hàng từ `GET /banks`) | `IMPLEMENTED` |
| **Xem & Duyệt TK ngân hàng thợ** | `BankAccountsPage.jsx:1-300` (`/admin/banking`) | `GET /admin/banking/reviews`, `POST /admin/banking/versions/:id/reveal`, `review` (`@Roles('ADMIN')`) | Giải mã STK cho admin khi cần kiểm tra, chuyển trạng thái `VERIFIED` / `REJECTED` kèm audit log | `IMPLEMENTED` |
| **Xem danh sách & chi tiết đơn hàng** | `OrdersManagementPage.jsx`, `OrderDetailModal.jsx:25-142` | `GET /admin/orders`, `GET /admin/orders/:id` | Modal chỉ hiện `order.totalPrice` (`OrderDetailModal.jsx:142`) và dùng `order.pickupAddress` (cũ) thay vì hiển thị `finalPrice`, `Payment` & `CommissionRecord` đầy đủ | `PARTIALLY_IMPLEMENTED` |
| **Cập nhật trạng thái / Hủy đơn từ Admin** | `OrderDetailModal.jsx` | `PATCH /admin/orders/:id/status`, `PATCH /admin/orders/:id/cancel` | Đi qua `OrderWorkflowService.transition()` (`admin.service.js:888-895`) nên giữ nguyên guard FSM. Riêng `PATCH /orders/:id/complete-payment` bị lỗi vì thiếu `method`. | `PARTIALLY_IMPLEMENTED` |
| **Thống kê Doanh thu & Dashboard** | `AnalyticsPage.jsx`, `DashboardPage.jsx`, `RevenueChart.jsx` | `GET /admin/analytics/*`, `GET /admin/dashboard/overview`, `GET /v1/dashboard/*` | **SAI NGHIÊM TRỌNG:** Tổng hợp từ `Order.totalPrice` (nhầm GMV thành doanh thu & bỏ qua `finalPrice`), **hardcode** tăng trưởng `+15.8%`, `+10.0%`, `+28.4%` (`admin.service.js:1761-1763`, `RevenueChart.jsx:60`). Ngoài ra `getDashboardOverview` & `getDashboardActivitiesV1` (`admin.service.js:2175,2415`) select `customer: { select: { fullName: true } }` trên model `User` vốn chỉ có cột `name` (**nguy cơ lỗi runtime Prisma P2025/validation** - `NEEDS_RUNTIME_VERIFICATION`). | `PARTIALLY_IMPLEMENTED` / `CONFIRMED_BUG` |
| **Quản lý Hoa hồng (`/admin/commissions`)** | `routes.jsx:76` | **KHÔNG CÓ** | Chỉ là `<div>` giữ chỗ. Chỉnh `defaultCommissionRate` ở `SystemSettingsPage.jsx:397` lưu vào DB nhưng backend tạo đơn **không đọc**. | `UI_ONLY` / `MISSING` |
| **Quản lý Tranh chấp (`/admin/disputes`) & Hoàn tiền** | `routes.jsx:77` | **KHÔNG CÓ** | Chỉ là `<div>` giữ chỗ. `SupportManagementPage.jsx` chỉ quản lý ticket chat/status (`AdminSupportWorkflowService`), **không** xử lý dòng tiền đơn `DISPUTED` hay hoàn tiền. | `UI_ONLY` / `MISSING` |
| **Xem đơn chưa thanh toán / thất bại / công nợ / đối soát gateway / tìm theo transaction ID** | Không có màn hình riêng | Không có filter/endpoint | Admin không thể lọc đơn chưa thanh toán, thanh toán lỗi, webhook log, hay đối chiếu chênh lệch ví vs ledger (`wallet_balance != sum(tx)`). | `MISSING` |

---

## 2. Đánh giá phân quyền & An toàn thao tác Admin

- **Tích cực:** Tất cả endpoint `/admin/wallet/*`, `/admin/banking/*`, `/admin/*`, `/v1/dashboard/*` đều gắn `@UseGuards(JwtAuthGuard, RolesGuard)` và `@Roles('ADMIN')` (`worker-wallet.controller.js:96-98`, `bank-accounts.controller.js:160-162`, `admin.controller.js:34-35`, `dashboard-v1.controller.js:28-29`). `deleteOrder` bị vô hiệu hóa (`admin.service.js:897-899`).
- **Nguy hiểm (`CONFIRMED_BUG`):** Hàm **`AdminService.deleteUser` (`admin.service.js:340-468`)** chứa nhiều lỗi:
  1. Tìm đơn của khách bằng `customerId: custId` (`CustomerProfile.id` thay vì `User.id`), sau đó thực hiện `walletTransaction.deleteMany`, `commissionRecord.deleteMany`, `payment.deleteMany`, `order.deleteMany` (**xóa mất chứng từ tài chính** nếu điều kiện khớp!).
  2. Gắn `workerId: null` trên `Order` của thợ bị xóa và cố xóa bảng cũ `tx.wallet` + `tx.walletTransaction.deleteMany({ where: { walletId: wallet.id } })` (nhầm ID `Wallet` với `WorkerWallet`), bỏ qua `WorkerWallet`, `WorkerWalletRequest` và `WorkerBankAccount` đang khóa `RESTRICT`.
