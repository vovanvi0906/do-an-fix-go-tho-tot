# PHASE 00 — HIỆN TRẠNG ADMIN WEB TRƯỚC KHI TRIỂN KHAI

> Khảo sát trực tiếp tại `/home/vanvi/Work/do-an-fix-go-tho-tot` (nhánh `feat/object-detection-pipeline`, kèm FaceID Review changes đang hoạt động của Agent khác — không ghi đè).

## Tóm tắt phân loại 18 Module Admin (trước triển khai)

| # | Module | Route | Phân loại AS-IS | Vấn đề chính phát hiện |
|---|---|---|---|---|
| 0 | **Design System & Sidebar** | Layout / `client/src/components/` | `PARTIAL` / `PLACEHOLDER` | 12 component UI cơ sở (`Button`, `Modal`, `Badge`, `DataTable`, `EmptyState`, `ErrorState`, `Breadcrumb`, `Header`) chỉ là stub 3–7 dòng; `menuConfig` xếp phẳng lộn xộn; thiếu thu gọn sidebar & badge chờ duyệt thực. |
| 1 | **Tổng quan hệ thống** | `/admin/dashboard` | `PARTIAL` / `BROKEN` | `admin.service.js:2175,2415` query `customer: { select: { fullName: true } }` trên `User` (cột thật là `name`); cộng `totalPrice` làm doanh thu; hardcode chuỗi tăng trưởng; thiếu GMV vs hoa hồng & hàng đợi Admin. |
| 2 | **Quản lý người dùng** | `/admin/users` | `PARTIAL` / `BROKEN` | `UserDetailPage` là stub 3 dòng; thiếu chi tiết lịch sử đơn/thanh toán/hỗ trợ; `AdminService.deleteUser` lọc sai `CustomerProfile.id` & cố xóa chứng từ `Payment`/`WalletTransaction` hoặc làm gãy FK `RESTRICT`. |
| 3 | **Đối tác thợ** | `/admin/workers` | `PARTIAL` + `MOCK_FALLBACK` | `workersAdminService.js:27-218` trả về danh sách mock `Nguyễn Văn Hùng wkr_001` khi API lỗi; `WorkerDetailModal` thiếu thu nhập, hoa hồng, ví ký quỹ, tỷ lệ hủy, tài khoản ngân hàng che. |
| 4 | **Duyệt dịch vụ thợ** | `/admin/worker-services` | `COMPLETED` | Có API backend phân quyền, version lock, bulk approve, panel chi tiết, `5` Vitest PASS. |
| 5 | **Duyệt xác thực FaceID** | `/admin/face-reviews` | `COMPLETED` | Đang hoàn thiện bởi Agent khác (đã kiểm `FaceReviewsPage` & tests PASS — giữ nguyên, không chạm core). |
| 6 | **Ngân hàng của thợ** | `/admin/bank-accounts` | `COMPLETED` | Giải mã có audit, OTP/evidence, checklist xác minh, `4` Vitest PASS. |
| 7 | **Quản lý danh mục** | `/admin/categories` | `PARTIAL` | 3 cột Danh mục → Đối tượng → Dịch vụ hoạt động tốt (`6` categories / `70` targets / `693` services), nhưng còn dùng `window.confirm` tại `CategoryManagementPage.tsx:143`. |
| 8 | **Quản lý dịch vụ** | `/admin/services` | `COMPLETED` | CRUD, lọc category/target/status, phân trang 693 dịch vụ thật, bảo vệ đơn tham chiếu. *(Còn file legacy `ServicesManagementPage.jsx` thừa.)* |
| 9 | **Triệu chứng & dịch vụ** | `/admin/symptoms` | `COMPLETED` | Kết nối backend & test PASS (`0` bản ghi trong DB); cần gắn nhãn rõ đây là dữ liệu mô tả nghiệp vụ chứ không phải AI chẩn đoán lỗi cũ. |
| 10 | **Quản lý đơn hàng** | `/admin/orders` | `PARTIAL` | Thiếu lọc `paymentMethod`, `dateFrom/To`; table & `OrderDetailModal` chỉ hiện `totalPrice` và `pickupAddress` cũ thay vì `estimatedPrice`, `finalPrice`, phí phát sinh, ảnh `BEFORE`/`AFTER`, `Payment` & `CommissionRecord`. |
| 11 | **Thanh toán & ví tiền** | `/admin/payments` | `PARTIAL` | Mới có 2 tab (`Đối soát nạp / rút`, `Ví & điều chỉnh`); chưa có tab Tổng quan tài chính, Giao dịch đơn hàng, Yêu cầu nạp/rút tách biệt, Sổ giao dịch Ledger đầy đủ và Đối soát chênh lệch ví; thiếu `bankTransferRef` khi duyệt. |
| 12 | **Hoa hồng & chiết khấu** | `/admin/commissions` | **`PLACEHOLDER`** | `routes.jsx:76` chỉ render `<div className="p-4">Chức năng Hoa hồng & Chiết khấu đang hoàn thiện.</div>`. |
| 13 | **Khiếu nại & tranh chấp** | `/admin/disputes` | **`PLACEHOLDER`** | `routes.jsx:77` chỉ render `<div className="p-4">Chức năng Khiếu nại & Tranh chấp đang hoàn thiện.</div>`. |
| 14 | **Quản lý hỗ trợ** | `/admin/support` | `COMPLETED` | Ticket FSM, chat, gán admin, lạc quan version `409`, `4` Vitest PASS. |
| 15 | **Quản lý góp ý** | `/admin/feedback` | `PARTIAL` | Có table/detail/reply nhưng `FeedbackManagementPage.jsx` thiếu `Pagination` nối `pagination.totalPages`, thiếu lọc thời gian. |
| 16 | **Báo cáo & thống kê** | `/admin/reports` | `PARTIAL` / `MOCKED_KPI` | `AdminService` analytics dùng `Order.totalPrice` (nhầm GMV là doanh thu thuần), hardcode `revenueGrowth: 15.8`, `ordersGrowth: 10.0`, `RevenueChart.jsx:60` hardcode `+28.4%` / `+15.8%`; `analytics.service.js` nuốt lỗi trả `0`. |
| 17 | **Cài đặt hệ thống** | `/admin/settings` | `PARTIAL` + `MOCK_FALLBACK` | `adminSettingsService.js:12-26` trả mock settings khi lỗi; thiếu cảnh báo mức thực thi Backend (`defaultCommissionRate` & một số cờ chưa được service khác đọc), thiếu confirmation dialog, chưa hiện ngày cập nhật cuối. |
| 18 | **Quản lý AI** | `/admin/ai01` | `PARTIAL` | Tab Nhận diện chỉ hiện CLIP + YOLOv8n-cls & form test upload; chưa hiện Model Registry (V1/V2/Hybrid `RESEARCH_ONLY` / `ACCEPTANCE_FAILED` từ V4 artifact), lịch sử `ai_analyses`, thông số latency / evaluation provenance. |
