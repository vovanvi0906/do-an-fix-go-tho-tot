# Implementation Roadmap — RESEARCH_ONLY

Quyết định hiện tại: **giữ pipeline/app đang kiểm thử; tiếp tục CLIP text như baseline và bổ sung reference có kiểm soát cho ảnh cận trước khi xét training**. Không thay serving bằng retrieval bank nhỏ, hybrid abstain-all hoặc YOLO-World đang thất bại trên PoC. Chưa target mới nào đạt release gate.

## 15 target ưu tiên tiếp theo

Shortlist thuộc catalog DB thật, tổng 145 dịch vụ (20,92% của 693). Nếu sau này chứng minh đạt chất lượng, cộng 119 dịch vụ của 10 target YOLO hiện có là 264/693 ≈38,10%; đây là **coverage tiềm năng**, không phải coverage đã đạt chất lượng. Không có order-frequency analytics; mức phổ biến là giả thuyết cần kiểm chứng. Điểm dịch vụ/khả năng thị giác/pretrained/dữ liệu nằm trong FULL-CATALOG-AUDIT.md và JSON; thứ tự không phải thứ tự kinh doanh cuối cùng. Nguồn có label trước screening không đảm bảo dữ liệu usable sau review.

| Thứ tự | Target ID | Đối tượng | Dịch vụ | Score | Reference / Eval | Lý do / giới hạn |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | b45c19d2-93d2-43ac-8330-87d223d941b4 | Bóng đèn / Đèn LED | 11 | 0.8425 | 2 / 2 | LED panel khác bóng rời |
| 2 | fbcd5b31-5530-43ba-b35b-a32d25479477 | Cây cảnh / Chậu cây | 10 | 0.825 | 2 / 2 | Chậu cây/cây lớn có ranh giới mờ |
| 3 | f2b5a73e-b1e3-45c2-97c1-a09015ad18b6 | Công tắc điện | 10 | 0.825 | 1 / 1 | Phân biệt ổ cắm và công tắc thông minh |
| 4 | 2e1b524a-80c8-409d-aa30-e4c8ca71bfbd | Sofa / Nệm / Thảm / Rèm | 10 | 0.825 | 2 / 3 | Phải có reference riêng cho sofa/nệm/thảm |
| 5 | 863b2a1d-05f2-4792-beaa-4073e6197141 | Bếp gas / Bếp gas âm | 9 | 0.8075 | 0 / 1 | Nhầm bếp từ; cần negative bếp điện |
| 6 | e6e9a725-4058-4af4-83b7-a35fc91af354 | Cây bóng mát / Cây lớn | 9 | 0.8075 | 1 / 1 | Phân biệt cây cảnh và hàng rào cây |
| 7 | 8ea8b042-3418-4ec9-8cd7-5c71b899a183 | Cửa kính / Cửa sổ / Ban công | 8 | 0.79 | 0 / 1 | Chưa phủ toàn bộ ban công và cửa kính |
| 8 | a289a9b0-6cb9-4d94-b3a3-3ff6dd55e1f7 | Lò nướng / Nồi chiên không dầu | 8 | 0.79 | 0 / 2 | Chưa phủ nồi chiên không dầu |
| 9 | f37e014f-c25d-4bcf-a5de-af804d32bd40 | Máy pha cà phê / Ấm siêu tốc | 8 | 0.79 | 2 / 3 | Tách ấm siêu tốc khỏi máy pha cà phê khi thu ảnh tham chiếu |
| 10 | 36d41107-3c4a-4a4e-9aa1-22cba07aed57 | Dây điện / Cáp điện | 13 | 0.5442 | 0 / 0 | Dịch vụ nhiều; không suy diễn loại điện từ ảnh |
| 11 | f27226de-570a-4c1e-84b5-dc419fe9c32e | Đường ống cấp / thoát nước | 12 | 0.5267 | 0 / 0 | Dịch vụ nhiều; phân biệt dây điện/ống; chọn phạm vi thủ công |
| 12 | ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 | Máy hút bụi / Robot hút bụi | 10 | 0.4917 | 0 / 0 | Hình dạng robot khác máy hút bụi cầm tay |
| 13 | 44c6d84b-0c8c-44f0-855b-36aff9d8222a | Máy rửa chén / Máy rửa bát | 9 | 0.4742 | 1 / 0 | Dễ nhầm máy giặt/lò; PoC có thể thiếu ảnh hợp lệ |
| 14 | 65f531cd-165d-4feb-b69f-922398fde6db | Nồi cơm điện / Nồi áp suất điện | 9 | 0.4742 | 0 / 0 | Thiết bị phổ biến theo giả thuyết nghiệp vụ |
| 15 | a9f91e3c-16d5-484d-92bf-68c526ac9606 | Quạt điện / Quạt đứng / Quạt bàn | 9 | 0.4742 | 0 / 0 | Khác quạt trần đã train |


