# Hộp thư thông báo của thợ

Tab Thông báo dùng bảng `worker_notifications`, không dựng thông báo từ trạng thái hiện tại của 20 đơn gần nhất hoặc ghép các khối ngân hàng/dịch vụ riêng.

## Những sự kiện được lưu

- Đơn mới được hệ thống gửi tới các thợ đủ điều kiện: một bản ghi cho mỗi thợ/đơn, không lặp khi mở rộng bán kính. Mở danh sách việc hiện còn khả dụng, không mở API đơn riêng chưa được phân công.
- Từng mốc trạng thái đơn của thợ đang được phân công, hủy, tranh chấp, hoàn thành và thanh toán.
- Kết quả duyệt/từ chối hồ sơ nghề nghiệp; lý do từ chối mới được lưu trong `approvalRejectionReason` và bản chụp nội dung thông báo.
- Gửi/duyệt/từ chối/thu hồi/hết hạn FaceID; không chứa ảnh, vector hoặc dữ liệu giấy tờ.
- Kết quả xét duyệt dịch vụ, các thay đổi ngân hàng (chỉ số cuối), biến động ví và kết quả xử lý yêu cầu ví.
- Phản hồi nhân viên hỗ trợ và thay đổi trạng thái yêu cầu của chính thợ; thông báo không sao chép nội dung riêng tư hoặc file đính kèm.

## Tính nhất quán và phân quyền

Các trigger tạo bản ghi cùng transaction với lịch sử nghiệp vụ. Rollback không để lại thông báo. Khóa `(workerId,eventKey)` chống tạo trùng khi replay/backfill. Nội dung/đối tượng nhận là bất biến; chỉ `readAt` và `broadcastAt` được cập nhật một chiều. Đơn mới được lưu tại bước dispatch sau khi đơn tồn tại và vẫn tìm thợ; kiểm lại hồ sơ/online của tập thợ được chọn.

API chỉ cho ACTIVE WORKER và luôn suy workerId từ JWT/user:

- `GET /api/workers/me/notifications?category=ALL&unreadOnly=false&page=1&limit=20`
- `GET /api/workers/me/notifications/unread-count`
- `PATCH /api/workers/me/notifications/:id/read`
- `PATCH /api/workers/me/notifications/read-all`

Bộ lọc ALL/JOB/ACCOUNT/EARNING và phân trang ở server. Số chưa đọc tính trên toàn hộp thư, độc lập bộ lọc. Không nhận workerId từ client. Không thể đọc/đánh dấu thông báo của người khác; thao tác đọc lặp lại không thay thời gian đã đọc ban đầu.

## Realtime và UX

Dispatcher xử lý outbox đã commit mỗi 1,5 giây, khóa hàng `FOR UPDATE SKIP LOCKED`, gửi Redis invalidation theo worker rồi đánh dấu đã phát. Publish lỗi giữ hàng chờ để thử lại. Invalidation có thể lặp khi dispatcher bị gián đoạn; các bản ghi hộp thư có ID ổn định và không lặp. Gateway `/orders` chỉ phát `worker-notifications:changed` tới room worker được xác thực; client không tự chọn workerId để tham gia room.

App có badge chưa đọc trên tab, banner khi có thông báo mới trong foreground, danh sách chung theo ngày, bộ lọc và Đọc tất cả. Chạm thông báo lưu đã đọc rồi mở đúng mục. Bỏ banner không đánh dấu đã đọc. Khi reconnect, app active hoặc mỗi 30 giây ở foreground sẽ đối soát hộp thư. Provider được key theo tài khoản, hủy request/listener khi thoát. Khi thông báo thay đổi duyệt hồ sơ, làm mới profile từ API.

Đây là hộp thư trong app với realtime khi kết nối và nhận lại nội dung đã lỡ khi mở app. Không bổ sung Expo/FCM remote push khi ứng dụng đã bị tắt; cảnh báo nền đơn mới hiện hữu của availability manager tiếp tục theo cơ chế cũ.

## Chuyển đổi dữ liệu local

Migration `20261209010000_worker_notifications` bổ sung bảng, cột lý do từ chối và trigger. Backfill từ audit có thật cho FaceID/dịch vụ/ngân hàng/ví/hỗ trợ; đối với đơn cũ chỉ đồng bộ mốc trạng thái hiện tại để tránh gán lịch sử của thợ từng nhận trước đó cho thợ hiện tại. Các lượt gửi đơn mới cũ không có lịch sử người nhận nên không dựng lại.

Với hồ sơ nghề nghiệp cũ không có thời gian duyệt đáng tin cậy, tạo thông báo **đồng bộ trạng thái hiện tại** tại thời điểm migration, không gán `updatedAt` làm thời điểm duyệt giả. Các thông báo backfill có `readAt=null` vì chưa có dữ liệu xác nhận người dùng từng đọc trong hộp thư mới.

Migration `20261209020000_worker_payment_notifications` bổ sung sự kiện thanh toán PAID thực tế vào mục Thu nhập & ví; không coi một đơn hoàn thành là mặc nhiên đã thanh toán.

Cả hai migration kiểm tra trên PostgreSQL/PostGIS container mới trước khi `prisma migrate deploy` vào local. Không db push/reset, không thay đổi trạng thái đơn, tiền hoặc kết quả duyệt để tạo dữ liệu demo.

## Xác minh

`node server/test/face/run-reliability-isolated.cjs` tạo và xóa container DB riêng, apply migration thật và chạy integration bao gồm thông báo: rollback, dedup, bộ lọc, read/unread, ACL, bank masking, ví, hỗ trợ, đơn mới, payment, outbox retry và room socket đúng thợ. Backend Jest/Babel và app Jest kiểm tra riêng. Expo web kiểm tra UI bằng phản hồi API giả lập, không gửi/đọc thông báo thật. Chưa xác nhận thao tác màn hình mới trên điện thoại thật.
