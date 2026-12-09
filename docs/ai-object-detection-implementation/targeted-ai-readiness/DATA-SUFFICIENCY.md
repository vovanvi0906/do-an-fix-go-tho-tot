# Data sufficiency và 19 target thiếu independent test

Counts sau supplement: 218 references /32 target; calibration giữ 131 ảnh (84 positive +47 OOD); final test giữ 217 positive +104 OOD thuộc 47/66 visual targets. Reference mới chưa đưa vào index đã khóa.

Có evidence bất kỳ: 55/66; chưa có evidence: 11/66. Tất cả 66 visual là INSUFFICIENT_EVIDENCE; 4 nonvisual MANUAL_ONLY. Không có target mới PASSED. Không biến các metric quan sát dưới gate thành kết luận FAILED đủ thống kê.

Gate giữ nguyên: ≥30 positive test/target, ≥100 OOD, accepted Top-1 availability≥85%, accepted Top-3 availability≥95%, accepted precision≥95%, coverage≥70%, OOD FPR≤5%, mapping=100%, p95 CPU≤300ms. OOD104 là panel dùng chung, chưa có đầy đủ hard negatives cho từng target. Precision theo target trong JSON tính trên mọi ảnh emit UUID đó; conditionalPositivePrecision được đặt tên riêng.

0 target vượt gate trước hết do mọi target đều thiếu positive samples. Đồng thời aggregate precision87,41%, coverage60,83% và availability58,06% chưa đạt; có license/provenance metadata không thay thế owner adjudication/device lineage. Không đủ dữ liệu để kết luận chất lượng thấp là nguyên nhân duy nhất.