## Quyết định loại giải pháp

| Loại | Target / điều kiện | Trạng thái bằng chứng |
| --- | --- | --- |
| Không cần train ngay | Curtain subtype; thử prompt-only trên ảnh cận; công tắc và cây lớn là ứng viên sơ bộ | Curtain 3 ảnh dương; công tắc/cây lớn 1 ảnh; chưa phủ mọi subtype hay đạt gate |
| Có thể chỉ cần reference | Bulb, coffee/kettle, fan, vacuum, rice cooker và các vật thể còn lại là hướng thử trước | PoC chưa chứng minh reference-only tốt hơn text; cần bank đa dạng, không bật feature |
| Classification training | Chỉ nhóm vẫn nhầm sau reference pilot có ≥mẫu hiệu chỉnh/test độc lập; ưu tiên appliance dễ chụp cận | Chưa target nào được chứng minh bắt buộc train; 6-category classifier hiện tại không giải được 70-target head |
| Object detection training | Chỉ vật thể nhỏ/multiple instances cần định vị mà ảnh cận, user crop và pretrained proposals không giải được | 10 class V2 đã có evidence vật thể nhỏ yếu; target mới chưa có localization benchmark, chưa có căn cứ bắt train tất cả |
| Scene recognition + xác nhận | 12 context targets trong audit, như nhà/bếp/phòng tắm/vườn và hệ thống | Không gian nhìn thấy không xác định loại dịch vụ cần làm; chọn phạm vi và dịch vụ từ DB |
| Manual bắt buộc | 4 non-visual: hệ thống điện toàn nhà, điện phòng, nguồn cấp thiết bị cố định, khảo sát sự cố điện | 43 dịch vụ; không nhận diện công việc/phạm vi ẩn bằng ảnh |

Toàn bộ 70 quyết định, kể cả chưa đo, có trong [TARGET-COVERAGE-MATRIX.md](TARGET-COVERAGE-MATRIX.md) và [expansion-decisions.json](evidence/expansion-decisions.json). Hình dáng giống nhau nhưng chức năng khác (smart switch/socket, CB/RCD, phần điện máy bơm) phải hỏi người dùng; không giải bằng cách tăng độ tự tin của AI.

## Thứ tự thực hiện sau khảo sát

