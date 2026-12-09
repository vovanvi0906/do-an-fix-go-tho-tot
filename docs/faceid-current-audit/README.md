# FixGo — Current FaceID Status Audit

Ngày khảo sát: **06/12/2026, Asia/Ho_Chi_Minh**. Branch: `feat/object-detection-pipeline`; HEAD: `bb32c0e2788735a64ed616cedffc966a76a1bd98`. Phạm vi là **working tree hiện tại**, gồm thay đổi chưa commit, không chỉ HEAD.

**Kết luận:** FaceID có implementation nghiệp vụ với self-enrollment, YuNet/SFace, MN3, AES-GCM và Order Proof dùng một lần. Local đang cấu hình **PAD experimental 0,60**, không phải PAD đã đánh giá. Model thật chạy được trên input tổng hợp; chưa có bằng chứng trong lần audit này rằng người thật đã đăng ký/xác minh/cấp proof thành công trên Worker App. Chưa chứng minh FNMR cải thiện hoặc chống giả mạo đạt yêu cầu. Xem [10 câu trả lời trực tiếp](01-executive-summary.md).

| Tài liệu | Nội dung |
|---|---|
| [01 — Executive summary](01-executive-summary.md) | Kết luận và bảng chức năng |
| [02 — Current architecture](02-current-architecture.md) | Call graph, cấu hình, DB và working tree |
| [03 — AI model inventory](03-ai-model-inventory.md) | Model, weights, hashes, I/O, license và giới hạn |
| [04 — Business flow](04-business-flow.md) | Enrollment, One-Scan, recovery |
| [05 — Verification evaluation](05-face-verification-evaluation.md) | Dataset, FNMR 26,84%, metric còn thiếu |
| [06 — PAD](06-pad-current-status.md) | Evaluated/experimental/research/sandbox |
| [07 — Security](07-biometric-security.md) | Encryption, consent, proof, dữ liệu và khóa |
| [08 — Tests](08-integration-test-results.md) | Lệnh chạy, pass/fail, mức bằng chứng |
| [09 — Conference mapping](09-conference-feedback-mapping.md) | Từng feedback và hướng giải quyết |
| [10 — Blockers](10-limitations-and-blockers.md) | Lỗi, rủi ro và giới hạn audit |
| [11 — Roadmap](11-improvement-roadmap.md) | Ưu tiên, đầu ra và tiêu chí hoàn tất |
| [12 — Evidence index](12-evidence-index.md) | Source, test logs, provenance và hash |
| [Task checklist](TASK-CHECKLIST.md) | Phần hoàn tất và chưa xác minh |

Mức bằng chứng được dùng thống nhất: `SOURCE_VERIFIED`, `UNIT_TEST_PASS`, `MOCK_TEST_PASS`, `INTEGRATION_TEST_PASS`, `REAL_MODEL_VERIFIED`, `REAL_DEVICE_VERIFIED`, `BLOCKED`, `NOT_VERIFIED`. Một chức năng có thể có nhiều mức ở các lớp khác nhau. Mock DB/gateway không được gọi là DB integration; model smoke tổng hợp không được gọi là accuracy evaluation.

Chỉ tạo tài liệu và evidence trong thư mục này. Không sửa source/config/threshold/model, không truy cập DB, không migration, không kích hoạt PAD, không thu nhận mặt người, không cấp proof vào DB, không commit/push/merge. Test có sẵn dùng fixture tổng hợp và object trong bộ nhớ. Các tệp Object Detection và công việc Gemini không bị chỉnh sửa bởi audit.
