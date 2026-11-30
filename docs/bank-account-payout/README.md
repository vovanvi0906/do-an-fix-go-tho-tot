> **Danh mục ngân hàng:** đã có sẵn 65 lựa chọn ngân hàng/chi nhánh tại Việt Nam, tự nạp các mã còn thiếu khi backend khởi động; không cần admin nhập từ đầu. Xem [BANK-CATALOG.md](BANK-CATALOG.md).

> **Luồng hiện hành theo yêu cầu mới:** Thợ chọn ngân hàng, nhập số tài khoản/tên chủ, kiểm tra và **Xác nhận lưu**. Không cần ảnh, OTP hoặc admin duyệt để lưu. Thông tin được hiển thị **Đã lưu · Chưa xác minh**, không được tự đánh dấu VERIFIED. SMS/private storage chỉ còn cần khi sử dụng các chức năng xác minh/thao tác bảo vệ riêng, không phải điều kiện của thao tác lưu. Các phần mô tả luồng proof/OTP bên dưới ghi lại thiết kế trước thay đổi này. Không cần migration mới cho thay đổi luồng lưu.

# Tài khoản ngân hàng & ranh giới chi trả FixGo

## A. Current Implementation Analysis

Đọc README, schema/migrations, worker eligibility, OTP/eSMS, auth guards,
Payment/Commission/Wallet/OrderWorkflow, Earnings, Support attachments/notifier,
admin router/menu và theme của worker-app. Không sửa Customer-app, Order FSM,
matching, FaceID hoặc công thức commission trong task này.

### Kết quả 14 câu hỏi nghiệp vụ

| Câu hỏi | Kết quả đối chiếu mã nguồn |
|---|---|
| 1. Phương thức thanh toán | `Payment.method` là chuỗi, mặc định VNPAY; adapter legacy chấp nhận method truyền vào. Tên phương thức trong schema không chứng minh một cổng thanh toán hoạt động. |
| 2. Tiền tới thợ hay nền tảng? | Chưa có chứng từ/cơ chế xác nhận custody đủ để kết luận nền tảng thực sự giữ tiền. Không suy diễn từ PAID hoặc COMPLETED. |
| 3. Có tiếp nhận tiền thật? | `PaymentClient` trả URL `payment-gateway.example.com`, webhook verifier luôn báo hợp lệ; đây là adapter giả lập, chưa phải dòng tiền đáng tin cậy. |
| 4. Payment Entity | Một payment/order; amount, commissionAmount, workerPayoutAmount, method, status, paidAt, paymentMethod, transactionCode và timestamps. |
| 5. Payout Entity | Chưa có bảng/module chi trả qua ngân hàng. |
| 6. Ý nghĩa PAYOUT hiện tại | `WalletTransaction.type=PAYOUT` là ledger ghi nhận trong ví; không phải bằng chứng chuyển khoản tới ngân hàng. |
| 7. Commission | Order có commissionPercent/commissionRate; CommissionRecord lưu gross/rate/commission/workerEarnings. Legacy PaymentsService dùng `commissionPct || 0.15`, chưa thống nhất với schema. Giữ nguyên, không dùng để tạo khoản chuyển tiền. |
| 8. Đơn tiền mặt | Chưa có quy trình đối soát phí tiền mặt đầy đủ. Không tạo nghĩa vụ trả thêm thu nhập cho khoản khách đã trả trực tiếp. |
| 9. Tài khoản ngân hàng | Trước task chưa có; lượt triển khai trước tệp mới đã tạo bản một tài khoản. Task mở rộng tái sử dụng các bảng/version/audit đó. |
| 10. Nhà cung cấp xác minh/chuyển tiền | Không thấy integration chính thức đã hoạt động; không thêm bên thứ ba. Xác minh bằng chứng thủ công qua admin. |
| 11. Admin | Có RBAC ADMIN; trang payments/commissions còn placeholder. Bổ sung trang quản lý ngân hàng riêng, không tạo quyền xác nhận chuyển tiền. |
| 12. Earnings | Trước đây đọc tối đa 50 orders rồi cộng ở client; nay có API aggregate toàn bộ payment phù hợp, danh sách phân trang riêng. |
| 13. AWAITING_PAYMENT/COMPLETED | Customer nghiệm thu dẫn đến AWAITING_PAYMENT. COMPLETED yêu cầu payment PAID, paidAt, ledger PAYOUT của đúng thợ, amount khớp đơn và payoutAmount khớp ledger. Không thay các guard này. |
| 14. Thất bại/hoàn tiền | Chưa có quy trình xác nhận gateway/refund/reconciliation đủ để phát sinh chi trả an toàn. Đây là blocker payout. |

