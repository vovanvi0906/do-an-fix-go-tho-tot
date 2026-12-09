# Checklist thực tế — mọi hàng đều NOT_VERIFIED

Mỗi lần thử ghi version từ health/registry, điều kiện ảnh, kết quả và quyết định của người dùng theo FEEDBACK-LOG.md. Chụp vật thật mà bạn có quyền chụp; tránh khuôn mặt, giấy tờ, địa chỉ. Không giả định model sẽ nhận đúng. YOLO chỉ có10 class; context và các target ngoài10 phải thử cả fallback/manual.

| ID | Đối tượng / tình huống | Kiểm tra cần thực hiện | Status |
|---|---|---|---|
| AI-YOLO-01 | air_conditioner / máy lạnh | Cận/xa, indoor/outdoor; xác nhận đúng UUID, chọn thủ công khi sai | NOT_VERIFIED |
| AI-YOLO-02 | blender / máy xay | Toàn thiết bị; không chỉ riêng cối hoặc thực phẩm | NOT_VERIFIED |
| AI-YOLO-03 | ceiling_fan / quạt trần | Khung đủ cánh và thân; phân biệt quạt bàn | NOT_VERIFIED |
| AI-YOLO-04 | faucet / vòi nước | Vật nhỏ, cận/xa; không mặc định chọn bồn rửa | NOT_VERIFIED |
| AI-YOLO-05 | microwave / lò vi sóng | Phân biệt lò nướng, crop chủ động | NOT_VERIFIED |
| AI-YOLO-06 | power_outlet / ổ cắm | Không chạm dây/điện; chụp an toàn, chọn manual khi thiếu nét | NOT_VERIFIED |
| AI-YOLO-07 | refrigerator / tủ lạnh | Toàn thiết bị; so với tủ đông | NOT_VERIFIED |
| AI-YOLO-08 | sink / lavabo, bồn rửa | Phân biệt vòi; đúng nhóm target trong DB | NOT_VERIFIED |
| AI-YOLO-09 | toilet / bồn cầu | Toàn vật thể, không chụp người | NOT_VERIFIED |
| AI-YOLO-10 | washing_machine / máy giặt | Toàn thiết bị; front/top loading | NOT_VERIFIED |
| AI-OUTSIDE-01 | Nồi cơm, robot hút bụi, cây cảnh | Ngoài10: preview có thể UNKNOWN; manual vẫn đầy đủ | NOT_VERIFIED |
| AI-SCENE-01 | Bếp, phòng tắm, sân vườn | Không suy ra nhu cầu sửa chữa từ scene; tự chọn target | NOT_VERIFIED |
| AI-MULTI-01 | Bồn rửa + vòi / tủ lạnh + lò | Candidate/box phân biệt; chọn một target; không auto xác nhận | NOT_VERIFIED |
| AI-OOD-01 | Sách, bàn phím, vật ngoài catalog | UNKNOWN/manual; không bịa dịch vụ | NOT_VERIFIED |
| AI-QUALITY-01 | Tối/mờ/phản sáng | Hướng dẫn chụp lại; không thông báo độ đúng dưới dạng% | NOT_VERIFIED |
| AI-CROP-01 | Vật ở mép, ảnh xoay EXIF | Chọn toàn ảnh/điều chỉnh4 góc, không lệch vùng | NOT_VERIFIED |
| AI-PERMISSION-01 | Từ chối quyền camera/library | Thông báo và đường chọn ảnh còn dùng được | NOT_VERIFIED |
| AI-RACE-01 | Đóng modal lúc picker/inference; mở lại | Không hiện ảnh/kết quả cũ hoặc tự mở camera sau đóng | NOT_VERIFIED |
| AI-ERROR-01 | AI không sẵn sàng, timeout | Inline fallback, retry, có danh mục khi Backend còn hoạt động | NOT_VERIFIED |
| AI-NETWORK-01 | Mất Wi-Fi/USB | Không bịa target/dịch vụ, giải thích cần kết nối để tải DB | NOT_VERIFIED |
| AI-MANUAL-01 | Nhận sai rồi sửa; tìm tên không dấu | Lựa chọn target mới được xác nhận trước dịch vụ | NOT_VERIFIED |
| AI-SERVICE-01 | Target không tồn tại / không có dịch vụ | Báo lỗi hoặc empty state; không chuyển booking với service cũ | NOT_VERIFIED |
| AI-SERVICE-02 | Chọn target → dịch vụ → quay lại đổi | Giá/UUID từ DB; dịch vụ cũ bị bỏ; không tạo đơn tự động | NOT_VERIFIED |

Không xóa hay vô hiệu hóa target thật trong DB để tạo ca test. Ca target bị gỡ được bao phủ bằng contract tests; chỉ thử trên điện thoại nếu có catalog tình huống hợp lệ được chủ dự án chuẩn bị riêng.
