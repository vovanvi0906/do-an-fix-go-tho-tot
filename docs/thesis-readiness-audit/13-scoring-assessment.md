# Chấm điểm thử theo bằng chứng

**Không có tổng điểm chính xác/100.** Đã có mô tả đề tài người dùng, chưa có acceptance approved, báo cáo KLTN và bảo vệ thử. Khung dưới đây là khung có thể thảo luận từ bằng chứng, không chứng nhận đạt rubric, không cho điểm theo số lượng code/tests. Tài liệu mới do audit tái dựng không được xem như năng lực sinh viên hoặc tài liệu đã approved.

| CLO | Điểm tối đa | Khung điểm có bằng chứng hỗ trợ | Điểm ước lượng nếu đủ căn cứ | Bằng chứng | Nội dung còn thiếu | Độ tin cậy |
|---|---:|---|---|---|---|---|
|LO01|10|5–8 tạm: có tên/mục tiêu/actors/data; 18/18 nhóm mô tả đã mapping nhưng thiếu chi tiết rule/NFR|Không gán|README; schema; master-plan; RTM02|Acceptance/NFR/kế hoạch/khảo sát được duyệt; đã có tên và mô tả|Thấp về điểm, cao về giới hạn tìm kiếm |
|LO02|10|5–8 tạm ở mặt kỹ thuật; đầy đủ nhiều công nghệ có nơi dùng|Không gán số đơn|03;07; technology-versions.json|Rationale của tác giả, nguồn/licensing, so sánh và trả lời nguyên lý|Vừa |
|LO03|10|5–8 tạm cho flow/FSM/sequence hiện có; chưa chứng minh tỷ lệ yêu cầu phân tích|Không gán|04; docs architecture/worker/payment; code FSM|Use case specifications/diagram/ngoại lệ và sơ đồ đồng bộ được duyệt|Vừa–thấp |
|LO04|10|5–8 tạm cho kiến trúc/schema/transaction; không suy >70% thiết kế từ source|Không gán|05; Prisma; workflow/proof/ledger|Baseline thiết kế, ERD mới, security/deploy/UX doc, failure recovery|Vừa |
|LO05|20|10–16 có bằng chứng hiện thực rộng; ngưỡng16–20 chưa đủ bảo đảm từ baseline/E2E|Không gán|06; RTM 10/18; source/tests|Sửa B08; đáp ứng B11 thu nhập ròng, B17 chat, B07 fault và B16 dispute; E2E|Vừa về code, thấp về coverage chính thức |
|LO06|10|5–8: đã chạy ≥3 chức năng thành phần, DB GPS;8–10 chưa có full process evidence|Không gán số đơn|08–09; 1278 PASS / 25 FAIL; DB GPS 2 PASS|Triage fail, thực hiện TC33 xuyên hệ thống, AI evaluation độc lập phù hợp|Cao về logs, vừa về khung |
|LO07|10|Chưa thể đánh giá|NOT_VERIFIED|10; không có bản KLTN FixGo|Bản thảo đúng mẫu, citation, kiểm trang/chính tả/trùng lặp bằng công cụ nếu cần|Thấp |
|LO08|20|Chỉ đánh giá chuẩn bị kỹ thuật; không chấm thuyết trình|Phụ thuộc sinh viên, NOT_VERIFIED|11–12|Bảo vệ thử có thời gian, câu hỏi/feedback và mức hiểu thật|Chưa có dữ liệu |

LO01–06 tổng 70, LO07=10, LO08=20. Không cộng đầu/đuôi các khung tạm thành tổng vì LO01 chưa định lượng và các điều kiện chồng lấn. Hiện thực theo baseline người dùng 10/18=55.56%, phù hợp khung 10–16 để thảo luận LO05; chưa có cơ sở 16–20. Payout/chat/fault recognition không được bỏ khỏi mẫu số.

## Kịch bản điểm mục tiêu dùng lập kế hoạch

| Mục tiêu | Phân bổ minh họa LO01→LO08 | Công việc/bằng chứng điều kiện |
|---|---|---|
|80/100 (8.0)|8+8+8+8+17+8+8+15|Chốt baseline; sửa P0; core flow QA; diagrams/report đúng mẫu; rehearsal trả lời phần lớn câu hỏi |
|85/100 (8.5)|9+9+8+8+18+9+8+16|Thêm trace rõ, ngoại lệ/race/idempotency/reconnect DB, benchmark đúng split/license, demo ổn định và rehearsal |
|90/100 (9.0)|9+9+9+9+19+9+9+17|Thiết kế/hiện thực theo baseline gần đầy đủ, evidence lặp lại sạch, report biên tập tốt, giải thích nguyên lý/trade-off và limitation thuyết phục |

Đây chỉ là số học phân bổ điểm để ưu tiên việc, **không dự đoán hay cam kết hội đồng cho điểm**, không phải điều kiện tốt nghiệp chính thức. Chỉ lượng hóa mục tiêu sau khi có quy định và đánh giá của GVHD.
