# Reference library — RESEARCH_ONLY

Đã thực hiện hai batch có checkpoint: tổng 487 candidate, giữ 266 ảnh; quarantine 221. Reference 129, calibration 71, independent test 66. Test có 23 positive thuộc 8 target và 43 OOD. Không dùng reference làm bằng chứng accuracy.

Nguồn human-label Open Images với author/original URL/landing URL và license từng ảnh; supplemental LVIS chỉ làm reference, kèm COCO per-image license. Tận dụng metadata, archives và ảnh sẵn có; 10 reference tái dùng physical files cũ. Kho ảnh không có ảnh AI sinh. Không tải thêm model hoặc archive dataset. Có retry giới hạn một lần cho batch đầu bị timeout; URL COCO chuyển sang official S3 HTTPS path-style để giải quyết hostname certificate mismatch, không tắt kiểm tra TLS.

Metadata trong [library-manifest.json](evidence/library-manifest.json): source, source URL, original URL, landing URL, license, author, attribution, SHA-256/pixel/crop hashes, target UUID, subtype, role và review status. Ảnh dùng crop có sẵn từ annotation khi cần tập trung đối tượng; không gán box mới, không train detector. Đây là oracle/user-focused crop; không chứng minh tự định vị trên ảnh khách hàng. License không suy từ license annotation. COCO metadata không cung cấp creator display name: giữ Flickr source + license, ghi attribution caveat; các ảnh này reference-only, không tuyên bố author independence giữa các tác giả COCO chưa biết.

Mục tiêu 20–30 reference chỉ đạt cho 3/15 target. Số ảnh theo target không đồng nghĩa phủ toàn bộ subtype. Không xác nhận được độ đa dạng thương hiệu: trường brand=`not_verified`. Nguồn photo có nhiều góc/bối cảnh nhưng viewpoint/environment chưa được annotate có hệ thống; không tự ghi “nhiều thương hiệu” như số liệu đã kiểm chứng.

| Target UUID | Tên target | Ref / Cal / Test | Subtype ref / ontology | Gaps |
| --- | --- | --- | --- | --- |
| 2e1b524a-80c8-409d-aa30-e4c8ca71bfbd | Sofa / Nệm / Thảm / Rèm | 29 / 5 / 4 | 4 / 5 | Đủ 20–30 ảnh target; chưa phủ mọi subtype |
| 36d41107-3c4a-4a4e-9aa1-22cba07aed57 | Dây điện / Cáp điện | 0 / 0 / 0 | 0 / 3 | Chưa đạt 20 reference |
| 44c6d84b-0c8c-44f0-855b-36aff9d8222a | Máy rửa chén / Máy rửa bát | 5 / 1 / 0 | 1 / 4 | Chưa đạt 20 reference |
| 65f531cd-165d-4feb-b69f-922398fde6db | Nồi cơm điện / Nồi áp suất điện | 1 / 0 / 0 | 1 / 2 | Chưa đạt 20 reference |
| 863b2a1d-05f2-4792-beaa-4073e6197141 | Bếp gas / Bếp gas âm | 8 / 2 / 3 | 2 / 4 | Chưa đạt 20 reference |
| 8ea8b042-3418-4ec9-8cd7-5c71b899a183 | Cửa kính / Cửa sổ / Ban công | 20 / 3 / 3 | 2 / 3 | Đủ 20–30 ảnh target; chưa phủ mọi subtype |
| a289a9b0-6cb9-4d94-b3a3-3ff6dd55e1f7 | Lò nướng / Nồi chiên không dầu | 7 / 3 / 2 | 2 / 5 | Chưa đạt 20 reference |
| a9f91e3c-16d5-484d-92bf-68c526ac9606 | Quạt điện / Quạt đứng / Quạt bàn | 1 / 1 / 0 | 1 / 4 | Chưa đạt 20 reference |
| ac770808-e06b-4f11-8c0d-ea2c5ca4ab55 | Máy hút bụi / Robot hút bụi | 2 / 0 / 0 | 2 / 5 | Chưa đạt 20 reference |
| b45c19d2-93d2-43ac-8330-87d223d941b4 | Bóng đèn / Đèn LED | 9 / 1 / 4 | 4 / 6 | Chưa đạt 20 reference |
| e6e9a725-4058-4af4-83b7-a35fc91af354 | Cây bóng mát / Cây lớn | 11 / 2 / 1 | 2 / 3 | Chưa đạt 20 reference |
| f27226de-570a-4c1e-84b5-dc419fe9c32e | Đường ống cấp / thoát nước | 0 / 0 / 0 | 0 / 3 | Chưa đạt 20 reference |
| f2b5a73e-b1e3-45c2-97c1-a09015ad18b6 | Công tắc điện | 2 / 0 / 0 | 2 / 3 | Chưa đạt 20 reference |
| f37e014f-c25d-4bcf-a5de-af804d32bd40 | Máy pha cà phê / Ấm siêu tốc | 12 / 5 / 4 | 1 / 2 | Chưa đạt 20 reference |
| fbcd5b31-5530-43ba-b35b-a32d25479477 | Cây cảnh / Chậu cây | 22 / 5 / 2 | 3 / 3 | Đủ 20–30 ảnh target; chưa phủ mọi subtype |


Thiếu rõ nhất: dây/cáp điện và ống nước chưa có reference được chấp nhận; nhãn pipe có ống luồn điện, ống xả xe hoặc đường ống không rõ môi chất. Source Mechanical fan có nhiều quạt trần, không map sang target quạt đứng/quạt bàn. Nồi cơm chỉ 1 ảnh reference; source Pressure cooker phải review có điện. Coffee library không nhận ấm trà thường, bình nước hoặc French press thủ công như máy điện. Không trộn các subtype sai nghiệp vụ để đủ số lượng.

[quarantine-ledger.json](evidence/quarantine-ledger.json) lưu lỗi tải, sai identity, cần scope hoặc duplicate. Contact sheets là candidates trước screening, không phải toàn bộ ảnh được dùng. Review là agent visual screening, chưa có independent human adjudication. Primary crop labels chưa phải exhaustive annotation cho ảnh toàn cảnh.

Pool tách image IDs, author groups có sẵn, file/pixel/crop SHA và full/crop dHash (Hamming≤4), loại bảo thủ trước inference. [duplicate-audit.json](evidence/duplicate-audit.json) ghi exclusions. Đối chiếu stored dHash với calibration/test đã công bố của run cũ không có cặp gần trùng ([audit](evidence/prior-published-nearduplicate-audit.json)). V3/V4 và candidate metadata bị loại theo ID/hash; không mở pixel hoặc dùng kết quả model của chúng. Chưa thể bảo đảm loại trùng perceptual toàn bộ corpus cũ hoặc pretraining web của CLIP.

Nguồn: [Open Images description/licenses](https://storage.googleapis.com/openimages/web/factsfigures_v7.html), [Open Images downloads](https://storage.googleapis.com/openimages/web/download_v7.html), [LVIS](https://github.com/lvis-dataset/lvis-api), [COCO](https://cocodataset.org/#termsofuse). Attribution cụ thể và license từng file nằm trong manifest; scope luôn RESEARCH_ONLY.
