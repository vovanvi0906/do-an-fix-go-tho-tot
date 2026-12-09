> **Recovery update:** main Sink training và independent evaluation đã chạy, candidate FAILED và detector DISABLED. Xem [kết quả mới và artifacts](recovery/RECOVERY-REPORT.md). Nội dung dưới đây giữ bằng chứng giai đoạn trước; các null/pending/smoke-only statements là lịch sử.

# Dataset discovery

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

## Truy cập thực tế

Official SDK/CLI đã cài vào .venv-detector, pip check PASS. Metadata AIR/OUTLET/Plumbing/Indoor đọc được bằng API/key. Search official CLI thực thi78 queries cho ontology v1:50 response empty,28failure. Không xem [] là tìm được dataset; evidence/discovery-interpretation.json sửa nghĩa log METADATA_FOUND ban đầu. Không bypass403 hoặc dùng proxy; không scrape endpoint nội bộ.

4candidate cũ được tái sử dụng, có metadata URL/license ban đầu và SDK class/version thật. Plumbing API hiện liệt kê v4; Indoor liệt kê5,3,2,1. Không đoán version1 khi API không trả. dataset-candidate-ranking.json chấm metadata detection/license/version và trace target associations; relevance vẫn partial/chưa approval, không lấy project count làm class count.

API/key đã dùng được, do đó **thiếu key không còn blocker hiện tại**. Key không persist; lần chạy khác cần cấu hình môi trường hoặc nhập qua getpass (không echo). Search không có nguồn mới đủ bằng chứng là blocker coverage, không phải chứng minh dataset không tồn tại.

Evidence: roboflow-auth-v3.json,source-metadata.json,discovery/summary.json,download reports.
