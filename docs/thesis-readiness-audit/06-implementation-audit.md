# Audit hiện thực theo module

## Cách đánh giá

Checklist 26 outcome khảo sát ban đầu; RTM chính đã đổi thành 18 outcome ở [02](02-requirement-traceability-matrix.md) là mẫu tạm chưa approved. `IMPLEMENTED` chỉ có implementation trong acceptance hạn định; chưa coi là VERIFIED xuyên runtime. [working-apps](working-apps.md), [working-backend](working-backend.md), [AI](07-ai-evaluation.md) cung cấp route/action/source chi tiết. Không dùng số màn hình/API làm thước đo.

## Customer App

Auth/profile/catalog/create/cancel/tracking/review/support có wrapper API thật. Booking `src/features/booking/services/bookingService.js:24–47` yêu cầu orderId từ server; không tạo local success nếu request lỗi. Route `app/(user)/order/[id].jsx:38/199/202` dùng OrderAcceptanceCard/DirectPaymentCard thực, lấy snapshot qua useOrderDetailSync, ảnh thiếu hiện thông báo. AI scan yêu cầu khách xác nhận target/service, không tự gọi chọn dịch vụ từ một label.

Báo giá phát sinh: endpoint có, nhưng PROPOSE/ACCEPT thấy ở `src/screens/order/TrackingScreen.jsx` legacy; chưa truy vết vào route order đang dùng. **R11 PARTIAL**. AcceptanceScreen legacy có fallback94%/ảnh demo nhưng chưa thấy route import; không gán lỗi đó cho route chính. Lỗi AI backend R14 vẫn ảnh hưởng endpoint compare khi được gọi.

Auth/native tests là mock, Google/OTP/GPS/camera/Cloudinary trên máy thật NOT_VERIFIED. 9 assertion fail và 1 suite parse error cần phân loại. Không xóa test để hợp thức hóa mức hoàn tất.

## Worker App

Dashboard thật `app/(worker)/(tabs)/index.jsx` dùng profile/availability ACK, offers, active-order recovery. Job `[id].jsx` gọi transition backend, Face proof, BEFORE, Start, timer/AFTER/finish. `src/features/travel/travelTracking.js` gửi order-scoped GPS, lọc timestamp/accuracy/session, background khi được cấp quyền. Wallet/earnings/bank/service registration/support có route và API thật.

Chưa tìm thấy quote action trong route job hiện tại. Face/PAD experimental và chưa device proof→BEFORE→Start E2E. Test active-order có failure, chưa kết luận dashboard runtime hỏng; worker tsc10 lỗi thuộc customer-like legacy code, không tự gán cho worker dashboard route.

## Admin Web: menu, chi tiết và actions

Nguồn `client/src/routers/routes.jsx:63–82`, `working-apps.md::Admin Web`. Role gate UI và backend guard là hai lớp riêng.

| Module | Đường thực thi/action đã tìm thấy | Runtime mới |
|---|---|---|
| Dashboard | overview/activity/distribution API, error/loading | NOT_VERIFIED |
| User/customer/worker | list/search/filter/page/detail/create/update/delete/status/approve/reject trong user.service.js và UsersPage | NOT_VERIFIED; users không có test file riêng ở config chạy |
| Face review | pending/images/approve/reject + realtime | Unit UI PASS; inference accuracy không nằm ở test này |
| Worker services | request list/filter/detail/approve/reject/pause | Unit UI PASS |
| Categories/targets/services | CRUD/status/search/filter, target-service mapping, sync AI | NOT_VERIFIED live CRUD |
| Orders | list/filter/detail/cancel/status/financial evidence | Unit UI PASS; generic đổi state phải qua FSM |
| Payments/wallet | payments/ledger/reconcile, policy/bank/deposit review/adjust | Unit UI PASS, bank movement NOT_VERIFIED |
| Banking | evidence/version/create/update/review/reveal | Unit UI PASS |
| Commission | policy/summary/list/analytics/export | Unit UI PASS, chưa đối soát dữ liệu runtime |
| Disputes/support | summary/list/detail/from-order/message/workflow | Có implementation ticket, không giải quyết cạnh DISPUTED trong order FSM |
| Feedback/voucher/notifications | list/detail/reply/CRUD/read/realtime | Unit UI PASS |
| Reports/settings | overview/revenue/export/top-worker, GET/PATCH setting | Unit UI PASS |
| AI labs/symptoms | Routes ai01/symptoms/test-ai redirect | Không tính là menu AI admin đang sử dụng |

Không đánh giá CRUD là VERIFIED chỉ vì có page hoặc unit test render. Action xóa nghiệp vụ nhạy cảm cần riêng case authorization/history integrity trên DB test.

`client` còn có web customer và worker portal: `customerOrderService.js:54–81` tạo local order khi network lỗi; `worker.service.js:79–138` fallback accept/update local; profile fallback approved. Các route này thực reachable (`/`, `/services`, `/worker/dashboard`), cần ghi rõ phạm vi. **MOCK/PARTIAL ở nhánh web này**, không đánh đồng hai Expo apps hay toàn Admin Manager với mock.

## Backend, database và AI

