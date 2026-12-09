# Full catalog recognition — frozen validation

RESEARCH_ONLY. Không thay pipeline đang phục vụ; chưa bật preview mới. Không chẩn đoán hư hỏng.

## Kết quả cho 13 câu hỏi

1. **Ontology:** 70/70, bao gồm 66 visual và 4 manual; DB read-only 6 danh mục, 693 dịch vụ.
2. **Reference:** 31 target, 217 ảnh; giữ 129 ảnh cũ, thêm 88. Priority15 nay có 15/15; hai khoảng trống cũ là dây/cáp điện và đường ống nước.
3. **Independent evaluation:** 47/66 visual target có test mới, 217 positive + 104 OOD; 154 positive priority15. Các target có 1–vài ảnh chỉ được ghi EVALUATED, chưa được chứng minh hỗ trợ tốt.
4. **Acceptance:** 0 target. Không hạ gate; mỗi target cần ≥30 test theo gate đã đề xuất trước phiên, trong khi mục tiêu thu thập lần này là 20.
5. **Manual:** 4 target phi thị giác bắt buộc manual; toàn bộ 66 visual vẫn cần manual fallback và xác nhận, chưa có model mới được duyệt cho ứng dụng.
6. **Prompt Ensemble:** full66 candidate, 47 lớp được kiểm thử: Top-1 74.65% → 69.59%, delta -5.07 điểm phần trăm; Top-3 90.32% → 88.02%. Kết quả cũ 23 positive không được dùng chọn cấu hình phiên này.
7. **Retrieval:** aggregation chọn bằng calibration = prototype; trên tập positive cùng vocabulary reference, D Top-1 63.39% so với text control 79.23%. Fusion alpha text=1; alpha=1 nghĩa calibration không chọn đóng góp image. Chưa có căn cứ bật retrieval mặc định.
8. **OOD FPR:** candidate khóa bằng calibration `A_calibrated` = 2.88% [0.99%, 8.14%]; UNKNOWN rejection 97.12%.
9. **Coverage:** 60.83% [54.20%, 67.08%]; accepted Top-1 precision 87.41% [80.76%, 91.99%]; accepted Top-3 availability 58.06%. Không nhầm raw ranking với accepted accuracy.
10. **Dịch vụ:** 458 dịch vụ thuộc 47 target có test, mapping dùng UUID DB thật. Đây là coverage theo liên kết, không phải 458 dịch vụ đã đạt quality gate; số dịch vụ thuộc target mới acceptance-passed = 0.
11. **Customer App:** giữ nguyên phiên preview có trước; không thêm flag/route mới vì chưa đủ quality/evidence. Có CLI nghiên cứu `recognize.py` xuất Top-3 UUID/tên Việt, UNKNOWN và yêu cầu xác nhận. CLI không query dịch vụ hay tạo đơn; luồng app sau xác nhận chưa được tích hợp trong phiên này.
12. **Training:** không train trong phiên này, không tải model mới. Text CLIP chạy được toàn bộ vocabulary visual; chất lượng độc lập chưa đủ cho mở rộng production. Chưa có bằng chứng rằng phải gán bounding box cho toàn bộ catalog.
13. **Target cần train chính xác:** chưa thể kết luận target nào bắt buộc training. Ma trận có lỗi/số mẫu từng target; dữ liệu ít hoặc thiếu reference không chứng minh cần detection. Chỉ thử classification cho nhầm identity/subtype lặp lại sau khi đủ dữ liệu khách hàng; chỉ xét detection khi lỗi do nhiều vật thể/crop và có bộ test vị trí riêng.

## Controlled comparison

