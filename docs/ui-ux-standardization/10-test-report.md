# Test report — 10/12/2026

Evidence: `evidence/test-results-20261210.json`, `test-command-summaries.txt`, browser JSON và screenshot thật. Kiểm thử với code đang có trong workspace, bao gồm các thay đổi được bảo vệ từ trước.

| Platform / check | Command (cwd tương ứng) | Result | Status / limitation |
|---|---|---|---|
| Customer Jest baseline | `npm run test:ci` | 48 suites / 246 assertions pass; exit1 | Late Socket.IO logging đã có trước |
| Customer Jest final | `npm run test:ci` | 48 suites / 249 assertions pass; exit1 | Không phải clean command pass; lifecycle Socket.IO của harness còn tồn tại |
| Worker Jest baseline/final | `npm run test:ci` | 48 suites pass,4 suites fail;316 assertions pass,7 fail;exit1 | Cùng 7 failure trước/sau; không che bằng bỏ test |
| Admin baseline | `npm run test -- --reporter=dot` | 27 files /101 tests pass;exit0 | API/socket console warnings có sẵn |
| Admin extended final | `npm run test -- --config vitest.ui.config.js --reporter=dot` | 29 files /104 tests pass;exit0 | Config bổ sung để chạy auth/formatter tests; config gốc đang sửa được giữ nguyên |
| Customer types | `./node_modules/.bin/tsc --noEmit` | exit0 | Native token/component declarations được bổ sung |
| Worker types | Same | exit2;10 diagnostics ở copied Customer HomeScreen/wizard | Pre-existing absent typed routes; không thêm route giả |
| Admin build | `npm run build` | exit0 | Chunk size warning >500kB còn tồn tại |
| Both mobile web | `CI=1 ./node_modules/.bin/expo export --platform web --max-workers 2 --output-dir /tmp/fixgo-{customer,worker}-web` | Both exit0 | Bundling ≠ native runtime verification |
| Both Android JS | Same with `--platform android --no-bytecode` | Both exit0 | JS bundle/assets only; không phải APK/Gradle/native build |
| Mobile preflight | `npm run check:build` | Both exit0 | Development endpoint configuration check only |
| Parser/import inventory | `node scripts/ui-ux/audit-workspace.cjs` | No parse errors/unresolved relative static imports | Not a runtime reachability guarantee |
| Cross-platform contracts | `node scripts/ui-ux/verify-design-contract.cjs` | Colors/status equality pass;1 contrast pairing below4.5 | Exact failed pairing recorded |
| Admin browser | `node scripts/ui-ux/verify-admin-login.cjs` |6 viewport/zoom scenarios pass | No auth request submitted; CSS zoom approximation |
| Mobile web browser | `node scripts/ui-ux/verify-mobile-web.cjs` |6 viewport scenarios pass | No auth request submitted; not Android/iOS |
| Diff hygiene | `git diff --check` | Pass | No unrelated changes removed |
| ESLint | No script configured in any of three packages | Not run | NOT_VERIFIED; parser/build not called lint |
| iOS/native devices/E2E | `adb devices -l` → no devices | Not run | NOT_VERIFIED |

Regression coverage retained: role login/redirect, AI target/service confirmation, order detail reload, acceptance/review, worker stage guards and evidence/time behavior. New assertions cover zero finalPrice, unknown order state and no invented approval deadline, persistent login error/pending locks, missing-money formatting.

Các test ban đầu lỗi do nhãn UI mới đã được cập nhật đúng ngôn ngữ chuẩn; hành vi gọi service, server confirmation và mutation guards vẫn được test. Mock socket fixture trong Customer login được bổ sung `onClear` vì shared theme hiện import settings storage. Không sửa production authentication để làm test pass.

Chưa xác minh regression thật: Face ID, matching/GPS, background reconnect, camera uploads, quote conflict, payment settlement, commission/ledger, cold-start recovery, authenticated Admin CRUD. Không dùng auth mock fallback để vào Admin lấy screenshot.
