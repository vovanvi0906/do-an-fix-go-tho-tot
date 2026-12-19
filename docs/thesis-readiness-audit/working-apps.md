# Ghi chú audit ứng dụng — bằng chứng hiện tại

Ngày đánh giá: 16/12/2026 (Asia/Ho_Chi_Minh). Commit: `a625753468caff4bae1ece16c5a29e57beb3dd78`, branch `vanvi-hoan-thien-2-app`. Chỉ đọc code, tạo tài liệu/log và build vào `/tmp`. Không thử giao dịch, không chạy mobile/native E2E, không thay đổi dữ liệu live. Thay đổi có sẵn `build-run/run-worker-app.sh` được giữ nguyên.

## Kết quả kiểm tra mới

Môi trường Node `v20.20.2`, npm `10.8.2`, Linux. Dependency đã cài; không cài mới. Phiên bản lock: Expo 52.0.49, React Native 0.76.9, React 18.3.1; Axios 1.20.0 và Socket.IO client 4.8.3 trong cả ba app; Vite 5.4.21, Vitest 4.1.12 ở admin. Lockfile chứng minh dependency được khóa, không tự chứng minh runtime dịch vụ ngoài.

| Lệnh, cwd | Kết quả | Artifact | Giới hạn |
|---|---|---|---|
| `npm run test:ci -- --json --outputFile=../docs/thesis-readiness-audit/evidence/customer-jest.json`, customer-app | Exit 1; 296 PASS / 9 FAIL / 0 skipped; 57/62 suite pass | `evidence/customer-jest.json`, `.log` | Một suite parse error không sinh assertion; số 305 không bao gồm những case chưa chạy được của suite này. Jest mock native/API, không mobile E2E |
| Lệnh tương tự với `worker-jest.json`, worker-app | Exit 1; 363 PASS / 16 FAIL / 0 skipped; 58/63 suite pass | `evidence/worker-jest.json`, `.log` | Mock API/native; có Socket.IO open handles và log sau khi test kết thúc; không chứng minh realtime live |
| `./node_modules/.bin/vitest run --config vitest.ui.config.js --reporter=json --outputFile=../docs/thesis-readiness-audit/evidence/admin-vitest.json`, client | Exit 0; 121 PASS / 0 FAIL / 0 skipped | `evidence/admin-vitest.json`, `.log` | Config UI được chọn để bao gồm auth/util ngoài config mặc định. Mock service/API; `testResults` là file test; `numTotalTestSuites=48` của Vitest có thể bao gồm describe, không coi là 48 tính năng |
| `./node_modules/.bin/vite build --outDir /tmp/fixgo-thesis-admin-build`, client | Exit 0; 3.37s; cảnh báo JS chunk 1,473.59 kB (gzip 408.33 kB) | `evidence/admin-build.log` | Build không chứng minh CRUD/API live; output ngoài source tree |
| `./node_modules/.bin/tsc --noEmit`, customer-app | Exit 0 | `evidence/customer-app-typecheck.log` (rỗng do không lỗi) | tsconfig chỉ include TS/TSX; không kiểm tra toàn bộ JS/JSX |
| `./node_modules/.bin/tsc --noEmit`, worker-app | Exit 2; 10 lỗi typed route | `evidence/worker-app-typecheck.log` | Code TS/TSX sao chép khách tham chiếu route không tồn tại ở worker; không chứng minh màn worker chính bị hỏng |

Customer fail: `__tests__/customerProfile.test.js` không parse lucide ESM; `bookingBackgroundMatching.test.js:159` timeout 5s khi chờ GPS; sáu case `DiagnosisChoices.test.jsx` và một case `SymptomQuestionSection.test.jsx` do `loadedNativeFonts.forEach is not a function`; `VisualAnalysisSummary.test.jsx` lệch chuỗi UI. Không quy tất cả thành lỗi nghiệp vụ: cần phân biệt mock/config, test lỗi thời và regression thật. Worker fail: register đòi nút Facebook đã đổi; chín case `workerActiveOrder.test.js` lệch trạng thái/text hoặc boolean; ba `workerWallet`, hai `workerWalletRealtimeFlow`, một `workerTabsData` tìm chuỗi tiền tệ/text không khớp UI (`đ`/`₫` xuất hiện trong log). Cần cập nhật assertion có lý do, điều tra timeout/boolean; không xóa test để làm xanh.

