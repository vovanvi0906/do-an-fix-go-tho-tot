# Duyệt danh tính từ xa bằng hai ảnh

Luồng hiện tại thay bước giám sát trực tiếp trong [thiết kế cũ](SUPERVISED-ENROLLMENT.md).

## Thao tác

1. Thợ đồng ý sử dụng khuôn mặt và lưu tạm ảnh khuôn mặt/giấy tờ cho admin đối chiếu.
2. Chụp mặt giấy tờ có chân dung bằng camera sau, sau đó chụp khuôn mặt bằng camera FaceID. Không dùng ảnh đại diện.
3. Gửi hai ảnh cùng request multipart của phiên ENROLLMENT. Ảnh khuôn mặt chính là dữ liệu gửi inference để tạo vector; giấy tờ không được gửi sang AI.
4. Quality/PAD đạt mới lưu vector và hai ảnh trong cùng transaction. Mẫu vẫn PENDING_IDENTITY_REVIEW.
5. Admin mở **Duyệt xác thực FaceID**, chọn thợ, xem hai ảnh cạnh nhau hoặc phóng to. Đối chiếu chân dung, họ tên, độ rõ của giấy tờ; nhập ghi chú rồi duyệt hoặc từ chối. Không còn yêu cầu nhập mã biên bản giám sát trực tiếp cho hồ sơ từ xa.
6. Mẫu được duyệt dùng cho xác thực theo đơn tại ARRIVED; không duyệt lại mỗi đơn hoặc thêm Daily gate.

## Ràng buộc và lưu trữ

- Vector 128 chiều vẫn nằm trong biometric_templates.encrypted, AES-256-GCM.
- Hai ảnh nằm trong biometric_enrollment_evidence.encrypted, AES-256-GCM với IV riêng. AAD ràng buộc worker/session/template/version/epoch, hash hai ảnh, consent version và deadline.
- Hash selfie phải trùng captureDigest của đúng phiên ENROLLMENT SUCCEEDED. SQL trigger khóa metadata, không cho đổi ảnh, thay giấy tờ hay chuyển sang mẫu khác. Retry phải giữ nguyên cả hai ảnh.
- API xem ảnh yêu cầu JWT ACTIVE ADMIN, đúng worker, candidate chưa duyệt, consent còn hiệu lực và chưa hết hạn; ghi audit IDENTITY_EVIDENCE_VIEWED. Response có Cache-Control: no-store, private. Không có URL media công khai hoặc ảnh trong endpoint danh sách.
- Backend chỉ duyệt sau khi chính admin đó đã gọi API xem ảnh của phiên này và gửi xác nhận reviewedImages. UI yêu cầu cả hai ảnh render thành công. Đây là quyết định đối chiếu thủ công, không phải tự động xác thực tính thật của giấy tờ.
- Hạn xem/duyệt là 24 giờ từ khi lưu thành công. Tác vụ dọn ảnh chạy khi backend khởi động và mỗi 60 giây, dùng giờ database. Backend ngừng hoạt động thì dọn khi khởi động lại; API luôn từ chối ảnh đã quá hạn.
- Duyệt xong, từ chối hoặc thu hồi: xóa ciphertext hai ảnh trong transaction; giữ metadata/hash/audit. Duyệt xong vẫn giữ vector, từ chối/thu hồi xóa cả vector và vô hiệu hóa proof/session theo cơ chế hiện hữu.
- Bản chụp trong cache app được xóa khi hoàn tất, hủy, đổi phiên hoặc unmount. Không lưu hai ảnh vào localStorage trên admin.

## Chuyển đổi local

Migration 20261209000000_remote_face_review là migration bổ sung bảng và cập nhật trigger; không sửa/xóa mẫu hoặc tự duyệt dữ liệu cũ. Đã áp dụng bằng prisma migrate deploy trên DB local ngày 09/12/2026 cùng migration supervised còn chờ.

Mẫu cũ đang chờ mà thiếu ảnh không thể được duyệt từ xa: thợ cần thu hồi và đăng ký lại. Mẫu đã trusted trước đó tiếp tục theo cơ chế hiện hữu. Ứng dụng thợ cũ chỉ gửi selfie sẽ nhận lỗi yêu cầu giấy tờ/đồng ý lưu ảnh, cần reload bundle mới.

## Kiểm tra