Nguồn: `server/src/modules/payments/{payments.service,payments.repository,payments.controller}.js`,
`server/src/infrastructure/external/payment/payment.client.js`,
`server/src/modules/orders/{orders.service,order-workflow.service}.js`,
`server/prisma/schema.prisma`, `worker-app/app/(worker)/(tabs)/earnings.jsx`.
PaymentsModule legacy còn chưa được đăng ký trong AppModule; repository legacy
có các tên field chưa khớp schema hiện hành. Không kích hoạt module này để làm payout.

## B. Architecture Decisions

- Tái sử dụng `Bank`, `WorkerBankAccount`, `WorkerBankAccountVersion`,
  `BankAccountAudit` từ phần giai đoạn 1; nâng cấp lên nhiều tài khoản.
- Giới hạn active lấy từ `BANK_ACCOUNT_MAX_ACTIVE`, mặc định 3. Không hạn chế
  nhận/làm đơn khi thiếu ngân hàng. Không có ví/nạp/rút tiền mới.
- Mỗi tài khoản có `currentVersion` đã duyệt và `latestVersion` mới nhất. Sửa
  thông tin tạo bản PENDING mới, không sửa payload bản cũ. Khi bị từ chối, bản
  đã duyệt trước đó vẫn được giữ nguyên. Thông tin mới không kế thừa VERIFIED.
- Xác minh: ảnh sở hữu private + admin đối chiếu + ghi chú ít nhất 10 ký tự +
  xác nhận đã kiểm tra. Có reviewer/time/method. `MANUAL_EVIDENCE_REVIEW` được
  trình bày là xác minh thủ công, không phải ngân hàng xác nhận tự động.
- Chỉ current version VERIFIED có verificationMethod mới được đặt mặc định.
  Dữ liệu được duyệt ở luồng cũ nhưng không có bằng chứng/method không tự trở
  thành mặc định. Người thợ cần gửi phiên bản có bằng chứng để xác minh lại.
- OTP **FixGo**, không phải OTP ngân hàng. Tái sử dụng bộ sinh OTP và eSMS hiện
  có; namespace/hash riêng, buộc identity, số điện thoại từ DB, hành động,
  account/revision, payload và evidence. Một mã không dùng để sửa nội dung khác.
- Số tài khoản AES-256-GCM, IV ngẫu nhiên và AAD workerId. Key 32-byte base64 từ
  environment, không dùng Base64 làm mã hóa và không fallback JWT secret. HMAC
  có domain separation dùng để kiểm tra trùng; không trả ciphertext/fingerprint.
- Row lock worker/user làm tuần tự các thao tác của cùng thợ; revision chặn
  update/review cũ. Unique identity reservations chống trùng; partial unique
  index bảo đảm tối đa một default active. Không chọn default ngẫu nhiên.
- Soft inactive, giữ versions/audits. Inactive default để trạng thái không có
  default. Các thao tác default/deactivate đều cần OTP FixGo và xác nhận UI.
- Socket dùng namespace `/orders` và room `user:<authenticated userId>` hiện có,
  phát sau commit. Audit event IDs là nguồn thông báo durable, retry idempotent
  không sinh lại event. Không tuyên bố có push notification.
- **Không xây Payout Entity hoặc payout UI/API giả.** Chưa có trusted custody,
  nghĩa vụ chi trả, provider reconciliation hay refund policy để kích hoạt.

## C. Implementation Summary

Worker-app có danh sách tài khoản, form thêm/sửa, tìm ngân hàng có/không dấu,
ảnh bằng chứng, bước kiểm tra và OTP, trạng thái/lý do, lịch sử version, default,
inactive và xác nhận chạy được cả web/native. Dữ liệu nhạy cảm chỉ giữ trong
state tạm; không có offline queue hoặc AsyncStorage cho số tài khoản/bằng chứng.
Đổi tài khoản đăng nhập hủy kết quả cũ bằng keyed scope/generation checks.

Admin có catalog thực do backend quản lý, quy tắc độ dài tùy ngân hàng, lọc
trạng thái/ngân hàng/thời gian, tìm tên, sort, phân trang, xem phiên bản/current,
xem số đầy đủ có audit, bằng chứng private và duyệt/từ chối với điều kiện backend.
Catalog ban đầu trống; admin cấu hình các ngân hàng thực FixGo hỗ trợ, không seed
ngân hàng/giao dịch giả vào database dự án.

