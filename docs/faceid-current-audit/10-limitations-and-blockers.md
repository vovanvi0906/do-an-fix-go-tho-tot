# Limitations and blockers

| ID / ưu tiên | Phát hiện | Mức bằng chứng | Tác động / giới hạn suy luận | Evidence |
|---|---|---|---|---|
| B01 / P0 release | Không có PAD approval; local experimental .60 | SOURCE_VERIFIED + local config | Chưa chứng minh chống giả mạo; không được coi local opt-in là production approval | E04, E13, E14 |
| B02 / P0 release | Không raw report/pairs nguồn FNMR 26,84%, không held-out FixGo xác minh được | BLOCKED_DATA | Không kết luận đã cải thiện, cũng không đoán nguyên nhân | E17, E18 |
| B03 / P0 assurance | Self-enroll không đối chiếu người chụp với danh tính hồ sơ | SOURCE_VERIFIED | Account-bound template khác independent identity assurance; chưa test tấn công account | E03, E05, E07 |
| B04 / P1 | 6 capture-gate tests fail Nest setup thiếu OrderAfterMediaService | Test failure tái lập | Chặn xác nhận guard HTTP; không đủ chứng minh production DI lỗi | E10 |
| B05 / P1 | Admin FaceReviewPanel còn mounted, gọi review API đã removed | SOURCE_VERIFIED, UI mock pass | Giao diện review không hoạt động với backend thật hiện tại | E07, E12 |
| B06 / P1 privacy | Consent checkbox ban đầu true; notice/retention chưa đầy đủ | SOURCE_VERIFIED | Cần affirmative UX và quy trình dữ liệu; không kết luận pháp lý | E05, E08 |
| B07 / P1 security | Key env có nhưng chưa KMS/rotation/retirement/recovery evidence | SOURCE_VERIFIED / NOT_VERIFIED operations | Cần thiết kế tương thích template immutable, quản lý backup và compromise | E03, E08, E14 |
| B08 / P1 release | consume existing proof không lọc approved policy/PAD mới | Suy luận từ source | Cần chặn/định nghĩa experimental proof carryover khi dùng cùng DB chuyển mode; chưa exploit | E03, E04 |
| B09 / P1 validation | Không chạy PostgreSQL tests vì runner thực hiện migration/DDL | BLOCKED theo giới hạn người dùng | Chưa kiểm deployment schema, constraints, race, rollback và DB-generated proof thật | E08, E20 |
| B10 / P1 device | Chưa physical device/browser positive E2E | NOT_VERIFIED | 80 Worker tests dùng camera/API mocks không chứng minh chất lượng camera thật | E05, E11, E19 |
| B11 / P2 ops | Processing session không thấy lease reclaim/sweeper; status/proof TTL không purge | SOURCE_VERIFIED | Crash có thể để PROCESSING tới expiry; records tiếp tục tồn tại | E03, E08 |
| B12 / P2 reproducibility | Research/evaluated và experimental khác crop; sandbox threshold .85 | SOURCE_VERIFIED | Không dùng một pipeline evaluation duyệt pipeline khác | E04, E16 |
| B13 / P2 docs | Comment/Swagger vẫn nói Daily 24h, báo cáo cũ nói thiếu BEFORE/review bắt buộc | SOURCE_VERIFIED | Dễ mô tả sai current business flow | E06, E18 |
| B14 / P2 rights | ML Kit internal weights/hash và BlazeFace model license riêng chưa xác minh đầy đủ | NOT_VERIFIED | Package license không là toàn bộ quyền artifact/data | E05, E13; 03-inventory |
| B15 / environment | Existing loopback AI GET không kết nối được | BLOCKED lúc kiểm tra | Không chứng minh process đúng cấu hình đã chạy; không khởi động/đổi service | E14 |
| B16 / P2 research | Research real participant vẫn yêu cầu reviewId/review còn hiệu lực trong khi Core manual review mới đã removed | SOURCE_VERIFIED | Participant mới không tự đi qua điều kiện review bằng self-enrollment hiện tại; cần workflow research riêng có duyệt, không bypass điều kiện | E03, E16 |

Giới hạn audit: không nhận tài khoản worker thật, không tạo consent/template/proof DB, không mở ảnh người dùng, không scan dữ liệu Face ngoài repo hoặc toàn private infrastructure. Không Docker DB integration, camera simulator/live device, PAD attack campaign hoặc deployment. Có loopback temporary FastAPI trong transport test với input trống và test token tổng hợp, không ảnh người thật. Không đọc secret ra output; chỉ ghi presence/boolean và safe flags.

Không tìm thấy dữ liệu không có nghĩa không có ở laptop khác, DB, paper supplementary hoặc máy chủ khác. Source/tài liệu có trước có thể bị agent khác cập nhật đồng thời; snapshot/hash và integrity cuối audit nêu phạm vi kiểm. Tệp source không có thay đổi bởi audit. Kiểm Git chỉ thể hiện khác biệt so với mốc quan sát, không xác nhận ai là tác giả thay đổi có trước.

**Những việc cố ý không thực hiện:** thay threshold/model, fine-tune, cấp proof giả vào DB, bypass PAD, nhập approval record, chỉnh enrollment assurance, sửa test/UX/Admin, migration, commit/push/merge. Đây là audit-only theo yêu cầu; các sửa chữa nằm trong roadmap và cần task implementation riêng.
