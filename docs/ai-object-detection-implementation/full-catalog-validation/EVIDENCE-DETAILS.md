# Chi tiết phạm vi, lỗi và kiểm chứng

Các thống kê dưới đây tính sau test, chỉ mô tả cấu hình đã khóa. Không dùng để chọn lại model hoặc sửa prompts/threshold/dataset.

## Coverage theo nhóm

| Nhóm | Ontology | Có reference | Có calibration | Có independent test | Số positive test |
|---|---:|---:|---:|---:|---:|
| UNTRAINED_OBJECT | 44 | 25 | 27 | 35 | 193 |
| CONTEXT | 12 | 6 | 5 | 6 | 15 |
| YOLO_TRAINED | 10 | 0 | 4 | 6 | 9 |
| NON_VISUAL | 4 | 0 | 0 | 0 | 0 |

## Macro/micro và scope controls

| Candidate | Micro raw Top-1 | Macro raw Top-1 | Macro accepted Top-1 availability |
|---|---:|---:|---:|
| A_baseline | 74.65% | 66.95% | 58.60% |
| B_prompt_ensemble | 69.59% | 62.84% | 42.28% |
| C_subtype_prompt | 71.43% | 63.71% | 42.01% |
| D_nearest | 50.69% | 25.05% | 19.31% |
| D_prototype | 53.46% | 29.12% | 24.61% |
| D_topk | 53.46% | 29.26% | 25.08% |
| D_subtype | 54.38% | 28.92% | 25.53% |
| D_text_same_vocabulary | 66.82% | 42.32% | 32.92% |
| E_text_image | 69.59% | 62.84% | 48.77% |
| A_calibrated | 74.65% | 66.95% | 52.56% |

Candidate `A_calibrated` theo nhóm; OOD104 dùng chung để so sánh, không phải 104 mẫu mới ở mỗi dòng:

| Scope | Positive | Raw Top-1 | Raw Top-3 | Accepted precision | Coverage |
|---|---:|---:|---:|---:|---:|
| priority15 | 154 | 77.92% | 92.21% | 88.42% | 59.74% |
| objects44 | 193 | 75.65% | 90.67% | 87.50% | 60.62% |
| context12 | 15 | 73.33% | 86.67% | 72.73% | 53.33% |
| referenceSharedVocabulary | 183 | 75.96% | 90.71% | 86.96% | 61.20% |
| trained10 | 9 | 55.56% | 88.89% | 50.00% | 77.78% |

## Target có lỗi raw Top-1

