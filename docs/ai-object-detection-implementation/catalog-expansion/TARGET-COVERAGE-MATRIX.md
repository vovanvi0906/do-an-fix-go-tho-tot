# Target Coverage Matrix — RESEARCH_ONLY

Toàn bộ 70 target nằm trong bảng. `Prompt` nghĩa là có mô tả văn bản; chưa chứng minh chất lượng. Tham chiếu hợp lệ/PoC lấy từ manifest mới sau loại trùng; các cột kết quả cập nhật ở EXPANSION-EXPERIMENTS.md. Mọi target vẫn cần khách xác nhận trước truy vấn dịch vụ DB. Mỗi target cần tách subtype trong reference bank rồi gộp lại đúng UUID DB.

| ID | Target | Nhóm | YOLO class | CLIP prompt | Reference / calibration / eval | Dịch vụ | Ưu tiên | Rủi ro / bước tiếp |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 043e30bc-6493-4f96-82b6-e6a2f26e4bf2 | Máy nước uống nóng lạnh | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 8 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 059da690-c6be-46a8-83d5-d96e250cbe4f | Hàng rào cây / Bồn hoa / Vườn rau | CONTEXT | — | Có | 0 / 0 / 0 | 10 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 07174301-9fd2-4a3e-b3da-2b43303663e6 | Khu vực bếp / Thiết bị bếp bên ngoài | CONTEXT | — | Có | 0 / 0 / 0 | 8 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 1746c918-2fb7-41ac-a111-5c3e807616bf | Máy sấy quần áo | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 11 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 199c79fa-7e5d-424f-bb45-f2fd9242024f | Nguồn điện / Adapter / Bộ nguồn | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 9 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 1c1b61c3-be55-4d27-8a32-46410e2a2017 | Công tắc thông minh / Relay | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 10 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 215bc4ef-6d9d-49ec-841f-4a9fb91868f5 | Ổ cắm thông minh / Hẹn giờ | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 8 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 2e1b524a-80c8-409d-aa30-e4c8ca71bfbd | Sofa / Nệm / Thảm / Rèm | UNTRAINED_OBJECT | — | Có | 2 / 2 / 3 | 10 | P1 expansion | Phải có reference riêng cho sofa/nệm/thảm |
| 2f246a0e-3617-4083-83da-2713460741cb | Đèn ngoài trời / Sân vườn | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 10 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 2fe406ed-6aae-4f00-b90f-b262e69645e5 | Điện cửa cuốn / Cổng tự động | CONTEXT | — | Có | 0 / 0 / 0 | 9 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 31a46f93-b19d-46e0-89ec-de97705944e4 | Máy lọc không khí / Máy hút ẩm | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 8 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 32acffd8-6255-49b1-8035-eb34a5dff180 | Thảm cỏ / Bãi cỏ | CONTEXT | — | Có | 0 / 0 / 0 | 9 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 349b1f3b-5664-4ba4-a3c4-567c16c58ca0 | Văn phòng / Cửa hàng | CONTEXT | — | Có | 0 / 0 / 0 | 9 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 34f7d2f7-e63f-4081-b968-2b8275cab527 | Bộ sạc xe điện / Ổ cắm sạc | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 9 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 36d41107-3c4a-4a4e-9aa1-22cba07aed57 | Dây điện / Cáp điện | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 13 | P1 expansion | Dịch vụ nhiều; không suy diễn loại điện từ ảnh |
| 3a9061ae-55b0-4130-b48c-7b6f1c281247 | Phễu thoát sàn / Khu vực phòng tắm | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 9 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 3d946ff9-d116-4d07-9f38-c175669f74ed | Máy lạnh / Điều hòa | YOLO_TRAINED | air_conditioner | Có | 0 / 0 / 0 | 17 | P0 existing remediation | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 42c03e7a-0da1-446a-ae1e-db7783716016 | Máy hút mùi | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 8 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 44c6d84b-0c8c-44f0-855b-36aff9d8222a | Máy rửa chén / Máy rửa bát | UNTRAINED_OBJECT | — | Có | 1 / 0 / 0 | 9 | P1 expansion | Dễ nhầm máy giặt/lò; PoC có thể thiếu ảnh hợp lệ |
| 470acb27-41b1-4d36-9ee3-84b9bbc857de | Tủ điện / Bảng điện | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 11 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 47c02e77-5604-49ae-8ca7-a38f619acd0d | Bồn nước / Máy bơm / Phao nước | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 12 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 481e60aa-a20b-466e-8ae0-c581284e67ee | Hệ thống điện toàn nhà | NON_VISUAL | — | Không | 0 / 0 / 0 | 13 | Manual | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 484e7b6f-469e-4b22-acd8-bae2b7ea60a1 | Aptomat / CB / MCB | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 10 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 492a7d40-96f6-4b1a-8146-34956f8a95f8 | Quạt trần / Quạt treo tường | YOLO_TRAINED | ceiling_fan | Có | 0 / 0 / 0 | 11 | P0 existing remediation | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 4f2dd034-f575-49b6-a913-cea3a620b618 | Lavabo / Chậu rửa / Bồn rửa | YOLO_TRAINED | sink | Có | 0 / 0 / 0 | 9 | P0 existing remediation | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 520cae18-9d24-4109-850f-1752f26f05ee | Vòi nước / Vòi sen | YOLO_TRAINED | faucet | Có | 0 / 0 / 0 | 10 | P0 existing remediation | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 521d7ce8-9e72-492e-b0cd-4eb88508f58d | Tủ lạnh / Tủ lạnh side-by-side | YOLO_TRAINED | refrigerator | Có | 0 / 0 / 0 | 16 | P0 existing remediation | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 53a59ef2-9ffe-4206-940f-bc364951b917 | Kiểm tra / Khảo sát sự cố điện | NON_VISUAL | — | Không | 0 / 0 / 0 | 10 | Manual | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 56725529-2a0c-4bdf-a437-4f18d98b5939 | Cảm biến / Thiết bị tự động | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 10 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 56d03ad1-b3a0-469a-bf79-ec9e83d23e08 | Hộp nối điện / Hộp kỹ thuật | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 10 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea | Tủ đông / Tủ mát | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 12 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 5ef7b978-d4dc-4287-b119-19926b473bac | Nhà vệ sinh / Phòng tắm | CONTEXT | — | Có | 0 / 0 / 0 | 8 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 65f531cd-165d-4feb-b69f-922398fde6db | Nồi cơm điện / Nồi áp suất điện | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 9 | P1 expansion | Thiết bị phổ biến theo giả thuyết nghiệp vụ |
| 667cd41a-d6ab-42fa-808c-08898ba947dc | Đèn trang trí / Đèn chùm | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 11 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 72afafec-8d91-4ed9-b153-238d314ddfdf | Điện mặt trời / Inverter | CONTEXT | — | Có | 0 / 0 / 0 | 9 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3 | Bồn cầu / Két nước | YOLO_TRAINED | toilet | Có | 0 / 0 / 0 | 10 | P0 existing remediation | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 79d5736c-c8e1-4514-a9ce-e01899beffa9 | Bếp từ / Bếp hồng ngoại | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 10 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 812864e5-2682-4d13-bbd4-5c22aba656cd | Máy xay / Máy ép / Máy đánh trứng | YOLO_TRAINED | blender | Có | 0 / 0 / 0 | 8 | P0 existing remediation | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 82430f58-a332-4d4f-aa99-5c27f888a0e7 | Máy lọc nước RO / Nano | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 10 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 863b2a1d-05f2-4792-beaa-4073e6197141 | Bếp gas / Bếp gas âm | UNTRAINED_OBJECT | — | Có | 0 / 1 / 1 | 9 | P1 expansion | Nhầm bếp từ; cần negative bếp điện |
| 8c5b11b7-adfe-4c5d-a3b6-fd7afbf53636 | Bình nóng lạnh điện | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 9 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 8e1a07e4-134d-4214-8841-ad2969a584fa | Máy làm mát / Quạt điều hòa | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 9 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 8e1b308f-a8cd-4de8-9a30-6db52cfdb32c | Đèn sự cố / Đèn thoát hiểm | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 8 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 8ea8b042-3418-4ec9-8cd7-5c71b899a183 | Cửa kính / Cửa sổ / Ban công | UNTRAINED_OBJECT | — | Có | 0 / 1 / 1 | 8 | P1 expansion | Chưa phủ toàn bộ ban công và cửa kính |
| 93797cd8-e539-456e-a38f-f76316e84107 | Thiết bị đo điện / Công tơ điện | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 9 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 9a3f2d63-e61b-4d6c-8ff0-15e179c15d02 | Thiết bị chống rò / Chống giật | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 8 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 9b5276c6-9692-46be-a8ad-f3e1afdac569 | Quạt thông gió / Quạt hút | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 10 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| 9e70ad4f-39e3-44f9-90d6-cb70c8ce9fbe | Nguồn cấp cho thiết bị cố định | NON_VISUAL | — | Không | 0 / 0 / 0 | 9 | Manual | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| a265bdb4-3c9f-4d0a-bcba-1f0722c8b420 | Bàn ủi / Bàn là hơi nước | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 7 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| a289a9b0-6cb9-4d94-b3a3-3ff6dd55e1f7 | Lò nướng / Nồi chiên không dầu | UNTRAINED_OBJECT | — | Có | 0 / 0 / 2 | 8 | P1 expansion | Chưa phủ nồi chiên không dầu |
| a9f91e3c-16d5-484d-92bf-68c526ac9606 | Quạt điện / Quạt đứng / Quạt bàn | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 9 | P1 expansion | Khác quạt trần đã train |
| aa15b0ce-a9e6-4faf-9c87-1d5102d339f5 | Tiếp địa / Chống sét | CONTEXT | — | Có | 0 / 0 / 0 | 10 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 | Máy hút bụi / Robot hút bụi | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 10 | P1 expansion | Hình dạng robot khác máy hút bụi cầm tay |
| b45c19d2-93d2-43ac-8330-87d223d941b4 | Bóng đèn / Đèn LED | UNTRAINED_OBJECT | — | Có | 2 / 2 / 2 | 11 | P1 expansion | LED panel khác bóng rời |
| b5e21dc2-ed41-4aaa-9f0f-8f5f5aaf025c | Chuông cửa / Nút nhấn | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 10 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| bc70283c-4093-4574-aa3f-f5ef1fcdb353 | Máy bơm nước – Phần điện | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 9 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| c3e13154-aeb8-4c3f-a6d3-6fa4f20566df | Lò vi sóng | YOLO_TRAINED | microwave | Có | 0 / 0 / 0 | 8 | P0 existing remediation | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| ca1e389e-6302-4a19-a086-5c815a836473 | Ổ cắm điện | YOLO_TRAINED | power_outlet | Có | 0 / 0 / 0 | 11 | P0 existing remediation | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| cc0ab115-0758-4fd3-a4ad-b10a68cd0cdb | Hệ thống tưới / Sân vườn tổng thể | CONTEXT | — | Có | 0 / 0 / 0 | 12 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| cc357a32-647e-4598-9c0c-86c6d62f2427 | Hệ thống điện phòng | NON_VISUAL | — | Không | 0 / 0 / 0 | 11 | Manual | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| cf864eb2-ba2a-4dd8-8b8f-d13602981783 | Nhà ở / Căn hộ | CONTEXT | — | Có | 0 / 0 / 0 | 10 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| d9924692-19d1-4185-9e35-b381953c42a3 | Bể tự hoại / Hố ga / Cống thoát | CONTEXT | — | Có | 0 / 0 / 0 | 8 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| e6e9a725-4058-4af4-83b7-a35fc91af354 | Cây bóng mát / Cây lớn | UNTRAINED_OBJECT | — | Có | 1 / 2 / 1 | 9 | P1 expansion | Phân biệt cây cảnh và hàng rào cây |
| eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Máy giặt / Máy giặt sấy | YOLO_TRAINED | washing_machine | Có | 0 / 0 / 0 | 19 | P0 existing remediation | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| ec503642-d273-4742-bf35-e8b3d509e7e5 | Ổn áp / UPS / Bộ lưu điện | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 10 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| ee850727-ccde-4173-8b16-41e7be8065ca | Sàn nhà / Tường / Trần / Nội thất | CONTEXT | — | Có | 0 / 0 / 0 | 9 | P2 investigate | Cần dữ liệu độc lập trước mọi quyết định hỗ trợ |
| f27226de-570a-4c1e-84b5-dc419fe9c32e | Đường ống cấp / thoát nước | UNTRAINED_OBJECT | — | Có | 0 / 0 / 0 | 12 | P1 expansion | Dịch vụ nhiều; phân biệt dây điện/ống; chọn phạm vi thủ công |
| f2b5a73e-b1e3-45c2-97c1-a09015ad18b6 | Công tắc điện | UNTRAINED_OBJECT | — | Có | 1 / 1 / 1 | 10 | P1 expansion | Phân biệt ổ cắm và công tắc thông minh |
| f37e014f-c25d-4bcf-a5de-af804d32bd40 | Máy pha cà phê / Ấm siêu tốc | UNTRAINED_OBJECT | — | Có | 2 / 2 / 3 | 8 | P1 expansion | Tách ấm siêu tốc khỏi máy pha cà phê khi thu ảnh tham chiếu |
| fbcd5b31-5530-43ba-b35b-a32d25479477 | Cây cảnh / Chậu cây | UNTRAINED_OBJECT | — | Có | 2 / 2 / 2 | 10 | P1 expansion | Chậu cây/cây lớn có ranh giới mờ |

