# Failure analysis — disclosed evidence only

Nguồn: full-catalog-validation/evidence/final-results.json, manifest, quarantine và selection lock. Không inference lại final test, không dùng test features để chọn cấu hình. Evidence chi tiết theo UUID/sample nằm ở evidence/failure-analysis.json.

## Các target có raw Top-1 tốt trong mẫu nhỏ

- Nồi cơm điện / Nồi áp suất điện: 93.33%, n=15; vẫn chưa đủ 30 test và chưa qua gate.
- Cửa kính / Cửa sổ / Ban công: 88.24%, n=17; vẫn chưa đủ 30 test và chưa qua gate.
- Cây bóng mát / Cây lớn: 87.50%, n=8; vẫn chưa đủ 30 test và chưa qua gate.
- Đường ống cấp / thoát nước: 85.71%, n=7; vẫn chưa đủ 30 test và chưa qua gate.
- Cây cảnh / Chậu cây: 100.00%, n=17; vẫn chưa đủ 30 test và chưa qua gate.

## Lỗi lặp lại

- Bếp gas / Bếp gas âm (n=12): Bếp từ / Bếp hồng ngoại ×4; Hệ thống tưới / Sân vườn tổng thể ×1; Máy pha cà phê / Ấm siêu tốc ×1.
- Dây điện / Cáp điện (n=5): Tiếp địa / Chống sét ×2; Thiết bị chống rò / Chống giật ×1.
- Quạt điện / Quạt đứng / Quạt bàn (n=9): Đèn ngoài trời / Sân vườn ×1; Máy xay / Máy ép / Máy đánh trứng ×1; Máy làm mát / Quạt điều hòa ×1.
- Máy hút bụi / Robot hút bụi (n=9): Bàn ủi / Bàn là hơi nước ×1; Máy làm mát / Quạt điều hòa ×1; Quạt điện / Quạt đứng / Quạt bàn ×1.
- Công tắc điện (n=13): Chuông cửa / Nút nhấn ×2; Ổ cắm điện ×1.
- Khu vực bếp / Thiết bị bếp bên ngoài (n=3): Máy rửa chén / Máy rửa bát ×1; Sàn nhà / Tường / Trần / Nội thất ×1.
- Sofa / Nệm / Thảm / Rèm (n=2): Máy sấy quần áo ×1; Quạt điện / Quạt đứng / Quạt bàn ×1.
- Máy rửa chén / Máy rửa bát (n=10): Bếp từ / Bếp hồng ngoại ×1; Tủ lạnh / Tủ lạnh side-by-side ×1.
- Lavabo / Chậu rửa / Bồn rửa (n=2): Nhà vệ sinh / Phòng tắm ×2.
- Cảm biến / Thiết bị tự động (n=3): Công tắc điện ×1; Hệ thống tưới / Sân vườn tổng thể ×1.

Positive bị rejection: 85; trong đó 44 có raw Top-1 đúng nhưng bị gate từ chối. Rejection reasons: {'margin': 46, 'below_threshold': 38, 'negative_prompt': 1}. Đây là opportunity cost, không phải chứng minh gate sai về độ an toàn.

## OOD false accepts (3/104)

- commons-87683321: https://commons.wikimedia.org/wiki/File:A_Flat_Screen_Television.jpg; accepted UUIDs ['ee850727-ccde-4173-8b16-41e7be8065ca'].
- oi-ood-2a8b321ec6b68648: https://www.flickr.com/photos/paytonc/3269217087; accepted UUIDs ['34f7d2f7-e63f-4081-b968-2b8275cab527'].
- oi-ood-c761f068ed048a43: https://www.flickr.com/photos/clauzjardim/4391569190; accepted UUIDs ['34f7d2f7-e63f-4081-b968-2b8275cab527'].

## Chất lượng ảnh: điều đã biết và giả thuyết

Quarantine lưu rõ ảnh vẽ, bộ phận rời, ảnh không đủ ngữ cảnh, sai scope điện/gia dụng và near-duplicate. Đây là evidence screening, không có nhãn blur/low-light đã adjudicate trên final test. Không quy lỗi nhận diện cho blur chỉ từ tên file. Brightness/contrast/size được đo trên calibration; không tự đặt quality threshold.

Center crop làm mất vật ở mép là giả thuyết. Đã thử letterbox giữ toàn khung trên development/calibration: utility 28 → 14, precision 88,37% → 77,27%; loại phương án. Không có ablation chứng minh cần detection. Scene/object hoặc thiết bị có hình dáng giống nhau nhưng khác chức năng vẫn cần scope/khách hàng xác nhận.
