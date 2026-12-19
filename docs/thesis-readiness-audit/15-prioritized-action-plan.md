# Kế hoạch hoàn thiện theo thứ tự rủi ro

Kế hoạch dùng baseline B01–B18 tại [tài liệu 18](18-user-provided-baseline.md) và các vấn đề G01–G19 tại [GAP analysis](14-gap-analysis.md). Đây là công việc đề xuất sau audit, chưa phải các thay đổi đã thực hiện.

## Đợt 1: Chốt phạm vi và sửa lỗi chặn — P0

1. Đối chiếu 18 yêu cầu với GVHD; xác nhận acceptance cho B07 (phân loại sự cố), B08 (nghiệm thu ảnh), B11 (thu nhập ròng vào ví), B17 (chat) và B16 (tranh chấp). Nếu chọn nhận diện đối tượng, khách trả tiền trực tiếp hoặc bỏ chat thì phải có điều chỉnh được chấp thuận; chưa được tự loại yêu cầu khỏi mẫu số.
2. Sửa G01: loại bỏ compare fail-open, kiểm tra response contract và đặt timeout. Bổ sung regression TC08–TC09; không gán điểm thành công khi thiếu ảnh hoặc AI không khả dụng.
3. Chốt G02: dòng tiền và ledger phải đáp ứng đề tài. Có thể dùng sandbox hoặc fixture nội bộ để chứng minh kế toán; nếu giữ baseline, khoản ghi có thu nhập ròng phải đúng và không bị ghi trùng khi retry. Không bắt buộc thực hiện thanh toán thật.
4. Dựng môi trường QA riêng với thiết bị, storage và Face Verification hợp lệ. Chạy quy trình TC33; lưu ảnh/video và trạng thái thực tế, history, payment, ledger theo cùng đơn hàng. Hai test GPS với PostgreSQL đã đạt chỉ là bằng chứng thành phần.

**Điều kiện hoàn tất đợt:** Không còn kết quả AI giả PASS; phạm vi được chốt bằng văn bản; không dùng mock success trên web để trình diễn luồng chính; có bằng chứng thực thi toàn quy trình. Chưa đạt các điều kiện này thì không chuyển verdict sang READY.

## Đợt 2: Khép yêu cầu và xử lý regression — P1

- Hoàn thiện chat, phân loại sự cố, thu nhập/rút tiền và xử lý tranh chấp theo phạm vi đã chốt. Mỗi Requirement ID phải có acceptance và kết quả kiểm thử được nghiệm thu.
- Phân loại 25 assertion mobile thất bại, một suite Customer lỗi parse và 10 lỗi route TypeScript của Worker. Không đổi assertion chỉ để test xanh; kiểm tra GPS/ACK và cleanup socket trong tests.
- Kiểm thử trên database riêng: race khi nhận đơn, thanh toán lặp, voucher, hủy đơn, authorization, reconnect và CRUD của Admin. Không dùng database ứng dụng hiện tại.
- Hoàn thiện model card, nguồn dữ liệu, giấy phép, split, threshold và failure analysis. Loại kết quả validation 100% có leakage khỏi tuyên bố chất lượng. Ghi rõ Face/PAD experimental; cần ground truth phù hợp nếu công bố accuracy.
- Review secret, startup, token storage, logging, xử lý nguồn ảnh, ranh giới mạng và retention theo phạm vi. Không suy ra an toàn production từ unit test.

**Điều kiện hoàn tất đợt:** Kết quả thực tế khớp mong đợi ở quy trình chính và các nhánh ngoại lệ; baseline không còn vấn đề P0; giới hạn còn lại được công bố; kết quả kiểm thử ghi version, ngày và phần cứng phù hợp.

## Đợt 3: Hoàn thiện tài liệu và luyện bảo vệ — P1

- Viết SRS, actor, Use Case Specification và luồng thay thế; đồng bộ Activity, Sequence, FSM, ERD, API, deployment và UX với 18 Requirement ID.
- Lấy đúng mẫu KLTN IUH; viết báo cáo, trích dẫn và tài liệu tham khảo; kiểm tra hình, bảng, mục lục, chính tả và sự phù hợp với code. Không dùng mẫu thực tập doanh nghiệp ở workspace lân cận làm mẫu KLTN.
- Thu ảnh thực tế đã che PII; đóng gói bằng chứng và hash; chuẩn bị video QA dự phòng và slide theo thời lượng GVHD quy định.
- Luyện bộ câu hỏi Q01–Q29. Sinh viên cần tự giải thích invariant, metric AI, ledger và các điểm chưa đáp ứng phạm vi. Ghi nhận feedback, thời lượng và ghi âm nếu được đồng ý.

**Điều kiện hoàn tất đợt:** Có thể kiểm tra LO07 trên từng trang báo cáo; LO08 có kết quả bảo vệ thử; không còn tuyên bố quá mức về AI, tiền thật hoặc triển khai.

## Đợt 4: Cải thiện chất lượng có ích — P2

Dọn route legacy và đồng bộ contract; sửa widget web, loại mock success và cập nhật comment về bán kính 11 km. Khóa phiên bản Python cùng hash model; cân nhắc lazy loading sau khi đo nếu mạng demo yếu. Hoàn thiện cách trình bày báo cáo. Không cần viết lại toàn bộ hệ thống.

G13 về mock success vẫn là P1 và cần xử lý trong đợt 2 nếu route thuộc phạm vi demo; việc dọn các route không còn dùng có thể thực hiện ở đợt 4.

## Hướng tới các mốc điểm lập kế hoạch

- **8.0:** Hoàn tất đợt 1; đáp ứng đúng phạm vi; xử lý regression và kiểm thử quy trình chính; có báo cáo đúng mẫu và bảo vệ thử. Bảng điểm minh họa tại tài liệu 13 không phải cam kết của hội đồng.
- **8.5:** Bổ sung bằng chứng race, idempotency, reconnect và nhánh lỗi; RTM và sơ đồ đầy đủ; AI có split độc lập, quyền dữ liệu và metric được giải thích đúng giới hạn; demo lặp lại ổn định.
- **9.0:** Có đánh giá chặt chẽ, giải thích được nguyên lý, trade-off và hạn chế; thiết kế, hiện thực và báo cáo nhất quán; nghiệm thu gần đầy đủ phạm vi và bảo vệ thử thuyết phục. Không thay thế các bằng chứng này bằng số lượng framework hoặc model mới.

**Thời hạn tổng:** Chưa đủ thông tin về lịch bảo vệ và nguồn lực. Dùng ước lượng, phụ thuộc và acceptance của từng GAP ở tài liệu 14 để lập lịch; không cam kết hoàn thành trong một ngày.
