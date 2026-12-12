FixGo Admin Web — UI/UX Index
Read DESIGN-SYSTEM.md first. Scope: client (Admin Web per historical audit). Proposed inventory, not verified current sidebar. Audience: operations staff, catalog managers, finance and administrators; respect actual RBAC.
Layout and interaction
- Desktop-first enterprise operations, clean white/slate surfaces, blue primary action, compact but readable. Sidebar proposed 240px expanded / 72px collapsed, topbar 64px, content gutter 24px (16px narrow). Card radius 12px, control radius 8px, default button/input 40px, body 14px. Responsive sidebar drawer on narrow screens; horizontal scroll only within wide tables.
- Page header: breadcrumb where useful, title, concise description, primary action. Filters below header, then data. Preserve existing navigation grouping/routes until inventory and approval. No decorative dashboards or excessive KPI cards.
- Tables: 44–52px rows, left-align text, right-align numeric values, stable column headers, sort indicator, pagination, filter reset, loading/empty/error. Use server-side query when supported. Keep selected filters/page on detail return. Row action menu for secondary actions, accessible labels, no icon-only destructive ambiguity.
- Detail drawer for quick inspection; full page for complex workflows; modal for short focused confirmation/forms. Web keyboard focus trap, Escape where safe, restore focus on close. Forms label + helper + error, unsaved changes warning.
Screen inventory and target specification
Module / screen	Layout and content priority	Actions / constraints
Login/session	centered form, clear errors	Đăng nhập; actual role authorization
Dashboard	date filter, real KPI, trend, operational queue	drill down to filtered lists; label units/time range
Orders list	order ID, customer, worker, service, status, amount, time	search/filter/detail; no arbitrary state edit
Order detail	header/status, timeline, participants, evidence, quote, payment, audit	allowed actions only, reason for intervention
Live operations/map if present	active orders/workers, freshness, filters	inspect permitted location; no fake GPS
Customers	identity/contact, status, history	view/edit/status only if authorized; protect PII
Workers	profile, skills, approval, availability, verification	view/review; distinguish online vs busy vs approved
Worker approval	documents, checklist, review history	Duyệt / Từ chối with reason; no fake verification
Catalog categories	name, icon/image, active state, target count	create/edit/archive where supported
Catalog targets	category, target image/name, active state, service count	search/filter/edit; preserve hierarchy
Catalog services	target/category, scope, price/unit, active state	create/edit; validate price; preserve historical order data
Catalog detail/editor	breadcrumb Category → Target → Service, form, related records	save with validation; no destructive cascade
Payments	order/ref, method, amount, state, timestamp	detail/reconcile if supported; never manually fake paid
Revenue/commission	gross, commission, net, date filters, breakdown	export if implemented; consistent totals and units
Worker wallets/ledger	worker, available/pending, transaction refs	inspect/reconcile; no arbitrary balance mutation
Withdrawal requests if present	request, amount, status, audit	approved workflow only; prevent duplicate processing
Reviews/feedback	rating, order, content, moderation state	inspect/moderate if authorized; no fabricated rating
Complaints/disputes	priority, order, reason, evidence, owner, state	resolve with reason only via actual workflow
Promotions/vouchers if present	code, eligibility, dates, usage, status	create/edit/deactivate with validation
Notifications/support if present	recipient, channel, delivery/ticket state	actual send/response only; preview before bulk action
Settings/roles/audit if present	configuration, permissions, actor/time/history	explicit authorization, confirmation, audit trail


Shared admin components
AdminShell, SidebarNav, PageHeader, FilterBar, DataTable, Pagination, StatusBadge, KpiCard, ChartPanel, DetailDrawer, FormDialog, ConfirmDialog, AuditTimeline, EvidenceGallery, MoneyBreakdown, EmptyState, ErrorState. Conceptual names; reuse actual components. Charts must have labeled axes, units, accessible text/table alternative, real data, no misleading truncated scales. Do not use chart color as sole encoding.
Critical UX gates
- Catalog hierarchy is Category → Target → Service. Avoid hardcoded catalog counts. Use actual DB/API values; inactive and empty distinct. Do not delete records tied to historical orders without approved policy.
- Admin actions obey shared FSM and backend RBAC; no arbitrary status dropdown that bypasses policy. Hide or disable unavailable actions with explanation; server remains authority.
- Financial tables distinguish payment state, gross, commission, payout, pending and available. Never show fake paid/settled or mock fallback on API failure. Exports only real data, scoped to permissions, with date/filter context.
- Destructive actions show affected record and consequence, require reason where policy requires, and preserve audit. Bulk actions require explicit selection and confirmation; no new bulk endpoint solely for UI.
- Test desktop 1280/1440/1920 and narrow layout, keyboard navigation, 200% zoom, long Vietnamese labels, table pagination/filter, empty/error, unauthorized role, mutation conflict, payment pending and actual order detail. Verify no hidden overflow or unreadable columns.
Evidence baseline and limitation
Historical audit references client/src/features/orders and admin order detail/status, catalog and worker management. Full current Admin Web screen inventory and screenshots were not available when writing this index. Agent MUST enumerate actual sidebar/routes/components and mark each proposed module present/partial/absent before implementation; absent modules are backlog, not authorization to build backend features. See 01-codebase-audit.md and 10-arc01-report.md for order contract baseline.