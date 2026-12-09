# Final handover — AI software và Customer App

**SOFTWARE_FINALIZED_DEVICE_USER_TEST_PENDING.** Kết thúc giai đoạn nghiên cứu mở rộng. Tiếp tục dùng pipeline hiện hữu và manual confirmation; không train, thu thập dữ liệu hoặc tải thêm model. Full-catalog chưa đủ điều kiện và vẫn khóa.

Đã hoàn thiện phần mềm:

- Camera/library bỏ callback cũ sau đóng modal, chặn mở picker đồng thời; scan/fallback bỏ kết quả cũ và reset khi mở lại.
- Bỏ delay tối thiểu1,6 giây; loading kết thúc theo response thực tế.
- Fallback khi timeout/mất mạng thử lấy categories/targets thật; offline hoàn toàn hiển thị retry, không bịa dịch vụ/giá.
- Backend chỉ chuyển reason quality đã allowlist thành hướng dẫn chụp lại cho ảnh tối/mờ/không hợp lệ; thresholds giữ nguyên.
- Nút chuyển sang booking yêu cầu target đã xác nhận và service trả từ catalog thuộc đúng target. Không tự xác nhận hoặc tạo đơn; không thay booking/order/payment lifecycle.
- Feedback nội bộ là CLI thủ công có consent, strict metadata schema; từ chối ảnh/URL/thông tin cá nhân ngoài allowlist; không bật telemetry tự động.

Kiểm chứng:

| Hạng mục | Kết quả | Giới hạn |
|---|---|---|
| Customer App | PASS91/91,13 suites | Jest, không phải thao tác điện thoại |
| Backend diagnosis | PASS74/74,10 suites | AI/Prisma mocks trong unit contracts |
| AI software/contracts | PASS44/44 | Không là benchmark accuracy mới |
| Feedback validator | PASS10/10 | Không ghi ca test người dùng thật |
| TypeScript | PASS | Không thay thế native build/device test |
| Real AI HTTP | PASS ảnh calibration +2 fixture quality tổng hợp | Không đọc final test, không metric độc lập |
| Integration DB | PASS transaction READ ONLY,6/70/693; giá/UUID khớp | Replay output HTTP AI qua resolver; không HTTP upload có đăng nhập |
| Integrity | PASS457 input/protected files,69 model/config digests | Hash không thay thế source/label adjudication |
| git diff --check | PASS | Kiểm tra source/docs mới riêng; giữ raw logs |
| Android connectivity | PASS USB Backend3000, Metro8083 và LAN | Camera→target→service trên máy thật NOT_VERIFIED |
| Dung lượng | Khoảng7,07GiB, reserve6GiB | Không build native hoặc giải nén checkpoint lớn |

Registry đã chốt vai trò serving / experimental / benchmark / archived / unused-in-object-flow. V2 hiện chạy opt-in preview như trước phiên; default detector=false, production từ chối EXPERIMENTAL. Full66 và hybrid chỉ benchmark, không được kích hoạt. Không xóa model cũ. Xem MODEL-REGISTRY.md và evidence/model-registry.json cho version, SHA, provenance/config và gate status.

Catalog trước/sau cùng version `25e75aa9ecfbb8a494a58c5e940688cd546b054178a71afb658bc374cec673d9`, cả hai transaction READ ONLY. Không DB/migration, FaceID/PAD hoặc order/payment mutations; không commit/push/merge. AI process/health giữ nguyên; Backend dev watcher tự nạp thay đổi source; không restart/thay weights AI.

Điện thoại đã có Development Build `com.fixgo.app`1.0.0. Cổng8081 trên điện thoại đang bị chiếm, nên đã cấu hình `adb reverse tcp:8083 tcp:8081`; dùng bundler URL `http://127.0.0.1:8083`. API vẫn `http://127.0.0.1:3000/api`. Không dừng listener8081 đang có. Chi tiết [hướng dẫn máy thật](REAL-DEVICE-GUIDE.md).

Việc cần người dùng thực hiện là [checklist](REAL-DEVICE-CHECKLIST.md): camera/library/crop,10 class YOLO, ngoài10/context, nhiều vật/OOD, ảnh tối/mờ, mất mạng, sửa target và kiểm tra dịch vụ/giá sau xác nhận. Dừng trước tạo đơn/thanh toán. Chưa được đánh dấu REAL_DEVICE_VERIFIED.

Các blocker còn lại: quality gate thất bại/thiếu mẫu, không có fresh independent evidence, chưa phone usability/E2E latency/concurrency, chưa live authenticated upload flow. Đây là giới hạn đã bàn giao; không mở tiếp vòng nghiên cứu vô hạn. [Gói bằng chứng đồ án](THESIS-EVIDENCE-PACKAGE.md) phân biệt V4 business metrics với raw full-catalog và ghi rõ mô hình chưa đạt gate.