| Target ID | Tên | Test | Sai raw Top-1 | Nhầm nhiều nhất | Diễn giải |
|---|---|---:|---:|---|---|
| 863b2a1d-05f2-4792-beaa-4073e6197141 | Bếp gas / Bếp gas âm | 12 | 7 | Bếp từ / Bếp hồng ngoại (4), Hệ thống tưới / Sân vườn tổng thể (1), Máy pha cà phê / Ấm siêu tốc (1) | Cần adjudication nhãn và kiểm thử ảnh domestic; nhầm lặp lại là ứng viên classification research, chưa chứng minh cần detection. |
| f2b5a73e-b1e3-45c2-97c1-a09015ad18b6 | Công tắc điện | 13 | 3 | Chuông cửa / Nút nhấn (2), Ổ cắm điện (1) | Cần adjudication nhãn và kiểm thử ảnh domestic; nhầm lặp lại là ứng viên classification research, chưa chứng minh cần detection. |
| 36d41107-3c4a-4a4e-9aa1-22cba07aed57 | Dây điện / Cáp điện | 5 | 3 | Tiếp địa / Chống sét (2), Thiết bị chống rò / Chống giật (1) | Cần adjudication nhãn và kiểm thử ảnh domestic; nhầm lặp lại là ứng viên classification research, chưa chứng minh cần detection. |
| ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 | Máy hút bụi / Robot hút bụi | 9 | 3 | Bàn ủi / Bàn là hơi nước (1), Máy làm mát / Quạt điều hòa (1), Quạt điện / Quạt đứng / Quạt bàn (1) | Cần adjudication nhãn và kiểm thử ảnh domestic; nhầm lặp lại là ứng viên classification research, chưa chứng minh cần detection. |
| a9f91e3c-16d5-484d-92bf-68c526ac9606 | Quạt điện / Quạt đứng / Quạt bàn | 9 | 3 | Đèn ngoài trời / Sân vườn (1), Máy xay / Máy ép / Máy đánh trứng (1), Máy làm mát / Quạt điều hòa (1) | Cần adjudication nhãn và kiểm thử ảnh domestic; nhầm lặp lại là ứng viên classification research, chưa chứng minh cần detection. |
| b45c19d2-93d2-43ac-8330-87d223d941b4 | Bóng đèn / Đèn LED | 11 | 2 | Bồn nước / Máy bơm / Phao nước (1), Đèn sự cố / Đèn thoát hiểm (1) | Cần adjudication nhãn và kiểm thử ảnh domestic; nhầm lặp lại là ứng viên classification research, chưa chứng minh cần detection. |
| b5e21dc2-ed41-4aaa-9f0f-8f5f5aaf025c | Chuông cửa / Nút nhấn | 3 | 2 | Nguồn điện / Adapter / Bộ nguồn (1), Cảm biến / Thiết bị tự động (1) | Mẫu quá ít để chỉ định training. |
| 56725529-2a0c-4bdf-a437-4f18d98b5939 | Cảm biến / Thiết bị tự động | 3 | 2 | Công tắc điện (1), Hệ thống tưới / Sân vườn tổng thể (1) | Mẫu quá ít để chỉ định training. |
| 8ea8b042-3418-4ec9-8cd7-5c71b899a183 | Cửa kính / Cửa sổ / Ban công | 17 | 2 | Cây cảnh / Chậu cây (1), Đèn sự cố / Đèn thoát hiểm (1) | Cần adjudication nhãn và kiểm thử ảnh domestic; nhầm lặp lại là ứng viên classification research, chưa chứng minh cần detection. |
| 56d03ad1-b3a0-469a-bf79-ec9e83d23e08 | Hộp nối điện / Hộp kỹ thuật | 2 | 2 | Ổ cắm điện (1), Máy hút bụi / Robot hút bụi (1) | Mẫu quá ít để chỉ định training. |
| 07174301-9fd2-4a3e-b3da-2b43303663e6 | Khu vực bếp / Thiết bị bếp bên ngoài | 3 | 2 | Máy rửa chén / Máy rửa bát (1), Sàn nhà / Tường / Trần / Nội thất (1) | Mẫu quá ít để chỉ định training. |
| 4f2dd034-f575-49b6-a913-cea3a620b618 | Lavabo / Chậu rửa / Bồn rửa | 2 | 2 | Nhà vệ sinh / Phòng tắm (2) | Mẫu quá ít để chỉ định training. |
| a289a9b0-6cb9-4d94-b3a3-3ff6dd55e1f7 | Lò nướng / Nồi chiên không dầu | 7 | 2 | Máy pha cà phê / Ấm siêu tốc (1), Bếp từ / Bếp hồng ngoại (1) | Cần adjudication nhãn và kiểm thử ảnh domestic; nhầm lặp lại là ứng viên classification research, chưa chứng minh cần detection. |
| f37e014f-c25d-4bcf-a5de-af804d32bd40 | Máy pha cà phê / Ấm siêu tốc | 12 | 2 | Lò nướng / Nồi chiên không dầu (1), Lò vi sóng (1) | Cần adjudication nhãn và kiểm thử ảnh domestic; nhầm lặp lại là ứng viên classification research, chưa chứng minh cần detection. |
| 44c6d84b-0c8c-44f0-855b-36aff9d8222a | Máy rửa chén / Máy rửa bát | 10 | 2 | Bếp từ / Bếp hồng ngoại (1), Tủ lạnh / Tủ lạnh side-by-side (1) | Cần adjudication nhãn và kiểm thử ảnh domestic; nhầm lặp lại là ứng viên classification research, chưa chứng minh cần detection. |
| 2e1b524a-80c8-409d-aa30-e4c8ca71bfbd | Sofa / Nệm / Thảm / Rèm | 2 | 2 | Máy sấy quần áo (1), Quạt điện / Quạt đứng / Quạt bàn (1) | Mẫu quá ít để chỉ định training. |
| 484e7b6f-469e-4b22-acd8-bae2b7ea60a1 | Aptomat / CB / MCB | 1 | 1 | Tủ điện / Bảng điện (1) | Mẫu quá ít để chỉ định training. |
| 8c5b11b7-adfe-4c5d-a3b6-fd7afbf53636 | Bình nóng lạnh điện | 2 | 1 | Máy làm mát / Quạt điều hòa (1) | Mẫu quá ít để chỉ định training. |
| e6e9a725-4058-4af4-83b7-a35fc91af354 | Cây bóng mát / Cây lớn | 8 | 1 | Cây cảnh / Chậu cây (1) | Cần adjudication nhãn và kiểm thử ảnh domestic; nhầm lặp lại là ứng viên classification research, chưa chứng minh cần detection. |
| c3e13154-aeb8-4c3f-a6d3-6fa4f20566df | Lò vi sóng | 1 | 1 | Máy rửa chén / Máy rửa bát (1) | Mẫu quá ít để chỉ định training. |
| eaa18ae1-41b8-4588-bcdb-96192e5a2da8 | Máy giặt / Máy giặt sấy | 1 | 1 | Máy sấy quần áo (1) | Mẫu quá ít để chỉ định training. |
| 8e1a07e4-134d-4214-8841-ad2969a584fa | Máy làm mát / Quạt điều hòa | 2 | 1 | Máy lạnh / Điều hòa (1) | Mẫu quá ít để chỉ định training. |
| 043e30bc-6493-4f96-82b6-e6a2f26e4bf2 | Máy nước uống nóng lạnh | 2 | 1 | Máy làm mát / Quạt điều hòa (1) | Mẫu quá ít để chỉ định training. |
| 1746c918-2fb7-41ac-a111-5c3e807616bf | Máy sấy quần áo | 3 | 1 | Máy giặt / Máy giặt sấy (1) | Mẫu quá ít để chỉ định training. |
| 199c79fa-7e5d-424f-bb45-f2fd9242024f | Nguồn điện / Adapter / Bộ nguồn | 2 | 1 | Ổn áp / UPS / Bộ lưu điện (1) | Mẫu quá ít để chỉ định training. |
| cf864eb2-ba2a-4dd8-8b8f-d13602981783 | Nhà ở / Căn hộ | 2 | 1 | Sàn nhà / Tường / Trần / Nội thất (1) | Mẫu quá ít để chỉ định training. |
| 65f531cd-165d-4feb-b69f-922398fde6db | Nồi cơm điện / Nồi áp suất điện | 15 | 1 | Máy pha cà phê / Ấm siêu tốc (1) | Cần adjudication nhãn và kiểm thử ảnh domestic; nhầm lặp lại là ứng viên classification research, chưa chứng minh cần detection. |
| ee850727-ccde-4173-8b16-41e7be8065ca | Sàn nhà / Tường / Trần / Nội thất | 3 | 1 | Quạt thông gió / Quạt hút (1) | Mẫu quá ít để chỉ định training. |
| 9a3f2d63-e61b-4d6c-8ff0-15e179c15d02 | Thiết bị chống rò / Chống giật | 1 | 1 | Công tắc điện (1) | Mẫu quá ít để chỉ định training. |
| f27226de-570a-4c1e-84b5-dc419fe9c32e | Đường ống cấp / thoát nước | 7 | 1 | Dây điện / Cáp điện (1) | Cần adjudication nhãn và kiểm thử ảnh domestic; nhầm lặp lại là ứng viên classification research, chưa chứng minh cần detection. |

