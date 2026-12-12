# HANDOVER — FIXGO MANAGER ADMIN WEB

## 1. Tình trạng bàn giao
- Nhánh Git hiện tại: `feat/object-detection-pipeline` (giữ nguyên toàn bộ thay đổi chưa commit của FaceID / Worker Notifications từ Agent khác; **không** thực hiện `commit/push/merge`).
- Toàn bộ 18 module Admin Web đã kết nối Backend + PostgreSQL + AI Service thật, vượt qua kiểm thử unit/build và kiểm thử trình duyệt Chromium trực tiếp trên `http://localhost:5173`.
- Chưa chạy bất kỳ DB migration hay thao tác thay đổi số dư ví/dữ liệu trên `ondemand_db`.

## 2. Điểm cần lưu ý cho phiên tiếp theo (nếu triển khai Production / Payment thật)
1. **Database Migration (chờ người dùng phê duyệt trước khi chạy)**:
   - File đề xuất: `docs/admin-web-completion/proposed-admin-audit-dispute.sql` (tạo bảng `admin_audit_logs` và cột chuyên biệt cho `Dispute`).
   - Dữ liệu seed `worker_wallets` (`+500.000đ` mở ví cho 6 thợ chưa có bút toán `DEPOSIT/OPENING_BALANCE`): nên chạy script đối soát chuẩn hóa một lần trên DB mới/production hoặc giải trình rõ trong đồ án.
2. **Payment Policy Enforcement**:
   - `SystemSettingsPage` ghi `defaultCommissionRate` vào `SystemSetting`, trong khi `OrdersService` hiện giữ mức `15%` snapshot tại lúc tạo đơn; nếu cần cấu hình động 100%, cập nhật `OrdersService` đọc `SystemSetting.defaultCommissionRate` với transaction lock.
3. **Legacy File**:
   - File `client/src/features/services/pages/ServicesManagementPage.jsx` không còn được import trong `routes.jsx` (route `/admin/services` dùng `ServiceManagementPage.tsx`); được giữ lại an toàn, có thể xóa sau khi rà soát repo.
