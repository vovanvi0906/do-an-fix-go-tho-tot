FixGo Customer App — UI/UX Index
Read DESIGN-SYSTEM.md first. Scope: customer-app. Proposed target, not a statement of current implementation. Existing routes and business contracts must be inspected before edits. Audience: household customers, including people unfamiliar with technical repair terms.
Layout and interaction
- Friendly, calm, service-first. Canvas white/slate, brand blue CTA; real service imagery only. 16dp page gutters, 16dp card radius, 12dp controls, 52dp primary buttons, 48dp touch targets. Section gap 24dp, item gap 12dp. Body 16sp.
- Keep existing bottom navigation and route names unless approved; active tab icon + label, no excessive floating decorations. Screen header: back, title, optional contextual action. Forms use sticky bottom CTA with safe area, scroll and keyboard avoidance.
- One primary action per step. Progressive disclosure for price and technical details; show plain-language service names. Preserve search, booking draft and scroll on back. Do not require GPS to browse.
Screen inventory and target specification
Screen / group	Layout and content priority	Primary action / special states
Splash/session	logo, restrained loading	restore role/session; error retry, no blank indefinite screen
Login	title, identifier, password, recovery, supported social options	Đăng nhập; inline errors, keep identifier
Registration/OTP	stepper, contact fields, OTP, resend timer	Tiếp tục / Xác minh; server proof only
Forgot password	identifier → OTP → new password	Gửi mã / Đổi mật khẩu; expiry recovery
Home	location, search, active order, categories, AI shortcut, real promotions if supported	Chọn dịch vụ; independent section loading/retry
Search/catalog	search, category → target → service; thumbnails, concise descriptions	Chọn dịch vụ; no results vs unavailable
Service detail/price	scope, unit, estimate, inclusions/exclusions	Đặt dịch vụ; no fake fixed price
AI photo capture	camera/gallery if supported, preview, privacy explanation	Phân tích ảnh; permission/error/retry
AI result	recognized object, candidate services from DB, uncertainty	Chọn dịch vụ; manual search fallback, no unsupported damage claim
Booking	selected service, address, time, issue note/photos, estimate	Tiếp tục; preserve draft, validate fields
Address/map	address search, map pin, contact details	Xác nhận địa chỉ; denied GPS manual alternative if supported
Booking review	service, schedule, address, price breakdown, terms	Xác nhận đặt dịch vụ; prevent duplicate requests
Searching worker	status, real elapsed/deadline if available, order summary	Hủy / đổi lịch only if allowed; no fake radar progress
Matched/tracking	worker identity, status timeline, map, contact where authorized	contextual action; stale GPS indicator, no fake ETA
Arrived/work	timeline, evidence, approved scope, updates	Xem tiến trình; distinguish arrival from work start
Quote approval	old/new total, line items, reason, version	Đồng ý báo giá; secondary Từ chối; pending/conflict refetch
Acceptance	actual BEFORE/AFTER, report, AI limitations if present	Xác nhận nghiệm thu; report issue/rework only if supported
Payment	final amount, supported methods, pending/failed/paid state	Thanh toán; verified server result only, retry safely
Receipt/review	receipt, service, amount, worker, optional rating	Đánh giá / Về trang chủ; no preselected rating
History/detail	active/past filters, status, date, amount, pagination	Xem chi tiết; restore active order from server
Notifications	grouped by date, unread indicator, relevant deep link	Xem chi tiết; empty and invalid link handling
Wallet/vouchers	balance/transactions or actual eligible offers	supported action only; no simulated transfer or redemption
Profile/settings	identity, address book, security, preferences	Lưu thay đổi; server confirmation, logout confirmation
Support/dispute	order reference, issue, evidence, resolution status	Gửi yêu cầu if API supports; no fake ticket


Shared customer components
ServiceCategoryCard, TargetCard, ServiceListItem, SearchField, BookingStepper, AddressCard, PriceSummary, ActiveOrderCard, WorkerIdentityCard, OrderTimeline, QuoteReview, EvidenceGallery, PaymentStatus, ReceiptCard. Names are conceptual: reuse actual equivalents. Category images must use consistent aspect ratio and fit; never invent a catalog entry. Active order card remains discoverable across Home/History.
Critical UX gates
- AI assists object identification and service selection; no unsupported diagnostic certainty. Customer can always choose manually. Do not silently enable experimental detector.
- Estimated price and approved total are distinct. Show fees and discounts only from valid data. No automatic acceptance or payment success.
- Cancellation shows server policy/fee before confirmation where available; dispute has real state and next action. Missing backend capability is a blocker, not a success screen.
- Test full booking journey, permission denial, no results, upload failure, quote conflict, payment pending, account switch, cold start/deep link, long Vietnamese text and small screen. Verify every screen in inventory against actual routes and record absent/partial/implemented separately.
Evidence baseline
Project docs: 01-current-user-flow.md, 02-target-user-flow.md, 03-ux-ui-review.md, 04-customer-worker-state-machine.md, 06-gap-analysis.md, 10-arc01-report.md. Historical audits may be stale; current code and approved contract decide behavior.