- FSM tập trung, ACTIVE actor/ownership/action, lock worker→order và update status+updatedAt, history trong transaction. Guards media/face/quote/AFTER trước tiến trạng thái; evidence `OrderWorkflowService.transition`.
- Matching distance SQL, eligibility approved service, wallet, online; BullMQ mở vòng mới. Database thật vừa kiểm GPS2 case, không kiểm concurrency accept/payment.
- Direct CASH/BANK_TRANSFER settlement tính giá server, commission debit và ledger idempotency. Gateway thật **NOT_IMPLEMENTED trong runtime được import**; phạm vi chính thức chưa xác định, không tự gán ngoài đề tài.
- `getActiveOrder` customer-home dùng CustomerProfile.id thay User.id và status cũ (`:128`), **BROKEN theo đối chiếu schema/query**. Web widget gọi endpoint đó; mobile dùng GET `/orders`/`/orders/:id` nên không bị quy lỗi thay.
- AI compare **BROKEN**, fallback và empty-response bị tái hiện. Object recommendation có pipeline thật, model quality/runtime hạn chế; Face load đã test cục bộ, PAD chưa evaluated.

## Trace xuyên hệ thống AS-IS

| Bước | UI/API/code/DB | Quyền và lỗi | Bằng chứng mới / phần chưa biết |
|---|---|---|---|
| Chọn dịch vụ/AI | AiScanModal, booking catalog, diagnosis, Service* | active catalog/confirm selection; AI unknown cho chọn thủ công | Unit/contract; inference service chưa chạy |
| Tạo đơn | bookingService → POST orders → createOrder transaction → SEARCHING_WORKER/history/ISSUE | customer ACTIVE, giá lấy catalog, voucher lock | Unit; chưa DB create qua mobile |
| Tìm/nhận thợ | queue + matchNearbyWorkers → offer → accept → MATCHED | eligibility/wallet, worker/order lock, busy check | Unit; double-accept DB NOT_RUN |
| Di chuyển/đến nơi | job / travel record → history/snapshot → customer map | assigned worker/stage/accuracy/time; arrival rules | GPS DB2 case PASS; native background NOT_RUN |
| Face/BEFORE | capture/session/template/proof + Cloudinary → images | ARRIVED, scoped proof/resource/time | Load model/guards unit; real person/PAD/storage NOT_RUN |
| Khảo sát/báo giá | adjustPrice → history prefix | owner, pending/reject chặn Start | Backend có; reachable mobile UI PARTIAL |
| Start/làm/finish | FSM → IN_PROGRESS → AFTER → AWAITING_ACCEPTANCE | consume proof transaction, đúng timestamp ảnh | Unit; thiết bị NOT_RUN |
| AI compare | compareBeforeAfter → OrderImage.aiMatchScore | service error/{} vẫn .92/.9 PASS | **Lỗi đã tái hiện**, không quality verified |
| Khách nghiệm thu/tiền | acceptCompletion(CASH) hoặc pay method → settlement/COMPLETED | customer/admin stage, price+ledger invariant | Unit; không bank proof; mobile E2E NOT_RUN |
| Hoa hồng/thu nhập/Admin | Payment/CommissionRecord/WalletTransaction, event/refetch, admin finance | unique keys+worker lock, review role | Unit UI/backend; đối soát DB xuyên ứng dụng NOT_RUN |

Luồng chính có chuỗi implementation thực; **chưa có bằng chứng chạy trọn luồng hôm nay**. Không nói “hoạt động xuyên suốt” chỉ từ test mock và không nói “không chạy được” chỉ vì service đang tắt.

## Tỷ lệ theo mô tả đề tài người dùng

Scope đã cập nhật sang 18 Bxx tại02;26 Rxx chỉ checklist khảo sát phụ, không là mẫu số gốc. Các bảng ứng dụng phía trên mô tả code đang có, chưa mặc nhiên đồng nghĩa đáp ứng đầy đủ yêu cầu gốc.

| Phạm vi | IMPLEMENTED / mẫu gốc | Tỷ lệ source |
|---|---:|---:|
| Customer App | 5/10 | 50.0% |
| Worker App | 7/14 | 50.0% |
| Admin Web | 4/9 | 44.44% |
| Backend | 10/18 | 55.56% |
| AI Service | 0/4 | 0.0% |
| Toàn hệ thống | 10/18 | 55.56% |

Đặc biệt B07 PARTIAL: đề tài cần phân loại sự cố/hư hỏng, còn pipeline chủ yếu object/category→service. B11 NOT_IMPLEMENTED: active settlement không credit thu nhập ròng vào ví như mô tả; B12 mới rút ví vận hành. B17 chưa có chat Customer–Worker; B16 chưa chứng minh đóng Order.DISPUTED khi giải quyết ticket. Worker có nút “Bỏ qua” offer tại dashboard:544, chưa có lịch sử decline riêng.

10/18 source outcomes có implementation hạn định; 5 PARTIAL, 1 BROKEN, 2 NOT_IMPLEMENTED. Không cộng partial và không gọi đây là runtime completion. Không tự đổi requirement về payout thành mô hình cash để coi hoàn thành.
