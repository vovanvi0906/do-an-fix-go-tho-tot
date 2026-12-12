FixGo Design System — Modern Service & Operations
Version 1.0 — proposed baseline. Applies to customer-app, worker-app and client (Admin Web). Normative UI rules; not evidence of implemented features. MUST = mandatory, SHOULD = recommended. Existing approved business contracts take precedence over UI examples.
1. Identity and principles
- One brand, one semantic vocabulary, one component anatomy; platform-specific density and navigation.
- Customer: trust and discovery. Worker: speed, safety and outdoor readability. Admin: accuracy, traceability and information density.
- Vietnamese-first, plain language, sentence case. No decorative gradients, excessive shadows, glassmorphism, emoji as UI icons, or arbitrary colors. Prefer white surfaces, subtle borders and purposeful whitespace.
- Preserve existing logo/assets; do not recolor logo without approval. Light theme is baseline; dark mode only after complete token and contrast validation.
2. Semantic tokens (single source of truth)
Implement equivalent named tokens in each existing styling stack. Never copy hex values into feature screens. React Native uses dp/sp-equivalent logical units; web uses CSS px/rem. Do not introduce a new UI framework solely for this refactor.
Token	Value	Usage
color.brand	#2563EB	primary CTA, selected navigation
color.brandPressed	#1D4ED8	pressed/hover
color.brandTint	#EFF6FF	selected background
color.canvas	#F8FAFC	page background
color.surface	#FFFFFF	cards, dialogs
color.text	#0F172A	headings/body
color.textSecondary	#475569	supporting text
color.textMuted	#64748B	metadata
color.border	#E2E8F0	separators
color.controlBorder	#64748B	input boundary where needed
color.disabledBg	#F1F5F9	disabled control
color.disabledText	#64748B	disabled label
color.success / successBg	#15803D / #F0FDF4	confirmed success
color.warning / warningBg	#B45309 / #FFFBEB	pending/action required
color.danger / dangerBg	#DC2626 / #FEF2F2	error/destructive
color.info / infoBg	#0369A1 / #F0F9FF	informational/progress
color.onBrand	#FFFFFF	primary label
color.focus	#2563EB	visible focus ring
color.scrim	rgba(15,23,42,0.48)	modal overlay


Spacing scale: 0,4,8,12,16,20,24,32,40,48,64. Radius: 4,8,12,16,999 (pill only badges/chips). Border 1; focus 2 with offset 2 on web. Elevation: none for normal cards; subtle shadow for floating navigation/dialog only. Motion 120ms feedback, 200ms transitions, 280ms sheet; respect reduced motion. Never animate critical status indefinitely.
3. Typography
Inter with Vietnamese glyphs, weights 400/500/600/700. Verify bundled font and license; fallback native system font or system-ui, sans-serif. Avoid synthetic bold, uppercase paragraphs, tiny labels. Use tabular numerals for amounts, timers, tables. Allow wrapping and font scaling.
Role	Customer	Worker	Admin	Weight
Display	28/36	28/36	30/38	700
Page title	24/32	24/32	24/32	600
Section	18/26	20/28	18/26	600
Body	16/24	16/24	14/22	400
Label/button	15/22	16/24	14/20	600
Caption	12/18	14/20	12/18	400


Format locale vi-VN; VND as 150.000 ₫; dates dd/MM/yyyy, time HH:mm, timezone explicit for reports; missing value “—” or “Chưa có dữ liệu”, never 0 by default. Use Lucide outline icons, stroke 2, sizes 16/20/24; icons accompanying text, accessible names for icon-only controls. Keep existing equivalent icon library if migration is costly, but never mix visual families on one screen.
4. Shared component contracts
Component	Required variants / behavior
Button	primary filled, secondary outlined, tertiary text, danger, icon; default/pressed/hover/focus/disabled/loading; spinner preserves width; no duplicate submit; one primary CTA per task region
Input	persistent label, optional helper, required indicator, inline error, disabled/read-only; correct keyboard/autocomplete; preserve input on failure
Select / checkbox / radio / switch	consistent selected/focus/disabled; switch for immediate binary setting only; pending server confirmation
Card	surface + border, title/body/actions; avoid nested cards; clickable card must have clear affordance
Badge	semantic color + text, optional icon; never interactive unless explicitly chip; no status conveyed by color alone
Toast	short nonblocking feedback, success only after confirmed mutation; accessible announcement; not sole record of critical error
Banner / inline alert	persistent offline, pending, actionable error; title, explanation, retry/action
Dialog / sheet	clear title, consequence, cancel/confirm; destructive action explicit; focus trap on web, safe-area on mobile; do not dismiss pending irreversible action silently
Skeleton / empty / error	layout-matched skeleton on initial load; empty explains next step; error has retry; background refresh retains content
Timeline / stepper	completed/current/upcoming with text and icons; server-derived state; no fake progress
Avatar / media	initials or neutral placeholder, aspect ratio stable, loading/error, no unrelated stock photos for evidence
Search / filter	clear query, no-results vs error, reset filters, preserve context on back
Money summary	subtotal, adjustments, discount, total, payment status; gross/commission/net only where role permitted


