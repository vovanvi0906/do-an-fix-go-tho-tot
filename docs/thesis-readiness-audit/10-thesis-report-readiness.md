# Mức độ sẵn sàng viết báo cáo

## Kết quả tìm kiếm tài liệu

Đã tìm trong root, `.doc`, `doc`, `docs`, `.agents`, các tên đề cương/báo cáo/rubric/IUH và file DOC/DOCX/PDF trong workspace lân cận. **Không tìm thấy file khóa luận FixGo/đề cương approved hoặc mẫu trình bày KLTN IUH phù hợp. Người dùng đã cung cấp tên và nội dung đề tài trong chat; baseline18 là nguồn yêu cầu chính.** Đây là kết quả phạm vi tìm kiếm, không khẳng định sinh viên không có tài liệu ngoài máy/repo.

Ở `/home/vanvi/Work/BaoCao` có `BaoCaoTTDN_22001515_VoVanVi.docx` và `02. Huong Dan Viet BC TTDN_77d8f70b-fa01-4090-8f87-6396c4c3ff37.docx`. Đọc `content/mo-dau.md` cho thấy báo cáo thực tập doanh nghiệp tại MOONGROUP; không mặc định đó là khóa luận FixGo hoặc áp font/lề của TTDN sang KLTN. Không sửa thư mục này, không sao chép thông tin cá nhân vào audit.

LO07 **NOT_VERIFIED**, không có tỷ lệ sẵn sàng đáng tin. Không tự đặt Times New Roman/cỡ13/lề/giãn dòng cho IUH khi chưa có mẫu đúng. Không chấm chính tả theo từng trang, không kiểm đạo văn hoặc công bố tỷ lệ sao chép khi không có tài liệu/công cụ.

## Có thể viết ngay từ bằng chứng

| Phần đề xuất (cần đối chiếu mẫu trường) | Nguồn có thể dùng | Còn thiếu |
|---|---|---|
| Mở đầu: bài toán/mục tiêu/phạm vi | README, RTM02 và actual actors | Bản phê duyệt/acceptance, khảo sát có nguồn, làm rõ payout/chat/fault scope |
| Cơ sở lý thuyết/công nghệ |03,07, source version | Trích nguồn gốc model/paper/docs theo style trường, rationale của sinh viên |
| Phân tích yêu cầu |04 + RTM18outcome gốc | Approved SRS/use case/alternate flow và mapping ID gốc |
| Thiết kế |05 + Prisma/migrations + actual FSM | ERD đầy đủ, sequence/UX cập nhật, security/deployment rationale |
| Hiện thực |06 + screen routes/classes thật | Ảnh chụp thiết bị/browser thật, commit build và config không bí mật |
| Thực nghiệm/đánh giá |08–09 + AI metric artifacts gắn split | Fix failures, fresh E2E, independent AI protocol/limitations, đo E2E latency |
| Kết luận/hạn chế/hướng phát triển |GAP14, AI quality và runtime limits | Sinh viên tự đánh giá đóng góp; không giấu failure hay cam kết production |
| Tài liệu tham khảo/phụ lục |Evidence17 và model cards | Nguồn có quyền/citation format, bảng test đầy đủ, log được che dữ liệu |

Tài liệu audit này là hỗ trợ chuẩn bị; không tự nhận là báo cáo do sinh viên hoàn thành hoặc bằng chứng khả năng viết/thuyết trình.

## Checklist hình thức phải kiểm sau khi có bản thảo đúng loại

Font/cỡ/giãn dòng/căn lề; cấu trúc chương/mục và chuyển tiếp; số hình/bảng/cross-reference; TOC/danh mục hình/bảng/viết tắt; citation tại claim và bibliography; số liệu giữa abstract/kết luận/bảng nhất quán; chính tả qua trang render; ảnh không chứa PII/token; nội dung matches code. Ghi quy định từ tài liệu IUH cụ thể trước khi check.

## Các hình, bảng, số liệu cần thu thập

- Ảnh thực: đăng nhập, catalog/AI recognized/unknown, booking/matching, worker offer/job/Face/BEFORE, travel, quote nếu thuộc scope, AFTER, nghiệm thu/direct payment, wallet/Admin ledger/support.
- Sơ đồ: use case, activity luồng chính/ngoại lệ, sequence accept/settlement/proof, FSM mới, ERD full, deployment đang chạy, navigation.
- Bảng: RTM approved, testcases actual, coverage theo requirement, mô hình/weights/license, split/dedupe/training params, P/R/AP/OOD/acquisition/PAD theo bài toán, limitation, timing hardware và latency E2E.
- Không đưa top1 classification100% leaked vào kết luận “AI chính xác100%”; không gọi SSIM là đánh giá an toàn sửa chữa; PAID trong DB không xác nhận ngân hàng.
