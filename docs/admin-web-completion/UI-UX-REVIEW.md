# UI/UX & DESIGN SYSTEM REVIEW — FIXGO MANAGER

## 1. Hệ thống Component chuẩn hóa (`client/src/components/`)
- Đã hoàn thiện các UI primitives & feedback components (`Badge`, `Button`, `Input`, `Dropdown`, `Modal`, `Pagination`, `DataTable`, `TableEmpty`, `EmptyState`, `ErrorState`, `Loading`, `ConfirmDialog`, `ToastBanner`, `Breadcrumb`) hỗ trợ đồng bộ Light Mode & Dark Mode (màu xanh dương chủ đạo FixGo).
- Không còn sử dụng `window.confirm` trong các luồng quản lý vận hành/catalog (ngoại trừ các cảnh báo dirty-form trong `ai01-review` đang được test unit kiểm soát).

## 2. Cấu trúc Sidebar 6 nhóm & Điều hướng (`menuConfig.js`, `Sidebar.jsx`, `AdminLayout.jsx`)
- Tổ chức lại Sidebar thành 6 nhóm chuẩn:
  1. **TỔNG QUAN**: Tổng quan hệ thống (`/admin/dashboard`)
  2. **NGƯỜI DÙNG VÀ ĐỐI TÁC**: Người dùng, Đối tác thợ, Duyệt dịch vụ thợ, Duyệt FaceID, Ngân hàng của thợ
  3. **DỊCH VỤ**: Quản lý danh mục, Quản lý dịch vụ, Triệu chứng & dịch vụ
  4. **VẬN HÀNH**: Quản lý đơn hàng, Khiếu nại & tranh chấp, Quản lý hỗ trợ, Quản lý góp ý
  5. **TÀI CHÍNH**: Thanh toán & ví tiền, Hoa hồng & chiết khấu, Báo cáo & thống kê
  6. **HỆ THỐNG**: Cài đặt hệ thống, Quản lý AI
- Tính năng đã triển khai:
  - Thu gọn / mở rộng nhóm menu và thu gọn Sidebar desktop (`localStorage` key: `fixgo_admin_sidebar_collapsed`, `fixgo_admin_sidebar_groups`).
  - Breadcrumb tự động trên header theo route hiện tại (`Breadcrumb.jsx`).
  - Badge đếm số lượng công việc chờ xử lý thời gian thực từ `GET /api/admin/sidebar-badges` (`useSidebarBadges.js`), đồng bộ qua Socket.IO.

## 3. Quy tắc kích thước file (`sizefile.md`)
- Toàn bộ các module mới và được refactor (`commissions/`, `disputes/`, `dashboard/`, `analytics/`, `orders/`, `settings/`, `admin-operations/`, `UserDetailPage.jsx`, `WorkerFinanceSummaryCard.jsx`, `AiSystemOverview.jsx`) đều chia tách rõ Service / Hook / Constants / UI Component / Page và tuân thủ giới hạn dòng của dự án.
- Các file kế thừa dung lượng lớn trước đó (`PaymentsWalletPage.jsx`, `UsersPage.jsx`, `WorkerDetailModal.jsx`, `CategoryManagementPage.tsx`, `RevenueChart.jsx`, `AdminController`, `AdminService`) đã được tách phần logic mới sang module riêng và gắn comment `sizefile-exception` giải trình rõ ràng theo Mục 7 của `sizefile.md`.
