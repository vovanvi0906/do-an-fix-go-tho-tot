# Help Center & Support Ticket — FixGo

Phạm vi: Worker-app (Help Center, FAQ, gửi/theo dõi yêu cầu), Backend `SupportModule`, Admin "Quản Lý Hỗ Trợ".
Backend thiết kế theo `requester` (WORKER hoặc CUSTOMER) để Customer-app tái sử dụng sau.

## 1. Kiến trúc

```
Worker-app ──HTTP──▶ /api/support/tickets*        ┐
Admin web  ──HTTP──▶ /api/admin/support/*         ├─ SupportModule (NestJS) ─ Prisma ─ PostgreSQL (support_*)
                                                   │        │
                                                   │        ├─ Cloudinary (type=private, signed URL 10 phút)
                                                   │        └─ OrderGateway /orders (Socket.IO có xác thực JWT)
Worker-app ◀── socket `support:ticket_updated` (room user:<id>)       ┘
Admin web  ◀── socket `support:ticket_updated` (room admin_orders_room)
```

- Không tạo WebSocket mới: dùng namespace `/orders` sẵn có (đã xác thực JWT, tự join `user:<id>`).
- Sự kiện chỉ phát **sau khi transaction commit** và **chỉ khi trạng thái thực sự thay đổi** (replay/idempotent không phát).
- Module không ghi vào Order / Payment / FaceID.

## 2. Database (migration `20261130000000_support_tickets`, chỉ thêm mới)

| Bảng | Ghi chú |
|---|---|
| `support_tickets` | `ticketCode` unique, `requesterId`+`clientRequestId` unique (chống gửi trùng), `version` (optimistic lock), `lastStaffActivityAt`/`requesterReadAt` (cờ "có cập nhật mới") |
| `support_messages` | `senderId`+`clientRequestId` unique (chống gửi trùng phản hồi) |
| `support_attachments` | `storageKey` unique (Cloudinary private), `messageId` nullable cho mở rộng |
| `support_ticket_histories` | audit: CREATED / STATUS_CHANGED / ASSIGNED, người thực hiện, ghi chú |

FK: người gửi/lịch sử/tin nhắn → `RESTRICT` (không mất lịch sử); `orderId`, `assignedAdminId`, `messageId` → `SET NULL`.
Index: requester+lastActivity, status+createdAt, assignedAdminId, orderId, createdAt.
Rollback: `server/prisma/rollback/support_tickets.sql` (chỉ xóa bảng/enum `support_*` — **mất dữ liệu hỗ trợ**, export trước).

## 3. FSM

```
OPEN ──Admin "Tiếp nhận"──▶ IN_PROGRESS ──Admin + nội dung giải quyết──▶ RESOLVED ──Admin hoặc người gửi xác nhận──▶ CLOSED
  └──Admin + lý do (trùng/không hợp lệ)──▶ CLOSED          RESOLVED ──Admin + lý do──▶ IN_PROGRESS (mở lại)
```
- Backend kiểm tra mọi transition (`domain/support-ticket-fsm.js`), client không gửi được trạng thái tùy ý.
- Cập nhật dùng `updateMany where {status, version}` → 2 admin cùng thao tác: một bên thành công, bên kia nhận 409.
- Gửi lại cùng trạng thái đích → trả về hiện trạng, không ghi history/không phát thông báo.
- Không thể phản hồi khi CLOSED (kiểm tra trong cùng transaction với insert).

## 4. API

Requester (`WORKER`, `CUSTOMER`) — `JwtAuthGuard + RolesGuard`, vai trò đọc lại từ DB:

| Method | Endpoint | Ghi chú |
|---|---|---|
| POST | `/api/support/tickets` | JSON hoặc multipart (`attachments` ≤3 ảnh JPG/PNG/WebP ≤5MB). Body: `category, subject(5–120), description(10–2000), orderId?, clientRequestId, technicalContext?` → `201 {duplicate, ticket}` |
| GET | `/api/support/tickets?status&page&limit` | chỉ ticket của mình, `{data, pagination}` |
| GET | `/api/support/tickets/:id` | `{ticket, messages}`; ticket người khác → 404 |
| GET | `/api/support/tickets/:id/messages?after=ISO` | chỉ lấy phản hồi mới |
| POST | `/api/support/tickets/:id/messages` | `{body, clientRequestId}` |
| POST | `/api/support/tickets/:id/read` | đánh dấu đã xem |
| POST | `/api/support/tickets/:id/close` | chỉ từ RESOLVED |

Admin (`ADMIN`):

