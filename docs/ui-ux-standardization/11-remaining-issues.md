# Remaining issues / blockers

| ID | Priority | Finding / evidence | Status | Next action |
|---|---|---|---|---|
| REM-01 | P0 | Admin LoginPage has pre-existing `ERR_NETWORK` branch generating `mock_token_*`, choosing role from account text and setting a mock user | TODO outside permitted auth scope | Separate authentication remediation; never use fallback as proof of Admin permissions |
| REM-02 | P0 | Real camera/GPS/Face verification/order acceptance/payment/socket journeys not exercised on a device | NOT_VERIFIED | Connect approved Android/iOS test device and backend sandbox; use real server confirmations |
| REM-03 | P1 | 249 files already changed/untracked at start, including Admin shell/primitives/pages, Worker face/notifications/layouts and backend | BLOCKED for direct edits | Reconcile with owners after their changes are finalized; preserve hashes |
| REM-04 | P1 | Worker typecheck: 10 diagnostics from copied Customer HomeScreen/useSelectServiceWizard referencing absent `/(user)`/register-customer routes | TODO (pre-existing) | Decide whether legacy copies remain supported; no fabricated routes or ts-ignore |
| REM-05 | P1 | Worker baseline: 7 failed tests in registerWorker, workerWallet, workerWalletRealtimeFlow, workerTabsData | TODO (pre-existing) | Several assertions expect old `đ` while pre-existing formatter returns `₫`; registration expects unavailable Facebook; audit quick-shortfall fixture separately |
| REM-06 | P1 | Design System danger/dangerBg light contrast4.41:1 | TODO spec decision | New panels use base text; propose a reviewed dangerText token or pairing rule, do not silently alter source of truth |
| REM-07 | P1 | Legacy monolithic screens retain raw colors, fixed media sizes, synthetic font risks, small controls and UI assumptions | TODO | Use per-file audit; tokenize/review with actual screenshots; structural refactors need business regression coverage |
| REM-08 | P1 | Customer HomeHeader/Voucher/profile wallet legacy copy contains promotional/reward assumptions; Worker UI has legacy mixed icon families | TODO | Validate each field/copy against API; no mock data substituted for errors |
| REM-09 | P2 | Admin bundle >500kB warning | TODO | Separate performance/code splitting task; no dependency upgrade required here |
| REM-10 | P1 | No ESLint script/config in the three package scripts; Admin no TypeScript project command | NOT_VERIFIED / NOT_CONFIGURED | Agree repository tooling in a separate task; parsing/build are not called lint |
| REM-12 | P1 | Customer Jest assertions all pass but command exits1 from Socket.IO logs after teardown; baseline has the same lifecycle issue | TODO (pre-existing) | Isolate/disconnect sockets in the test harness in a separate test-maintenance change; do not call this a clean test-command pass |
| REM-11 | P1 | Dark mode retained without complete legacy contrast audit | NOT_VERIFIED | Review actual pairings on each screen; do not remove user preference for a cosmetic task |

Đợt này không thay đổi database schema, migrations, AI models/thresholds, authorization, FSM, payment settlement, commission hoặc ledger. Các source file backend đã có thay đổi từ trước được giữ nguyên.

Các màn hình chưa có chức năng backend trong INDEX là backlog, không phải quyền tạo endpoint/UI giả. Missing features và unreachable/legacy routes được phân biệt trong inventory, không coi sự tồn tại của file là feature đã hoàn tất.