## Truy vết chức năng Customer App

| Nhóm nghiệp vụ | Bằng chứng code hiện tại | Kết luận |
|---|---|---|
| Đăng ký/đăng nhập, Google, reset | `src/features/auth/services/authService.js:34` login; `:52` register/customer; `:86` reset; `:90` Google; `:102` Firebase Google | IMPLEMENTED; auth tests cục bộ không chứng minh Google/OTP live |
| Profile/avatar/điện thoại | `src/features/auth/services/profileService.js:8`, `:29`, `:42`, `:51` gọi API thật | IMPLEMENTED; customerProfile test parse BLOCKED |
| Danh mục/tìm dịch vụ/bảng giá | `app/(user)/(tabs)/index.jsx:8` import HomeScreen; `src/features/services/screens/ServiceListScreen.tsx:14`; `PriceEstimateScreen.tsx:19`; `src/features/booking/services/bookingService.js:74` dùng catalogService | IMPLEMENTED; không lấy file mock tĩnh làm bằng chứng route hoạt động |
| AI -> lựa chọn dịch vụ -> đặt | `src/features/home/components/AiScanModal.tsx:46` yêu cầu confirmed selection; `src/features/booking/services/bookingService.js:24-47` POST thực và bắt buộc orderId server | IMPLEMENTED; có unit UI/API pass, AI UI font tests fail; inference live NOT_VERIFIED |
| Tạo/hủy đơn, matching nền | `src/services/api/orderService.js:24`, `:46`; bookingService `createBooking`, `cancelBooking`; `src/features/booking/hooks/useBooking.js` | IMPLEMENTED; GPS test timeout chưa phân giải |
| Theo dõi/reconnect/offline | `app/(user)/order/[id].jsx:49-59` dùng useOrderDetailSync, order-scoped travel; `:62-125` loading/error/empty; `src/services/socket/socketService.js:21-44` auth token, reconnect/rejoin | IMPLEMENTED; chưa đo đồng bộ nhiều thiết bị |
| Nghiệm thu/khiếu nại | route `[id].jsx:38`, `:199` dùng OrderAcceptanceCard; component `src/features/orders/components/OrderAcceptanceCard.jsx:24-33` kiểm tra response/orderId/status, `:40-44` ảnh thật hoặc Chưa có ảnh | IMPLEMENTED; unit phù hợp; không dùng ảnh demo ở component thực |
| Thanh toán trực tiếp | route `[id].jsx:202-209`; `src/features/orders/components/DirectPaymentCard.jsx:11`, `:26` CASH/BANK_TRANSFER gọi `/orders/:id/pay` | IMPLEMENTED; không xác minh tiền ngân hàng hay gateway chỉ qua unit |
| Đánh giá/feedback | route `[id].jsx:373`; `OrderReviewCard.jsx:27` POST review; `OrderFeedbackCard.jsx:28-33` payload + requestId | IMPLEMENTED |
| Báo giá/phát sinh | `src/services/api/orderService.js:104` có adjustPrice; UI PROPOSE/ACCEPT trong `src/screens/order/TrackingScreen.jsx` cũ, không thấy route thật import | PARTIAL / NOT_VERIFIED khả năng truy cập hiện tại; cần quyết định phạm vi chính thức |

Không khẳng định coverage chính thức theo tỷ lệ vì chưa có yêu cầu gốc. Mỗi hàng là nhóm khảo sát, không tự coi là requirement đã được phê duyệt. Implementation toàn luồng cần backend/DB và thiết bị để xác minh.

## Truy vết Worker App

