# Đánh giá thiết kế giải pháp

## AS-IS: kiến trúc và data flow

```mermaid
flowchart LR
 C[Customer Expo] -->|REST JWT| B[NestJS modular monolith]
 W[Worker Expo] -->|REST JWT| B
 A[Admin React] -->|REST JWT| B
 C <-->|Socket.IO orders| S[Orders Gateway]
 W <-->|Socket.IO orders| S
 A <-->|Socket.IO| S
 B --> P[(PostgreSQL / Prisma)]
 S --> P
 B --> Q[BullMQ radius expansion]
 Q --> R[(Redis)]
 S <--> R
 B -->|HTTP timeout tuỳ method| I[FastAPI / image pipelines]
 B --> O[Cloudinary media]
 W --> M[GPS / route provider]
```

`server/src/app.module.js:25` compose feature modules vào một process, không phải microservice cho từng domain. AI tách process Python; không có chứng cứ scale độc lập thực tế. `.github/workflows/test.yml` có mobile/backend jobs; chưa là pipeline deploy production. `docker-compose.yml:4/38/63` chỉ có PostGIS/Redis/AI, backend/web/mobile chạy host. Dockerfile AI tải dependencies/CLIP khi build; cold rebuild cần mạng. Không có số liệu RAM/latency để xác nhận các ước lượng README.

## Database: physical design đã tìm thấy

Nguồn `server/prisma/schema.prisma`: User:12; CustomerProfile:44; WorkerProfile:60; catalog:148–214; Order:275, history:336, images:349; payment:410, commission:429, worker wallet:444, ledger:470; biometric:654–802; support:909; ngân hàng:998; wallet request:1192; GPS:1248.

```mermaid
erDiagram
 User ||--o| CustomerProfile : profile
 User ||--o| WorkerProfile : profile
 User ||--o{ Order : customerId
 WorkerProfile o|--o{ Order : workerId
 ServiceCategory ||--o{ ServiceTarget : targets
 ServiceTarget o|--o{ Service : services
 Service o|--o{ Order : selected
 WorkerProfile ||--o{ WorkerService : approvedOffering
 Service ||--o{ WorkerService : offered
 Order ||--o{ OrderStatusHistory : changes
 Order ||--o{ OrderImage : photos
 Order ||--o| Payment : record
 Order ||--o| CommissionRecord : fee
 WorkerProfile ||--o| WorkerWallet : operatingBalance
 WorkerWallet ||--o{ WalletTransaction : ledger
 Order o|--o{ WalletTransaction : reference
 Order ||--o{ OrderTravelLocation : travel
 WorkerProfile ||--o{ BiometricTemplate : encrypted
 WorkerProfile ||--o{ BiometricProof : scopedProof
```

ERD rút gọn AS-IS; không thay toàn bộ ERD logical/physical. Order.customerId trỏ User, không CustomerProfile. Tiền dùng Decimal; wallet domain kiểm integer VND/range trước tính. Payment.orderId/CommissionRecord.orderId unique, ledger.idempotencyKey unique (`schema.prisma::WalletTransaction`); các điều kiện nghiệp vụ còn nằm ở service/SQL migrations. Kiểm tra GPS DB mới thành công, không chứng minh toàn bộ lịch sử migrations áp dụng trên database hiện hành.

Transaction và toàn vẹn: `OrderWorkflowService.transition:88–104` lock worker→order, check actor/ownership/edge, compare status+updatedAt trước update; history cùng transaction; event sau commit:330. `wallet.domain::postLedger/settleDirectPayment` ghi phí/bonus/payment/commission. Đơn và ledger có logic retry/idempotency; chưa fault-injection đa instance. `OrdersService.createOrder:248` enqueue sau DB commit, chưa outbox; crash giữa commit/enqueue có thể để đơn tìm kiếm không có scheduled expansion. Đây là **phân tích failure window**, chưa tái hiện runtime.

## Thiết kế chức năng và bảo mật

| Thành phần | Thiết kế trong code | Giới hạn và kiểm tra cần thêm |
|---|---|---|
| JWT/refresh/RBAC | JwtStrategy kiểm token type + User ACTIVE/role, RolesGuard | Secret có default trong auth.module:24; cần fail startup khi thiếu cấu hình production |
| Ownership | workflow.actor/authorize, travel.access; socket orderAccess | Không suy quyền REST bảo vệ mọi admin action chưa chạy runtime |
| Validation | main.js:27 ValidationPipe, input guards ở workflow/travel | JavaScript decorator metadata/DTO cần test HTTP; whitelist không tự đảm bảo mọi field |
| WebSocket | orders.gateway authenticate:110, orderAccess:123; state từ DB | Redis PubSub/multi-instance/reconnect chưa stress test |
| Face | encrypted versioned templates, session/nonce/proof, consume khi Start | Experimental PAD không tương đương liveness được đánh giá production; cần consent/retention/deletion evidence |
| Tài chính | Direct payment, worker operating wallet, ledger keys và locking | PAID là xác nhận nghiệp vụ; không xác nhận tiền ngoài ngân hàng; cần giải thích UI/report nhất quán |
| Media | BEFORE dùng proof/resource validation, AFTER theo stage | Orphan storage, retention, truy cập URL và SSRF cần review riêng; không khẳng định exploit khi chưa tái hiện |
| Deploy/network | CORS origin:true credentials:true ở main.js:18; data ports exposed | Local dev thuận tiện; production allowlist/TLS/secret configuration chưa có hồ sơ kiểm chứng |
| Privacy | Một số template dùng mã hóa và tránh log captures | Mobile AsyncStorage, web localStorage; chưa retention schedule/rotation signoff |

## UX và phục hồi

Có state loading/error, API wrappers, worker refetch focus/reconnect và customer tracking snapshot; cần test trên thiết bị với quyền camera/GPS, background/resume và đổi tài khoản. Xem apps survey và mobile failures: test UI lỗi không tự chứng minh runtime UI broken. Có web customer/worker legacy route giả thành công khi API lỗi; giới hạn demo vào app đúng không thay thế việc loại bỏ hành vi gây hiểu nhầm nếu các route đó thuộc scope.

**Solution Design Coverage chính thức: NOT_VERIFIED**, vì thiếu baseline approved và tài liệu thiết kế đồng bộ. Có bằng chứng kiến trúc/domain đủ để viết phần AS-IS, không đủ khẳng định >70% yêu cầu đã được thiết kế và duyệt.

## TO-BE tối thiểu

```mermaid
flowchart LR
 S[Compare service] --> G{Response hợp lệ và ảnh xử lý được?}
 G -->|Không| U[unavailable / inconclusive]
 G -->|Có| E[Chỉ số thay đổi ảnh, nêu giới hạn]
 U --> C[Khách xem ảnh và quyết định thủ công]
 E --> C
```

Ưu tiên sửa contract/fallback, kiểm request-validation, secret config và bằng chứng E2E. Giữ modular monolith; chưa có bằng chứng cần viết lại kiến trúc hay tách thêm microservices.
