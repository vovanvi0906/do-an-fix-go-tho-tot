# FaceID – sửa hồi quy bảo mật từ commit `21fc72b`

Commit `21fc72b` ("update giao dien xac thuc khuon mat cua tho") vừa đổi giao diện vừa xoá các kiểm tra an ninh FaceID.
Bản sửa giữ giao diện mới và khôi phục các kiểm tra. Chính sách không đổi so với `cebbbde` và `SELF-ENROLLMENT-IMPLEMENTATION.md`.

## Backend (`server/src/modules/workers/face/`)

| Kiểm tra | Trước 21fc72b | Sau 21fc72b | Hiện tại |
|---|---|---|---|
| `ready()`: chính sách thu nhận (`FACE_BIOMETRIC_CAPTURE_APPROVED`) | có | **mất** | có |
| `ready()`: khoá mã hoá mẫu và khoá nonce | có | **mất** | có |
| `ready()`: model nhận diện sẵn sàng và có phiên bản | có | **mất** | có |
| `ready()`: PAD đã đánh giá, hoặc PAD thử nghiệm có opt-in ngoài production, kèm phiên bản model PAD | có | **mất** | có |
| `status()`: 6 blocker (duyệt hồ sơ, khoá, chính sách, PAD, model, đổi model) | có | **mất**, chỉ còn CONSENT | có |
| `FaceIdentityService.status()` (core tắt): blocker duyệt hồ sơ | có | **mất** | có |

`ready()` chạy trước khi tạo session, trước `FaceReadyGuard` (tức trước khi nhận ảnh multipart) và trước khi gửi ảnh sang AI.
Khi thiếu các kiểm tra này:

- Ảnh khuôn mặt vẫn được nhận và gửi sang AI dù chưa có khoá, PAD hay chính sách thu nhận.
- `status()` báo `canEnroll: true` khi AI không trả lời, nên ứng dụng mở camera cho một phiên chắc chắn thất bại.

## Hai nghiệp vụ, hai bộ điều kiện

- **Đăng ký mẫu:** thợ ACTIVE và hồ sơ APPROVED, đồng ý đúng phiên bản, đủ điều kiện sẵn sàng, chưa có mẫu (không ghi đè). Không cần đơn hàng.
- **Xác thực theo đơn:** như trên, cộng thêm mẫu khớp model hiện hành, đơn thuộc đúng thợ và đang ở `ARRIVED`. Bằng chứng gắn với đơn và chỉ dùng một lần khi bắt đầu làm.
- **Dùng bằng chứng đã cấp** (`canUseOrderProof`): không cần AI sẵn sàng lại (theo `requireOrderProof`).
- Không có check-in đầu ca, không có hạn 24 giờ, không gộp với ảnh BEFORE/AFTER.

## Worker-app

`21fc72b` đã gỡ các phần sau, nay được đưa lại trong giao diện mới:

- nút Quay lại/huỷ;
- nút Kiểm tra lại trạng thái;
- thông báo PAD thử nghiệm;
- nút kiểm tra điều kiện (khi core tắt);
- nội dung đồng ý (phiên bản, thời điểm lưu, quyền thu hồi);
- nhãn "chưa sẵn sàng";
- liên kết Đăng ký lần đầu / Cấp lại.

Lỗi điều hướng: thẻ "đã đăng ký" che mất `VerificationResultModal`. Sau khi đăng ký thành công không quay về đúng công việc. Modal và camera giờ luôn được render.

Thẻ "đã đăng ký" (`FaceEnrolledCard`) hiện các blocker khi có (ví dụ đổi model) thay vì luôn báo "sẵn sàng".
Thông báo xác nhận thu hồi nêu đủ hệ quả: xoá mẫu, vô hiệu bằng chứng, chuyển sang tạm nghỉ.

Home và Profile dùng chung `faceShortLabel()`. Lỗi API hiển thị là "Không tải được trạng thái", không phải "Chưa đăng ký".

## Kiểm thử

- `face-security.spec.js` (30 test): 13 test thất bại trên code của `21fc72b`, PASS sau khi sửa.
- `faceSecurityUi.test.js` (14 test): 8 test thất bại trên màn hình của `21fc72b`, PASS sau khi sửa.