| Nhóm | Bằng chứng | Kết luận |
|---|---|---|
| Auth/profile/approval | `src/features/auth/services/authService.js:38`, `:49`, `:172`; `app/(worker)/(tabs)/index.jsx:8-9` WorkerApprovalForm, profileRestriction | IMPLEMENTED |
| Bật nhận việc, nhận đơn, khôi phục đơn | `app/(worker)/(tabs)/index.jsx:39-45` orderService, socket, useOrderRecovery, useWorkerOfferRecovery; `:59-65` loadProfile giữ ACK; `src/services/api/orderService.js:16-20` current order từ backend | IMPLEMENTED; test active-order hiện fail; không thể VERIFIED toàn nhóm |
| Di chuyển/GPS nền | `src/features/travel/travelTracking.js:65-125` lọc accuracy/time/session và POST order-scoped; `:167-175` watch 5s; `:196-218` background nếu quyền được cấp; route job `:135-138` start/arrived | IMPLEMENTED; GPS nền trên máy thật NOT_VERIFIED |
| Face check-in theo đơn | `app/(worker)/job/[id].jsx:62`, `:102-105`, `:255` status face, bắt face + BEFORE trước IN_PROGRESS; FaceService/API và UI capture riêng | IMPLEMENTED; liveness/Face inference phải tham chiếu AI audit, không coi UI pass là PAD accuracy |
| BEFORE/AFTER, bắt đầu/kết thúc | `src/services/api/orderService.js:78-96` local capture multipart; route job `:208-219` WorkTimerSection và chuyển AWAITING_ACCEPTANCE / IN_PROGRESS | IMPLEMENTED |
| Ví/thu nhập/ngân hàng | route `app/(worker)/wallet.jsx`, `bank-account.jsx`, `(tabs)/earnings.jsx`; tests workerWallet/realtime/tabs chạy nhưng fail một số chuỗi | IMPLEMENTED; chưa chứng minh nạp/chuyển tiền thật |
| Đăng ký dịch vụ | `src/features/my-services/services/workerServicesApi.js:5-10` list/catalog/request/events/availability; route `services/index.jsx`, `services/register.jsx` | IMPLEMENTED |
| Hủy/khiếu nại/hỗ trợ | job `:126` cancel thật; route `support/new.jsx`, `[id].jsx`, `tickets.jsx`; support test có mock API | IMPLEMENTED |
| Báo giá phát sinh | Không thấy action trong route job hiện tại; API adjustPrice có trong shared service cũ | PARTIAL / NOT_VERIFIED |

File `worker-app/src/features/home/screens/HomeScreen.tsx` tham chiếu register-customer và user booking là nguồn 9 lỗi typecheck; `src/features/services/hooks/useSelectServiceWizard.ts:57` nguồn lỗi thứ 10. Worker dashboard route thực có implementation riêng; cần xóa/tách legacy có kiểm tra dependency hoặc sửa route đúng nếu vẫn cần, không dùng nó để kết luận màn worker chính bị hỏng.

## Admin Web — kiểm tra cả action và route thực

`client/src/routers/routes.jsx:59-93` chứa route ADMIN bảo vệ bởi `ProtectedRoute`; class/component `ProtectedRoute` kiểm tra role ở `client/src/app/router/ProtectedRoute.jsx:23-33`. Đây là UI gate, backend vẫn phải authorize riêng.

