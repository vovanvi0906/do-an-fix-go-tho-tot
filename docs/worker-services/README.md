# Đăng ký & quản lý dịch vụ của thợ — FixGo

## 1. Hiện trạng trước khi làm (đã xác minh trong code)
- `PUT /api/workers/me/services` **xóa toàn bộ rồi tạo lại** (`deleteMany` + `createMany`) và **không kiểm tra trạng thái hồ sơ** → thợ APPROVED gọi trực tiếp là thay được dịch vụ ngay, không qua xét duyệt.
- `worker_services` không có trạng thái xét duyệt; Admin chỉ duyệt **hồ sơ** (`approveWorker` chỉ đổi `approvalStatus`).
- Matching (`OrdersService.matchNearbyWorkers`) lọc theo `worker_profiles.serviceCategoryIds` — mảng rỗng nghĩa là *mọi danh mục* — không dùng `worker_services`.
- Lúc nhận đơn (`OrderWorkflowService.transition → MATCHED`) chỉ kiểm tra "có ≥ 1 dịch vụ bất kỳ".
- Bật nhận việc chỉ kiểm tra `workerServices.length > 0`.
- Dịch vụ bị Admin tắt (`services.isActive=false`) vẫn được tính.

## 2. Mô hình trạng thái
`worker_services` có thêm `approvalStatus (PENDING|APPROVED|REJECTED)`, `requestedAt`, `reviewedAt`, `reviewedById`, `rejectionReason`, `version`; giữ `isAvailable` có sẵn làm cờ "đang nhận".

| Trạng thái hiển thị | Suy ra từ |
|---|---|
| PENDING / REJECTED | `approvalStatus` |
| ACTIVE | APPROVED + `isAvailable` + dịch vụ còn được cung cấp |
| INACTIVE | APPROVED + thợ tạm ngừng |
| DISABLED | APPROVED nhưng dịch vụ/danh mục/đối tượng bị nền tảng tắt |

"Còn được cung cấp" = `service.isActive` và `category.isActive` và (không có target hoặc `target.isActive`).

Luồng:
- **Hồ sơ lần đầu (giữ nguyên):** DRAFT/REJECTED → `PUT /workers/me/services` (dòng mới = PENDING) → nộp duyệt → Admin duyệt hồ sơ → các dịch vụ PENDING của hồ sơ chuyển APPROVED trong cùng transaction (audit `PROFILE_APPROVED`). Chỉ xảy ra khi hồ sơ *chuyển sang* APPROVED.
- **Đăng ký thêm (mới):** hồ sơ APPROVED → `POST /workers/me/service-requests` (bổ sung, không ghi đè) → PENDING → Admin duyệt/từ chối **từng dịch vụ**. Hồ sơ vẫn APPROVED.
- REJECTED → đăng ký lại → PENDING (lý do cũ giữ trong audit).
- Ngừng/kích hoạt lại: chỉ dịch vụ APPROVED; kích hoạt lại cần dịch vụ còn được cung cấp và hồ sơ APPROVED.
- `PUT /workers/me/services` nay trả 409 `SERVICE_LIST_LOCKED` khi hồ sơ PENDING/APPROVED.

## 3. Database
Migration `server/prisma/migrations/20261130020000_worker_service_approval` (chỉ thêm cột/bảng/enum):
- Cột mới trên `worker_services` + index `(approvalStatus, requestedAt)`, FK `reviewedById → users (SET NULL)`.
- Bảng `worker_service_audits` (REQUESTED, RESUBMITTED, APPROVED, REJECTED, PROFILE_APPROVED, DEACTIVATED, REACTIVATED; `workerId/serviceId` được sao lưu để lịch sử không mất khi dòng gốc bị xóa bởi luồng cũ).
- **Backfill có căn cứ:** `requestedAt = createdAt`; dịch vụ của hồ sơ **đã APPROVED** → APPROVED (được duyệt cùng hồ sơ, giữ nguyên quyền nhận việc hiện tại); hồ sơ DRAFT/PENDING/REJECTED → PENDING. `reviewedAt/reviewedById` để NULL vì không có dữ liệu thật. `isAvailable` giữ nguyên.
- Rollback: `server/prisma/rollback/worker_service_approval.sql` (giữ nguyên mọi dòng `worker_services`, xóa metadata xét duyệt và audit).

## 4. API
Thợ (`WORKER`, danh tính lấy từ JWT, không nhận `workerId`):

