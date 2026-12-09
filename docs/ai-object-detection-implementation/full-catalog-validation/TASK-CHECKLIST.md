# Task checklist

- [x] Xác minh artifact cũ, ontology70 và snapshot DB read-only.
- [x] Bổ sung dữ liệu có provenance theo batch; wire/pipe nay có reference.
- [x] Visual review + recovered-hash review, SHA/pixel/dHash/author/filename-series split.
- [x] Reference/calibration/test mới, 104 OOD test; không dùng reference làm test hoặc V3/V4.
- [x] Index mới, tái sử dụng 129 vector cũ và kiểm tra cache rebuild 217/217.
- [x] A/B/C/D/E, same-vocabulary control, calibration operating points, khóa trước test.
- [x] Test batch cho mọi target có ảnh hợp lệ; đủ tracker cho 44 object và 12 context.
- [x] F YOLO+CLIP scope trained10, chọn trên calibration trước test.
- [x] Raw/gated metrics, CI, macro/micro, FSR proxy, latency/RAM, UUID/service checks.
- [x] CLI inference riêng với candidates/UNKNOWN/confirmation; không sửa serving.
- [x] Báo cáo 13 câu hỏi và matrix70.
- [ ] Đủ 20–30 reference cho mọi priority15: chưa đạt; xem DATASET-REPORT.
- [ ] Đủ 300 priority positive test: hiện 154.
- [ ] Đánh giá đủ 66 visual: hiện 47.
- [ ] Đạt acceptance / tích hợp Customer App mới: chưa đủ điều kiện; giữ nguyên app.

Integrity/safety pass chỉ khi `evidence/validation.json` ghi PASS. Đây không phải quality approval. Không commit/push/merge. Checkpoint giữ chính xác các blocker thay vì đánh dấu toàn bộ objective hoàn tất.
