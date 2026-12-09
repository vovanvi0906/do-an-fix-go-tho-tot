# Customer AI flow và UX review

Phạm vi sửa nhỏ, giữ layout hiện hữu. Không đưa cosine/confidence thành xác suất đúng; aiService tiếp tục confidence=null và UI không hiển thị score%. Một suggestion vẫn cần người dùng xác nhận; nhiều candidate cần chọn đúng thiết bị trước dịch vụ.

| Bước | Hiện trạng / thay đổi | Verification |
|---|---|---|
| Mở từ Home | AiBanner → AiScanModal | Jest component interaction |
| Camera/library | Permission handling, ảnh canceled; chặn double picker và callback sau đóng modal | Hook tests + UI integration |
| Kiểm tra ảnh | AI decode dùng gate cũ: mean<12 tối; Laplacian variance<2 mờ. App trả hướng dẫn cụ thể từ reason allowlist | Real HTTP synthetic fixtures; backend contract |
| Focus crop | Frame presets,4 góc, full image; giữ focusBox request | Existing focus math/UI/multipart tests; phone crop NOT_VERIFIED |
| Gửi và phân tích | Existing upload route → AI; bỏ delay tối thiểu1,6s; generation token bỏ kết quả scan cũ | Hook and API tests |
| Candidate | Single confirmation, multi object boxes, ambiguous choices, UNKNOWN manual | UI contract tests; quality không được nâng lên theo số test |
| Xác nhận target | Chỉ click target gửi answers.targetId; không chọn service trước | Backend resolver và React integration |
| Query dịch vụ/giá | Active DB UUID target/category, toàn bộ dịch vụ hợp lệ; không bịa giá | Real readonly DB integration (AI output replay), unit contracts |
| Chọn/sửa | Đổi target/category bỏ service cũ; retry lỗi; target không còn hoạt động bị backend từ chối | Backend/UI tests |
| Handoff booking | Chỉ status suggested, requiresConfirmation=false, target đã xác nhận và selected service thuộc target | New guard + adversarial UI tests |

Quality check nằm ở server trước model inference, sau upload/focus crop. Không bổ sung pixel-quality heuristic trên điện thoại và không đổi quality thresholds. Ảnh quá tối/mờ có thể chọn thủ công; không tuyên bố AI hoạt động offline. Upload/cloud của flow cũ chưa được chạy bằng ảnh điện thoại trong phiên này.

Khi request lỗi/timeout, app thử tải categories và targets hiện hành để người dùng chọn manual nếu Backend còn truy cập được. Nếu hoàn toàn offline, danh mục có thể rỗng; UI giải thích cần kết nối và cho retry. Không tạo danh mục/dịch vụ offline giả. Fallback tải catalog có thể chịu thêm timeout mạng của API client; chưa đo thời gian chờ trên điện thoại thật.

Đã sửa race picker và scan khi đóng/ẩn modal, reset khi mở lại, guard generation sau fallback catalog fetch. Không thêm ảnh, đường dẫn ảnh hoặc thông tin cá nhân vào telemetry mới. Feedback tool tách rời app, chạy thủ công có consent.

Các component lớn có trước (AiScanResultStep) giữ layout/styles để tránh refactor ngoài phạm vi; comment sizefile-exception ghi rõ sửa validation. Hook state orchestration và resolver giữ cấu trúc có trước; helper mới dưới giới hạn file và không thay order lifecycle.

Chưa đánh giá bằng thao tác người dùng: vùng bấm trên máy thật, bàn phím/scroll, camera permission OEM, EXIF/crop chính xác trên thiết bị, thời gian upload, mất mạng thực tế và usability. Dùng checklist, không coi mock tests là phone verification.