## Quyết định theo bằng chứng PoC

Các trạng thái là đề xuất nghiên cứu; không phải bật feature. “Candidate” không đồng nghĩa đủ chất lượng.

| Target ID | Target | Reference / Eval | Decision | Căn cứ / giới hạn |
| --- | --- | --- | --- | --- |
| 043e30bc-6493-4f96-82b6-e6a2f26e4bf2 | Máy nước uống nóng lạnh | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| 059da690-c6be-46a8-83d5-d96e250cbe4f | Hàng rào cây / Bồn hoa / Vườn rau | 0 / 0 | SCENE_RETRIEVAL_THEN_CONFIRM | Cần dữ liệu cảnh độc lập; câu hỏi phạm vi; manual khi không rõ |
| 07174301-9fd2-4a3e-b3da-2b43303663e6 | Khu vực bếp / Thiết bị bếp bên ngoài | 0 / 0 | SCENE_RETRIEVAL_THEN_CONFIRM | Cần dữ liệu cảnh độc lập; câu hỏi phạm vi; manual khi không rõ |
| 1746c918-2fb7-41ac-a111-5c3e807616bf | Máy sấy quần áo | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| 199c79fa-7e5d-424f-bb45-f2fd9242024f | Nguồn điện / Adapter / Bộ nguồn | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| 1c1b61c3-be55-4d27-8a32-46410e2a2017 | Công tắc thông minh / Relay | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training; cần khách xác nhận chức năng/phạm vi, ảnh có thể không phân biệt |
| 215bc4ef-6d9d-49ec-841f-4a9fb91868f5 | Ổ cắm thông minh / Hẹn giờ | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training; cần khách xác nhận chức năng/phạm vi, ảnh có thể không phân biệt |
| 2e1b524a-80c8-409d-aa30-e4c8ca71bfbd | Sofa / Nệm / Thảm / Rèm | 2 / 3 | PROMPT_ONLY_PILOT_CANDIDATE | CLIP candidates top1 3/3; chưa phê duyệt; không đủ mẫu để kết luận cần train |
| 2f246a0e-3617-4083-83da-2713460741cb | Đèn ngoài trời / Sân vườn | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| 2fe406ed-6aae-4f00-b90f-b262e69645e5 | Điện cửa cuốn / Cổng tự động | 0 / 0 | SCENE_RETRIEVAL_THEN_CONFIRM | Cần dữ liệu cảnh độc lập; câu hỏi phạm vi; manual khi không rõ |
| 31a46f93-b19d-46e0-89ec-de97705944e4 | Máy lọc không khí / Máy hút ẩm | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| 32acffd8-6255-49b1-8035-eb34a5dff180 | Thảm cỏ / Bãi cỏ | 0 / 0 | SCENE_RETRIEVAL_THEN_CONFIRM | Cần dữ liệu cảnh độc lập; câu hỏi phạm vi; manual khi không rõ |
| 349b1f3b-5664-4ba4-a3c4-567c16c58ca0 | Văn phòng / Cửa hàng | 0 / 0 | SCENE_RETRIEVAL_THEN_CONFIRM | Cần dữ liệu cảnh độc lập; câu hỏi phạm vi; manual khi không rõ |
| 34f7d2f7-e63f-4081-b968-2b8275cab527 | Bộ sạc xe điện / Ổ cắm sạc | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| 36d41107-3c4a-4a4e-9aa1-22cba07aed57 | Dây điện / Cáp điện | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| 3a9061ae-55b0-4130-b48c-7b6f1c281247 | Phễu thoát sàn / Khu vực phòng tắm | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| 3d946ff9-d116-4d07-9f38-c175669f74ed | Máy lạnh / Điều hòa | 0 / 0 | EXISTING_RESEARCH_ONLY | Đã train subtype; V2 gate vẫn fail; giữ opt-in preview |
| 42c03e7a-0da1-446a-ae1e-db7783716016 | Máy hút mùi | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| 44c6d84b-0c8c-44f0-855b-36aff9d8222a | Máy rửa chén / Máy rửa bát | 1 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| 470acb27-41b1-4d36-9ee3-84b9bbc857de | Tủ điện / Bảng điện | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| 47c02e77-5604-49ae-8ca7-a38f619acd0d | Bồn nước / Máy bơm / Phao nước | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| 481e60aa-a20b-466e-8ae0-c581284e67ee | Hệ thống điện toàn nhà | 0 / 0 | MANUAL_REQUIRED | Không thể xác định phạm vi hệ thống/công việc chỉ từ ảnh |
| 484e7b6f-469e-4b22-acd8-bae2b7ea60a1 | Aptomat / CB / MCB | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| 492a7d40-96f6-4b1a-8146-34956f8a95f8 | Quạt trần / Quạt treo tường | 0 / 0 | EXISTING_RESEARCH_ONLY | Đã train subtype; V2 gate vẫn fail; giữ opt-in preview |
| 4f2dd034-f575-49b6-a913-cea3a620b618 | Lavabo / Chậu rửa / Bồn rửa | 0 / 0 | EXISTING_RESEARCH_ONLY | Đã train subtype; V2 gate vẫn fail; giữ opt-in preview |
| 520cae18-9d24-4109-850f-1752f26f05ee | Vòi nước / Vòi sen | 0 / 0 | EXISTING_RESEARCH_ONLY | Đã train subtype; V2 gate vẫn fail; giữ opt-in preview |
| 521d7ce8-9e72-492e-b0cd-4eb88508f58d | Tủ lạnh / Tủ lạnh side-by-side | 0 / 0 | EXISTING_RESEARCH_ONLY | Đã train subtype; V2 gate vẫn fail; giữ opt-in preview |
| 53a59ef2-9ffe-4206-940f-bc364951b917 | Kiểm tra / Khảo sát sự cố điện | 0 / 0 | MANUAL_REQUIRED | Không thể xác định phạm vi hệ thống/công việc chỉ từ ảnh |
| 56725529-2a0c-4bdf-a437-4f18d98b5939 | Cảm biến / Thiết bị tự động | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| 56d03ad1-b3a0-469a-bf79-ec9e83d23e08 | Hộp nối điện / Hộp kỹ thuật | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| 5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea | Tủ đông / Tủ mát | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| 5ef7b978-d4dc-4287-b119-19926b473bac | Nhà vệ sinh / Phòng tắm | 0 / 0 | SCENE_RETRIEVAL_THEN_CONFIRM | Cần dữ liệu cảnh độc lập; câu hỏi phạm vi; manual khi không rõ |
| 65f531cd-165d-4feb-b69f-922398fde6db | Nồi cơm điện / Nồi áp suất điện | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| 667cd41a-d6ab-42fa-808c-08898ba947dc | Đèn trang trí / Đèn chùm | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| 72afafec-8d91-4ed9-b153-238d314ddfdf | Điện mặt trời / Inverter | 0 / 0 | SCENE_RETRIEVAL_THEN_CONFIRM | Cần dữ liệu cảnh độc lập; câu hỏi phạm vi; manual khi không rõ |
| 78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3 | Bồn cầu / Két nước | 0 / 0 | EXISTING_RESEARCH_ONLY | Đã train subtype; V2 gate vẫn fail; giữ opt-in preview |
| 79d5736c-c8e1-4514-a9ce-e01899beffa9 | Bếp từ / Bếp hồng ngoại | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| 812864e5-2682-4d13-bbd4-5c22aba656cd | Máy xay / Máy ép / Máy đánh trứng | 0 / 0 | EXISTING_RESEARCH_ONLY | Đã train subtype; V2 gate vẫn fail; giữ opt-in preview |
| 82430f58-a332-4d4f-aa99-5c27f888a0e7 | Máy lọc nước RO / Nano | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| 863b2a1d-05f2-4792-beaa-4073e6197141 | Bếp gas / Bếp gas âm | 0 / 1 | REFERENCE_CURATION_FIRST | CLIP candidates top1 0/1; chưa phê duyệt; không đủ mẫu để kết luận cần train |
| 8c5b11b7-adfe-4c5d-a3b6-fd7afbf53636 | Bình nóng lạnh điện | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| 8e1a07e4-134d-4214-8841-ad2969a584fa | Máy làm mát / Quạt điều hòa | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| 8e1b308f-a8cd-4de8-9a30-6db52cfdb32c | Đèn sự cố / Đèn thoát hiểm | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| 8ea8b042-3418-4ec9-8cd7-5c71b899a183 | Cửa kính / Cửa sổ / Ban công | 0 / 1 | PROMPT_ONLY_PILOT_CANDIDATE | CLIP candidates top1 1/1; chưa phê duyệt; không đủ mẫu để kết luận cần train |
| 93797cd8-e539-456e-a38f-f76316e84107 | Thiết bị đo điện / Công tơ điện | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| 9a3f2d63-e61b-4d6c-8ff0-15e179c15d02 | Thiết bị chống rò / Chống giật | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training; cần khách xác nhận chức năng/phạm vi, ảnh có thể không phân biệt |
| 9b5276c6-9692-46be-a8ad-f3e1afdac569 | Quạt thông gió / Quạt hút | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| 9e70ad4f-39e3-44f9-90d6-cb70c8ce9fbe | Nguồn cấp cho thiết bị cố định | 0 / 0 | MANUAL_REQUIRED | Không thể xác định phạm vi hệ thống/công việc chỉ từ ảnh |
| a265bdb4-3c9f-4d0a-bcba-1f0722c8b420 | Bàn ủi / Bàn là hơi nước | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| a289a9b0-6cb9-4d94-b3a3-3ff6dd55e1f7 | Lò nướng / Nồi chiên không dầu | 0 / 2 | REFERENCE_CURATION_FIRST | CLIP candidates top1 0/2; chưa phê duyệt; không đủ mẫu để kết luận cần train |
| a9f91e3c-16d5-484d-92bf-68c526ac9606 | Quạt điện / Quạt đứng / Quạt bàn | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| aa15b0ce-a9e6-4faf-9c87-1d5102d339f5 | Tiếp địa / Chống sét | 0 / 0 | SCENE_RETRIEVAL_THEN_CONFIRM | Cần dữ liệu cảnh độc lập; câu hỏi phạm vi; manual khi không rõ |
| ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 | Máy hút bụi / Robot hút bụi | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| b45c19d2-93d2-43ac-8330-87d223d941b4 | Bóng đèn / Đèn LED | 2 / 2 | REFERENCE_CURATION_FIRST | CLIP candidates top1 1/2; chưa phê duyệt; không đủ mẫu để kết luận cần train |
| b5e21dc2-ed41-4aaa-9f0f-8f5f5aaf025c | Chuông cửa / Nút nhấn | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| bc70283c-4093-4574-aa3f-f5ef1fcdb353 | Máy bơm nước – Phần điện | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training; cần khách xác nhận chức năng/phạm vi, ảnh có thể không phân biệt |
| c3e13154-aeb8-4c3f-a6d3-6fa4f20566df | Lò vi sóng | 0 / 0 | EXISTING_RESEARCH_ONLY | Đã train subtype; V2 gate vẫn fail; giữ opt-in preview |
| ca1e389e-6302-4a19-a086-5c815a836473 | Ổ cắm điện | 0 / 0 | EXISTING_RESEARCH_ONLY | Đã train subtype; V2 gate vẫn fail; giữ opt-in preview |
| cc0ab115-0758-4fd3-a4ad-b10a68cd0cdb | Hệ thống tưới / Sân vườn tổng thể | 0 / 0 | SCENE_RETRIEVAL_THEN_CONFIRM | Cần dữ liệu cảnh độc lập; câu hỏi phạm vi; manual khi không rõ |
| cc357a32-647e-4598-9c0c-86c6d62f2427 | Hệ thống điện phòng | 0 / 0 | MANUAL_REQUIRED | Không thể xác định phạm vi hệ thống/công việc chỉ từ ảnh |
| cf864eb2-ba2a-4dd8-8b8f-d13602981783 | Nhà ở / Căn hộ | 0 / 0 | SCENE_RETRIEVAL_THEN_CONFIRM | Cần dữ liệu cảnh độc lập; câu hỏi phạm vi; manual khi không rõ |
| d9924692-19d1-4185-9e35-b381953c42a3 | Bể tự hoại / Hố ga / Cống thoát | 0 / 0 | SCENE_RETRIEVAL_THEN_CONFIRM | Cần dữ liệu cảnh độc lập; câu hỏi phạm vi; manual khi không rõ |
| e6e9a725-4058-4af4-83b7-a35fc91af354 | Cây bóng mát / Cây lớn | 1 / 1 | PROMPT_ONLY_PILOT_CANDIDATE | CLIP candidates top1 1/1; chưa phê duyệt; không đủ mẫu để kết luận cần train |
| eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Máy giặt / Máy giặt sấy | 0 / 0 | EXISTING_RESEARCH_ONLY | Đã train subtype; V2 gate vẫn fail; giữ opt-in preview |
| ec503642-d273-4742-bf35-e8b3d509e7e5 | Ổn áp / UPS / Bộ lưu điện | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| ee850727-ccde-4173-8b16-41e7be8065ca | Sàn nhà / Tường / Trần / Nội thất | 0 / 0 | SCENE_RETRIEVAL_THEN_CONFIRM | Cần dữ liệu cảnh độc lập; câu hỏi phạm vi; manual khi không rõ |
| f27226de-570a-4c1e-84b5-dc419fe9c32e | Đường ống cấp / thoát nước | 0 / 0 | NOT_EMPIRICALLY_TESTED | Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training |
| f2b5a73e-b1e3-45c2-97c1-a09015ad18b6 | Công tắc điện | 1 / 1 | PROMPT_ONLY_PILOT_CANDIDATE | CLIP candidates top1 1/1; chưa phê duyệt; không đủ mẫu để kết luận cần train |
| f37e014f-c25d-4bcf-a5de-af804d32bd40 | Máy pha cà phê / Ấm siêu tốc | 2 / 3 | REFERENCE_CURATION_FIRST | CLIP candidates top1 2/3; chưa phê duyệt; không đủ mẫu để kết luận cần train |
| fbcd5b31-5530-43ba-b35b-a32d25479477 | Cây cảnh / Chậu cây | 2 / 2 | REFERENCE_CURATION_FIRST | CLIP candidates top1 1/2; chưa phê duyệt; không đủ mẫu để kết luận cần train |