| Module/menu | Actions và nguồn | Kết luận |
|---|---|---|
| Dashboard | `features/dashboard/services/dashboard.service.js:getOverview/getActivities/getServiceDistribution`; fallback endpoint thật v1 -> admin | IMPLEMENTED; dashboard UI test PASS mock |
| Người dùng/khách/thợ | `features/users/services/user.service.js:11-84` search/page/filter/get detail/create/update/delete/approve/reject; `UsersPage.jsx:182-261` gọi action; `UserDetailPage.jsx:25-37` detail/status | IMPLEMENTED; users chưa có test file riêng trong config đã chạy |
| Duyệt face | `features/workers/components/FaceReviewPanel.jsx:40-86` load pending/images/approve/reject; hook realtime và tests pass | IMPLEMENTED; không suy ra accuracy khuôn mặt |
| Duyệt đăng ký dịch vụ thợ | `features/worker-services` list/filter/detail/action; page + navigation tests pass | IMPLEMENTED |
| Danh mục/đối tượng/dịch vụ | `features/services/services/adminCategories.service.js:8-34` CRUD/status; `adminServices.service.js:8-82` search/filter/CRUD target/service, sync AI | IMPLEMENTED; chưa có live/browser CRUD mới; TSX được resolve từ import không extension |
| Đơn hàng | `features/orders/services/adminOrders.service.js`, `hooks/useOrdersManagement.js`, components detail/cancel/finance evidence; OrdersManagementPage test pass | IMPLEMENTED |
| Giao dịch/ví/đối soát | `features/payments/financeService.js:12-15` payments/ledger/reconciliation; `walletService.js:9-44` policy/account/deposit review/adjust; PaymentsWallet tests pass | IMPLEMENTED; chưa test transaction live |
| Ngân hàng | `features/banking/bankingService.js:10-32` evidence/catalog/create/update/review/reveal version; UI test pass | IMPLEMENTED |
| Hoa hồng | `features/commissions/services/adminCommissions.service.js:14-35` policy/summary/list/analytics/export | IMPLEMENTED; UI test pass |
| Tranh chấp | `features/disputes/services/adminDisputes.service.js:12-33` summary/list/detail/from-order/workflow/message; test pass | IMPLEMENTED |
| Hỗ trợ, feedback | `features/support` list/detail/workflow; `features/feedback/services/adminFeedback.service.js:6-22` list/detail/read/reply; test pass | IMPLEMENTED |
| Voucher/notification | `features/vouchers`, `features/admin-notifications`; tests pass | IMPLEMENTED |
| Báo cáo/cấu hình | `features/analytics/services/analytics.service.js:13-34` overview/revenue/distribution/top-workers/export; `features/settings/services/adminSettings.service.js:4-10` GET/PATCH thật | IMPLEMENTED; test pass |
| AI admin / symptoms / test AI | `routers/routes.jsx:48`, `:66`, `:74`, `:93` redirect; nhiều component và tests vẫn tồn tại nhưng menu/route bị tắt | Không tính là tính năng admin đang triển khai; OUT_OF_SCOPE hoặc PARTIAL theo scope duyệt |

Admin app còn chứa giao diện web CUSTOMER/WORKER ngoài Manager. Những nhánh này phải tách khỏi tỷ lệ Admin Manager và mô tả rõ khi bảo vệ.

## Phát hiện GAP có bằng chứng

1. **P0 về bằng chứng**: chưa có lần chạy xuyên Customer–Worker–Backend–Admin dùng DB test + thiết bị và log đối chiếu orderId/payment/ledger. Test mock hiện tại không thay thế được. Acceptance: demo hai app thật, một admin, transaction/ledger snapshot đã che PII, kiểm tra concurrency/reconnect/Face và payment loại đang hỗ trợ.
2. **P1 code web ngoài Manager — giả thành công**: `client/src/features/customer/services/customerOrderService.js:54-81` POST thất bại network vẫn tạo local order, trả thành công và số thợ giả. Có route thật: HomePage `:42` ServicesCatalogView -> `features/customer/views/ServicesCatalogView.tsx:351` BookingModal -> `components/BookingModal.jsx:50` gọi service này. Worker web `/worker/dashboard` dùng `worker.service.js:79-104` nhận đơn giả khi offline; `:113-138` nuốt mọi lỗi (kể cả quyền/validation) rồi đổi status local, `:7-25` fallback hồ sơ approved. Không có environment guard trong service. Acceptance: lỗi API không tạo order/status mới; mock chỉ trong demo mode có nhãn; kiểm tra 401/403/409/network.
3. **P1 test**: mobile suites đỏ như bảng trên; socket leak ra transport thật trong test (log websocket error) thể hiện cách ly chưa hoàn chỉnh. Acceptance: mock socket mặc định/cleanup rõ, sửa assertions theo yêu cầu thật, điều tra GPS timeout và ACK boolean, chạy lại mọi test. Không tự đánh dấu các nghiệp vụ ứng dụng BROKEN chỉ từ lỗi mock/font.
4. **P1 bảo mật**: cả mobile lưu access/refresh trong AsyncStorage (`customer-app/src/services/storage/tokenStorage.js:15-50`, worker `:8-43`), web localStorage (`client/src/services/storage/tokenStorage.js:10-24`). Đây là thiết kế lưu bearer token không dùng hardware keystore/native encryption; có rủi ro trích xuất local/XSS, chưa chứng minh bị khai thác. SecureStore chỉ có dependency không có nghĩa đang được sử dụng. Acceptance: lưu token native bằng SecureStore, test rotation/logout; xem xét cookie HttpOnly cho web trong phạm vi triển khai, threat model/XSS controls.
5. **P1 phạm vi/UX báo giá**: endpoint adjustPrice tồn tại, UI chỉ thấy trong screens cũ không có route import. Không tìm thấy PROPOSE/ACCEPT/REJECT ở hai route order/job đang dùng. Acceptance: xác nhận đây có phải yêu cầu duyệt; nếu có, nối UI thực + test xuyên ứng dụng; nếu không, ghi giới hạn rõ trong báo cáo.
6. **P2 legacy/typecheck**: 10 lỗi typed-route worker như trên; customer có placeholder `app/(user)/booking/confirm.jsx:5-10` nhưng flow hiện tại createBooking trực tiếp, chưa thấy gọi confirm; không coi placeholder này tự chặn booking chính. Acceptance: xác minh graph imports, ẩn/xóa/tách legacy hoặc hoàn thiện route thật.
7. **P2 web build**: JS bundle 1.47MB, cảnh báo >500kB; nên lazy load route nặng nếu cần demo mạng yếu; không coi đây là lỗi chức năng.
8. **P2 diễn đạt AI legacy**: `customer-app/src/screens/order/AcceptanceScreen.jsx:37-85` có demo orderId, ảnh Unsplash, fallback 94% và câu khẳng định đấu nối an toàn. Không thấy route thật import, nên không khẳng định sản phẩm đang hiện thông tin giả này. Route thực dùng OrderAcceptanceCard đúng hơn: ảnh thiếu hiện Chưa có ảnh, người dùng nghiệm thu thực. Acceptance: tài liệu không screenshot/claim component legacy; loại bỏ hoặc ghi nhãn nếu được mở lại.