| Method | Endpoint | Ghi chú |
|---|---|---|
| GET | `/api/workers/me/services` | `{profileApprovalStatus, canRequest, isOnline, summary, data[]}`; mỗi dịch vụ có `status`, `rejectionReason`, `actions {deactivate, reactivate, resubmit}` do backend tính |
| GET | `/api/workers/me/service-catalog` | dịch vụ đang cung cấp (Danh mục, Đối tượng) + `registration` và `selectable` của tôi |
| POST | `/api/workers/me/service-requests` | `{serviceIds: [...]}` (1–20, không trùng) → `201 {requestedCount, status: "PENDING", items}` |
| PATCH | `/api/workers/me/services/:id/availability` | `{isAvailable}` → `{changed, item, activeCount, warning}` |

Admin (`ADMIN`):

| Method | Endpoint | Ghi chú |
|---|---|---|
| GET | `/api/admin/worker-service-requests?status=PENDING\|APPROVED\|REJECTED\|ALL&search&categoryId&page&limit` | chỉ đối tác đã APPROVED; `stats` trên toàn bộ dữ liệu khớp bộ lọc |
| GET | `/api/admin/worker-service-requests/workers/:workerId` | hồ sơ, toàn bộ dịch vụ, lịch sử |
| PATCH | `/api/admin/worker-service-requests/:id/approve` | `{expectedVersion?}` |
| PATCH | `/api/admin/worker-service-requests/:id/reject` | `{reason (5–500), expectedVersion?}` |
| POST | `/api/admin/worker-service-requests/bulk-approve` | `{ids (≤50)}`, xử lý từng yêu cầu độc lập |

Lỗi chính: 400 validation / dịch vụ không tồn tại hoặc ngừng cung cấp; 404 không thuộc quyền; 409 `WORKER_SERVICE_DUPLICATE`, `PROFILE_NOT_APPROVED`, `WORKER_SERVICE_ALREADY_REVIEWED`, `WORKER_SERVICE_STALE`, `WORKER_SERVICE_NOT_REACTIVATABLE`, `SERVICE_LIST_LOCKED`.

Socket (namespace `/orders` sẵn có): `worker-service:updated {eventId, type, workerServiceId, serviceName, reason, at}`, `type` ∈ `WORKER_SERVICE_REQUESTED | APPROVED | REJECTED | AVAILABILITY_CHANGED`. Phát sau commit, chỉ khi có thay đổi thật.

## 5. Điều phối (chỉ thêm kiểm tra tính hợp lệ, không đổi thuật toán/FSM)
Điều kiện chung ở `worker-services/domain/eligibility.js`: APPROVED + `isAvailable` + còn được cung cấp + đúng `order.serviceId` (đơn cũ không có `serviceId` → khớp theo `categoryId`).
- **Gửi đơn:** thêm `EXISTS(...)` vào SQL `matchNearbyWorkers` (giữ nguyên khoảng cách, GPS, online, bán kính).
- **Nhận đơn:** kiểm tra lại trong transaction đã khóa hàng `worker_profiles` → `WORKER_SERVICE_NOT_ELIGIBLE` nếu dịch vụ bị ngừng/tắt sau khi gửi đơn.
- **Bật nhận việc:** cần ≥ 1 dịch vụ đủ điều kiện (thay cho "có dịch vụ bất kỳ").
- Ngừng dịch vụ không hủy đơn, không đổi online/offline; nếu không còn dịch vụ hoạt động mà vẫn online, API trả `warning`.

## 6. Kiểm thử
| Lệnh | Nội dung |
|---|---|
| `cd server && npx jest src/modules/worker-services src/modules/workers` | domain + quy tắc bật nhận việc |
| `cd server && SVC_DISPOSABLE_DATABASE_URL=postgresql://…/fixgo_worker_services_disposable npm run test:worker-services:disposable` | dữ liệu legacy → migration/backfill → kiểm tra không drift → 21 integration test (HTTP/JWT/Postgres, SQL matching thật, transaction nhận đơn thật, duyệt hồ sơ thật) → rollback → áp lại |
| `node server/test/worker-services/live.e2e.cjs` | E2E trên server đầy đủ (DB disposable) |
| `cd worker-app && npx jest __tests__/myServices.test.js __tests__/workerApproval.test.js` | màn hình, tìm kiếm, form ban đầu |
| `cd client && npx vitest run src/features/worker-services` | trang Admin |

## 7. Triển khai
1. Sao lưu DB.
2. `cd server && npx prisma migrate deploy`. Thứ tự: `…support_tickets` → `…worker_bank_accounts` → `…worker_service_approval`.
3. `npx prisma generate`, khởi động lại backend.
4. Build lại Admin web và Worker-app.