- `node server/test/face/run-reliability-isolated.cjs`: PostgreSQL/PostGIS container mới, schema và trigger thật, gateway AI giả lập. Bao gồm multipart HTTP, quyền admin, no-store, binding, retry, concurrent approval, rollback, withdrawal, purge, và Order Proof. Không đo độ chính xác nhận diện hoặc PAD.
- Backend: Jest và Babel build. Admin: Vitest và Vite build. App thợ: các test FaceID, gồm chụp giấy tờ trước selfie, gửi cùng phiên, và chặn upload nếu bỏ chọn đồng ý.
- Chưa thay thế kiểm thử camera trên thiết bị thật hoặc đánh giá PAD/giấy tờ thực tế.

## Realtime admin

Trang duyệt dùng namespace Socket.IO `/face-reviews`, chỉ ACTIVE ADMIN với access JWT được kết nối; socket bị ngắt khi JWT hết hạn. Sự kiện `face-review:changed` chỉ gồm workerId/action/eventId/at, không chứa ảnh, thông tin giấy tờ hoặc vector. SUBMITTED/APPROVED/REJECTED/WITHDRAWN/EXPIRED được phát sau commit; rollback không phát thông báo duyệt thành công. Redis chuyển invalidation giữa các backend, mỗi instance phát ngay cho admin đang nối vào nó.

Trang tự cập nhật danh sách; sự kiện của thợ đang mở sẽ hủy lượt xem cũ, xóa ảnh cũ và tải đúng candidate mới. Sự kiện của thợ khác không xóa ghi chú đang nhập. Sau reconnect, khi quay lại tab hoặc mỗi 60 giây, trang đối soát metadata để bù sự kiện bị lỡ; nếu candidate không đổi thì giữ ghi chú/checkbox và không tải lại ảnh. Access token mới được dùng khi socket kết nối lại. Badge Trực tiếp phản ánh kết nối kênh FaceID.

Kiểm thử tích hợp dùng hai socket admin thật và một worker bị từ chối trên Nest server/container PostgreSQL tách biệt; không phát sự kiện thử vào DB đang sử dụng.

## Quản lý sau xét duyệt

Trang `/admin/face-reviews` quản lý vòng đời hồ sơ thay vì chỉ kiểm tra có mẫu chờ hay không. Sáu trạng thái hiện tại: PENDING (chờ duyệt), VERIFIED (đã xác thực), REJECTED (từ chối), WITHDRAWN (đã thu hồi), NEEDS_ACTION (cần đăng ký lại do thiếu ảnh/hết hạn/đồng ý không còn hợp lệ), NOT_ENROLLED (chưa đăng ký). Duyệt xong vẫn mở được kết quả, phiên bản mẫu, người duyệt, thời gian, ghi chú và lịch sử gửi/duyệt/từ chối/thu hồi. Khi lọc hàng chờ, hồ sơ vừa duyệt rời danh sách nhưng phần chi tiết đã chọn tiếp tục hiển thị kết quả.

API metadata mới:
- `GET /api/admin/face-reviews?status=ALL&search=...&page=1&limit=10`: tổng số theo trạng thái trên toàn bộ đối tác, danh sách lọc và phân trang phía server. Hàng chờ ưu tiên deadline gần nhất. Tìm kiếm chỉ thu hẹp kết quả danh sách, không làm thay đổi thống kê toàn cục.
- `GET /api/admin/face-reviews/:workerId`: trạng thái hiện tại, tối đa 100 hoạt động nghiệp vụ và 50 phiên bản gần nhất, kèm người thực hiện và ghi chú có thật.

Hai API chỉ ACTIVE ADMIN được đọc, dùng projection metadata rõ ràng và không trả ciphertext, ảnh, vector hay số giấy tờ. Trạng thái VERIFIED được suy ra từ template/review/epoch/consent hợp lệ, độc lập với việc ảnh đối chiếu đã xóa. Hồ sơ từ chối mới lưu lý do nhập vào audit; các bản cũ vốn không lưu lý do không được dựng nội dung giả. Realtime và đối soát định kỳ vẫn cập nhật cả hàng chờ lẫn kết quả đã xử lý. Không có phê duyệt hàng loạt hay tự duyệt hồ sơ.

Không thêm schema/migration cho màn quản lý này; dùng các review, template và audit đã có. Triển khai bộ lọc hiện tại tổng hợp metadata của đối tác trong một snapshot DB trước khi phân trang; với tập đối tác rất lớn cần chuyển phần tổng hợp sang truy vấn DB chuyên dụng, không tăng số request ảnh hoặc API theo từng thợ.