## Chỉ số có thể tính và không thể tính

Pass rate assertion customer = 296/305 = 97.05%; worker = 363/379 = 95.78%; admin = 121/121 = 100%; cộng ba = 780/805 = 96.89%. Đây chỉ là tỷ lệ assertion đã chạy, loại trừ suite parse không chạy và không phải requirement Test Coverage, Verified Implementation Coverage hay tỷ lệ hoàn thành dự án. Các nhóm IMPLEMENTED nêu trên chưa đủ để gán VERIFIED cho toàn module.

## Điều kiện demo dự phòng

Nếu AI lỗi, dùng danh mục DB thủ công; nếu GPS quyền từ chối, hiển thị lỗi và cấp quyền tại thiết bị, không vẽ vị trí giả; nếu socket mất, refresh REST kiểm tra snapshot và log reconnect, không giả nhận đơn; nếu payment external chưa sẵn, dùng CASH/BANK_TRANSFER theo mô hình thực và giải thích xác nhận là khai báo nghiệp vụ, không phải gateway đã xác minh tiền. Không dùng mock success web làm dự phòng cho demo chính.

## Blast radius lỗi active-order phía customer-home backend

Agent chính xác minh `server/src/modules/customer-home/customer-home.service.js:getActiveOrder` dùng nhầm customer profile id và bộ status cũ. Phía app: `client/src/features/customer/services/customerHomeService.ts:26-28` gọi `/v1/customer/orders/active`; hook `useCustomerHome.ts:49-66` dùng kết quả này cho widget web (`client/src/pages/HomePage.jsx:29`, `CustomerPortalHome.tsx:85`). Lỗi này ảnh hưởng web portal/badge/widget active-order. Không tìm thấy mobile Customer gọi endpoint này: home `homeDataLoader.ts:54-72` chỉ token/catalog/voucher; lịch sử `app/(user)/(tabs)/orders.jsx:40` -> `src/services/storage/orderStorage.js:97` -> `orderService.getMyOrders()` -> GET `/orders`; detail `useOrderDetailSync.js:55` và booking recovery `useBooking.js:158` dùng GET `/orders/:id`. Không gán lỗi web widget thành chặn mobile chính khi chưa có bằng chứng runtime.
