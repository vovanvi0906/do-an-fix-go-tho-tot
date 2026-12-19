# Phân tích và mô hình hóa nghiệp vụ

## AS-IS: actors, use case và đối chiếu

| Nhóm nghiệp vụ | Yêu cầu | Source hiện tại | Tài liệu/sơ đồ hiện có và tình trạng |
|---|---|---|---|
| Đăng ký/đăng nhập | R01 | AuthService, RegistrationProofService, OTP | `.agents/context/api-specs.md` dùng `/api/v1`, khác prefix `/api` ở `server/src/main.js:15`; cần cập nhật |
| Tài khoản | R02 | CustomersService, WorkersService | Có tài liệu settings; thiếu đặc tả use case được duyệt |
| Nhận diện/gợi ý | R04–05 | diagnosis module, CLIP, catalog | `docs/ai-object-recognition/01-architecture.md` có flow nhưng cần ghim runtime/metric |
| Tìm/chọn dịch vụ | R03 | ServicesService, booking/catalog | Domain catalog trong Prisma; thiếu activity lựa chọn và ngoại lệ inactive |
| Tạo đơn | R06 | OrdersService.createOrder:112 | Sequence ở architecture-analysis có đường dẫn backend cũ; cần đối chiếu lại |
| Tìm/phân công | R07 | matchNearbyWorkers:433, radius-expansion | Có mô tả queue; không tuyên bố GIST tối ưu SQL acos |
| Xác thực/nhận đơn | R08–09 | OrderWorkflowService, FaceCoreService | `.doc/kien-truc-ket-noi-khach-tho.md:5` còn daily check-in online; đã lỗi thời với one-scan |
| Di chuyển | R10 | OrderTravelService | `docs/travel-tracking/README.md`, schema migration 20261212010000; có kiểm DB mới |
| Khảo sát/báo giá | R11 | OrdersService.adjustPrice | Lưu quote bằng prefix history.note; chưa có domain Quote rõ |
| Thực hiện | R12–13 | workflow guards và job screen | FSM có nhưng test thiết bị chưa thực hiện |
| BEFORE/AFTER | R12–14 | media services + FastApiAiClient | Compare fallback sai; không dùng score làm chứng minh chất lượng sửa |
| Nghiệm thu | R15 | acceptCompletion:669 | Diagram ARC01 cũ ghi chờ tiền; code mới CASH settlement cùng bước |
| Thanh toán | R16 | settleDirectPayment:102 | Payment-wallet-audit là lịch sử, không coi VNPAY mock là active |
| Hoa hồng/thu nhập | R17–18 | Wallet domain/service | Cần sequence ledger mới; tiền khách trả trực tiếp, ví không nhận toàn doanh thu |
| Hủy/khiếu nại | R19–20 | cancellationPolicy + support + DISPUTED | Support ticket có workflow riêng; không đồng nghĩa resolve Order.DISPUTED |
| Đánh giá | R21 | OrdersService.reviewOrder | Thiếu use case bất thường/chống đánh giá sai người trong đặc tả |
| Admin | R22–24 | routes.jsx:63–82 | Có page/action thật; thiếu ma trận quyền chi tiết được duyệt |

Đây là 17 nhóm **khảo sát**, không khẳng định 17 nhóm bắt buộc IUH. Mô tả phân tích audit không thay thế đặc tả sinh viên đã được duyệt.

## AS-IS: state machine chính đã đối chiếu source

Nguồn: `server/src/modules/orders/constants/order-status.js:48`, `order-workflow.service.js:81`, `orders.service.js:669`.

