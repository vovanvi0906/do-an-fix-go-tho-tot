# EVIDENCE INDEX — FIXGO MANAGER ADMIN WEB COMPLETION

## 1. Backend Evidence (`server/src/modules/`)
- `server/src/modules/admin-operations/admin-operations.module.js`: Khai báo module gom 5 controller & 8 service domain-focused, import sạch vào `server/src/modules/admin/admin.module.js` mà không đụng `app.module.js`.
- `server/src/modules/admin-operations/admin-sidebar.{controller,service}.js`: `GET /api/admin/sidebar-badges` truy vấn badge thực tế cho 8 mục quản trị.
- `server/src/modules/admin-operations/admin-finance.controller.js`, `admin-commissions.service.js`, `admin-finance.service.js`, `admin-finance-reconcile.service.js`, `admin-{commissions,finance}.helpers.js`: Endpoint `/api/admin/commissions/*` và `/api/admin/finance/*` tách GMV khỏi hoa hồng và đối soát sổ cái chỉ đọc (`readOnly: true`).
- `server/src/modules/admin-operations/admin-disputes.{controller,service,helpers}.js`, `admin-disputes-workflow.service.js`: Endpoint `/api/admin/disputes/*` ánh xạ `SupportTicket(DISPUTE)` + `Order(DISPUTED)` kèm khóa lạc quan `expectedVersion` và bảo vệ không bypass ví/Order FSM.
- `server/src/modules/admin-operations/admin-ai-monitor.{controller,service,helpers}.js`: Endpoint `GET /api/admin/ai/overview` ping live AI Service, đọc JSON đánh giá V4 holdout, tổng hợp 70 target & bảng `ai_analyses`.
- `server/src/modules/admin-operations/admin-directory.{controller,service,helpers}.js`: Endpoint `GET /api/admin/directory/users/:id`, `PATCH /api/admin/directory/users/:id/status`, `GET /api/admin/directory/workers/:id` (che STK chỉ trả `lastFour`).
- `server/src/modules/admin-operations/admin-{dashboard,analytics}.{service,helpers}.js` & `server/src/modules/admin/admin.{controller,service}.js`: Sửa `customer.fullName -> name`, tách GMV vs `CommissionRecord`, khóa `deleteUser` có chứng từ tài chính, hỗ trợ lọc `paymentMethod` + `dateFrom/To`.
- `server/src/modules/feedback/{dto/list-feedback.dto.js,feedback.service.js}`: Hỗ trợ lọc `dateFrom/To` và thống kê `byCategory`.

## 2. Frontend Admin Web Evidence (`client/src/`)
- **Design System & Navigation**: `client/src/components/ui/{Badge,Button,Input,Dropdown,Modal,Pagination}.jsx`, `client/src/components/feedback/{EmptyState,ErrorState,Loading,ConfirmDialog,ToastBanner}.jsx`, `client/src/components/table/{DataTable,TableEmpty}.jsx`, `client/src/components/layout/{Breadcrumb,Sidebar}.jsx`, `client/src/layouts/AdminLayout.jsx`, `client/src/hooks/useSidebarBadges.js`, `client/src/routers/{menuConfig.js,routes.jsx}`.
- **Priority 1 Modules**:
  - `client/src/features/commissions/{services,hooks,components,pages}/*` (thay placeholder `/admin/commissions`).
  - `client/src/features/disputes/{constants,services,hooks,components,pages}/*` (thay placeholder `/admin/disputes`).
  - `client/src/features/feedback/{components/FeedbackCategoryChips.jsx,components/FeedbackDetailPanel.jsx,hooks/useAdminFeedback.js,pages/FeedbackManagementPage.jsx,pages/FeedbackManagementPage.test.jsx}`.
- **Priority 2 Modules**:
  - `client/src/features/payments/{financeService.js,PaymentsWalletPage.jsx,components/{FinanceOverviewTab,OrderPaymentsTab,GlobalLedgerTab,ReconciliationTab}.jsx}` (8 tabs + tùy chọn nhập `bankTransferRef`).
  - `client/src/features/dashboard/{components/{DashboardKpiGrid,PendingQueuesCard}.jsx,pages/DashboardPage.jsx}`.
  - `client/src/features/analytics/{services/analytics.service.js,hooks/useAnalytics.js,components/{AnalyticsKpis,RevenueChart}.jsx,pages/AnalyticsPage.jsx}` (xóa `+28.4%` / `+15.8%` giả).
- **Priority 3 & 4 Modules**:
  - `client/src/features/orders/{constants/orderFsm.js,services/adminOrders.service.js,hooks/useOrdersManagement.js,components/{OrdersFiltersBar,OrderFinanceEvidenceCard,OrderDetailModal}.jsx,pages/OrdersManagementPage.jsx}`.
  - `client/src/features/users/pages/{UsersPage.jsx,UserDetailPage.jsx}`.
  - `client/src/features/workers/{services/workersAdminService.js,components/{WorkerFinanceSummaryCard,WorkerDetailModal}.jsx}` (gỡ mock fallback `wkr_001`).
  - `client/src/features/services/pages/CategoryManagementPage.tsx` (thay `window.confirm` -> `ConfirmDialog`).
  - `client/src/features/settings/{services/adminSettings.service.js,components/SettingsTabsContent.jsx,pages/SystemSettingsPage.jsx}` (gỡ mock fallback, `ConfirmDialog`, enforcement badges).
  - `client/src/pages/ai01-review/{AiManagementPage.jsx,components/AiSystemOverview.jsx}`.

## 3. Runtime & Screenshot Artifacts (Scratch Dir)
- `/home/vanvi/.gemini/antigravity/brain/cba5ad08-4616-4150-afa1-85df99926382/scratch/verify-admin-ui.mjs`
- `/home/vanvi/.gemini/antigravity/brain/cba5ad08-4616-4150-afa1-85df99926382/scratch/qa/{_admin_dashboard,_admin_commissions,_admin_disputes,_admin_payments_recon,_admin_light_or_dark_toggle,_admin_ai01}.png`