Thông báo ngân hàng hiển thị trong tab Notifications, đọc audit đã commit của
chính người dùng; socket/reconnect refetch và navigation tới Bank Account.
Earnings lấy aggregate server-side trên toàn bộ payment PAID của orders COMPLETED
trong khoảng chọn, danh sách 20 dòng/trang. Không cộng payout vào earnings và
không đổi cách tính commission.

## D. Database Changes và tình trạng môi trường

| Migration | Nội dung | Trạng thái DB dự án |
|---|---|---|
| `20261130010000_worker_bank_accounts` | Catalog, bank account, versions và audit | Đã áp local ở lượt giai đoạn 1 **trước khi nhận tệp yêu cầu mới**. Không sửa checksum/file đã áp. |
| `20261130030000_bank_account_management` | Active/default, bằng chứng, identity reservation, action idempotency, verification method/note, audit status/correlation | **Chưa áp** lên ondemand_db hoặc database dùng chung. Chỉ kiểm thử trên DB test mới. |

Bảng: `banks`, `worker_bank_accounts`, `worker_bank_account_versions`,
`bank_account_audits`; mở rộng thêm `bank_account_identities`,
`bank_account_action_requests`, `bank_account_evidence`.

FKs Restrict bảo toàn lịch sử. Unique clientRequestId, account/version,
worker/fingerprint, current/latest pointers; index worker/active, status/date,
audit/version/date. SQL có partial unique default và CHECK default phải active
và có currentVersion. Prisma chưa biểu diễn partial index nên cần giữ SQL migration.
Migration nâng cấp bỏ unique index một tài khoản/worker để cho phép nhiều tài khoản,
không bỏ cột/bảng hoặc dữ liệu tài chính.

Test runner yêu cầu một database local mới, rỗng, tên
`fixgo_bank_disposable_<suffix>`; từ chối target khác hoặc DB đã có bảng. Chỉ chạy
forward migrations, không reset schema, không chạy rollback và không dùng DB dự án.
Giữ lại fixture user từ baseline để kiểm tra tương thích dữ liệu có sẵn.

Có thay đổi module worker-services đồng thời trong working tree. Không thay,
áp migration hoặc nhận quyền sở hữu các thay đổi đó. Kiểm tra bank migration độc
lập với schema/module đang được phát triển song song.

## E. API Contracts

Tất cả route dưới `/api`, Bearer JWT; guard đọc role/status từ DB, không tin workerId
trong request. Response `{success:true,data:...}`. Payload được validate tường minh
vì JS `@Bind` không có TypeScript parameter metadata. Sensitive responses `no-store`.

| Method | Endpoint | Quyền và nội dung |
|---|---|---|
| GET | `/banks` | WORKER/ADMIN; catalog active, không có dữ liệu tài khoản |
| GET | `/workers/me/bank-accounts` | WORKER; profileFullName, maskedPhone, maxAccounts, accounts, payoutSupported=false |
| GET | `/workers/me/bank-accounts/:id` | WORKER owner; current/latest, revision, active/default, 20 phiên bản gần nhất |
| POST | `/workers/me/bank-accounts/evidence` | WORKER; multipart `evidence`, một JPG/PNG/WebP ≤5MB; trả id/expiry |
| GET | `/workers/me/bank-accounts/evidence/:id` | WORKER owner; URL private ngắn hạn, từ chối expired/khác owner |
| POST | `/workers/me/bank-accounts/otp` | WORKER; bankId, accountNumber string, holderName, evidenceId, expectedRevision, optional accountId/defaultRequested |
| POST | `/workers/me/bank-accounts` | WORKER; payload trên + challengeId/code/clientRequestId; tạo hoặc version-update |
| POST | `/workers/me/bank-accounts/action-otp` | WORKER; accountId, action DEFAULT/DEACTIVATE, expectedRevision |
| POST | `/workers/me/bank-accounts/actions` | WORKER; payload action + challengeId/code/clientRequestId |
| GET | `/workers/me/bank-accounts/events?page=1` | WORKER; audit notifications của chính mình, 20/trang |
| GET | `/workers/me/earnings?from=ISO&to=ISO&page=1` | WORKER; aggregate và danh sách payment đã ghi nhận; không có balance/payout |
| GET/POST | `/admin/banking/banks` | ADMIN; đọc/thêm catalog, không có bên thứ ba |
| PATCH | `/admin/banking/banks/:id` | ADMIN; code/name/isActive/accountLengths; lưu audit |
| GET | `/admin/banking/reviews` | ADMIN; status/page/search/bankId/from/to/sort |
| GET | `/admin/banking/versions/:id` | ADMIN; masked details, current, evidenceId, audit và revision |
| POST | `/admin/banking/versions/:id/reveal` | ADMIN; full account number để đối soát, tạo REVEALED audit |
| GET | `/admin/banking/evidence/:id` | ADMIN; chỉ proof đã gắn version, URL private còn hạn, tạo audit |
| POST | `/admin/banking/versions/:id/review` | ADMIN; decision/revision/reason hoặc ownershipConfirmed/evidenceReviewNote |

