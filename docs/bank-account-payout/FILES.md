# Files thuộc task ngân hàng

Không nhận quyền sở hữu thay đổi worker-services/orders/FaceID của task đồng thời.

| File | Mục đích |
|---|---|
| `client/src/features/banking/BankAccountsPage.jsx` | Admin catalog/review/filter/proof/reveal và concurrent revision. |
| `client/src/features/banking/BankAccountsPage.test.jsx` | Kiểm thử/regression hoặc cấu hình test thuộc chức năng này. |
| `client/src/features/banking/bankingService.js` | Admin API client và thông báo lỗi. |
| `client/src/routers/menuConfig.js` | Đăng ký route/menu, giữ các route khác. |
| `client/src/routers/routes.jsx` | Đăng ký route/menu, giữ các route khác. |
| `client/vitest.config.js` | Kiểm thử/regression hoặc cấu hình test thuộc chức năng này. |
| `docs/bank-account-payout/DEPLOYMENT.md` | Báo cáo, kết quả kiểm thử hoặc hướng dẫn triển khai. |
| `docs/bank-account-payout/FILES.md` | Báo cáo, kết quả kiểm thử hoặc hướng dẫn triển khai. |
| `docs/bank-account-payout/README.md` | Báo cáo, kết quả kiểm thử hoặc hướng dẫn triển khai. |
| `docs/bank-account-payout/screenshots/worker-default-fixture.png` | Ảnh browser với fixture, không phải tài khoản/giao dịch thật. |
| `docs/bank-account-payout/screenshots/worker-pending-fixture.png` | Ảnh browser với fixture, không phải tài khoản/giao dịch thật. |
| `scripts/qa-bank-worker-web.cjs` | Browser fixture E2E, chặn mọi API/WebSocket bên ngoài. |
| `server/.env.example` | Cấu hình, đăng ký module hoặc script migration/test an toàn. |
| `server/package.json` | Cấu hình, đăng ký module hoặc script migration/test an toàn. |
| `server/prisma/migrations/20261130010000_worker_bank_accounts/migration.sql` | Migration/rollback được bàn giao; xem trạng thái áp dụng trong báo cáo. |
| `server/prisma/migrations/20261130030000_bank_account_management/migration.sql` | Migration/rollback được bàn giao; xem trạng thái áp dụng trong báo cáo. |
| `server/prisma/rollback/worker_bank_accounts.sql` | Migration/rollback được bàn giao; xem trạng thái áp dụng trong báo cáo. |
| `server/prisma/schema.prisma` | Models/relations ngân hàng; giữ phần thay đổi đồng thời của module khác. |
| `server/scripts/test-bank-accounts-disposable.cjs` | Kiểm thử/regression hoặc cấu hình test thuộc chức năng này. |
| `server/src/app.module.js` | Đăng ký BankAccountsModule. |
| `server/src/modules/auth/esms.service.js` | Mẫu OTP ngân hàng riêng và timeout, không đổi registration purpose. |
| `server/src/modules/bank-accounts/bank-account-evidence.service.js` | Upload/read bằng chứng private, access/expiry và quota. |
| `server/src/modules/bank-accounts/bank-account-otp.service.js` | OTP FixGo riêng theo owner/payload/action, rate limit và claim idempotent. |
| `server/src/modules/bank-accounts/bank-account.access.js` | Kiểm tra account worker/admin và khóa owner. |
| `server/src/modules/bank-accounts/bank-account.crypto.js` | AES-GCM và HMAC, key từ environment. |
| `server/src/modules/bank-accounts/bank-account.notifier.js` | Phát socket event sau commit vào room đúng user. |
| `server/src/modules/bank-accounts/bank-account.policy.js` | Business configuration và che notes. |
| `server/src/modules/bank-accounts/bank-account.security.spec.js` | Kiểm thử/regression hoặc cấu hình test thuộc chức năng này. |
| `server/src/modules/bank-accounts/bank-account.validation.js` | Validation tường minh cho JS DTO và chuẩn hóa tên. |
| `server/src/modules/bank-accounts/bank-accounts.controller.js` | Cấu hình, đăng ký module hoặc script migration/test an toàn. |
| `server/src/modules/bank-accounts/bank-accounts.module.js` | Cấu hình, đăng ký module hoặc script migration/test an toàn. |
| `server/src/modules/bank-accounts/bank-accounts.service.js` | Nghiệp vụ ownership, version, limit, duplicate, default/inactive và admin review. |
| `server/src/modules/bank-accounts/bank-database.filter.js` | Lỗi Prisma an toàn, không lộ dữ liệu/query. |
| `server/src/modules/bank-accounts/bank-earnings.service.js` | Aggregate toàn bộ payment được ghi nhận và phân trang. |
| `server/src/modules/bank-accounts/bank-privacy.interceptor.js` | Cache-Control no-store cho response nhạy cảm. |
| `server/src/modules/bank-accounts/dto/bank-account.dto.js` | Swagger và validation contract. |
| `server/test/bank-accounts/bank-accounts.integration.js` | Kiểm thử/regression hoặc cấu hình test thuộc chức năng này. |
| `server/test/bank-accounts/jest.config.cjs` | Cấu hình, đăng ký module hoặc script migration/test an toàn. |
| `worker-app/__tests__/workerTabsData.test.js` | Kiểm thử/regression hoặc cấu hình test thuộc chức năng này. |
| `worker-app/app/(worker)/(tabs)/earnings.jsx` | Tích hợp tài chính/ngân hàng vào tab hiện có. |
| `worker-app/app/(worker)/(tabs)/notifications.jsx` | Tích hợp tài chính/ngân hàng vào tab hiện có. |
| `worker-app/app/(worker)/(tabs)/profile.jsx` | Tích hợp tài chính/ngân hàng vào tab hiện có. |
| `worker-app/app/(worker)/_layout.jsx` | Đăng ký route/menu, giữ các route khác. |
| `worker-app/app/(worker)/bank-account.jsx` | Route tới màn quản lý ngân hàng. |
| `worker-app/src/components/layout/index.js` | Keyboard taps cho form trong ScreenContainer. |
| `worker-app/src/features/bank-account/BankAccountParts.jsx` | Picker ngân hàng và hiển thị version theo theme. |
| `worker-app/src/features/bank-account/BankAccountScreen.jsx` | Danh sách/form/evidence/OTP/default/inactive và scope isolation. |
| `worker-app/src/features/bank-account/BankAccountScreen.test.jsx` | Kiểm thử/regression hoặc cấu hình test thuộc chức năng này. |
| `worker-app/src/features/bank-account/BankNotifications.jsx` | Inbox audit ngân hàng, socket refetch và navigation. |
| `worker-app/src/features/bank-account/BankNotifications.test.jsx` | Kiểm thử/regression hoặc cấu hình test thuộc chức năng này. |
| `worker-app/src/features/bank-account/bankAccountService.js` | Worker API client, multipart evidence và các status helpers. |
| `worker-app/src/features/bank-account/useRecordedEarnings.js` | Query earnings theo kỳ/trang, đổi range khi qua ngày. |
