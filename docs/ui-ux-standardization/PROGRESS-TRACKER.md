# Progress tracker

Date: 2026-12-09 (Asia/Ho_Chi_Minh). No commit or push. Status refers to the stated acceptance criteria only.

| ID | Platform / screen | Initial issue / solution | Files | Acceptance criteria | Status | Evidence / remaining |
|---|---|---|---|---|---|---|
| UI-00 | Workspace safety | Preserve concurrent changes; record hashes | evidence/protected-workspace.json | Initial dirty files untouched | IN_PROGRESS | Recheck hashes at handoff |
| UI-01 | All source / routes | Enumerate routes, screens and dependencies | 01, 02, evidence/source-inventory.json | Actual source inventory with limitations | COMPLETED | Static scan: 840 UI source files; 139 route/screen modules; embedded entries may overlap |
| UI-02 | Cross-platform tokens | Replace cyan/green foundation using semantic adapters | */src/theme; client/src/styles | Exact light values, compatible aliases, tests pass | IN_PROGRESS | Existing dark preference retained; contrast checks pending |
| UI-03 | Mobile primitives / home states | Shared controls, feedback, skeletons | */src/components; */src/features/home/components | Real consumers migrated; pending/disabled/focus/error tests | IN_PROGRESS | Device verification pending |
| UI-04 | Worker shared workbench | Small text/touch targets, duplicate status labels | worker-app/src/features/workbench | Preserve exports/behavior, 56dp CTA, 16sp body | TODO | Migrate consumers through current facade |
| UI-05 | Customer order lifecycle | Inconsistent status labels and actions styling | customer-app/src/features/orders | Preserve server guards/mutations, consistent controls | TODO | Native E2E pending |
| UI-06 | Admin global foundation | Dark body, hidden scrollbars, no general keyboard ring | client/src/index.css; styles | Semantic CSS tokens, reduced motion, visible focus/scrollbars; build/test | TODO | Shell and primitives blocked below |
| UI-07 | Admin dirty screens / shell / primitives | Concurrent edits | Protected client paths | Integrate after owners finish | BLOCKED | User explicitly forbids overwriting another agent's edits |
| UI-08 | Worker face / notifications / layouts | Concurrent edits | Protected worker paths | Integrate after owners finish | BLOCKED | Same workspace constraint |
| UI-09 | Visual and regression verification | Baseline vs changed checks | 10-test-report.md | Real screenshots; existing checks; honest limitations | IN_PROGRESS | Baseline Admin 27 suites / 101 tests pass; mobile baseline issues under investigation |
| UI-10 | Remaining routes and fine-grained UX | Broad legacy screens have raw styles | 01, 02 | Every screen individually meets target and visual checks | TODO | Inventory is not completion evidence |
| UI-11 | Documentation / handoff | Persistent scope and evidence | docs/ui-ux-standardization | Reports match actual code and checks | IN_PROGRESS | Update after each batch |

## Continuation — 2026-12-10

Safety snapshot: `/tmp/fixgo-ui-protected-20261210.json` (249 pre-existing changed/untracked files). Existing dirty implementation and documentation are protected; new reports supplement the earlier audit.

| ID | Platform / screen | Initial issue / solution | Files | Acceptance criteria | Status | Evidence / remaining |
|---|---|---|---|---|---|---|
| UI-12 | Mobile shared feature components | Small text, arbitrary spacing/radii; adopt existing tokens | See continuation manifest | Token use, preserved handlers, parse and existing suites | IN_PROGRESS | Baseline: Customer 246 pass; Worker 316 pass / 7 fail |
| UI-13 | Customer discovery / AI | Decorative gradients and endless animation | AI banner and capture steps | Restrained surfaces, clear CTA, existing AI contracts intact | TODO | AI model and thresholds excluded |
| UI-14 | Worker wallet | Green gradient, tiny metadata | WalletBalanceCard and consumers | Semantic finance presentation, no ledger mutation | TODO | Baseline wallet failures recorded |
| UI-15 | Admin authentication presentation | Dark decorative panels, invisible labels | LoginForm, BrandingPanel, LoginPage | Responsive form, persistent labels/errors, keyboard controls; auth unchanged | TODO | Legacy mock login is backend/auth remediation backlog |
| UI-16 | Verification / handoff | Missing requested reports | 00, 03–12, evidence | Actual command results, exact ownership and limitations | IN_PROGRESS | Visual verification pending |

