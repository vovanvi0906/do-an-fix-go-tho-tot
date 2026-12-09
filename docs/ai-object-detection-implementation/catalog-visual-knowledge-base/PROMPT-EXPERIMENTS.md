# CLIP prompt engineering — calibration only selection

So sánh đủ: baseline shipping identity prompts; English concept names; Vietnamese names; visual attributes; subtype names; residential context; prompt ensembles. Text features normalize mỗi prompt rồi mean+normalize trong target. Parenthetical uncertainty labels như “technology unverified” chỉ là metadata review, không đưa vào prompt; không thêm từ mô tả lỗi/hư hỏng.

Ensemble candidates được khai báo trước khi test: name+subtype; name+subtype+attributes; name+subtype+attributes+home context. Chọn bằng macro raw Top-1 rồi raw Top-3 trên calibration; không dựa vào test. Ensemble được chọn: `ensemble_name_subtype`.

| Family (calibration only) | Raw Top-1 | Raw Top-3 | Macro Top-1 |
| --- | --- | --- | --- |
| baseline | 71.43% | 89.29% | 76.67% |
| english | 78.57% | 96.43% | 72.67% |
| vietnamese | 17.86% | 28.57% | 21.00% |
| attributes | 82.14% | 89.29% | 82.67% |
| subtype | 82.14% | 89.29% | 82.67% |
| context | 78.57% | 96.43% | 80.67% |
| ensemble_name_subtype | 85.71% | 92.86% | 84.67% |
| ensemble_visual | 78.57% | 92.86% | 80.67% |
| ensemble_home | 78.57% | 96.43% | 80.67% |


Tên Việt có kết quả thấp trên calibration; không lấy tên Việt làm prompt chính trong cấu hình này. Mô tả dài hay context gia đình không mặc định tốt hơn: ensemble thêm attributes/context không thắng ensemble ngắn trên macro Top-1. Các family riêng còn lại chỉ được đo ở calibration, không chạy thêm family mới để chọn từ test.

Policy A giữ .20 cosine/.01 margin + negative-prompt dominance gate hiện hữu. B–E dùng calibration tìm threshold và margin. Thêm A_calibrated giữ nguyên baseline embeddings nhưng được cùng cách chọn gate để tách lợi ích calibration khỏi prompt engineering. Ràng buộc nghiên cứu ưu tiên coverage≥.50, auto-selection precision≥.90 và OOD FPR≤.10 nếu có cấu hình khả thi; nếu không thì coverage-first utility `correct-2*wrong`. Đây chỉ là calibration objective, không phải hạ acceptance gate release. Không chọn abstain-all rồi gọi là thành công.

Fusion chọn z-score statistics/alpha bằng calibration. [selection-lock.json](evidence/selection-lock.json) có prompt metrics, policies, scales, alpha grid, encoder/index/ontology/dataset versions và critical runner hashes; `testInferencePerformedAtLock=false`. [test-disclosure.json](evidence/test-disclosure.json) được ghi trước khi encode test. Không tune V3/V4 hoặc test cũ đã công bố.