Component APIs should expose variant, size, disabled, loading, accessibility label and event handler as applicable; use existing conventions, avoid new incompatible abstractions. Mobile touch target >=48dp; web default button 40px, compact table action 32px with adequate spacing; touch web >=44px. Customer button 52dp, Worker 56dp. Inputs 52/56/40 respectively. Mobile safe areas, keyboard avoidance, scrollable forms and sticky CTA without covering content.
5. Status vocabulary (shared across surfaces)
Canonical mapping based on ARC-01 baseline; verify current source before implementation. Aliases normalized for display only; do not write new enum values.
State	Vietnamese label	Tone
SEARCHING_WORKER	Đang tìm thợ	info
MATCHED	Đã nhận đơn	info
WORKER_EN_ROUTE	Thợ đang di chuyển	info
ARRIVED	Thợ đã đến nơi	info
IN_PROGRESS	Đang thực hiện	info
AWAITING_ACCEPTANCE	Chờ nghiệm thu	warning
AWAITING_PAYMENT	Chờ thanh toán	warning
COMPLETED	Hoàn thành	success
CANCELLED	Đã hủy	neutral
DISPUTED	Đang xử lý khiếu nại	danger


SEARCHING→SEARCHING_WORKER; ASSIGNED→MATCHED; WORKER_ARRIVING→WORKER_EN_ROUTE; AWAITING_CONFIRMATION→AWAITING_ACCEPTANCE. PAID legacy handling must follow backend normalization; never infer real settlement from label alone. Unknown state: “Chưa xác định”, disable unsafe actions, refetch. Worker may use first-person CTA, but status semantics stay shared. Payment, verification, quote, availability and order status are separate domains; do not collapse them into one badge. Pending ≠ success.
6. Data truth, accessibility and interaction
- Backend snapshot and allowed actions govern UI; socket triggers refetch; never fabricate success, money, ratings, ETA, AI scores, GPS or photos. Preserve zero values. Distinguish cached/stale from fresh data.
- Mutation pending locks relevant CTA; timeout means chưa xác nhận, refetch before retry. Handle 401,403,409, validation, offline and 5xx with safe Vietnamese messages; do not expose stack traces or sensitive data.
- WCAG 2.2 AA target: normal text 4.5:1, large text 3:1, essential nontext 3:1. Validate actual pairings including disabled/selected states; visible keyboard focus, screen reader labels, logical order, reduced motion, 200% zoom web and mobile font scaling. No color-only status.
- Ask camera/GPS permission in context, explain purpose, offer settings/retry or legitimate alternative. No silent permission bypass. Confirm destructive or financial actions with amount/consequence; no optimistic payment/identity success.
7. Agent implementation protocol
1. Read SKILL.md and this file, then relevant INDEX. Inspect actual routes, theme, components, dependencies, screenshots, API contracts and git status. Record current vs proposed; no claim of completion from file existence.
2. Inventory hardcoded tokens, duplicate components, inconsistent statuses, navigation and accessibility. Produce route-to-screen mapping and dependency plan. Reuse existing shared components first.
3. Implement tokens and primitives in existing architecture; migrate representative screen, review, then migrate remaining screens in small batches. Do not change backend, schema, FSM, auth, payment or AI behavior for cosmetic reasons. Missing feature: report separately; do not create fake UI success.
4. Parallel agents own separate app directories. Shared contract/token changes require coordination; no unrelated edits, destructive git operations, automatic commit/push or dependency upgrades without approval.
5. Run existing lint/typecheck/test/build as applicable; verify actual screenshots on supported sizes, keyboard, font scale, loading/empty/error/offline, pending/retry and critical journey. Report commands/results and NOT_VERIFIED items. Do not mark native E2E pass from mocks.
Definition of done: no unexplained raw style values in migrated screens, shared status mapping, consistent components, no broken navigation or business behavior, no fake data, accessible controls, before/after evidence and documented exceptions. Record screen, route, files, status, evidence, blocker and next action.