Giữ alias singular `/workers/me/bank-account` để tương thích route giai đoạn đầu;
worker-app dùng plural. API reference của đề bài là tham chiếu; thao tác active/default
được gom vào actions để dùng chung step-up/idempotency. Không có API payout chưa hỗ trợ.

Mã lỗi: 400 validation/OTP/thiếu proof; 401 không có session; 403 sai role; 404
không thuộc owner hoặc tài nguyên không có; 409 revision/identity/limit/conflict;
410 proof hết hạn; 503 thiếu key/template hoặc schema migration chưa sẵn sàng.
Không trả Prisma query hoặc dữ liệu tài khoản trong lỗi schema.

## F. Security Verification

- JWT + RBAC + ownership trên mọi thao tác, không nhận identity từ body.
- Account number giữ dạng string, bảo toàn số 0 đầu; bank-specific length list
  chỉ khi admin cấu hình quy tắc tin cậy. Mặc định guard tổng quát 6–32 digits.
- Chuẩn hóa dấu tiếng Việt, khoảng trắng, case để đối chiếu tên; không xem đây là
  proof sở hữu. Admin cần ảnh và ghi chú đối soát, không chỉ checkbox/tên.
- AES-GCM owner-bound/tamper detection, HMAC duplicate scope, key không trong source.
- Masked lists/events/logs; full number chỉ qua admin reveal endpoint có audit,
  UI tự ẩn sau 60 giây. Notes có chuỗi ≥6 số được che trước khi lưu/hiển thị.
- OTP hash-only Redis, TTL 180s, cooldown 60s, 5 lần thử, giới hạn 10 lần gửi/giờ.
  Claim gắn clientRequestId; cùng request retry sau lỗi DB có thể tiếp tục trong TTL,
  request khác không được tái dùng OTP. Request đã commit có dedupe trong DB.
- Evidence tái sử dụng Cloudinary private storage của Support, MIME/size/magic-byte
  validation; server không nhận URL bên thứ ba thay file upload. Quyền owner/admin,
  expiry và signed URL ngắn hạn. Không có public evidence URL trong danh sách.
- UI không xác nhận mutation offline và giữ form để retry. Không đưa OTP/số tài
  khoản vào local queue. Session change loại dữ liệu/request của tài khoản trước.

Hạn chế production: cần secret manager/backup và quy trình rotation/re-encryption;
expiry truy cập bằng chứng đã có, nhưng lifecycle xóa binary hết hạn trên storage
cần vận hành/cấu hình riêng. Chưa tuyên bố sẵn sàng production hay đạt chứng nhận.

## G. Files Changed

Danh sách đầy đủ từng file và mục đích: [FILES.md](FILES.md).

- `server/prisma/schema.prisma`: bank models/relations; giữ các phần worker-services khác.
- `server/prisma/migrations/20261130010000_worker_bank_accounts/migration.sql`: migration giai đoạn đầu.
- `server/prisma/migrations/20261130030000_bank_account_management/migration.sql`: nâng cấp forward chưa áp shared DB.
- `server/prisma/rollback/worker_bank_accounts.sql`: tài liệu SQL rollback **bản đầu**; không chạy sau bản multi-account hoặc trên DB có dữ liệu nếu chưa backup/được duyệt.
- `server/src/modules/bank-accounts/`: controllers/module/service, access, policy,
  crypto, OTP, notifier, evidence, earnings, database filter/privacy interceptor,
  DTO/validation và security tests.
