# API CONTRACT MATRIX — FIXGO MANAGER ADMIN WEB

Mọi endpoint dưới đây được bảo vệ bởi `@UseGuards(JwtAuthGuard, RolesGuard)` + `@Roles('ADMIN')` ở Backend NestJS (`server/src/modules/`).

| Domain | Method & Endpoint | Controller | Consumer (Frontend Service / Page) | Request Params / Payload | Response Shape chính |
|---|---|---|---|---|---|
| Navigation Badges | `GET /api/admin/sidebar-badges` | `AdminSidebarController` | `client/src/hooks/useSidebarBadges.js` | None | `{ workers, worker-services, face-reviews, bank-accounts, payments, disputes, support, feedback }` |
| Dashboard | `GET /api/v1/dashboard/overview` (alias `/admin/dashboard/overview`) | `DashboardV1Controller` / `AdminController` | `dashboard.service.js` | `timeframe?: today\|week\|month` | `{ totalUsers, totalCustomers, totalWorkers, onlineWorkers, busyWorkers, todayOrders, activeOrders, awaitingPaymentOrders, completedOrders, cancelledOrders, totalGmv, totalCommission, totalRevenue, pendingQueues, growth }` |
| Dashboard | `GET /api/v1/dashboard/activities` | `DashboardV1Controller` | `dashboard.service.js` | `limit?: number` | `{ activities: [...] }` |
| Dashboard | `GET /api/v1/dashboard/service-distribution` | `DashboardV1Controller` | `dashboard.service.js` | `timeframe` | `{ distribution: [...], totalOrders }` |
| Commissions | `GET /api/admin/commissions/summary` | `AdminFinanceController` | `adminCommissions.service.js` | `timeRange, dateFrom, dateTo, categoryId, paymentMethod, search` | `{ totalGmv, expectedCommission, recordedCommission, collectedCommission, uncollectedOrOffset, totalWorkerEarnings, policy }` |
| Commissions | `GET /api/admin/commissions` | `AdminFinanceController` | `adminCommissions.service.js` | Filters + `page, limit` | `{ data: [...], pagination }` |
| Commissions | `GET /api/admin/commissions/analytics` | `AdminFinanceController` | `adminCommissions.service.js` | Filters | `{ timeline, byCategory, byWorker }` |
| Commissions | `GET /api/admin/commissions/export` | `AdminFinanceController` | `adminCommissions.service.js` | Filters | `{ fileName, content }` (CSV) |
| Finance | `GET /api/admin/finance/payments` | `AdminFinanceController` | `financeService.js` -> `OrderPaymentsTab` | `status, method, search, page, limit` | `{ data: [...], pagination }` |
| Finance | `GET /api/admin/finance/ledger` | `AdminFinanceController` | `financeService.js` -> `GlobalLedgerTab` | `type, workerId, search, page, limit` | `{ data: [...], pagination }` |
| Finance | `GET /api/admin/finance/reconciliation` | `AdminFinanceController` | `financeService.js` -> `ReconciliationTab` | None (Read-only) | `{ checkedAt, readOnly: true, summary, wallets: [...] }` |
| Wallet Requests | `GET /api/admin/wallet/overview` | `AdminWalletController` | `walletService.js` -> `PaymentsWalletPage` | `status, page` | `{ requests, accounts, walletPolicy, pagination }` |
| Wallet Requests | `PATCH /api/admin/wallet/requests/:id/review` | `AdminWalletController` | `walletService.js` | `{ status, note, bankTransferRef? }` | Updated request & ledger effect |
| Disputes | `GET /api/admin/disputes/summary` | `AdminDisputesController` | `adminDisputes.service.js` | None | `{ total, OPEN, IN_REVIEW, WAITING_RESPONSE, RESOLVED, CLOSED, OVERDUE, unlinkedOrders }` |
| Disputes | `GET /api/admin/disputes` | `AdminDisputesController` | `adminDisputes.service.js` | `stage, priority, disputeType, assignedAdminId, search, dateFrom, dateTo, page, limit` | `{ data, pagination, unlinkedOrders, assignees }` |
| Disputes | `GET /api/admin/disputes/:id` | `AdminDisputesController` | `adminDisputes.service.js` | `:id` | Full ticket + `orderDetail`, `messages`, `attachments`, `histories`, `internalNotes` |
| Disputes | `POST /api/admin/disputes/from-order/:orderId` | `AdminDisputesController` | `adminDisputes.service.js` | `:orderId` | Created/existing dispute ticket |
| Disputes | `PATCH /api/admin/disputes/:id/workflow` | `AdminDisputesController` | `adminDisputes.service.js` | `{ stage, disputeType, priority, assignedAdminId, internalNote, resolutionNote, expectedVersion }` | Updated dispute ticket |
| Disputes | `POST /api/admin/disputes/:id/messages` | `AdminDisputesController` | `adminDisputes.service.js` | `{ message }` | Updated dispute ticket |
| Feedback | `GET /api/admin/feedback` | `AdminFeedbackController` | `adminFeedback.service.js` | `status, category, search, dateFrom, dateTo, page, limit` | `{ data, stats: { NEW, READ, REPLIED, TOTAL, byCategory }, pagination }` |
| Feedback | `PATCH /api/admin/feedback/:id/read` & `POST /:id/reply` | `AdminFeedbackController` | `adminFeedback.service.js` | `{ reply }` | Updated feedback item |
| Analytics | `GET /api/admin/analytics/{overview,revenue,services-distribution,top-workers,export}` | `AdminController` | `analytics.service.js` | `{ timeRange, dateFrom, dateTo }` | Real period metrics, GMV vs Commission, growth (`null` when prior=0) |
| Directory | `GET /api/admin/directory/users/:id` | `AdminDirectoryController` | `UserDetailPage.jsx` | `:id` | User + orders + payments + tickets + feedbacks + workerProfile |
| Directory | `PATCH /api/admin/directory/users/:id/status` | `AdminDirectoryController` | `UserDetailPage.jsx` | `{ status: ACTIVE \| BLOCKED }` | Updated user (forces `isOnline=false` if blocked) |
| Directory | `GET /api/admin/directory/workers/:id` | `AdminDirectoryController` | `WorkerFinanceSummaryCard.jsx` | `:id` | Worker + metrics + `maskedBankAccounts` (`lastFour` only) |
| Orders | `GET /api/admin/orders` & `GET /api/admin/orders/:id` | `AdminController` | `adminOrders.service.js` | `status, categoryId, paymentMethod, dateFrom, dateTo, search, page, limit` | Paginated orders + full detail (`payment`, `commissionRecord`, `images`, `statusHistory`) |
| Orders | `PATCH /api/admin/orders/:id/status` & `cancel` | `AdminController` | `adminOrders.service.js` | `{ status, note }` / `{ reason }` | Delegated to `OrderWorkflowService.transition` (FSM validated) |
| Settings | `GET /api/admin/settings` & `PATCH /api/admin/settings` | `AdminController` | `adminSettings.service.js` | `SystemSetting` DTO | Updated `SystemSetting` |
| AI Monitor | `GET /api/admin/ai/overview` | `AdminAiMonitorController` | `AiSystemOverview.jsx` | None | `{ serviceHealth, catalogStats, models, evaluationReport, scopeTargets, analyses }` |
