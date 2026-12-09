# Executive summary

**Chưa đủ bằng chứng công bố Face Verification production-ready hoặc feedback hội nghị đã được giải quyết.** Phần kỹ thuật nghiệp vụ đã tiến triển: self-enrollment, camera guidance, Order Proof và BEFORE đã có; dữ liệu đánh giá và vận hành người thật vẫn thiếu. Cấu hình local cho phép experimental PAD tham gia cấp template/proof nếu các gate khác đạt; không thể kết luận toàn hệ thống bị khóa chỉ vì registry đánh giá đang rỗng. Nguồn: [cấu hình đã che secret](evidence/local-config-redacted.json), [FaceCoreService](../../server/src/modules/workers/face/face-core.service.js), [PAD adapter](../../ai-service/face_pad.py).

| Chức năng | Đã triển khai | Đã kiểm thử | Kết quả | Hạn chế | Evidence | Việc cần làm |
|---|---|---|---|---|---|---|
| YuNet detection + SFace embedding/matching | Có | Model thật, ảnh trống/noise; unit fixtures | REAL_MODEL_VERIFIED về load/shape/no-face | Chưa genuine/impostor thật | E02, E09, E13 | Dataset và đánh giá độc lập |
| Guided camera native/web | Có ML Kit/BlazeFace | Worker unit/UI mocks | MOCK_TEST_PASS | Chưa thiết bị/camera thật | E05, E11 | Native/browser QA |
| Consent + self-enrollment | Có, worker APPROVED | Backend memory fixture + UI mocks | MOCK_TEST_PASS | Consent tick sẵn; không đối chiếu danh tính độc lập | E03, E05, E10 | Hoàn thiện consent và enrollment assurance |
| Admin FaceID review | UI còn, API bị bỏ | UI mock pass | SOURCE_VERIFIED về bất đồng contract | UI gọi API luôn báo removed | E07, E12 | Đồng bộ giao diện/API |
| Encrypted template / revoke | Có AES-256-GCM, epoch, xóa ciphertext | Crypto/unit và mock flow | UNIT_TEST_PASS / MOCK_TEST_PASS | DB thực và key lifecycle chưa kiểm | E03, E08, E10 | KMS/rotation/retention và isolated DB QA |
| PAD evaluated | Adapter + registry gate có | Logic synthetic pass | BLOCKED_DATA | Registry và allowlist đều rỗng | E04, E13 | Thu dữ liệu, đánh giá và approval |
| PAD experimental MN3 | Có, local `.60` | MN3 thật synthetic + mock decision | REAL_MODEL_VERIFIED về inference | Không APCER/BPCER; không production approval | E04, E13, E14 | Đánh giá đúng crop/threshold/version |
| Daily FaceID | API còn | Unit/mock | SOURCE_VERIFIED | Không còn gate online/accept | E03, E06 | Làm rõ tài liệu và UI |
| One-Scan Order Proof | Có, ARRIVED, TTL 5 phút | Unit/mock + transport negative | MOCK_TEST_PASS | Chưa DB/device/positive person E2E | E03, E06, E09–E11 | Kiểm chứng chuỗi thật sau PAD approval |
| BEFORE → start consume | Có, server kiểm proof và ảnh sau arrival | 18 media tests pass; validator pass | MOCK_TEST_PASS / UNIT_TEST_PASS | Atomic rollback DB chưa chạy | E06, E15 | Disposable DB integration |
| Capture gate HTTP regression | Có guard source | 6 cases không qua setup | BLOCKED | Test thiếu provider OrderAfterMediaService | E10 | Sửa test wiring rồi chạy lại |
| Face Research / Sandbox | Có, không có quyền proof | Synthetic tests pass | MOCK_TEST_PASS | Research review cũ; sandbox template chỉ RAM | E16, E09 | Đồng bộ contract, không trộn kết quả với Core |
| Verification/PAD accuracy | Có script/protocol | Test công thức pass | NOT_VERIFIED về chất lượng model | Chưa manifest/trials thật kiểm chứng được | E17, E18 | Dữ liệu thật, báo cáo có CI |

**10 câu trả lời bắt buộc:**

1. **Đang hoạt động thế nào?** Worker chụp sau khi backend cấp session; AI kiểm YuNet/quality, SFace, MN3; backend mã hóa template hoặc cấp proof. Đơn ARRIVED cần proof rồi BEFORE trước start. Local chọn experimental PAD; production evaluated vẫn thiếu approval. E02–E06, E14.
2. **Đăng ký khuôn mặt thật được chưa?** Source có khả năng với các gate hợp lệ và experimental mode local; model load được. **Chưa xác minh thành công bằng người thật/DB thật**; không được báo đã triển khai vận hành. E03, E13, E14.
3. **Xác minh chính chủ thật được chưa?** Có SFace 1:1 so với mẫu đăng ký, nhưng chưa kiểm chất lượng người thật; cũng chưa chứng minh mẫu đầu thuộc đúng danh tính hồ sơ. E02, E03, E17.
4. **Chống giả mạo được chưa?** MN3 inference có, nhưng **chưa đủ bằng chứng** chống print/screen/video replay ở FixGo; evaluated gate blocked. E04, E13, E18.
5. **Cấp Order Proof thật được chưa?** Issuer bền vững có trong source; experimental mode có thể đi qua khi các điều kiện đạt. **Chưa cấp/kiểm proof DB thật trong audit**, chưa có positive E2E. E03, E06, E10.
6. **Dùng trên Worker App thật được chưa?** UI, API, camera và recovery có; 80 tests pass ở mock/unit. **REAL_DEVICE_VERIFIED chưa đạt**. E05, E11, E19.
7. **FNMR 26,84% cải thiện chưa?** **Chưa có bằng chứng**. Không tìm được raw report/pairs nguồn của 26,84% hoặc báo cáo FaceID mới tái lập được trong repo khảo sát. E17, E18.
8. **Feedback hội nghị giải quyết đến đâu?** Cơ chế kỹ thuật có và được kiểm ở unit/mock; 5 mục thực nghiệm/chất lượng chưa đóng; quản lý khóa/dữ liệu mới giải quyết một phần. [Bảng chi tiết](09-conference-feedback-mapping.md).
9. **Cần train lại không?** **Chưa đủ evidence để quyết định.** Đo baseline, acquisition, score/PAD distribution, calibrate trên split riêng trước; chỉ đổi/fine-tune nếu held-out cho thấy model hiện tại không đáp ứng. [Roadmap](11-improvement-roadmap.md).
10. **Tiếp theo?** Sửa regression test và Admin mismatch; quyết định enrollment assurance/consent; chuẩn hóa khóa/retention; thu dữ liệu có quyền; đánh giá identity/PAD đúng pipeline; chạy DB và mobile E2E rồi mới quyết định release/model. E07, E10, E17 và [blockers](10-limitations-and-blockers.md).

Kết quả chạy hiện tại: 398 pass, 6 fail trên 404 test cases của năm nhóm chính cộng nhóm Orders; đây là số kiểm thử phần mềm, **không phải độ chính xác AI**. Chi tiết, phân loại và một lệnh phụ nhập sai tên file được công khai ở [test report](08-integration-test-results.md).