- `server/src/modules/auth/esms.service.js`: purpose SMS riêng, template được duyệt,
  timeout ngân hàng; giữ luồng registration hiện có.
- `server/src/app.module.js`, `server/package.json`, `server/.env.example`: đăng ký/config/test script.
- `server/scripts/test-bank-accounts-disposable.cjs`, `server/test/bank-accounts/`: forward-only integration/security/migration tests.
- `worker-app/src/features/bank-account/`: screen/parts/service, notifications,
  earnings hook và tests.
- `worker-app/app/(worker)/bank-account.jsx`, `(worker)/_layout.jsx`: route ngân hàng.
- Profile/Earnings/Notifications tabs: navigation, aggregate và inbox ngân hàng.
- `worker-app/src/components/layout/index.js`: keyboard taps cho form.
- `worker-app/__tests__/workerTabsData.test.js`: regression contract earnings aggregate.
- `client/src/features/banking/`: admin service/page/tests.
- `client/src/routers/{routes.jsx,menuConfig.js}`, `client/vitest.config.js`: route/menu/test discovery.
- `scripts/qa-bank-worker-web.cjs`: browser fixture test, chặn toàn bộ API/socket bên ngoài.
- `docs/bank-account-payout/`: báo cáo và triển khai. Không sửa tài liệu/task của agent khác.

## H. BANK-01 đến BANK-20

| Task | Status | Kết quả |
|---|---|---|
| BANK-01 | DONE | Danh sách/chi tiết, theme, safe area, điều hướng |
| BANK-02 | DONE | Thêm có proof và OTP FixGo, không fake success |
| BANK-03 | DONE | Catalog admin, tìm có/không dấu; không seed dữ liệu giả |
| BANK-04 | DONE | Frontend/backend validation, string giữ số 0 đầu, duplicate/limit |
| BANK-05 | DONE | Quy trình admin kiểm tra bằng chứng thủ công, method rõ ràng |
| BANK-06 | DONE | PENDING/VERIFIED/REJECTED, superseded versions, active riêng |
| BANK-07 | DONE | Default hợp lệ, step-up, transaction + partial unique index |
| BANK-08 | DONE | Version mới, giữ current cũ, xác minh lại |
| BANK-09 | DONE | Inactive, giữ lịch sử, bỏ default an toàn; chưa có payout đang xử lý để tác động |
| BANK-10 | PARTIAL | Encryption/masking/private proof/RBAC hoàn thành; production key lifecycle và storage retention cần vận hành |
| BANK-11 | DONE | Catalog + review filters/detail/proof/reveal/audit |
| BANK-12 | BLOCKED | Chưa có payout thực tế; không tạo màn hình/lịch sử giả |
| BANK-13 | PARTIAL | Audit dòng tiền + aggregate earnings hoàn thành; custody/settlement/payout chưa đủ điều kiện |
| BANK-14 | DONE | Durable bank events + WebSocket/refetch/navigation; không có push |
| BANK-15 | DONE | Append-only audit cho submit/review/reveal/evidence/default/inactive |
| BANK-16 | DONE | Migrations chuẩn bị, forward test compatibility; bản mở rộng không áp shared DB |
| BANK-17 | DONE | Profile/Earnings navigation, aggregate toàn bộ, refetch |
| BANK-18 | DONE | Row lock/revision/unique/idempotency cho ngân hàng; không tạo payout trùng vì chưa kích hoạt payout |
| BANK-19 | DONE | Loading/empty/error/retry, form giữ khi lỗi, không mutation offline giả |
| BANK-20 | PARTIAL | Unit/integration/security/regression/build có; native/provider thật chưa xác minh |

## I. Testing Results

Kết quả lệnh và số lượng cuối được bổ sung ở cuối báo cáo. Không dùng tài khoản
ngân hàng thật, không SMS thật, không chuyển tiền thật trong test. Provider SMS/
storage được thay bằng test doubles chỉ trong test modules; production không có bypass.

## J. Remaining Issues / Payout Integration Contract

Payout bị chặn bởi thiếu trusted payment custody, provider webhook verification,
settlement nghĩa vụ theo payment method, refund/dispute policy, payout provider
và reconciliation. Không được suy diễn PAID/ledger credit là chuyển tiền thành công.

