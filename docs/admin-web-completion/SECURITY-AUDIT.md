# SECURITY AUDIT — FIXGO MANAGER ADMIN WEB

## 1. Authentication & Role-Based Access Control (RBAC)
- Mọi controller quản trị (`AdminController`, `AdminFinanceController`, `AdminDisputesController`, `AdminSidebarController`, `AdminAiMonitorController`, `AdminDirectoryController`, `AdminFeedbackController`, `AdminSupportTicketsController`, `AdminWalletController`, `AdminBankAccountsController`, `AdminWorkerServicesController`, `AdminBiometricReviewsController`) đều gắn `@UseGuards(JwtAuthGuard, RolesGuard)` và `@Roles('ADMIN')`.
- Frontend `ProtectedRoute` (`client/src/app/router/ProtectedRoute.jsx`) kiểm tra xác thực và vai trò trước khi render `/admin/*`; quyền truy cập thực tế được cưỡng chế tại Backend.

## 2. Financial Integrity & Anti-Bypass Controls
1. **Bảo vệ xóa cứng người dùng (`AdminService.deleteUser`)**:
   - Đã khóa xóa cứng bất kỳ tài khoản nào có đơn hàng (`order.count > 0`), khiếu nại/hỗ trợ (`supportTicket.count > 0`), giao dịch ví (`walletTransaction.count > 0`), lệnh nạp/rút (`workerWalletRequest.count > 0`), hoặc tài khoản ngân hàng (`workerBankAccount.count > 0`). Admin được hướng dẫn dùng khóa tài khoản (`status = BLOCKED`) qua `PATCH /api/admin/directory/users/:id/status`.
2. **Bảo vệ lịch sử đơn hàng & Order FSM**:
   - `AdminService.deleteOrder` từ chối xóa (`ORDER_DELETE_DISABLED`).
   - `OrderDetailModal` chỉ hiển thị trạng thái chuyển tiếp hợp lệ theo `VALID_ORDER_TRANSITIONS` (`server/src/modules/orders/constants/order-status.js`), ngăn Admin UI nhảy cóc sang `COMPLETED` hoặc `PAID`.
   - `AdminService.updateOrderStatus` và `cancelOrder` đều đi qua `OrderWorkflowService.transition` (khóa `FOR UPDATE` theo đúng thứ tự worker -> order).
3. **Chế độ đối soát chỉ đọc (Read-Only Reconciliation)**:
   - `AdminFinanceReconcileService.reconciliation()` so sánh `WorkerWallet.balance` và tổng `WalletTransaction.amount` để cảnh báo chênh lệch (`+500.000đ/ví` do dữ liệu seed) mà không tự ý sửa số dư.
4. **Cấm thao tác tài chính tự động từ Disputes**:
   - `AdminDisputesWorkflowService` không có API hoàn tiền, phạt thợ hay chỉnh ví; giải quyết khiếu nại và điều chỉnh ví (nếu có) tách biệt rõ ràng.
5. **Concurrence & Validation**:
   - Workflow tranh chấp kiểm tra `expectedVersion` (ném `ConflictException` nếu xung đột cập nhật đồng thời) và bắt buộc `resolutionNote` trước khi `RESOLVED`/`CLOSED`.
   - Mọi thao tác nhạy cảm trên UI (chuyển trạng thái tranh chấp, khóa/mở khóa tài khoản, xóa đối tượng catalog, lưu `SystemSettings`) đều qua `ConfirmDialog`.

## 3. Sensitive Data & Privacy
- **Password hashes / Tokens**: Các query directory và order chỉ select trường công khai (`id, name, phone, email, role, status`), không trả `passwordHash` hoặc token.
- **Bank accounts**: `AdminDirectoryService.workerDetail` chỉ trả 4 số cuối (`lastFour`), giữ nguyên chính sách mask/reveal có ghi log ở `AdminWalletController` / `BankAccountsPage`.
- **Biometric / FaceID**: Không chỉnh sửa `FaceCoreService`, không lộ raw biometric embedding trên UI mới.
- **Secrets**: `SystemSettingsPage` không đọc hoặc hiển thị API keys, gateway secrets hay encryption keys.
- **XSS / Injection**: Toàn bộ UI render qua React JSX (tự escape HTML); mọi truy vấn Backend dùng Prisma ORM parameter binding (trừ `$queryRaw` đã parameterized bằng tagged template literal trong `OrderWorkflowService`).
