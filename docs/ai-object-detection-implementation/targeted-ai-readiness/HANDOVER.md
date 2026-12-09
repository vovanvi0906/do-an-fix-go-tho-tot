# Final handover — targeted AI readiness

RESEARCH_ONLY. Không thay serving; không mở full-catalog trong app. Tiếp tục trực tiếp từ artifact full-catalog, giữ nguyên V3/V4/final test và weights.

1. Evidence: 55/66 visual có ref/cal/test; 47/66 có independent test đã công bố. Reference218 ảnh/32 target (thêm1 ảnh máy lạnh, chưa index). Không có independent metric mới.

2. Chưa có evidence: Công tắc thông minh / Relay, Ổ cắm thông minh / Hẹn giờ, Điện cửa cuốn / Cổng tự động, Tủ điện / Bảng điện, Bồn nước / Máy bơm / Phao nước, Tủ đông / Tủ mát, Bồn cầu / Két nước, Máy xay / Máy ép / Máy đánh trứng, Tiếp địa / Chống sét, Máy bơm nước – Phần điện, Bể tự hoại / Hố ga / Cống thoát. Query cũ không có nguồn hoặc candidate bị screening loại; lý do từng target và19 target thiếu test ở DATA-SUFFICIENCY.md.

3–4. Gate: 0 PASSED; 66 INSUFFICIENT_EVIDENCE (n<30), 4 MANUAL_ONLY. Metric quan sát dưới gate ghi riêng; không báo tất cả là FAILED và không hạ gate.

5. Pipeline: giữ pipeline đang phục vụ. Cho full66 offline research, giữ A_calibrated đã khóa; letterbox không thắng trên calibration. Không chọn lại model từ final test. Chưa có căn cứ thêm model hoặc train.

6. Business metrics dưới đây là recomputation từ321 frozen observations, không phải fresh independent evaluation. A là một accepted suggestion theo policy cũ, chưa được chứng minh high-confidence95%. B giữ tối đa3 accepted suggestions.

| Metric | A: một ứng viên | B: tối đa3 |
|---|---:|---:|
| Accepted Top-1 precision (118/135) | 87.41% | 87.41% |
| Accepted hit rate, denominator mọi accepted ảnh | 87.41% | 93.33% |
| Coverage (132/217) | 60.83% | 60.83% |
| Correct target availability /217 | 54.38% | 58.06% |
| OOD FPR (3/104) | 2.88% | 2.88% |
| False suggestion primary-image proxy /321 | 5.30% | 27.10% |
| Mapping snapshot correctness | 100.00% | 100.00% |

Accepted Top-3 B=126/135=93,33%; nếu chỉ xét positive accepted:126/132=95,45%; availability=126/217=58,06%. Raw Top-3=90,32% là ranking chưa rejection, không phải ba chỉ số này. False suggestion proxy không phải exhaustive full-frame hallucination rate. A false suggestion17/321; B87/321 (một ảnh có bất kỳ gợi ý khác primary label).

C: manual toàn bộ70 target, không gợi ý AI, người dùng phải chọn; chưa đo độ đúng hoặc latency của người dùng. CPU p95 lịch sử67,03ms; CLI cold contract mới xem real-cli-contract.json. Chưa có E2E/phone latency.

7–8. Không train. Toàn bộ70 quyết định có evidence: NEED_REFERENCE_DATA=28, SCENE_RECOGNITION=12, NEED_MORE_EVIDENCE=26, MANUAL_ONLY=4. Chưa chỉ định class classification/detection nào vì không đủ chứng cứ cần training; xem TRAINING-DECISION.md.

9. Customer App: adapter/config và contract tests đã chuẩn bị; full-catalog bị khóa. CLIP baseline/V2 preview hiện hữu giữ nguyên. Experimental readiness không phải production acceptance.

10. Cần trực tiếp kiểm thử điện thoại theo CUSTOMER-APP-READINESS.md; chưa có phone test, load test hoặc live HTTP comparison. Thiếu pool test mới và owner/device adjudication là blocker chất lượng, không được bypass bằng flag.

Verification: xem evidence/results-summary.json và EVIDENCE-INDEX.md. Software/mock tests, inference thật calibration và thao tác điện thoại được ghi riêng. Không DB/migration, FaceID/PAD, Payment/Order Lifecycle, paid cloud, commit/push/merge; không xóa artifact gốc.
