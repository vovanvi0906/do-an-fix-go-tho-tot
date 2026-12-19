# Đánh giá kết quả kiểm thử thực tế

## Môi trường, snapshot và an toàn

Audit16/12/2026, Linux, Node20.20.2/npm10.8.2, Python host3.14.4; AI chạy Python venv sẵn có (phiên bản thư viện trong ai-python-versions.json). Commit/branch và hash1631 file source ở source-snapshot.json. Không cài dependencies mới. Có thay đổi sẵn run-worker-app.sh, không chỉnh.

Environment-probe: API3000/Admin5173/AI8000 không kết nối; PostgreSQL5432/Redis6379 TCP reachable (không tương đương credentials/schema phù hợp); ADB0 thiết bị được cấp quyền. Không khởi động app tự chạy với database đang dùng. Không gửi OTP/email/payment thật.

## Commands và kết quả mới

Các cwd/command được giữ để tái lập; không chạy `npm run lint` của backend vì script có `--fix`. Không chạy format, migration, reset, truncate, seed trên DB ứng dụng.

| Kiểm tra/cwd | Lệnh | Pass | Fail | Skip | Exit / evidence |
|---|---|---:|---:|---:|---|
| Backend unit/server | `npm test -- --runInBand --json --outputFile=../docs/thesis-readiness-audit/evidence/backend-unit-results.json` |467|0|0|0; backend-unit.log/json,52 suites |
| Customer unit/customer-app | `npm run test:ci -- --json --outputFile=../docs/thesis-readiness-audit/evidence/customer-jest.json` |296|9|0|1; customer-jest.log/json,62 suites; 1 suite parse chưa có assertion |
| Worker unit/worker-app | cùng lệnh, đổi output thành worker-jest.json |363|16|0|1; worker-jest.log/json,63 suites |
| Admin unit/client | `./node_modules/.bin/vitest run --config vitest.ui.config.js --reporter=json --outputFile=../docs/thesis-readiness-audit/evidence/admin-vitest.json` |121|0|0|0;32 file test, không gọi nested suites=48 là48 file |
| AI contract/gates/metrics/PAD/model/venv | `ai-service/.venv/bin/python -m unittest discover -s ai-service/eval -p <pattern> -v` |29|0|0|0 các run cuối; pattern và opt-in model xem07 |
| PostgreSQL GPS/server | `node scripts/test-travel-disposable.cjs` |2|0|0|0; travel-disposable.log/result.json |
| Babel/server | `./node_modules/.bin/babel src --out-dir ../docs/thesis-readiness-audit/evidence/backend-build --quiet` |—|—|—|0; output đã chuyển /tmp, backend-build.log |
| Vite/client | `./node_modules/.bin/vite build --outDir /tmp/fixgo-thesis-admin-build` |—|—|—|0; admin-build.log,3.37s, JS1473.59kB |
| tsc/customer-app | `./node_modules/.bin/tsc --noEmit` |—|—|—|0; customer-app-typecheck.log rỗng |
| tsc/worker-app | `./node_modules/.bin/tsc --noEmit` |—|10 lỗi|—|2; worker-app-typecheck.log |
| Reproduce lỗi compare/root | `node docs/thesis-readiness-audit/evidence/reproduce-compare-fallback.cjs` |Không phải pass sản phẩm|2 lỗi tái hiện|—|0 harness; reproduce-compare-fallback.log |

Backend467 + Customer305 + Worker379 + Admin121 + AI29 + DB2 = **1303 test/assertion được báo cáo**, **1278 PASS,25 FAIL,0 SKIP**; 1278/1303=98.08%. Không cộng build/typecheck/harness vào tổng. Suite parse không sinh assertion nên vẫn là lỗi ngoài mẫu assertion1303. AI face-model run đầu3pass2skip được thay bằng lần cuối5pass, không cộng trùng. Tổng pass rate không phải code coverage hay requirement coverage; không có instrumented coverage mới.

## Database isolation

Parent audit đã đọc `server/scripts/test-travel-disposable.cjs`: chỉ chấp nhận localhost, tạo DB **tên ngẫu nhiên fixgo_travel_qa_***, override DATABASE_URL cho child, `prisma db push` chỉ DB mới, add coordinate constraint, chạy2 integration cases, xóa đúng DB đó trong finally. Exit0 và log chỉ ra DB QA. Không thay schema hay rows DB ứng dụng. Trạng thái ban đầu agent backend ghi integration NOT_RUN trong working-backend.md đã được bổ sung bởi run parent này; **chỉ GPS DB được xác minh**, không gộp thành full backend E2E.

Hai case kiểm persistence/order access, duplicate/out-of-order và serializing GPS update/stage ARRIVED/CANCELLED. Không chứng minh PostgreSQL double accept hoặc duplicate settlement, vì chưa chạy các integration đó.

## Failure analysis

- Customer: parse lucide ESM ở customerProfile;7 case diagnosis bị mock native font;1 VisualAnalysisSummary lệch text;1 bookingBackgroundMatching timeout5s. Log apps-test-summary.json chỉ rõ từng tên. Chưa đủ bằng chứng kết luận9 lỗi production; timeout cần điều tra với native/mock scheduler.
- Worker: register test tìm Facebook;9 active-order case tìm text/boolean;3 wallet +2 walletRealtimeFlow +1 tabs tìm currency/text cũ. Có khả năng assertion lỗi thời nhưng phải đối chiếu acceptance trước khi sửa; boolean/ACK chưa được bỏ qua.
- Worker tsc:10 route errors ở legacy HomeScreen và useSelectServiceWizard; Customer tsc chỉ include TS/TSX nên pass không kiểm mọi JS/JSX.
- Mobile suite có socket open handles/log sau test. Cần cleanup/mock transport, không coi đó là kiểm WebSocket thật.
- AI defect reproduction: outage và empty JSON trả success score; đây là bằng chứng logic sai, không phải test xác nhận chất lượng PASS.

## Các lớp kiểm thử chưa có kết quả mới

| Lớp | Trạng thái | Thiếu điều kiện/bằng chứng |
|---|---|---|
| Full REST auth/booking/quote/payment DB | NOT_RUN | DB test riêng + harness/app isolated; không dùng mặc định live |
| Double accept/payment concurrency DB | NOT_RUN | Fixture riêng và query ledger/history sau race |
| Customer–Worker–Admin full flow | BLOCKED/NOT_RUN | App runtime, hai thiết bị/tài khoản synthetic, storage/GPS/Face phù hợp |
| Browser CRUD thực | NOT_RUN | Admin/API runtime và database QA |
| Security/pentest/PII retention | NOT_RUN | Threat model, account scopes, safe fixtures; unit guard không thay pentest |
| Bank/gateway sandbox | NOT_RUN | Runtime hiện direct payment; scope chưa xác nhận |
| AI accuracy fresh | NOT_RUN | Ground truth độc lập và protocol; audit chỉ kiểm hash/leak và metric artifact |
| Performance E2E/load/restore | NOT_RUN | Test environment, SLO, workload và thiết bị; latency lịch sử chỉ detector |
| CI mới/native Android release | NOT_VERIFIED | Chưa CI run mới/không build native trong audit |

LO06 có bằng chứng thực thi cho nhiều hơn3 chức năng kỹ thuật (FSM/rules, ví, quyền, GPS, UI/contract), hỗ trợ khung5–8 ở cấp kiểm thử thành phần. Chưa đủ chứng cứ cho khung8–10 về **quy trình xuyên ứng dụng**. Bộ case09 đánh dấu NOT_RUN cho các bước chưa thực hiện; không tự gán PASS từ source.