| Ưu tiên (dịch vụ) | Target | Loại và khoảng trống | Ref/Cal/Test | Source blocker quan sát |
|---:|---|---|---|---|
| 17 | Máy lạnh / Điều hòa (`3d946ff9-d116-4d07-9f38-c175669f74ed`) | CONCRETE_OBJECT, MISSING_INDEPENDENT_TEST, NO_ELIGIBLE_SOURCE_IN_PRIOR_QUERIES, MISSING_SUBTYPE | 1/0/0 | Không có candidate từ query cũ |
| 12 | Bồn nước / Máy bơm / Phao nước (`47c02e77-5604-49ae-8ca7-a38f619acd0d`) | CONCRETE_OBJECT, MISSING_INDEPENDENT_TEST, NO_ELIGIBLE_SOURCE_IN_PRIOR_QUERIES, MISSING_SUBTYPE | 0/0/0 | Không có candidate từ query cũ |
| 12 | Tủ đông / Tủ mát (`5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea`) | CONCRETE_OBJECT, MISSING_INDEPENDENT_TEST, NO_ELIGIBLE_SOURCE_IN_PRIOR_QUERIES, MISSING_SUBTYPE | 0/0/0 | Không có candidate từ query cũ |
| 11 | Tủ điện / Bảng điện (`470acb27-41b1-4d36-9ee3-84b9bbc857de`) | CONCRETE_OBJECT, MISSING_INDEPENDENT_TEST, NO_ELIGIBLE_SOURCE_IN_PRIOR_QUERIES, MISSING_SUBTYPE | 0/0/0 | Không có candidate từ query cũ |
| 11 | Đèn trang trí / Đèn chùm (`667cd41a-d6ab-42fa-808c-08898ba947dc`) | CONCRETE_OBJECT, MISSING_INDEPENDENT_TEST, MISSING_SUBTYPE | 1/0/0 | Candidate cũ bị loại: non_photo_wrong_primary_or_function_scope_not_supported |
| 11 | Ổ cắm điện (`ca1e389e-6302-4a19-a086-5c815a836473`) | CONCRETE_OBJECT, MISSING_INDEPENDENT_TEST, MISSING_SUBTYPE | 0/1/0 | Candidate cũ bị loại: wrong_or_unverified_visual_identity_non_photo_or_insufficient_context |
| 10 | Hàng rào cây / Bồn hoa / Vườn rau (`059da690-c6be-46a8-83d5-d96e250cbe4f`) | SCENE_CONTEXT, MISSING_INDEPENDENT_TEST, MISSING_SUBTYPE | 0/2/0 | Candidate cũ bị loại: wrong_or_unverified_visual_identity_non_photo_or_insufficient_context |
| 10 | Công tắc thông minh / Relay (`1c1b61c3-be55-4d27-8a32-46410e2a2017`) | CONCRETE_OBJECT, MISSING_INDEPENDENT_TEST, NO_ELIGIBLE_SOURCE_IN_PRIOR_QUERIES, MISSING_SUBTYPE, FUNCTION_DIFFICULT_FROM_IMAGE_HYPOTHESIS | 0/0/0 | Không có candidate từ query cũ |
| 10 | Đèn ngoài trời / Sân vườn (`2f246a0e-3617-4083-83da-2713460741cb`) | CONCRETE_OBJECT, MISSING_INDEPENDENT_TEST, MISSING_SUBTYPE | 0/1/0 | Candidate cũ bị loại: non_photo_wrong_primary_or_function_scope_not_supported |
| 10 | Bồn cầu / Két nước (`78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3`) | CONCRETE_OBJECT, MISSING_INDEPENDENT_TEST, MISSING_SUBTYPE | 0/0/0 | Candidate cũ bị loại: wrong_or_unverified_visual_identity_non_photo_or_insufficient_context |
| 10 | Tiếp địa / Chống sét (`aa15b0ce-a9e6-4faf-9c87-1d5102d339f5`) | SCENE_CONTEXT, MISSING_INDEPENDENT_TEST, MISSING_SUBTYPE, FUNCTION_DIFFICULT_FROM_IMAGE_HYPOTHESIS | 0/0/0 | Candidate cũ bị loại: wrong_or_unverified_visual_identity_non_photo_or_insufficient_context |
| 9 | Điện cửa cuốn / Cổng tự động (`2fe406ed-6aae-4f00-b90f-b262e69645e5`) | SCENE_CONTEXT, MISSING_INDEPENDENT_TEST, NO_ELIGIBLE_SOURCE_IN_PRIOR_QUERIES, MISSING_SUBTYPE, FUNCTION_DIFFICULT_FROM_IMAGE_HYPOTHESIS | 0/0/0 | Không có candidate từ query cũ |
| 9 | Thảm cỏ / Bãi cỏ (`32acffd8-6255-49b1-8035-eb34a5dff180`) | SCENE_CONTEXT, MISSING_INDEPENDENT_TEST, MISSING_SUBTYPE | 1/0/0 | Candidate cũ bị loại: wrong_or_unverified_visual_identity_non_photo_or_insufficient_context |
| 9 | Điện mặt trời / Inverter (`72afafec-8d91-4ed9-b153-238d314ddfdf`) | SCENE_CONTEXT, MISSING_INDEPENDENT_TEST, MISSING_SUBTYPE | 1/1/0 | Candidate cũ bị loại: wrong_or_unverified_visual_identity_non_photo_or_insufficient_context |
| 9 | Máy bơm nước – Phần điện (`bc70283c-4093-4574-aa3f-f5ef1fcdb353`) | CONCRETE_OBJECT, MISSING_INDEPENDENT_TEST, NO_ELIGIBLE_SOURCE_IN_PRIOR_QUERIES, MISSING_SUBTYPE, FUNCTION_DIFFICULT_FROM_IMAGE_HYPOTHESIS | 0/0/0 | Không có candidate từ query cũ |
| 8 | Ổ cắm thông minh / Hẹn giờ (`215bc4ef-6d9d-49ec-841f-4a9fb91868f5`) | CONCRETE_OBJECT, MISSING_INDEPENDENT_TEST, NO_ELIGIBLE_SOURCE_IN_PRIOR_QUERIES, MISSING_SUBTYPE, FUNCTION_DIFFICULT_FROM_IMAGE_HYPOTHESIS | 0/0/0 | Không có candidate từ query cũ |
| 8 | Máy hút mùi (`42c03e7a-0da1-446a-ae1e-db7783716016`) | CONCRETE_OBJECT, MISSING_INDEPENDENT_TEST, MISSING_SUBTYPE | 1/1/0 | Candidate cũ bị loại: wrong_or_unverified_visual_identity_non_photo_or_insufficient_context |
| 8 | Máy xay / Máy ép / Máy đánh trứng (`812864e5-2682-4d13-bbd4-5c22aba656cd`) | CONCRETE_OBJECT, MISSING_INDEPENDENT_TEST, MISSING_SUBTYPE | 0/0/0 | Candidate cũ bị loại: wrong_or_unverified_visual_identity_non_photo_or_insufficient_context |
| 8 | Bể tự hoại / Hố ga / Cống thoát (`d9924692-19d1-4185-9e35-b381953c42a3`) | SCENE_CONTEXT, MISSING_INDEPENDENT_TEST, NO_ELIGIBLE_SOURCE_IN_PRIOR_QUERIES, MISSING_SUBTYPE | 0/0/0 | Không có candidate từ query cũ |

Phân loại function-difficult là giả thuyết cần xác nhận, không phải bằng chứng rằng target không thể nhận diện. Danh sách subtype thiếu của toàn bộ70 target lưu tại evidence/target-decisions.json. Test deficit ghi chính xác 30−n, không dùng để suy ra số ảnh training cần thiết.

## Thu thập có trọng điểm đã thực hiện

Ba query mới, tối đa5 metadata results/query: máy lạnh (17 dịch vụ), bồn nước (12), tủ đông (12). Máy lạnh: hai candidate trùng tác giả/source cũ bị loại; một ảnh wall split được tải16.744 bytes, xem trực tiếp, giữ reference theo CC BY-SA3.0. Không thay role thành test. Evidence bất kỳ trước54/66, nay55/66; reference targets31→32.

Bồn nước: query trả một trang sách kỹ thuật1918, không chấp nhận làm ảnh thiết bị gia dụng. Tủ đông: query trả hai tài liệu Crosley lịch sử, chưa có ảnh gia dụng hiện đại có scope/lineage được xác minh; không tự chấp nhận theo từ khóa. Đây là giới hạn query có kiểm soát, không khẳng định toàn Internet không có dữ liệu. Không tái sử dụng quarantine và không chạy thu thập hàng loạt.

Không có pool test mới đủ review, author/device/site split và hard negatives. Dừng vòng thu thập tại đây; giữ manual fallback. Metadata mới chỉ là source leads, không tính vào evidence ảnh.
