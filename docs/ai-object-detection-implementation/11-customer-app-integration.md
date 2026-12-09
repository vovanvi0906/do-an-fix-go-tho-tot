# Customer App integration

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

Tái dùng camera/library/focus/upload/scan/candidate/manual/service/booking. DetectionPreview được gắn vào preview hiện có, không redesign. Box normalized overlay theo aspect ratio ảnh thực; reset component khi imageUrl đổi. Multiple instances hiển thị số box + lựa chọn target theo từng instance; một instance có nhiều business targets hiển thị cần xác nhận nhóm dịch vụ. Press chọn target gọi cùng workflow answers.targetId, không trực tiếp tạo đơn.

Không hiển thị confidence như xác suất thiết bị hỏng. API types thêm detections/recognitionSource/detectorSupportStatus/detectionConfidence/detectionId; similarity vẫn cosine|null. Result chưa đủ confidence vẫn CLIP/manual/retry/focus.

55automated tests PASS, typecheck và Expo web export PASS. Chưa có live detector candidate được phép load; current app runtime dùng CLIP. Physical Android/iOS E2E NOT RUN; không tuyên bố mới đã scan trên điện thoại.

AiScanResultStep phân biệt header nhiều instance với ambiguity giữa các identity; global aiTargetOptions dedup UUID, còn detections giữ từng instance riêng.
