> **Recovery update:** main Sink training và independent evaluation đã chạy, candidate FAILED và detector DISABLED. Xem [kết quả mới và artifacts](recovery/RECOVERY-REPORT.md). Nội dung dưới đây giữ bằng chứng giai đoạn trước; các null/pending/smoke-only statements là lịch sử.

# Detection ontology và mapping

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

## Cách sinh và kiểm tra

`server/scripts/snapshot-detector-catalog.cjs` đọc catalog đang active bằng Prisma READ ONLY. `training/detection/ontology.py` sử dụng lexicon visual concepts/alias, không hardcode UUID hay danh sách70 target. Fixture target ID hoàn toàn khác vẫn map đúng. New target không khớp concept sẽ được báo CLIP_MANUAL, không tự đoán.

Class ID là chỉ số trong ontology version; dataset training subset có thứ tự riêng, registry remap bằng canonical name. Mỗi mapping có UUID/slug/category, alias, inclusion/exclusion, annotation guidelines, eligibility/readiness và mappingReviewed. V1 có78 class; v2 còn76 do loại carpet→thảm cỏ và gộp induction/infrared thành electric_cooktop. Class groups khó phân biệt vẫn cần review. Không gán label hư hỏng/nguyên nhân.

One-to-many ví dụ water_pump liên hệ target phần điện và nhóm bồn nước/máy bơm/phao; power_outlet liên hệ nhiều business contexts. Khách xác nhận target. Many-to-one ví dụ blender/juicer/food_mixer cùng target nhóm. Không tạo hai visual pump class chỉ vì hai category.

## Ontology hiện tại — PROPOSED

