# Dữ liệu và provenance

983 candidate mới được xét, 443 bị quarantine (bao gồm download lỗi); cộng 129 reference cũ, giữ 669 records. Roles: {'reference': 217, 'calibration': 131, 'test': 321}.

License/artist/credit/original URL/landing URL lưu từng ảnh trong manifest và source metadata. Commons chỉ dùng CC BY, CC BY-SA, CC0 hoặc public domain; Open Images chỉ metadata CC BY 2.0 có tác giả. Không dùng ND. License metadata không thay cho kiểm chứng độc lập mọi quyền trong khung hình.

Ảnh mới giữ full frame, không vẽ bounding box. Open Images box có sẵn chỉ lọc OOD dominant area ≥65%, không crop để tạo reference/test mới. CLIP vẫn áp dụng native center crop 224; có thể làm mất đối tượng sát mép.

129 reference cũ được giữ crop và vector gốc. Các ảnh calibration/test từng công bố được loại theo identifier, SHA/pixel và stored dHash; không infer lại chúng. V3/V4 pixels không được mở.

Tác giả quyết định pool trước inference; giới hạn tối đa 3 ảnh/tác giả/target, OI tối đa 2/tác giả. Toàn bộ source-family và phiên bản recovered phải có reviewed SHA tương ứng; ảnh tải sau contact sheet cũ được review trên sheet recovered riêng.

## Priority15

| Target | Reference | Calibration | Test | Subtype chưa có reference |
|---|---:|---:|---:|---|
| Sofa / Nệm / Thảm / Rèm | 29 | 2 | 2 | carpet |
| Dây điện / Cáp điện | 3 | 0 | 5 | multicore cable, exposed cable bundle |
| Máy rửa chén / Máy rửa bát | 12 | 2 | 10 | freestanding dishwasher, integrated dishwasher, countertop dishwasher |
| Nồi cơm điện / Nồi áp suất điện | 8 | 2 | 15 | electric pressure cooker |
| Bếp gas / Bếp gas âm | 14 | 3 | 12 | freestanding gas range, portable gas burner |
| Cửa kính / Cửa sổ / Ban công | 22 | 6 | 17 | balcony glazing |
| Lò nướng / Nồi chiên không dầu | 11 | 3 | 7 | electric oven, oven-style air fryer |
| Quạt điện / Quạt đứng / Quạt bàn | 4 | 5 | 9 | table fan, tower fan |
| Máy hút bụi / Robot hút bụi | 4 | 5 | 9 | upright vacuum, stick vacuum, robot vacuum |
| Bóng đèn / Đèn LED | 18 | 6 | 11 | LED tube, LED panel |
| Cây bóng mát / Cây lớn | 18 | 5 | 8 | palm tree |
| Đường ống cấp / thoát nước | 4 | 4 | 7 | PVC drain pipe, metal water supply pipe, exposed plumbing fittings |
| Công tắc điện | 14 | 6 | 13 | push-button wall switch |
| Máy pha cà phê / Ấm siêu tốc | 18 | 6 | 12 | Không thiếu theo ontology hiện tại; chưa bảo đảm đa dạng thực địa |
| Cây cảnh / Chậu cây | 22 | 5 | 17 | Không thiếu theo ontology hiện tại; chưa bảo đảm đa dạng thực địa |

Dây/cáp và ống nước nay có reference nhưng thiếu subtype/ảnh domestic đúng phạm vi. Không suy ra điện áp, chức năng cấp/thoát, vật liệu ẩn hoặc nhiên liệu bếp chỉ từ ảnh. Generic subtype được lưu khi không xác minh được.

Nguồn hỗ trợ vận hành Commons: [Common thumbnail sizes](https://www.mediawiki.org/wiki/Common_thumbnail_sizes). Dùng URL từ Imageinfo ở size chuẩn 500 và tôn trọng Retry-After; acquisition đóng trước lock. Tổng ảnh thử nhỏ hơn giới hạn 1.000 và dung lượng thấp hơn 600 MiB; số byte thực ở validation evidence.

Không target priority nào đạt 20 test; chỉ một phần target đạt 20–30 reference. Tiếp tục dữ liệu ở run mới sau cooldown, giữ nguyên test đã công bố. Snapshot library/data-lock/selection-lock đóng băng để tái lập.
