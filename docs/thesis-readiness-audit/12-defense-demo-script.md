> Cập nhật baseline: kịch bản dưới đây mô tả **AS-IS direct CASH**, chưa chứng minh B11 về chuyển thu nhập ròng vào ví, B17 về chat hoặc B07 về phân loại sự cố. Khi bảo vệ theo đề tài gốc, cần khắc phục các khoảng cách này hoặc có điều chỉnh phạm vi được duyệt; không coi demo AS-IS là bằng chứng đã hoàn thành toàn bộ đề tài.

# Kịch bản demo bảo vệ

Trạng thái: **NOT_RUN trong audit**. Khung15phút dưới đây là đề xuất luyện tập, chưa phải thời lượng trường quy định. Chốt với GVHD trước khi chuẩn bị slide. Không fake Face proof/GPS/AI pass, không dùng token hoặc tài khoản cá nhân trên màn hình.

## Điều kiện tiên quyết

- Baseline đề cương/RTM đã chốt; sửa P0 compare; các test đỏ được giải thích/sửa đúng acceptance.
- DB QA độc lập và migration history chuẩn bị trước, không chạy seed/reset khi đang demo. Ghi commit/hash/apk/config/hardware.
- API/Admin/AI/Redis/storage đúng readiness;2 điện thoại/dev build phù hợp native camera/GPS,1trình duyệt Admin. Probe hôm nay chưa có runtime/thiết bị.
- Tài khoản synthetic customer/worker/admin; thợ ACTIVE/APPROVED, dịch vụ được duyệt, số dư trên threshold và đủ phí. Consent/template/proof hợp lệ, PAD experimental phải ghi rõ; không tự bật approval chỉ để qua demo.
- Case ví dụ giá100000,commission15%,ví600000 chỉ dùng khi test catalog/policy đúng fixture; nếu giá khác, tính từ snapshot thực. Tiền mặt là mô phỏng nghiệp vụ không giao dịch thật.

| Phút | Thao tác | Snapshot/bằng chứng phải thu | Tiêu chí và giới hạn |
|---|---|---|---|
|0–2|Giới thiệu bài toán/scope/kiến trúc, đăng nhập3actors|commit, màn role, architecture05|Không dành toàn thời gian cho CRUD |
|2–4|Khách scan ảnh object; xác nhận target/service, thử thêm1OOD|ảnh có quyền, output engine/model/uncertainty, dịch vụDB|AI không chẩn đoán lỗi; nếu unavailable chọn danh mục thủ công |
|4–5|Khách tạo đơn từ địa chỉ/GPS thật|orderId,server price,SEARCHING_WORKER/history|Không lấy giá client; ảnh khách ISSUE |
|5–6|Thợ online/offer/accept|worker eligibility/wallet, MATCHED ở3client|Chưa daily-check-in bắt buộc cho accept; không mô tả comment cũ |
|6–8|Thợ bắt đầu đi/đến nơi; khách map|GPS point captured/receivedAt, snapshot/order|Dùng vị trí hợp lệ; manual arrival chỉ đúng policy và lưu reason |
|8–10|Face theo đơn, BEFORE, quote nếu scope và UI đã nối, Start|session/proof metadata không embedding,ảnh,IN_PROGRESS/history|Không lộ captures/keys; không bypass proof; quote pending phải chặn |
|10–11|AFTER và gửi hoàn tất|AFTER timestamp,AWAITING_ACCEPTANCE|Khách được xem ảnh; thiếu AFTER chặn |
|11–13|Khách nghiệm thu/direct payment CASH|COMPLETED,Payment PAID,CommissionRecord,1COMMISSION ledger|Ghi nhận khai báo, không nói ngân hàng xác minh; accept đã settlement nên không pay lại trong cùng demo |
|13–14|Worker earnings/wallet và Admin đối soát|cùng orderId,gross/fee/payable/net,balance before/after|Nếu fixture100000/15%/600000 thìfee15000,balance585000,không cộng doanh thu100000 vào ví |
|14–15|Nêu lỗi/negative tests/hạn chế và kết luận|2lỗi compare trước sửa + regression sau sửa, AI dataset limits|Nói rõ test đã chạy và chưa chạy |

## Demo ngoại lệ riêng sau luồng chính

Double accept2workers:1winner; duplicate pay:1ledger; người lạ không join/read đơn; AFTER thiếu không finish; quote pending không start; AI outage không pass; reload/reconnect lấy snapshot. Chạy trước trên QA và lưu TC16–33; không thực hiện tiền thật hoặc thay schema trên sân khấu.

## Dự phòng có tính trung thực

| Sự cố | Phương án | Bằng chứng vẫn cần |
|---|---|---|
|AI inference lỗi|Hiện unavailable/unknown, dùng catalog DB; compare chờ khách xem ảnh/manual|Thông báo đúng; không dùng fallback.92 thành công |
|Mạng/socket lỗi|Dừng thao tác tiền/accept; reconnect/refetch REST snapshot; nếu offline toàn phần trình bày video QA đã ghi|Video có ngày/commit, không gọi là live; không tạo local order giả |
|GPS permission/route provider lỗi|Hiện hướng dẫn cấp quyền; mở địa chỉ/map ngoài nếu flow hỗ trợ; arrival override chỉ theo policy reason|Không vẽ tọa độ giả hoặc tự đánh ARRIVED; nêu tracking chưa live |
|Face/Cloudinary lỗi|Dừng tại bước bảo vệ tương ứng; dùng video full flow QA đã được ghi khi cấu hình hợp lệ|Không fake proof/ảnh; phân biệt identity/PAD experimental |
|Thanh toán ngoài hệ thống lỗi|Demo khai báo CASH với fixture QA, giải thích tiền thật không chuyển|Không ghi bank-transfer-verified hay callback giả |
|DB/API không sẵn sàng|Chuyển phần thiết kế/log/video có nguồn|Không chuyển sang mock success web rồi gọi business verified |

Bản ghi dự phòng phải tự thu trước, được consent, chePII, giữ logorderId/history/ledger. Audit chưa tạo video hoặc screenshot runtime nên hiện phần này vẫn NOT_RUN.
