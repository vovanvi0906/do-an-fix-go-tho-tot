# Checklist tiến độ

Dấu [x] chỉ công việc audit đã thực hiện, không chứng minh sản phẩm hoặc khóa luận đã hoàn thành. Ngày đánh giá: 16/12/2026.

## Audit đã thực hiện

- [x] Ghi nhận branch, commit, working tree và hash source; giữ nguyên thay đổi có sẵn trong `build-run/run-worker-app.sh`.
- [x] Khảo sát 5 ứng dụng/thành phần, dữ liệu, AI, tài liệu, CI và triển khai; không sửa application code, schema, weights hoặc dataset.
- [x] Tiếp nhận tên và mô tả đề tài từ người dùng; dùng RTM gồm 18 Requirement ID nhóm B thay cho checklist khảo sát tạm gồm 26 ID nhóm R.
- [x] Đối chiếu FSM, lock, eligibility, GPS, Face, media, settlement và các route Admin theo AS-IS.
- [x] Chạy kiểm thử: Backend 467 pass, Admin 121 pass, mobile 659 pass/25 fail, AI 29 pass.
- [x] Chạy GPS integration trên DB QA dùng một lần: 2 pass; đã dọn DB riêng sau kiểm thử.
- [x] Tái hiện an toàn 2 lỗi compare; kiểm tra hash model/evaluation và đo lại tình trạng trùng hash chính xác giữa các split của dataset.
- [x] Build Backend/Admin; typecheck Customer pass, Worker có 10 lỗi.
- [x] Soạn 19 file đầu ra bắt buộc, tài liệu baseline số 18, ghi chú, bằng chứng, test case, câu hỏi phản biện, kịch bản demo, GAP và kế hoạch.

## P0 còn mở

- [ ] G01: Khi compare gặp outage, phản hồi sai cấu trúc hoặc ảnh không hợp lệ, hệ thống không được trả AI PASS.
- [ ] G02: Đáp ứng B11 về thu nhập ròng vào ví, hoặc có thay đổi phạm vi được GVHD duyệt; không tự coi direct cash là đã đáp ứng.
- [ ] G03: Có bằng chứng QA thực tế cho toàn luồng Customer–Worker–Admin–DB, theo TC33.

## P1 còn mở

- [ ] Chốt tiêu chí nghiệm thu cho nhận diện sự cố B07, chat B17, tranh chấp B16, Face B06 và rút tiền/thu nhập B12.
- [ ] Phân loại, điều tra 25 mobile failures, suite lỗi parse và socket cleanup; không che regression.
- [ ] Kiểm tra race khi nhận đơn/thanh toán, retry, hủy, reconnect và authorization trên DB QA.
- [ ] Hoàn thiện model card, giấy phép, quyền sử dụng dữ liệu, split và dedupe; không tuyên bố AI chính xác 100%.
- [ ] Hiệu chỉnh và đo Face/PAD bằng dữ liệu phù hợp với tuyên bố; không bypass proof.
- [ ] Hoàn thiện SRS, use case, ERD, FSM, sequence, UX và thiết kế triển khai phù hợp baseline.
- [ ] Hoàn thiện báo cáo KLTN FixGo theo đúng hướng dẫn IUH; kiểm tra trích dẫn, bản render và chính tả.
- [ ] Bảo vệ thử có đo thời gian và nhận feedback; tự trả lời Q01–Q29.
- [ ] Review token, cấu hình, logging, image I/O và quyền riêng tư theo phạm vi đề tài.

## P2 và đóng audit

- [ ] Xử lý typed route legacy của Worker, widget active-order web, comment về bán kính và ví sau audit.
- [ ] Đồng bộ phiên bản báo cáo, code và bằng chứng kiểm thử cuối cùng; loại bỏ PII khỏi bản chia sẻ.
- [ ] GVHD/sinh viên nghiệm thu RTM, các điều kiện chất lượng và thay đổi phạm vi.
- [ ] Chỉ chuyển sang READY khi đủ bằng chứng; không dựa riêng vào tỷ lệ pass hoặc build.
