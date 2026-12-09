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
