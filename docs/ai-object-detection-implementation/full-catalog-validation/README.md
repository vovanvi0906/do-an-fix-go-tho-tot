# FixGo — full catalog validation

Run nghiên cứu kế tiếp các phiên `catalog-expansion`, `catalog-visual-knowledge-base` và `v2-final-evaluation`; các artifact trước được giữ nguyên. Không có training/model download hoặc thay đổi app/serving trong run này.

- [Báo cáo 13 câu hỏi](FINAL-REPORT.md)
- [Ma trận 70 target](TARGET-COVERAGE-MATRIX.md)
- [Dữ liệu, quyền sử dụng và subtype còn thiếu](DATASET-REPORT.md)
- [Controlled experiments và batch tracker](EXPANSION-EXPERIMENTS.md)
- [Macro/micro, error analysis, uncertainty, tài nguyên và integrity](EVIDENCE-DETAILS.md)
- [Pipeline offline và blocker tích hợp](FINAL-PIPELINE.md)
- [Checklist](TASK-CHECKLIST.md)
- [Checkpoint](checkpoint.json)

`evidence/data-lock.json`, `selection-lock.json`, `test-disclosure.json`, `test-batches/`, `final-results.json` là bằng chứng đóng băng. Test đã công bố: không chạy lại build/calibration để thay prompts, embedding, thresholds hoặc chia dữ liệu của run này. Các script acquisition/build/calibration ghi lại quy trình đã thực hiện, chỉ tiếp tục chúng trong run version mới với pool đánh giá mới.

Được phép chạy validator không inference:

```bash
ai-service/.venv-detector/bin/python docs/ai-object-detection-implementation/full-catalog-validation/validate.py
```

CLI riêng để thử ảnh mới:

```bash
ai-service/.venv-detector/bin/python docs/ai-object-detection-implementation/full-catalog-validation/recognize.py /absolute/path/photo.jpg
```

CLI dùng candidate chọn trên calibration, xuất tối đa 3 UUID hoặc UNKNOWN và yêu cầu khách hàng xác nhận. Không cung cấp dịch vụ/giá, không tạo đơn, không gắn vào Customer App. Gate chưa đạt, nên không coi CLI là model đã được duyệt.

983 candidate ảnh mới có provenance được xét; 217 reference, 131 calibration, 321 test được giữ sau screening/dedup. Test gồm 217 positive/47 target và 104 OOD. Đây chưa phải bộ test đủ 66 visual target. Không mở lại V3/V4 hoặc các test cũ để tuning. `evidence/validation.json` ghi kiểm tra integrity, không phải quality approval.