| ID | Canonical name | Tiếng Việt / aliases | Target UUID(s) | Eligibility / readiness |
|---|---|---|---|---|
| 0 | air_conditioner | Máy lạnh / Điều hòa | 3d946ff9-d116-4d07-9f38-c175669f74ed (may-lanh-dieu-hoa); 8e1a07e4-134d-4214-8841-ad2969a584fa (may-lam-mat-quat-dieu-hoa) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 1 | air_fryer | Nồi chiên không dầu | a289a9b0-6cb9-4d94-b3a3-3ff6dd55e1f7 (lo-nuong-noi-chien-khong-dau) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 2 | air_purifier | Máy lọc không khí | 31a46f93-b19d-46e0-89ec-de97705944e4 (may-loc-khong-khi-may-hut-am) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 3 | automatic_gate | Cổng tự động | 2fe406ed-6aae-4f00-b90f-b262e69645e5 (dien-cua-cuon-cong-tu-dong) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 4 | blender | Máy xay | 812864e5-2682-4d13-bbd4-5c22aba656cd (may-xay-may-ep-may-danh-trung) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 5 | ceiling_fan | Quạt trần | 492a7d40-96f6-4b1a-8146-34956f8a95f8 (quat-tran-quat-treo-tuong) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 6 | chandelier | Đèn chùm / Đèn trang trí | 667cd41a-d6ab-42fa-808c-08898ba947dc (den-trang-tri-den-chum) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 7 | circuit_breaker | Aptomat / CB / MCB / Thiết bị chống rò / Chống giật | 484e7b6f-469e-4b22-acd8-bae2b7ea60a1 (aptomat-cb-mcb); 9a3f2d63-e61b-4d6c-8ff0-15e179c15d02 (thiet-bi-chong-ro-chong-giat) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 8 | coffee_machine | Máy pha cà phê | f37e014f-c25d-4bcf-a5de-af804d32bd40 (may-pha-ca-phe-am-sieu-toc) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 9 | dehumidifier | Máy hút ẩm | 31a46f93-b19d-46e0-89ec-de97705944e4 (may-loc-khong-khi-may-hut-am) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 10 | dishwasher | Máy rửa chén / Máy rửa bát | 44c6d84b-0c8c-44f0-855b-36aff9d8222a (may-rua-chen-may-rua-bat) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 11 | display_refrigerator | Tủ mát | 5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea (tu-dong-tu-mat) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 12 | doorbell | Chuông cửa / Nút nhấn | b5e21dc2-ed41-4aaa-9f0f-8f5f5aaf025c (chuong-cua-nut-nhan) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 13 | electric_cooktop | Bếp từ / Bếp hồng ngoại | 79d5736c-c8e1-4514-a9ce-e01899beffa9 (bep-tu-bep-hong-ngoai) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 14 | electric_kettle | Ấm siêu tốc | f37e014f-c25d-4bcf-a5de-af804d32bd40 (may-pha-ca-phe-am-sieu-toc) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 15 | electric_meter | Công tơ điện / Thiết bị đo điện | 93797cd8-e539-456e-a38f-f76316e84107 (thiet-bi-do-dien-cong-to-dien) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 16 | electric_pressure_cooker | Nồi áp suất điện | 65f531cd-165d-4feb-b69f-922398fde6db (noi-com-dien-noi-ap-suat-dien) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 17 | electrical_panel | Tủ điện / Bảng điện | 470acb27-41b1-4d36-9ee3-84b9bbc857de (tu-dien-bang-dien) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 18 | electrical_wire | Dây điện / Cáp điện | 36d41107-3c4a-4a4e-9aa1-22cba07aed57 (day-dien-cap-dien) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 19 | emergency_light | Đèn sự cố | 8e1b308f-a8cd-4de8-9a30-6db52cfdb32c (den-su-co-den-thoat-hiem) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 20 | ev_charger | Bộ sạc xe điện | 34f7d2f7-e63f-4081-b968-2b8275cab527 (bo-sac-xe-dien-o-cam-sac) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 21 | evaporative_cooler | Máy làm mát / Quạt điều hòa | 8e1a07e4-134d-4214-8841-ad2969a584fa (may-lam-mat-quat-dieu-hoa) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 22 | exit_sign | Đèn thoát hiểm | 8e1b308f-a8cd-4de8-9a30-6db52cfdb32c (den-su-co-den-thoat-hiem) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 23 | faucet | Vòi nước | 520cae18-9d24-4109-850f-1752f26f05ee (voi-nuoc-voi-sen) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 24 | float_valve | Phao nước | 47c02e77-5604-49ae-8ca7-a38f619acd0d (bon-nuoc-may-bom-phao-nuoc) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 25 | floor_drain | Phễu thoát sàn | 3a9061ae-55b0-4130-b48c-7b6f1c281247 (pheu-thoat-san-khu-vuc-phong-tam) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 26 | flower_bed | Bồn hoa | 059da690-c6be-46a8-83d5-d96e250cbe4f (hang-rao-cay-bon-hoa-vuon-rau) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 27 | food_mixer | Máy đánh trứng | 812864e5-2682-4d13-bbd4-5c22aba656cd (may-xay-may-ep-may-danh-trung) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 28 | freezer | Tủ đông | 2fe406ed-6aae-4f00-b90f-b262e69645e5 (dien-cua-cuon-cong-tu-dong); 56725529-2a0c-4bdf-a437-4f18d98b5939 (cam-bien-thiet-bi-tu-dong); 5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea (tu-dong-tu-mat) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 29 | gas_stove | Bếp gas | 863b2a1d-05f2-4792-beaa-4073e6197141 (bep-gas-bep-gas-am) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 30 | hedge | Hàng rào cây | 059da690-c6be-46a8-83d5-d96e250cbe4f (hang-rao-cay-bon-hoa-vuon-rau) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 31 | inverter | Inverter | 72afafec-8d91-4ed9-b153-238d314ddfdf (dien-mat-troi-inverter) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 32 | iron | Bàn ủi / Bàn là | a265bdb4-3c9f-4d0a-bcba-1f0722c8b420 (ban-ui-ban-la-hoi-nuoc) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 33 | irrigation_sprinkler | Hệ thống tưới | cc0ab115-0758-4fd3-a4ad-b10a68cd0cdb (he-thong-tuoi-san-vuon-tong-the) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 34 | juicer | Máy ép | 812864e5-2682-4d13-bbd4-5c22aba656cd (may-xay-may-ep-may-danh-trung) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 35 | junction_box | Hộp nối điện / Hộp kỹ thuật | 56d03ad1-b3a0-469a-bf79-ec9e83d23e08 (hop-noi-dien-hop-ky-thuat) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 36 | lawn | Thảm cỏ / Bãi cỏ | 32acffd8-6255-49b1-8035-eb34a5dff180 (tham-co-bai-co) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 37 | light_bulb | Bóng đèn / Đèn LED | b45c19d2-93d2-43ac-8330-87d223d941b4 (bong-den-den-led) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 38 | light_switch | Công tắc | 1c1b61c3-be55-4d27-8a32-46410e2a2017 (cong-tac-thong-minh-relay); f2b5a73e-b1e3-45c2-97c1-a09015ad18b6 (cong-tac-dien) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 39 | lightning_rod | Chống sét | aa15b0ce-a9e6-4faf-9c87-1d5102d339f5 (tiep-dia-chong-set) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 40 | manhole | Hố ga / Cống thoát | d9924692-19d1-4185-9e35-b381953c42a3 (be-tu-hoai-ho-ga-cong-thoat) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 41 | microwave | Lò vi sóng | c3e13154-aeb8-4c3f-a6d3-6fa4f20566df (lo-vi-song) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 42 | outdoor_light | Đèn ngoài trời | 2f246a0e-3617-4083-83da-2713460741cb (den-ngoai-troi-san-vuon) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 43 | oven | Lò nướng | a289a9b0-6cb9-4d94-b3a3-3ff6dd55e1f7 (lo-nuong-noi-chien-khong-dau) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 44 | potted_plant | Cây cảnh / Chậu cây | fbcd5b31-5530-43ba-b35b-a32d25479477 (cay-canh-chau-cay) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 45 | power_adapter | Adapter / Bộ nguồn | 199c79fa-7e5d-424f-bb45-f2fd9242024f (nguon-dien-adapter-bo-nguon) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 46 | power_outlet | Ổ cắm | 215bc4ef-6d9d-49ec-841f-4a9fb91868f5 (o-cam-thong-minh-hen-gio); 34f7d2f7-e63f-4081-b968-2b8275cab527 (bo-sac-xe-dien-o-cam-sac); ca1e389e-6302-4a19-a086-5c815a836473 (o-cam-dien) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 47 | range_hood | Máy hút mùi | 42c03e7a-0da1-446a-ae1e-db7783716016 (may-hut-mui) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 48 | refrigerator | Tủ lạnh | 521d7ce8-9e72-492e-b0cd-4eb88508f58d (tu-lanh-tu-lanh-side-by-side) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 49 | relay | Relay | 1c1b61c3-be55-4d27-8a32-46410e2a2017 (cong-tac-thong-minh-relay) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 50 | rice_cooker | Nồi cơm điện | 65f531cd-165d-4feb-b69f-922398fde6db (noi-com-dien-noi-ap-suat-dien) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 51 | robot_vacuum | Robot hút bụi | ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 (may-hut-bui-robot-hut-bui) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 52 | roller_shutter | Cửa cuốn | 2fe406ed-6aae-4f00-b90f-b262e69645e5 (dien-cua-cuon-cong-tu-dong) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 53 | sensor | Cảm biến | 56725529-2a0c-4bdf-a437-4f18d98b5939 (cam-bien-thiet-bi-tu-dong) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 54 | septic_tank | Bể tự hoại | d9924692-19d1-4185-9e35-b381953c42a3 (be-tu-hoai-ho-ga-cong-thoat) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 55 | shower_head | Vòi sen | 520cae18-9d24-4109-850f-1752f26f05ee (voi-nuoc-voi-sen) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 56 | sink | Lavabo / Chậu rửa / Bồn rửa | 4f2dd034-f575-49b6-a913-cea3a620b618 (lavabo-chau-rua-bon-rua) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 57 | solar_panel | Điện mặt trời | 72afafec-8d91-4ed9-b153-238d314ddfdf (dien-mat-troi-inverter) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 58 | standing_fan | Quạt điện / Quạt đứng / Quạt bàn | a9f91e3c-16d5-484d-92bf-68c526ac9606 (quat-dien-quat-dung-quat-ban) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 59 | toilet | Bồn cầu | 78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3 (bon-cau-ket-nuoc) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 60 | toilet_cistern | Két nước | 78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3 (bon-cau-ket-nuoc) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 61 | tree | Cây bóng mát / Cây lớn | e6e9a725-4058-4af4-83b7-a35fc91af354 (cay-bong-mat-cay-lon) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 62 | tumble_dryer | Máy sấy quần áo | 1746c918-2fb7-41ac-a111-5c3e807616bf (may-say-quan-ao) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 63 | ups | UPS / Bộ lưu điện | ec503642-d273-4742-bf35-e8b3d509e7e5 (on-ap-ups-bo-luu-dien) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 64 | vacuum_cleaner | Máy hút bụi | ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 (may-hut-bui-robot-hut-bui) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 65 | vegetable_garden | Vườn rau | 059da690-c6be-46a8-83d5-d96e250cbe4f (hang-rao-cay-bon-hoa-vuon-rau) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 66 | ventilation_fan | Quạt thông gió / Quạt hút | 9b5276c6-9692-46be-a8ad-f3e1afdac569 (quat-thong-gio-quat-hut) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 67 | voltage_stabilizer | Ổn áp | ec503642-d273-4742-bf35-e8b3d509e7e5 (on-ap-ups-bo-luu-dien) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 68 | wall_fan | Quạt treo tường | 492a7d40-96f6-4b1a-8146-34956f8a95f8 (quat-tran-quat-treo-tuong) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 69 | washing_machine | Máy giặt | eaa18ae1-41b8-4588-bcdb-96192e5a2da8 (may-giat-may-giat-say) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 70 | water_dispenser | Máy nước uống nóng lạnh | 043e30bc-6493-4f96-82b6-e6a2f26e4bf2 (may-nuoc-uong-nong-lanh) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 71 | water_filter | Máy lọc nước | 82430f58-a332-4d4f-aa99-5c27f888a0e7 (may-loc-nuoc-ro-nano) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 72 | water_heater | Bình nóng lạnh | 8c5b11b7-adfe-4c5d-a3b6-fd7afbf53636 (binh-nong-lanh-dien) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 73 | water_pipe | Đường ống | f27226de-570a-4c1e-84b5-dc419fe9c32e (duong-ong-cap-thoat-nuoc) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 74 | water_pump | Máy bơm | 47c02e77-5604-49ae-8ca7-a38f619acd0d (bon-nuoc-may-bom-phao-nuoc); bc70283c-4093-4574-aa3f-f5ef1fcdb353 (may-bom-nuoc-phan-dien) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |
| 75 | water_tank | Bồn nước | 47c02e77-5604-49ae-8ca7-a38f619acd0d (bon-nuoc-may-bom-phao-nuoc) | PROPOSED_REQUIRES_REVIEW; BLOCKED_NO_VERIFIED_DATA |