```mermaid
stateDiagram-v2
  [*] --> SEARCHING_WORKER: createOrder
  SEARCHING_WORKER --> MATCHED: worker hợp lệ nhận
  MATCHED --> WORKER_EN_ROUTE: bắt đầu đi
  WORKER_EN_ROUTE --> ARRIVED: arrival có kiểm GPS
  ARRIVED --> IN_PROGRESS: proof + BEFORE + quote hợp lệ
  IN_PROGRESS --> AWAITING_ACCEPTANCE: startedAt + AFTER
  AWAITING_ACCEPTANCE --> COMPLETED: khách xác nhận CASH và settlement
  AWAITING_ACCEPTANCE --> AWAITING_PAYMENT: cạnh tương thích
  AWAITING_PAYMENT --> COMPLETED: settlement hợp lệ
  AWAITING_ACCEPTANCE --> DISPUTED: khách từ chối
  AWAITING_PAYMENT --> DISPUTED: khách khiếu nại
  SEARCHING_WORKER --> CANCELLED: reason
  MATCHED --> CANCELLED: reason và policy phí
  WORKER_EN_ROUTE --> CANCELLED: reason
  ARRIVED --> CANCELLED: reason
  IN_PROGRESS --> CANCELLED: reason
```

`PENDING_AI`, `AWAITING_CONFIRM`, `CREATED` còn policy phục vụ compatibility, nhưng create hiện ghi `SEARCHING_WORKER`. Alias SEARCHING/ASSIGNED/WORKER_ARRIVING/AWAITING_CONFIRMATION/PAID được normalize. `DISPUTED` không có outgoing transition. Không vẽ rework/refund đã triển khai.

## AS-IS: sequence kết thúc đơn và dòng tiền

```mermaid
sequenceDiagram
  participant C as Customer
  participant B as Nest workflow
  participant DB as PostgreSQL
  participant W as Worker
  C->>B: accept-completion (CASH)
  B->>DB: transaction, lock worker rồi order
  B->>DB: kiểm owner, stage, tính gross/fee/voucher
  B->>DB: ledger COMMISSION âm, payment PAID, CommissionRecord
  B->>DB: order COMPLETED + history
  DB-->>B: COMMIT
  B-->>C: snapshot trạng thái
  B-->>W: status/wallet event sau commit
  Note over C,W: Tiền mặt/chuyển khoản trực tiếp ở ngoài hệ thống; không xác minh ngân hàng
```

Sơ đồ thể hiện request nghiệp vụ, không là chứng cứ tiền đã chuyển ngoài thực tế.

## Những sơ đồ cần bổ sung

| Artifact | Hiện trạng | Bổ sung để hướng 8–10 LO03 |
|---|---|---|
| Actor + Use Case Diagram | Chưa tìm thấy bản hoàn chỉnh/duyệt | Khách/thợ/admin, các use case thực thuộc scope; không mô tả hệ thống ngoài là người dùng |
| Use Case Specification | API specs chưa tương đương use case | ID, trigger, pre/post-condition, success, alternate, exception cho tạo/nhận/hoàn tất đơn |
| Activity/BPMN | Có flowchart kỹ thuật rải rác | Swimlane customer-worker-admin-AI, quote rejection, AI unavailable, GPS denied, no-worker |
| Sequence | Có ở architecture-analysis và payment audit | Cập nhật source path, one-scan, direct payment, lock/rollback/retry |
| State machine | Có nhưng ARC01 cũ phần acceptance | Dùng AS-IS trên; chốt xử lý tranh chấp với GVHD |
| ERD/Domain/Class | ERD cũ có paths/schema trước mở rộng | Tái xuất schema mới, thêm banking/biometric/support/GPS, phân biệt User ID/Profile ID |
| Navigation/UI flow | Route code có; thiếu hợp nhất | Customer booking→order; Worker job→proof→BEFORE→start; Admin duyệt/đối soát |

TO-BE cần mô hình trước khi sửa: trạng thái AI `unavailable/inconclusive`, manual acceptance; giải quyết DISPUTED có actor và quy tắc tài chính; yêu cầu không mở thêm trạng thái DB nếu giải pháp hiện tại đủ. Chưa có cơ sở nói mọi loại sơ đồ đều bắt buộc trường; chọn sơ đồ giải thích được nghiệp vụ trong phạm vi được duyệt.
