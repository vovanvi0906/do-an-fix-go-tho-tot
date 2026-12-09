# Pipeline nghiên cứu đã khóa

Candidate `A_calibrated` được chọn trên calibration. Dùng CLIP ViT-B/32 local hiện có, CPU 2 threads; vocabulary 66 UUID visual. Không tải model mới, không train. Index version `2c50acbf8b30598f45b594b763cda4dd876d506e3f0f62a369344a06dc31964a`.

Ảnh → CLIP native preprocess/embedding → score identity prompts → threshold/margin/negative-prompt gate → tối đa 3 UUID hoặc UNKNOWN → khách hàng xác nhận / manual picker → ứng dụng truy vấn dịch vụ hiện hành bằng UUID. Không suy ra lỗi, loại sửa chữa hoặc giá từ ảnh.

CLI riêng, không có endpoint hay import vào service đang chạy:

```bash
ai-service/.venv-detector/bin/python docs/ai-object-detection-implementation/full-catalog-validation/recognize.py /absolute/path/photo.jpg
# Chỉ khi khách hàng chủ động chọn scope không gian:
ai-service/.venv-detector/bin/python docs/ai-object-detection-implementation/full-catalog-validation/recognize.py /absolute/path/photo.jpg --scene
```

CLI luôn ghi RESEARCH_ONLY, confirmationRequired và servicesQueried=false. UNKNOWN phải hiển thị manual picker. Mode scene chỉ hỗ trợ 12 context, không xác định nhu cầu dịch vụ. Manual picker phải liệt kê cả 70 target từ DB trong app hiện hữu.

Warm inference candidate: mean 58.6 ms; p95 67.0 ms. CLIP evaluation process peak RSS 1220.1 MiB; xem real-inference-smoke cho thời gian cold process/RSS CLI. Không nhân model thêm cho retrieval; D/E dùng cùng CLIP embedding nhưng chưa có gain được chọn trên calibration.

YOLO V1/V2 giữ nguyên weights và serving. F là thí nghiệm identity verification scope trained10; chỉ chạy sau khi process CLIP đã thoát, không bật đồng thời trong app. Không thêm open-vocabulary detector vì phiên hiện tại cấm model mới và dữ liệu còn thiếu.

## Blocker tích hợp

- Không target mới đạt số mẫu/gate quality đã đề xuất. Rights metadata và screening đã lưu, nhưng nhãn còn cần catalog-owner adjudication, dữ liệu domestic và device-lineage checks đầy đủ hơn.
- Candidate API/app contract mới chưa được cài đặt; không có unit/integration app mới để báo pass. Có kiểm chứng UUID→target→service DB read-only và chạy inference thật offline; hai việc này không thay thế end-to-end app test.
- Khi đủ điều kiện ở phiên sau: version riêng, flag mặc định false, return candidates+UNKNOWN, xác nhận UUID trước live service query, có rollback về pipeline cũ. Phiên này không thay flag hiện hữu, không restart service.

## Tiếp tục thực thi

1. Sau source cooldown, thu thập các target/subtype thiếu theo ma trận ở version dữ liệu mới; tối thiểu 20 test theo mục tiêu thu thập và ≥30 theo gate hiện tại. Không thêm ảnh vào test đã công bố để tuning.
2. Ưu tiên ảnh khách hàng đồng ý sử dụng, bố trí author/device/site groups trước split; đủ 15 target trước, tiếp tục 44 object theo batch đã tạo, đánh giá context riêng với hard negatives object/scene gần nhau.
3. Đánh giá error clusters đủ mẫu rồi mới quyết định reference-only/classification/detection. Chưa có target nào được chứng minh bắt buộc detection training.
4. Không cần sửa DB/schema. 4 manual luôn giữ nguyên.