## Verified checkpoint — 10/12/2026

Các hàng sau là trạng thái hiện tại của đợt tiếp tục; không diễn giải batch token migration là hoàn tất từng màn hình. Tổng nhiệm vụ IN_PROGRESS.

| Task ID | Platform / screen or component | Files | Initial issue / solution | Acceptance criteria | Status | Test evidence | Remaining issues |
|---|---|---|---|---|---|---|---|
| UI-00-C | Workspace safety | evidence/workspace-baseline-20261210.json | Preserve pre-existing edits | Protected production code hashes identical; only append required docs | COMPLETED | protected-integrity-20261210.json | Direct integration of protected UI blocked |
| UI-01-C | All routes / sources | source-audit JSON; route-audit MD | Old heuristic inventory not exact route count | 88 declarations and885 module parsed; relative imports resolved | COMPLETED | audit-workspace.cjs | Static closure ≠ rendered screen |
| UI-12 | Mobile token consumers | token/route manifests | Arbitrary metrics → existing tokens | Migration applies to142 UI modules with no additional failing behavioral assertion | COMPLETED | Customer249 passed;Worker same7 baseline failures | Per-screen colors/visual review remains UI-10 |
| UI-13 | Customer AI presentation | AiBanner; AiScanIdleStep; AiScanScanningStep | Decorative loops/gradient → restrained shared controls | Preserve capture/target/service flow and review actual native layout | NOT_VERIFIED | aiScanUi tests pass | Native camera/device missing |
| UI-14 | Worker wallet | WalletBalanceCard and wallet components | Tiny text/green hero → semantic amounts/states | Layout + existing ledger contract and native font scaling | NOT_VERIFIED | JS bundling;baseline wallet failures documented | Real finance journey pending |
| UI-15 | Admin login presentation | LoginPage/LoginView/LoginForm/BrandingPanel | Dark/labels/focus/error issues | Five widths,CSSzoom,keyboard,persistent errors,locked submit | COMPLETED | 6 browser checks;2 behavioral tests | Authentication itself NOT_VERIFIED;legacyfallback flagged |
| UI-16 | Reports / handoff | docs/ui-ux-standardization | Missing requested reports | All15requested documents present;ownership and commands accurate | COMPLETED | Docs + evidence references | Overall scope incomplete honestly reported |
| UI-17 | Order labels / price truth | OrderStatusBadge;history/detail;formatters | Unknown=searching,zero lost,guesseddeadline | Shared18 backend states;unknown/zero/deadline tests | COMPLETED | Contract check and orderDetailActions tests | Native end-to-end pending |
| UI-18 | Booking form / safe area | booking*.styles.js;bookingroute | Large styles and footerinsets | Token styles and actual keyboard/safe-area checks | NOT_VERIFIED | Web/Android JS exports | Device required for final visual criteria |
| UI-19 | Native-web login presentation | CustomerLoginForm;workerLogin.styles | Entry controls inconsistent | 320/390/768targets/validation/password toggle | COMPLETED | 6 browser checks;no auth submitted | Android/iOSscreen remains NOT_VERIFIED |
| UI-20 | Authenticated/native journeys | All three apps | Actual business UI needs server/device | Genuine server-confirmed camera/GPS/Face/order/payment/RBAC journeys | NOT_VERIFIED | NoADB device;no auth fallback used | Run approved device/account checklist |
| UI-07-C | Protected Admin core UI | Existing dirtyfiles inbaseline | Concurrent ownership | Reconcile without overwriting owner'swork | BLOCKED | Hashpreservation | Requiresowner integration |
| UI-08-C | Worker face/notifications/layout | Existing dirtyfiles inbaseline | Concurrent ownership | Reconcile without overwriting owner'swork | BLOCKED | Hashpreservation | Requiresowner integration |
| UI-10-C | Every remaining screen | Routeaudit + rawstyles scan | Legacy styles/mock assumptions remain | Each screen meets INDEX and actualvisualregression | TODO | Detailedinventory available | Do not markcomplete fromtokenimports |