Sau migration, kiểm tra `SELECT "approvalStatus", count(*) FROM worker_services GROUP BY 1;`.

## 8. Review & ổn định hoá (post-implementation)

### Mở rộng bán kính điều phối (SVC-FIX-01)
- **Lỗi gốc:** `OrderQueueService.processJob` gọi `ordersGateway.broadcastToNearbyWorkers`, hàm này không tồn tại trên `OrderGateway`. Guard `typeof … === 'function'` khiến lỗi bị nuốt im lặng: lịch sử đơn vẫn ghi "đã mở rộng lên 7km" nhưng không thợ nào nhận được đơn. Truy vấn tìm thợ nằm ở `OrdersService.matchNearbyWorkers`, mà queue không thể phụ thuộc vào `OrdersService` vì sẽ tạo vòng phụ thuộc.
- **Cách sửa:**
  - `OrdersService` tiêm `setExpansionHandler` vào queue.
  - `orders/radius-expansion.js` dùng lại `matchNearbyWorkers` (đã có điều kiện online, duyệt hồ sơ, GPS, dịch vụ hợp lệ) và `broadcastNewOrderToWorkers`.
  - Chỉ gửi cho thợ trong **vành** `(bán kính cũ, bán kính mới]`, nên thợ đã nhận popup không bị gửi trùng.
  - Kiểm tra lại trạng thái đơn ngay trước khi phát, nên đơn đã được nhận hoặc đã hủy thì không gửi nữa.
  - Lần phát mở rộng không bắn lại sự kiện `order.created` cho Admin.
  - Không đổi thời gian chờ, bước +2km, giới hạn 15km/3 lần, FSM hay thời gian popup.

### Thông báo (SVC-FIX-02/03)
- Hiện chưa có Notification module bền vững dùng chung (không có bảng, không có service).
- Tab Thông báo có thêm mục "Thông báo dịch vụ", lấy từ `GET /workers/me/service-events`. Dữ liệu suy ra từ `worker_service_audits` (bền vững) — cùng cách module tài khoản ngân hàng đang làm. Làm mới realtime qua socket `/orders` có sẵn.
- **Chưa có (dependency):** trạng thái đã đọc/chưa đọc và số chưa đọc. Phần này cần một Notification module dùng chung (`notifications(userId, type, data, dedupeKey UNIQUE, readAt)`) để Help Center, Ngân hàng và Dịch vụ cùng dùng.
- **Push nền:** chưa có hạ tầng (không quản lý device token; `firebase-admin` chỉ dùng cho xác thực; `expo-notifications` chỉ dùng để xin quyền) → không tích hợp.

### Kiểm thử chuỗi migration (SVC-FIX-06)
`test:support:disposable` áp **toàn bộ** migration sau baseline theo thứ tự (`scripts/lib/migration-chain.cjs`), rồi so `--exit-code` với `schema.prisma`. Kiểm tra drift vẫn giữ nguyên, không bị nới lỏng.

### ⚠️ `prisma db push`
`dev-local.sh`, `dev-local.bat` và `setup.sh` chạy `prisma db push`. Lệnh này thêm cột nhưng **không chạy backfill**, nên mọi dịch vụ cũ sẽ thành PENDING và thợ đang làm mất quyền nhận đơn.

Nên dùng migration thay cho db push. Nếu DB đã lỡ bị `db push`, chạy:

```
BACKFILL_DATABASE_URL=… node server/scripts/repair-worker-service-backfill.cjs           # dry-run
BACKFILL_DATABASE_URL=… node server/scripts/repair-worker-service-backfill.cjs --apply   # idempotent
```

### Online nhưng không còn dịch vụ hoạt động (SVC-FIX-10)
**Chính sách hiện tại (giữ nguyên):**
- Matching và nhận đơn đã loại các thợ này.
- Không tự chuyển offline.
- My Services hiển thị cảnh báo cố định; API ngừng nhận dịch vụ trả `warning`.

**Hai phương án cần quyết định nghiệp vụ:**
- **(A) Tự chuyển offline khi dịch vụ cuối cùng bị ngừng.** Ưu: trạng thái rõ ràng. Nhược: thay đổi availability ngầm, thợ có thể không để ý.
- **(B) Chặn ngừng dịch vụ cuối cùng khi đang online.** Ưu: không có trạng thái mâu thuẫn. Nhược: thêm một bước thao tác cho thợ.