Inclusion: vật thể nhìn thấy với extent xác định; box chặt toàn vật thể nhìn thấy, annotation mọi instance. Exclusion: tác vụ, thành phần ẩn, tình trạng điện/triệu chứng suy đoán. Scene/hệ thống không rõ box giữ CLIP/manual. 76 là concept proposal, không phải số class đã đủ data hoặc được model nhận diện tốt. `smoke-ontology.json` pin phiên bản riêng đã dùng cho1 class smoke, không được tráo với mapping main v2.

## Toàn bộ70target và phạm vi detector

| Target UUID | Tên DB | Category | Visual proposal(s) | Detector support hiện tại |
|---|---|---|---|---|
| 043e30bc-6493-4f96-82b6-e6a2f26e4bf2 | Máy nước uống nóng lạnh | Điện lạnh | water_dispenser | NONE — chưa independent approval |
| 059da690-c6be-46a8-83d5-d96e250cbe4f | Hàng rào cây / Bồn hoa / Vườn rau | Làm vườn | flower_bed, hedge, vegetable_garden | NONE — chưa independent approval |
| 07174301-9fd2-4a3e-b3da-2b43303663e6 | Khu vực bếp / Thiết bị bếp bên ngoài | Giúp việc | CLIP/manual | NONE — chưa independent approval |
| 1746c918-2fb7-41ac-a111-5c3e807616bf | Máy sấy quần áo | Điện lạnh | tumble_dryer | NONE — chưa independent approval |
| 199c79fa-7e5d-424f-bb45-f2fd9242024f | Nguồn điện / Adapter / Bộ nguồn | Sửa điện | power_adapter | NONE — chưa independent approval |
| 1c1b61c3-be55-4d27-8a32-46410e2a2017 | Công tắc thông minh / Relay | Sửa điện | light_switch, relay | NONE — chưa independent approval |
| 215bc4ef-6d9d-49ec-841f-4a9fb91868f5 | Ổ cắm thông minh / Hẹn giờ | Sửa điện | power_outlet | NONE — chưa independent approval |
| 2e1b524a-80c8-409d-aa30-e4c8ca71bfbd | Sofa / Nệm / Thảm / Rèm | Giúp việc | CLIP/manual | NONE — chưa independent approval |
| 2f246a0e-3617-4083-83da-2713460741cb | Đèn ngoài trời / Sân vườn | Sửa điện | outdoor_light | NONE — chưa independent approval |
| 2fe406ed-6aae-4f00-b90f-b262e69645e5 | Điện cửa cuốn / Cổng tự động | Sửa điện | automatic_gate, freezer, roller_shutter | NONE — chưa independent approval |
| 31a46f93-b19d-46e0-89ec-de97705944e4 | Máy lọc không khí / Máy hút ẩm | Thiết bị gia dụng | air_purifier, dehumidifier | NONE — chưa independent approval |
| 32acffd8-6255-49b1-8035-eb34a5dff180 | Thảm cỏ / Bãi cỏ | Làm vườn | lawn | NONE — chưa independent approval |
| 349b1f3b-5664-4ba4-a3c4-567c16c58ca0 | Văn phòng / Cửa hàng | Giúp việc | CLIP/manual | NONE — chưa independent approval |
| 34f7d2f7-e63f-4081-b968-2b8275cab527 | Bộ sạc xe điện / Ổ cắm sạc | Sửa điện | ev_charger, power_outlet | NONE — chưa independent approval |
| 36d41107-3c4a-4a4e-9aa1-22cba07aed57 | Dây điện / Cáp điện | Sửa điện | electrical_wire | NONE — chưa independent approval |
| 3a9061ae-55b0-4130-b48c-7b6f1c281247 | Phễu thoát sàn / Khu vực phòng tắm | Sửa nước | floor_drain | NONE — chưa independent approval |
| 3d946ff9-d116-4d07-9f38-c175669f74ed | Máy lạnh / Điều hòa | Điện lạnh | air_conditioner | NONE — chưa independent approval |
| 42c03e7a-0da1-446a-ae1e-db7783716016 | Máy hút mùi | Thiết bị gia dụng | range_hood | NONE — chưa independent approval |
| 44c6d84b-0c8c-44f0-855b-36aff9d8222a | Máy rửa chén / Máy rửa bát | Thiết bị gia dụng | dishwasher | NONE — chưa independent approval |
| 470acb27-41b1-4d36-9ee3-84b9bbc857de | Tủ điện / Bảng điện | Sửa điện | electrical_panel | NONE — chưa independent approval |
| 47c02e77-5604-49ae-8ca7-a38f619acd0d | Bồn nước / Máy bơm / Phao nước | Sửa nước | float_valve, water_pump, water_tank | NONE — chưa independent approval |
| 481e60aa-a20b-466e-8ae0-c581284e67ee | Hệ thống điện toàn nhà | Sửa điện | CLIP/manual | NONE — chưa independent approval |
| 484e7b6f-469e-4b22-acd8-bae2b7ea60a1 | Aptomat / CB / MCB | Sửa điện | circuit_breaker | NONE — chưa independent approval |
| 492a7d40-96f6-4b1a-8146-34956f8a95f8 | Quạt trần / Quạt treo tường | Sửa điện | ceiling_fan, wall_fan | NONE — chưa independent approval |
| 4f2dd034-f575-49b6-a913-cea3a620b618 | Lavabo / Chậu rửa / Bồn rửa | Sửa nước | sink | NONE — chưa independent approval |
| 520cae18-9d24-4109-850f-1752f26f05ee | Vòi nước / Vòi sen | Sửa nước | faucet, shower_head | NONE — chưa independent approval |
| 521d7ce8-9e72-492e-b0cd-4eb88508f58d | Tủ lạnh / Tủ lạnh side-by-side | Điện lạnh | refrigerator | NONE — chưa independent approval |
| 53a59ef2-9ffe-4206-940f-bc364951b917 | Kiểm tra / Khảo sát sự cố điện | Sửa điện | CLIP/manual | NONE — chưa independent approval |
| 56725529-2a0c-4bdf-a437-4f18d98b5939 | Cảm biến / Thiết bị tự động | Sửa điện | freezer, sensor | NONE — chưa independent approval |
| 56d03ad1-b3a0-469a-bf79-ec9e83d23e08 | Hộp nối điện / Hộp kỹ thuật | Sửa điện | junction_box | NONE — chưa independent approval |
| 5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea | Tủ đông / Tủ mát | Điện lạnh | display_refrigerator, freezer | NONE — chưa independent approval |
| 5ef7b978-d4dc-4287-b119-19926b473bac | Nhà vệ sinh / Phòng tắm | Giúp việc | CLIP/manual | NONE — chưa independent approval |
| 65f531cd-165d-4feb-b69f-922398fde6db | Nồi cơm điện / Nồi áp suất điện | Thiết bị gia dụng | electric_pressure_cooker, rice_cooker | NONE — chưa independent approval |
| 667cd41a-d6ab-42fa-808c-08898ba947dc | Đèn trang trí / Đèn chùm | Sửa điện | chandelier | NONE — chưa independent approval |
| 72afafec-8d91-4ed9-b153-238d314ddfdf | Điện mặt trời / Inverter | Sửa điện | inverter, solar_panel | NONE — chưa independent approval |
| 78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3 | Bồn cầu / Két nước | Sửa nước | toilet, toilet_cistern | NONE — chưa independent approval |
| 79d5736c-c8e1-4514-a9ce-e01899beffa9 | Bếp từ / Bếp hồng ngoại | Thiết bị gia dụng | electric_cooktop | NONE — chưa independent approval |
| 812864e5-2682-4d13-bbd4-5c22aba656cd | Máy xay / Máy ép / Máy đánh trứng | Thiết bị gia dụng | blender, food_mixer, juicer | NONE — chưa independent approval |
| 82430f58-a332-4d4f-aa99-5c27f888a0e7 | Máy lọc nước RO / Nano | Thiết bị gia dụng | water_filter | NONE — chưa independent approval |
| 863b2a1d-05f2-4792-beaa-4073e6197141 | Bếp gas / Bếp gas âm | Thiết bị gia dụng | gas_stove | NONE — chưa independent approval |
| 8c5b11b7-adfe-4c5d-a3b6-fd7afbf53636 | Bình nóng lạnh điện | Thiết bị gia dụng | water_heater | NONE — chưa independent approval |
| 8e1a07e4-134d-4214-8841-ad2969a584fa | Máy làm mát / Quạt điều hòa | Điện lạnh | air_conditioner, evaporative_cooler | NONE — chưa independent approval |
| 8e1b308f-a8cd-4de8-9a30-6db52cfdb32c | Đèn sự cố / Đèn thoát hiểm | Sửa điện | emergency_light, exit_sign | NONE — chưa independent approval |
| 8ea8b042-3418-4ec9-8cd7-5c71b899a183 | Cửa kính / Cửa sổ / Ban công | Giúp việc | CLIP/manual | NONE — chưa independent approval |
| 93797cd8-e539-456e-a38f-f76316e84107 | Thiết bị đo điện / Công tơ điện | Sửa điện | electric_meter | NONE — chưa independent approval |
| 9a3f2d63-e61b-4d6c-8ff0-15e179c15d02 | Thiết bị chống rò / Chống giật | Sửa điện | circuit_breaker | NONE — chưa independent approval |
| 9b5276c6-9692-46be-a8ad-f3e1afdac569 | Quạt thông gió / Quạt hút | Sửa điện | ventilation_fan | NONE — chưa independent approval |
| 9e70ad4f-39e3-44f9-90d6-cb70c8ce9fbe | Nguồn cấp cho thiết bị cố định | Sửa điện | CLIP/manual | NONE — chưa independent approval |
| a265bdb4-3c9f-4d0a-bcba-1f0722c8b420 | Bàn ủi / Bàn là hơi nước | Thiết bị gia dụng | iron | NONE — chưa independent approval |
| a289a9b0-6cb9-4d94-b3a3-3ff6dd55e1f7 | Lò nướng / Nồi chiên không dầu | Thiết bị gia dụng | air_fryer, oven | NONE — chưa independent approval |
| a9f91e3c-16d5-484d-92bf-68c526ac9606 | Quạt điện / Quạt đứng / Quạt bàn | Thiết bị gia dụng | standing_fan | NONE — chưa independent approval |
| aa15b0ce-a9e6-4faf-9c87-1d5102d339f5 | Tiếp địa / Chống sét | Sửa điện | lightning_rod | NONE — chưa independent approval |
| ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 | Máy hút bụi / Robot hút bụi | Thiết bị gia dụng | robot_vacuum, vacuum_cleaner | NONE — chưa independent approval |
| b45c19d2-93d2-43ac-8330-87d223d941b4 | Bóng đèn / Đèn LED | Sửa điện | light_bulb | NONE — chưa independent approval |
| b5e21dc2-ed41-4aaa-9f0f-8f5f5aaf025c | Chuông cửa / Nút nhấn | Sửa điện | doorbell | NONE — chưa independent approval |
| bc70283c-4093-4574-aa3f-f5ef1fcdb353 | Máy bơm nước – Phần điện | Sửa điện | water_pump | NONE — chưa independent approval |
| c3e13154-aeb8-4c3f-a6d3-6fa4f20566df | Lò vi sóng | Thiết bị gia dụng | microwave | NONE — chưa independent approval |
| ca1e389e-6302-4a19-a086-5c815a836473 | Ổ cắm điện | Sửa điện | power_outlet | NONE — chưa independent approval |
| cc0ab115-0758-4fd3-a4ad-b10a68cd0cdb | Hệ thống tưới / Sân vườn tổng thể | Làm vườn | irrigation_sprinkler | NONE — chưa independent approval |
| cc357a32-647e-4598-9c0c-86c6d62f2427 | Hệ thống điện phòng | Sửa điện | CLIP/manual | NONE — chưa independent approval |
| cf864eb2-ba2a-4dd8-8b8f-d13602981783 | Nhà ở / Căn hộ | Giúp việc | CLIP/manual | NONE — chưa independent approval |
| d9924692-19d1-4185-9e35-b381953c42a3 | Bể tự hoại / Hố ga / Cống thoát | Sửa nước | manhole, septic_tank | NONE — chưa independent approval |
| e6e9a725-4058-4af4-83b7-a35fc91af354 | Cây bóng mát / Cây lớn | Làm vườn | tree | NONE — chưa independent approval |
| eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Máy giặt / Máy giặt sấy | Điện lạnh | washing_machine | NONE — chưa independent approval |
| ec503642-d273-4742-bf35-e8b3d509e7e5 | Ổn áp / UPS / Bộ lưu điện | Sửa điện | ups, voltage_stabilizer | NONE — chưa independent approval |
| ee850727-ccde-4173-8b16-41e7be8065ca | Sàn nhà / Tường / Trần / Nội thất | Giúp việc | CLIP/manual | NONE — chưa independent approval |
| f27226de-570a-4c1e-84b5-dc419fe9c32e | Đường ống cấp / thoát nước | Sửa nước | water_pipe | NONE — chưa independent approval |
| f2b5a73e-b1e3-45c2-97c1-a09015ad18b6 | Công tắc điện | Sửa điện | light_switch | NONE — chưa independent approval |
| f37e014f-c25d-4bcf-a5de-af804d32bd40 | Máy pha cà phê / Ấm siêu tốc | Thiết bị gia dụng | coffee_machine, electric_kettle | NONE — chưa independent approval |
| fbcd5b31-5530-43ba-b35b-a32d25479477 | Cây cảnh / Chậu cây | Làm vườn | potted_plant | NONE — chưa independent approval |

