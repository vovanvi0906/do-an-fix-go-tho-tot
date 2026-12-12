FixGo Worker App — UI/UX Index
Read DESIGN-SYSTEM.md first. Scope: worker-app. Proposed target; inspect actual implementation. Audience: technicians working outdoors, moving between jobs, often using one hand.
Layout and interaction
- High readability, low density, clear action hierarchy. 16dp gutters, 12dp radius, 56dp primary CTA/input, minimum 48dp touch targets, 16sp body and 14sp metadata. No tiny map controls or gesture-only actions.
- Preserve existing five-tab navigation unless approved (Home, jobs, earnings, notifications, profile per audit). Active job accessible from all tabs via compact banner. Current stage + next action always obvious. Sticky CTA above safe area; no overlapping map/keyboard.
- Online/offline and busy are distinct. Use text + icon, not color alone. No required interaction while driving; navigation and contact actions are explicit.
Screen inventory and target specification
Screen / group	Layout and content priority	Primary action / special states
Login/session	identity fields, restore loading	Đăng nhập; role guard
Registration/onboarding if present	documents, skills, approval state	Gửi hồ sơ; pending/rejected reason
Daily face check-in	explanation, camera, expiry, result	Xác minh khuôn mặt; retry/manual path if supported
Home offline	availability switch, requirements, summary	Bật nhận việc; pending/GPS denied
Home online	status, GPS health, actual earnings, active job	Tắt nhận việc or Xem công việc; server state
New offer	service, area, distance, schedule, issue image, gross/net estimate, deadline	Nhận đơn; decline secondary; expiry server-derived, no fabricated countdown
Assigned job	service, customer/contact authorized, address, scope, timeline	Bắt đầu di chuyển; restore by order ID
En route	map, address, navigation/contact, location state	Đã đến nơi; permission/offline handling
Arrived/assessment	issue description, BEFORE evidence, scope	Chụp ảnh trước sửa; not start automatically
BEFORE camera	capture, preview, retake, upload progress	Lưu ảnh; failed/local/uploaded distinct
Quote	line items, reason, total, approved scope	Gửi báo giá; pending/rejected/version conflict
Work ready	evidence and quote approval summary	Bắt đầu công việc only if backend permits
In progress	timer, task scope, progress, issue reporting	Hoàn thành công việc / pause only if supported; server timestamps
AFTER camera/report	evidence gallery, report, upload	Gửi nghiệm thu after valid prerequisites
Awaiting acceptance	report, images, customer decision state	Xem chi tiết; rework/support if supported
Awaiting payment	amount, payment method/status, expected net	Xem trạng thái; no available balance until confirmed
Completed/receipt	gross, commission, net, payment/ledger reference	Về trang chủ; no fabricated income
Jobs/history	active/past, filters, dates, status	Xem công việc; pagination/empty/error
Earnings/wallet	available vs pending, period summary, ledger	Xem giao dịch; withdrawal only if supported
Notifications	job/status/finance notifications, unread	Xem chi tiết; deep link authorization
Profile/settings	identity, skills, verification, documents, preferences	Lưu thay đổi; approval status truthful
Incident/cancel/dispute	reason, evidence, consequences	Gửi báo cáo / Xác nhận hủy if allowed


Shared worker components
AvailabilitySwitch, VerificationBanner, ActiveJobCard, OfferSheet, CountdownLabel, JobStageHeader, JobTimeline, StickyActionBar, CustomerContactCard, EvidenceCapture, UploadStatus, QuoteEditor, WorkTimer, EarningsSummary, LedgerRow. Conceptual names; reuse existing equivalents. Offer sheet uses server expiresAt if available; if unavailable do not claim server deadline. Timer displays actual elapsed time from persisted timestamps, never controls fixed-price billing by itself.
Critical UX gates
- Daily selfie validity from server; no verified label from local flags, gallery alone or detection-only. Do not add biometric bypass.
- Arrival, work start, finish, acceptance and payment are distinct. Render only permitted actions; BEFORE/AFTER are worker evidence, ISSUE is customer evidence.
- Keep local preview during upload retry, avoid duplicate media, do not lose work on back or app restart. No fake AI pass or image comparison score.
- Income: gross, commission, net, pending and available separate. Do not simulate wallet credit or withdrawal.
- Test one-hand reach, sunlight contrast, large font, offer expiry/background, GPS/camera denied, reconnect, app kill/restore, duplicate accept, quote rejection, missing evidence, payment pending. Report device tests not run.
Evidence baseline
Project docs: 01-codebase-audit.md, 03-business-flow.md, 06-ui-ux-spec.md, 07-implementation-plan.md, 10-arc01-report.md. Historical five tabs and lifecycle are baseline; inspect latest routes and contracts.