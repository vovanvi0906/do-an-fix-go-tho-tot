# Task checklist

- [x] Đọc yêu cầu đính kèm, kiểm hướng dẫn repo và giới hạn audit-only.
- [x] Ghi branch/HEAD/working tree dirty, snapshot selected source/hash trước audit.
- [x] Khảo sát Worker native/web UI/camera/hook/API/clock/proof/recovery và các call site Orders.
- [x] Khảo sát backend Core, crypto, gateway, guards/controllers, Admin panel, legacy endpoints.
- [x] Khảo sát AI inference/loader/PAD policy, experimental adapter, Research/Sandbox và model artifacts.
- [x] Đọc Prisma + migrations liên quan; không thực thi DB/DDL/migration.
- [x] Hash mới YuNet/SFace/MN3/BlazeFace; thực thi YuNet/SFace/MN3 synthetic inference.
- [x] Kiểm nguồn/license upstream chính; nêu license/weights SDK chưa xác minh thay vì tự suy.
- [x] Đối chiếu consent/review/admin approval/self-enroll/re-enroll/reset/withdraw.
- [x] Xác định Daily không gate online/accept, ORDER ở ARRIVED, BEFORE/start proof consumption.
- [x] Đối chiếu AES-GCM/keyring/rotation/nonce/tag/retention/deletion/log/replay/epoch/transaction source.
- [x] Tìm dataset/evaluation/report mới và provenance FNMR 26,84%; ghi rõ không tìm thấy đủ evidence.
- [x] Chạy an toàn Python Face 64, PAD 30, backend Face 182, Worker 80, Admin 5, Orders 43 cases.
- [x] Ghi 6 backend test failures, lỗi lệnh phụ ENOENT và kết quả rerun đúng; không sửa test để che lỗi.
- [x] Phân biệt source/unit/mock/transport/model/device/DB; không lấy synthetic làm PAD/identity accuracy.
- [x] Tạo đủ 14 tài liệu yêu cầu, bảng chức năng, bảng 7 feedback và 10 câu trả lời trực tiếp.
- [x] Đề xuất roadmap từ evidence, không mặc định train lại; không thay threshold/model/PAD flags.
- [x] Kiểm liên kết/đủ tài liệu và đối chiếu selected source cuối audit; xem evidence integrity.
- [x] Chỉ ghi trong `docs/faceid-current-audit/`; không commit/push/merge/reset hoặc sửa vùng Gemini.

Các hạng mục **chưa được chứng minh**, không nằm trong phần audit đã hoàn tất:

- [ ] REAL_DEVICE_VERIFIED với Worker App/camera native hoặc browser thật.
- [ ] Positive real-person enrollment/verification/PAD/order proof E2E.
- [ ] PostgreSQL transaction/race/constraints/deployment integration chạy mới.
- [ ] Khôi phục raw report/pairs/denominator FNMR 26,84% và chứng minh cải thiện.
- [ ] In-domain held-out FMR/FNMR/FAR/FRR/TAR/EER/ROC/CI + acquisition counts.
- [ ] Bona fide/attack data và APCER/BPCER/ACER thực nghiệm FixGo; PAD evaluation approval.
- [ ] KMS/rotation/retirement/backup deletion, retention operations và affirmative consent hoàn chỉnh.
- [ ] Sửa capture test wiring, Admin contract mismatch và quyết định independent enrollment assurance.

Các mục chưa đánh dấu là giới hạn thực nghiệm/implementation tiếp theo, không phải lời hứa đã hoàn tất. Chi tiết tiêu chí và dependencies tại [roadmap](11-improvement-roadmap.md).