| Method | Endpoint | Ghi chú |
|---|---|---|
| GET | `/api/admin/support/tickets?status&category&assignee=ALL\|ME\|UNASSIGNED&search&from&to&sortBy&sortOrder&page&limit` | `{data, pagination, stats}` — `stats` đếm trên toàn bộ dữ liệu khớp bộ lọc (trừ status) |
| GET | `/api/admin/support/tickets/:id` | kèm `histories`, thông tin liên hệ người gửi |
| POST | `/api/admin/support/tickets/:id/messages` | phản hồi |
| PATCH | `/api/admin/support/tickets/:id/status` | `{status, note?, expectedVersion?}` |
| PATCH | `/api/admin/support/tickets/:id/assign` | `{adminId \| null, expectedVersion?}` |
| GET | `/api/admin/support/assignees` | danh sách admin ACTIVE |

Lỗi chính: 400 validation (thông điệp tiếng Việt), 403 order không thuộc quyền / sai vai trò, 404 ticket không thuộc quyền, 409 transition sai / dữ liệu cũ / ticket đã đóng, 413 ảnh quá lớn, 429 >10 ticket/giờ, 502 lưu ảnh thất bại.

Socket `support:ticket_updated`: `{eventId, type, ticketId, ticketCode, status, at}` với `type` ∈ `SUPPORT_TICKET_CREATED | ASSIGNED | REPLIED | REQUESTER_REPLIED | STATUS_UPDATED`.

## 5. Bảo mật
- `requesterId`/`senderId` lấy từ JWT; field lạ trong body (vd. `requesterId`, `status`) → 400 (`forbidNonWhitelisted`).
- Ownership nằm trong câu truy vấn (`where {id, requesterId}`); biết id/mã ticket không đủ để truy cập.
- Liên kết đơn: thợ chỉ gắn đơn có `worker.userId = mình`; khách chỉ gắn đơn của mình.
- Ảnh: kiểm tra magic bytes phía server (không tin MIME/đuôi file), lưu Cloudinary `private`, chỉ trả URL ký hết hạn sau 10 phút cho người có quyền; upload lỗi/DB lỗi/trùng → xóa file đã tải (không file mồ côi).
- Báo lỗi kỹ thuật chỉ giữ whitelist: appVersion, buildNumber, platform, osVersion, screen, occurredAt.
- Người gửi thấy phản hồi từ "FixGo Hỗ trợ" (không lộ danh tính admin).

## 6. Worker-app
- Profile → "Trung tâm hỗ trợ" → `/(worker)/support` (tìm kiếm FAQ có/không dấu, 6 chủ đề, 39 câu hỏi đối chiếu code nghiệp vụ, thông báo khẩn cấp 113/114/115).
- `/(worker)/support/new` (từ Help Center, FAQ, hoặc Job Detail — tự gắn đơn và gợi ý loại vấn đề).
- `/(worker)/support/tickets` (lọc trạng thái phía server, tải thêm, kéo để làm mới, phân biệt lỗi/rỗng).
- `/(worker)/support/[id]` (phản hồi gửi/thất bại/thử lại, chỉ tải phản hồi mới khi có sự kiện, xác nhận đã giải quyết).
- `SupportNotificationListener` trong `(worker)/_layout.jsx`: thông báo trong ứng dụng khi admin phản hồi/đổi trạng thái (không có push nền).

## 7. Kiểm thử
| Lệnh | Nội dung |
|---|---|
| `cd server && npx jest src/modules/support` | FSM, presenter, sanitizer, filter |
| `cd server && SUPPORT_DISPOSABLE_DATABASE_URL=postgresql://…/fixgo_support_disposable npm run test:support:disposable` | baseline → migration (kiểm tra không drift) → 22 integration test HTTP/JWT/Postgres → rollback → áp lại |
| `node server/test/support/live-socket.e2e.cjs` | E2E thật với server chạy trên DB disposable (Socket.IO) |
| `cd worker-app && npx jest __tests__/support*` | FAQ, form, màn hình |
| `cd client && npx vitest run src/features/support` | Admin |

Script disposable từ chối mọi DB không phải `fixgo_support_disposable` trên loopback.

## 8. Triển khai
1. Sao lưu DB. 2. `cd server && npx prisma migrate deploy` (hoặc chạy `prisma/migrations/20261130000000_support_tickets/migration.sql`). 3. `npx prisma generate` và khởi động lại backend. 4. Build lại Admin web và Worker-app.
Cloudinary phải được cấu hình để đính kèm ảnh; nếu chưa có, ticket không kèm ảnh vẫn hoạt động (ảnh → 503 `STORAGE_NOT_CONFIGURED`).