Khi nghiệp vụ được xác nhận, contract cần: obligation duy nhất theo nguồn tiền
đã đối soát; amount do server quyết định; payment trực tiếp/cash không tự sinh
nghĩa vụ trả thêm; payout dùng immutable bankAccountVersionId và snapshot mã hóa,
không đọc đích nhận từ profile hiện tại sau khi tạo; unique obligation chống trả
trùng; unknown result phải reconciliation trước retry; SUCCESS cần chứng từ/reference
đáng tin cậy. Không có schema/API ghi nhận chi trả giả trong bản hiện tại.

Cần cấu hình catalog thực, SMS template được duyệt, Cloudinary private và migration
trước khi demo đầy đủ trên môi trường dự án. Không tự tích hợp lookup/chuyển khoản
bên thứ ba chưa được phê duyệt. Không có chứng nhận bảo mật/tuân thủ được tự tuyên bố.

## K. Deployment Instructions

Xem [DEPLOYMENT.md](DEPLOYMENT.md). Không tự áp migration mới vào database dự án.

### Kết quả kiểm tra đã chạy

- Migration/security integration trên PostgreSQL/Redis thật trong DB test mới:
  **10/10 đạt**, gồm forward compatibility/no drift, JWT/RBAC, proof bytes/owner/
  expiry, OTP binding/expiry/attempts, idempotent concurrent submit, manual review
  với bằng chứng/ghi chú, hai admin tranh chấp, max/duplicate/default/inactive,
  durable notifications đúng owner, aggregate **55 payment** qua nhiều trang.
- Security unit: **3/3 đạt** (AES-GCM random IV, owner binding/tampering, thiếu key
  fail closed, tên có/không dấu và identity injection).
- Worker tests tập trung: **12/12 đạt** (bank screen + notifications + tab contract).
- Toàn bộ worker-app: **34 suites/233 tests đạt; 2 suites/6 tests lỗi** ở
  `faceScreen.test.js`, `faceNavigation.test.js`, ngoài thay đổi ngân hàng.
- Toàn bộ backend ở lần kiểm tra: **29 suites/318 tests đạt; 1 suite/3 tests lỗi**
  tại `face-worker-flow.spec.js`. Đối chiếu HEAD trong thư mục riêng có cùng 3 lỗi.
- Admin: **13 files/62 tests đạt**, gồm 4 test banking UI.
- Typecheck worker: **11 lỗi route cũ** trong HomeScreen/useSelectServiceWizard/
  PriceEstimateScreen, không có lỗi mới trong module ngân hàng.
- ESLint phần backend mới và eSMS: đạt, không chạy auto-fix toàn repository.
- Backend Babel build, admin Vite build, worker Expo web + Android export: đạt.
  Export không thay cho native APK/iOS compilation.
- Browser Chromium viewport 390×844: **đạt** thêm tài khoản + upload + OTP +
  pending, đặt default có step-up, inactive có step-up; không JS exception,
  không gọi payout. Toàn bộ API/WebSocket được intercept bằng fixture, không SMS,
  storage hoặc ngân hàng thật. Kiểm tra backend thật được thực hiện riêng ở trên.
- `git diff --check`: đạt. Chưa chạy manual native/device/provider production.

Ảnh **fixture trên web**, không phải giao dịch ngân hàng thật:
[Chờ xác minh](screenshots/worker-pending-fixture.png) ·
[Mặc định đã xác minh theo fixture](screenshots/worker-default-fixture.png).

Lặp browser test sau khi export (cần dev dependencies của client/Chromium):

```sh
node scripts/qa-bank-worker-web.cjs /tmp/fixgo-bank-final-export
```

Artifacts mặc định ở `/tmp/fixgo-bank-web-qa`; không inject fixture vào production.


## Kiểm thử cập nhật luồng nhập → xác nhận lưu

- 6/6 test UI ngân hàng/thông báo đạt: không proof/OTP/phone để lưu, chờ backend,
  retry giữ idempotency key, không lộ dữ liệu khi đổi session.
- 11/11 integration tests trên DB test mới đạt, gồm thêm/sửa không ảnh, OTP hoặc
  phone nhưng vẫn mã hóa/masking, giữ số 0 đầu, chống request trùng và không tự VERIFIED.
- Browser fixture test đạt luồng nhập → xác nhận lưu → “Đã lưu · Chưa xác minh”.
- Backend build/lint và Expo export web/Android đạt. Không áp migration mới.
- Thao tác mặc định/ngừng sử dụng và xác minh thủ công riêng vẫn giữ quy tắc bảo vệ;
  thay đổi lần này chỉ đơn giản hóa việc nhập và lưu thông tin.