1. **Chuẩn hóa identity/subtype và dữ liệu, không đổi DB:** alias nghiên cứu UUID→subtypes→neutral prompts. Reference 5–10 ảnh/subtype đa góc/nhà sản xuất, license rõ, khác tác giả/instance giữa splits. Chỉ làm một batch 3–5 target/đợt; không tự bulk download. Ước lượng công việc 0,5–1 ngày review cho batch đầu là kế hoạch, chưa phải số đo. Bắt đầu các nhóm curtain, bulb, coffee/kettle; bổ sung đúng subtype còn thiếu.
2. **So sánh trên development mới:** text66, text trong shortlist người dùng đã chọn, reference max/centroid, rank fusion/consensus; calibration riêng cho unknown và margin. Luôn công bố accepted precision cùng coverage. Không tối ưu FSR bằng abstain-all. Thu hard negatives có quyền, ảnh trong catalog nhưng ngoài shortlist và ảnh mờ/tối. Giữ V3/V4 khóa; không tái dùng chúng làm dev.
3. **Đánh giá độc lập có đủ mẫu:** định trước ≥30 ảnh dương/target/subtype cần hỗ trợ và ≥100 OOD/hard negatives là ngân sách đề xuất, không tự tải ở task này. Tách tác giả/instance/source, SHA/pixel/pHash, kiểm tra nhãn multiobject. Người đánh giá độc lập review label. Với 0 FP cần ít nhất khoảng 73 OOD để cận trên Wilson 95%≤5%; 18 OOD hiện tại chưa đủ. Lock policy trước inference, không dùng evaluation để chỉnh ngưỡng. Full-image benchmark phải có mọi target hiện diện trước khi đo genuine false-suggestion rate.
4. **Chỉ thử classifier khi có failure evidence:** image-level labels cho appliance dễ nhầm; bắt đầu linear probe frozen CLIP hoặc MobileNetV3 small/nano-cls, không cần box. Tách train/dev/test theo instance; CPU tiny probe trước; không train trong đợt hiện tại. Không thể hứa VRAM/training time khi chưa benchmark. Cần ≥2–3 giờ headroom kiểm thử là kế hoạch, không phải kết quả.
5. **Pretrained detector chỉ cho định vị:** World benchmark mới cần nouns/subtypes đầy đủ và dữ liệu cảnh có box đầy đủ; không chỉnh .25 theo evaluation đã xem. World thất bại trên crop hiện tại và vocabulary thiếu gas/oven/window; không dùng làm main. DINO tiny để sau, chưa tải vì 689 MB + runtime so với headroom hạn chế. Chỉ annotate/train box cho target có localization failure rõ, giữ V1/V2 immutable.
6. **Tích hợp nghiên cứu sau khi có gate:** adapter riêng trả `targetId`, evidence, unknown reason và candidates, không trả chẩn đoán/giá; cache immutable catalogVersion, thêm target mới phải re-encode/revalidate. FastAPI thread/process worker giới hạn concurrency 1, timeout và manual fallback. Mọi candidate qua customer confirmation rồi đọc services bằng UUID từ backend. Loại/deactivate target thì bỏ vector tương ứng. Không dùng một confidence chung cho CLIP cosine và detector confidence.

Ngưỡng nghiên cứu đề xuất cho vòng tiếp: target Top-1≥85%, Top-3≥95%, accepted precision≥95%, positive coverage≥70%, OOD FPR≤5% với CI và ≥mẫu tối thiểu, mapping100%, p95 CPU≤300ms cho luồng ảnh cận. Đây là **đề xuất gate mới chưa thông qua**, không hạ/đổi acceptance gate detection V2 (P≥.85/R≥.80/AP50≥.85/AP50-95≥.60). Không tự bật preview/model mới trong Customer App ở task này.

## Tài nguyên và tính an toàn

Query vectors và reference metadata nhỏ, encoder CLIP dùng chung, không cần vector database/cloud trả phí. Giữ ≥6 GiB trống trước/sau mỗi acquisition, giới hạn batch download và kích thước file; không tạo virtualenv sao chép torch hay tải trùng model. Không auto-install dependency vào môi trường app; khóa `YOLO_AUTOINSTALL=false`. Chi phí thời gian lớn nhất hiện tại là semantic review và evaluation đa subtype, không phải nhân số lớp detector.

Serving hiện đã là EXPERIMENTAL_PREVIEW từ trước task, được giữ nguyên; không đổi mặc định detector trong code, không restart service. Không FaceID, DB write, schema/migration, commit/push/merge. Việc đủ chất lượng triển khai cần đợt thực hiện riêng sau khi có dữ liệu/gate phù hợp, không được suy từ báo cáo khảo sát này.