| Candidate | Raw Top-1 | Raw Top-3 | Accepted Top-1 precision | Accepted Top-3 availability | Coverage | OOD FPR | CPU p95 ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| A_baseline | 74.65% | 90.32% | 72.87% | 69.59% | 73.27% | 27.88% | 67.0 |
| B_prompt_ensemble | 69.59% | 88.02% | 86.32% | 50.69% | 53.46% | 0.96% | 67.0 |
| C_subtype_prompt | 71.43% | 91.71% | 80.29% | 54.84% | 58.99% | 8.65% | 67.2 |
| D_nearest | 50.69% | 66.36% | 62.50% | 38.71% | 52.07% | 14.42% | 67.0 |
| D_prototype | 53.46% | 69.12% | 75.81% | 45.62% | 53.92% | 6.73% | 67.0 |
| D_topk | 53.46% | 66.82% | 69.50% | 46.54% | 60.37% | 9.62% | 67.1 |
| D_subtype | 54.38% | 67.28% | 72.59% | 47.00% | 56.68% | 11.54% | 67.0 |
| D_text_same_vocabulary | 66.82% | 77.88% | 83.97% | 52.53% | 58.99% | 2.88% | 67.0 |
| E_text_image | 69.59% | 88.02% | 84.33% | 57.14% | 59.91% | 3.85% | 67.1 |
| A_calibrated | 74.65% | 90.32% | 87.41% | 58.06% | 60.83% | 2.88% | 67.0 |

Candidate CLI `A_calibrated` được chọn trên calibration trước test; không đổi sang candidate tốt nhất sau khi xem test. Retrieval vocabulary chỉ 31 target; A/B/C/E có 66. Xem `evidence/analysis.json` cho priority15, 44 object, 12 context và same-vocabulary control.

## Giới hạn cần đọc cùng số liệu

- Screening do research agent thực hiện trước inference, chưa có adjudication độc lập bởi chủ catalog. Nhận dạng ảnh historical/museum và ảnh Commons không đại diện đầy đủ ảnh điện thoại của khách hàng Việt Nam.
- Chỉ gán primary identity/scene, không exhaustive full-frame labels. False suggestion rate dùng proxy primary-label; gợi ý thứ hai có thể là vật thật trong nền. Không công bố proxy này là tỷ lệ hallucination toàn khung hình.
- Wilson 95% cho tỷ lệ nhị thức; macro có target-cluster bootstrap 2.000 lần. Khoảng tin cậy mô tả dataset; ảnh cùng tác giả còn tương quan trong một pool, chưa phải bảo đảm ngoài thực địa.
- Group tác giả tách pool, SHA/pixel/dHash và filename series được lọc. Không xác minh được thiết bị cụ thể trong mọi ảnh; `deviceInstanceVerified=false` được lưu rõ. Không dùng ảnh reference làm test và không mở V3/V4.
- Commons phát HTTP 429 và Retry-After=600; đã dừng requester của phiên, giữ metadata ảnh thiếu cho run mới. Không đổi host/IP/proxy để vượt giới hạn. Mục tiêu 300 priority positive không đạt; báo số thật.
- Latency là warm CPU preprocessing+encoding+ranking, 2 torch threads; không bao gồm upload/network, model cold start hay SLA đồng thời với service. Peak RSS theo process, không phải increment RAM thuần của model.

## YOLO + CLIP riêng

Trạng thái calibration: `RETAINED_FOR_SEPARATE_TEST`. Scope chỉ trained10 + OOD, không dùng làm fallback full66 và không có box AP do không gán box mới.
Test riêng: 9 positive, 104 OOD; coverage 55.56%, precision 100.00%, OOD FPR 0.00%, p95 129.9 ms. Calibration chỉ có 4 positive controls: không dùng kết quả này duyệt model.

Chi tiết: [DATASET-REPORT.md](DATASET-REPORT.md), [EXPANSION-EXPERIMENTS.md](EXPANSION-EXPERIMENTS.md), [TARGET-COVERAGE-MATRIX.md](TARGET-COVERAGE-MATRIX.md), [FINAL-PIPELINE.md](FINAL-PIPELINE.md), [TASK-CHECKLIST.md](TASK-CHECKLIST.md).
