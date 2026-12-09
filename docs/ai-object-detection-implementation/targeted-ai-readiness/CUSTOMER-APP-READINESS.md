# Customer App readiness

**PREPARATION_ONLY — full-catalog activation BLOCKED; mặc định tắt.** Serving health vẫn YOLO V2 EXPERIMENTAL_PREVIEW như đầu phiên. CLIP baseline và V2 không bị thay đổi.

Đã thêm adapter thuần và config tại customer-app/src/experiments/recognition-comparison/. Adapter chuyển observation CLIP baseline, YOLO V2 preview và CLI full-catalog thành candidate rows, tối đa3 UUID. Không import vào app runtime/router, không endpoint mới, không network/upload, không tự query dịch vụ hoặc đặt đơn.

Adapter yêu cầu version do caller cung cấp từ manifest đã kiểm chứng, kiểm tra UUID với catalog, dùng tên/category trong catalog thay vì nhãn từ model; từ chối duplicate, unknown UUID, envelope mâu thuẫn và payload đã xác nhận/service. UNKNOWN giữ manual picker. Version string check trong app không thay thế cryptographic integrity: phía runner phải verify SHA bằng verify.py.

Policy research-usage-policy.json chỉ cho development/demo sau quality/data gates, không commercial. V2 có manifest/preview exception hiện hữu; không chuyển exception đó cho full66. Candidate full-catalog chưa đạt quality/sample gate và thiếu independent owner/device-lineage review nên fullCatalogInternalActivationAllowed=false, enabled=false; không thêm env switch bypass.

Đã kiểm tra real frozen CLI output trên một ảnh calibration → JSON fixture → adapter test đối chiếu70 UUID snapshot. Đây là integration của artifact contract, không phải HTTP/mobile end-to-end. Backend resolver/API tests dùng mock Prisma/AI, xác minh xác nhận target trước truy vấn dịch vụ active và giữ UUID/category/price từ DB. Snapshot693 dịch vụ chưa được đọc lại từ DB trong phiên này; không tuyên bố live mapping freshness.

## Những gì người phát triển trực tiếp kiểm thử

Có thể dùng CLIP/V2 preview hiện hữu theo ../v2-final-evaluation/CUSTOMER-APP-USER-TEST-GUIDE.md. Candidate full66 hiện chỉ dùng offline recognize.py theo ../full-catalog-validation/FINAL-PIPELINE.md; không có thao tác bật candidate mới trong Customer App.

Trên điện thoại thật: camera và thư viện; xoay EXIF; crop chủ động; ảnh có nhiều vật; vật ở mép; tối/mờ/phản sáng; ảnh ngoài catalog; đổi target thủ công; danh mục dịch vụ/giá hiện hành sau xác nhận; timeout/offline và quay lại chọn ảnh. Không tạo đơn hoặc thanh toán để kiểm tra recognition.

Một gợi ý vẫn yêu cầu xác nhận. Tối đa ba gợi ý yêu cầu khách hàng chọn đúng UUID. UNKNOWN luôn có danh mục70 target. Không suy đoán lỗi, tạo dịch vụ hoặc giá. Chưa đo phone latency, HTTP E2E, load/concurrency hoặc usability; các phần này còn BLOCKED/NOT_RUN.