Không biến bảng lỗi này thành danh sách target bắt buộc train. Lỗi raw có thể do scope, native center crop, nhãn primary của ảnh hoặc ontology gần nhau; chưa có ablation crop/localization để kết luận detection là cần thiết.

## YOLO verification — uncertainty

Closed10 test: n=9 positive thuộc 6 target, n=104 OOD. Candidate được giữ trên calibration4 positive, cần cảnh giác độ bất định.

| Metric | CLIP closed10 control | YOLO + CLIP |
|---|---:|---:|
| rawTop1 | 77.78% | 77.78% |
| rawTop3 | 100.00% | 100.00% |
| top1 | 55.56% | 55.56% |
| top3 | 55.56% | 55.56% |
| autoSelectionPrecision | 100.00% | 100.00% |
| positiveCoverage | 55.56% | 55.56% |
| oodFpr | 0.00% | 0.00% |

Verified precision Wilson95: 100.00% [56.55%, 100.00%]. OOD FPR Wilson95: 0.00% [0.00%, 3.56%]; coverage 55.56% [26.67%, 81.12%]. 0/104 OOD false accepts không chứng minh FPR thật bằng 0.

F chỉ emit một UUID nên raw Top-3 của closed10 classifier không phải accepted Top-3; YOLO không làm đổi raw ranking. Không so trực tiếp raw closed10 với full66. Latency CLIP control không gồm YOLO, verified gồm cả hai. Không tính AP bbox.

## Tài nguyên và real inference

CPU: 13th Gen Intel(R) Core(TM) i5-13420H; 12 logical CPUs, torch dùng 2 threads. RAM tổng 14.67 GiB; available sau run 4.43 GiB (snapshot có thể dao động). Không train, không GPU requirement mới, không model download.
CLIP evaluation peak RSS 1220.1 MiB; CLI child peak RSS 1287.0 MiB. CLI cold process wall [3.57, 3.53, 3.72] giây cho 3 case, gồm import/model load. Warm latency trong comparison không bao gồm cold load này.

Smoke test thực chạy 3 process tuần tự: positive contract, UNKNOWN contract và scope scene chủ động. UUID candidates khớp prediction frozen; confirmation=true, servicesQueried=false. Đây là kiểm tra contract CLI, không phải endpoint/app integration test hoặc sample accuracy mới.

## Integrity

Validator: PASS. 145 artifact các phiên cũ + 15 file/weights phục vụ/FaceID giữ nguyên SHA. Recompute độc lập 90 metric values. Catalog DB before/after cùng version, transaction READ ONLY; UUID/category/service mapping hợp lệ.
983 candidates; 171.22 MiB đã tải, <600 MiB. Disk còn 7.29 GiB >6 GiB. Không xóa artifact gốc. Tracked working-tree status giữ nguyên so với đầu phiên (repository có thay đổi sẵn). Health serving objectDetector giữ nguyên; không restart/đổi config.

Có quyền sử dụng theo metadata không tự chứng minh nhãn đúng. `deviceInstanceVerified=false` vẫn là giới hạn; kiểm tra SHA/dHash không bảo đảm loại mọi near-duplicate. Không có acceptance quality approval mới.

## Các target chưa có test độc lập mới

- Hàng rào cây / Bồn hoa / Vườn rau — `059da690-c6be-46a8-83d5-d96e250cbe4f` (CONTEXT).
- Công tắc thông minh / Relay — `1c1b61c3-be55-4d27-8a32-46410e2a2017` (UNTRAINED_OBJECT).
- Ổ cắm thông minh / Hẹn giờ — `215bc4ef-6d9d-49ec-841f-4a9fb91868f5` (UNTRAINED_OBJECT).
- Đèn ngoài trời / Sân vườn — `2f246a0e-3617-4083-83da-2713460741cb` (UNTRAINED_OBJECT).
- Điện cửa cuốn / Cổng tự động — `2fe406ed-6aae-4f00-b90f-b262e69645e5` (CONTEXT).
- Thảm cỏ / Bãi cỏ — `32acffd8-6255-49b1-8035-eb34a5dff180` (CONTEXT).
- Máy lạnh / Điều hòa — `3d946ff9-d116-4d07-9f38-c175669f74ed` (YOLO_TRAINED).
- Máy hút mùi — `42c03e7a-0da1-446a-ae1e-db7783716016` (UNTRAINED_OBJECT).
- Tủ điện / Bảng điện — `470acb27-41b1-4d36-9ee3-84b9bbc857de` (UNTRAINED_OBJECT).
- Bồn nước / Máy bơm / Phao nước — `47c02e77-5604-49ae-8ca7-a38f619acd0d` (UNTRAINED_OBJECT).
- Tủ đông / Tủ mát — `5e8f3e42-a1e4-47e3-8e76-8c774d04d5ea` (UNTRAINED_OBJECT).
- Đèn trang trí / Đèn chùm — `667cd41a-d6ab-42fa-808c-08898ba947dc` (UNTRAINED_OBJECT).
- Điện mặt trời / Inverter — `72afafec-8d91-4ed9-b153-238d314ddfdf` (CONTEXT).
- Bồn cầu / Két nước — `78e95d0e-4ea5-43d1-b0fe-9b3d9be8b3c3` (YOLO_TRAINED).
- Máy xay / Máy ép / Máy đánh trứng — `812864e5-2682-4d13-bbd4-5c22aba656cd` (YOLO_TRAINED).
- Tiếp địa / Chống sét — `aa15b0ce-a9e6-4faf-9c87-1d5102d339f5` (CONTEXT).
- Máy bơm nước – Phần điện — `bc70283c-4093-4574-aa3f-f5ef1fcdb353` (UNTRAINED_OBJECT).
- Ổ cắm điện — `ca1e389e-6302-4a19-a086-5c815a836473` (YOLO_TRAINED).
- Bể tự hoại / Hố ga / Cống thoát — `d9924692-19d1-4185-9e35-b381953c42a3` (CONTEXT).

Các target manual giữ nguyên: Hệ thống điện toàn nhà, Kiểm tra / Khảo sát sự cố điện, Nguồn cấp cho thiết bị cố định, Hệ thống điện phòng.

Tiếp tục ở dataset/run version mới sau cooldown; không mở lại test này để tuning. Cấu hình, index và các prediction batch hiện tại phải được giữ nguyên.
