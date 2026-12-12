# Nhật Ký Kiểm Thử Thực Tế Trên Điện Thoại — FixGo Customer App (V2 Experimental Preview)

**Môi trường phiên kiểm thử**:
- **LAN IP**: `172.16.0.117` (cập nhật sau khởi động lại server; `customer-app/.env.local` giữ nguyên `127.0.0.1`)
- **Backend**: `http://172.16.0.117:3000/api` (PostgreSQL `6` categories / `70` targets / `693` services + Redis)
- **AI Service**: `http://0.0.0.0:8000` (`EXPERIMENTAL_PREVIEW`, `modelVersion: fixgo-mc10-v2-experimental`)
- **Metro / Expo**: `exp+doan-kltn-mobile://expo-development-client/?url=http%3A%2F%2F172.16.0.117%3A8081` (hoặc `exp://172.16.0.117:8081` nếu chuyển Expo Go)

## A. Kịch bản kiểm thử 10 đối tượng đã huấn luyện

| STT | Đối tượng test | Nguồn ảnh (`Camera` / `Thư viện`) | Khung BBox hiển thị (`Có/Không`, đúng vị trí?) | Nhãn Experimental Preview? | Gợi ý Top-1 / Ứng viên | Xác nhận & Danh sách dịch vụ từ DB (số DV, giá?) | Đánh giá nghiệp vụ (`Đạt / Lệch / Miss`) | Ghi chú ánh sáng / góc chụp |
|---:|---|---|---|---|---|---|---|---|
| 1 | Quạt trần / Quạt treo tường (`ceiling_fan`) | | | | | | | |
| 2 | Máy xay / Máy ép (`blender`) | | | | | | | |
| 3 | Bồn cầu / Két nước (`toilet`) | | | | | | | |
| 4 | Tủ lạnh (`refrigerator`) | | | | | | | |
| 5 | Lò vi sóng (`microwave`) | | | | | | | |
| 6 | Máy giặt (`washing_machine`) | | | | | | | |
| 7 | Lavabo / Chậu rửa (`sink`) | | | | | | | |
| 8 | Vòi nước / Vòi sen (`faucet` — thử cả xa & cận) | | | | | | | |
| 9 | Ổ cắm điện (`power_outlet` — thử cả xa & cận) | | | | | | | |
| 10 | Máy lạnh / Điều hòa (`air_conditioner`) | | | | | | | |

## B. Kịch bản biên & fallback an toàn

| STT | Kịch bản kiểm thử | Kết quả mong đợi | Kết quả thực tế | Đạt (`PASS/FAIL`) |
|---:|---|---|---|---|
| 11 | **Chụp nhiều đối tượng** (VD: Lavabo + Vòi nước, hoặc Tủ lạnh + Lò vi sóng) | Liệt kê nhiều bounding box/ứng viên, **không** tự chốt 1 đối tượng | | |
| 12 | **Ngoài 10 class YOLO nhưng trong 66 visual targets** (VD: Nồi cơm điện, Bếp từ, Tivi) | Khi YOLO V2 không bắt được, fallback sang CLIP gợi ý hoặc cho chọn thủ công 70 targets | | |
| 13 | **Ảnh OOD / Không liên quan** (VD: Bàn phím laptop, cây cảnh, quyển sách, ảnh mờ/tối) | Báo `UNKNOWN` / yêu cầu chụp lại hoặc chọn danh mục thủ công, không bịa dịch vụ/giá | | |
| 14 | **Camera trực tiếp vs Chọn từ thư viện + Cắt Focus** | Cả 2 luồng upload thành công lên Backend, không lỗi timeout/mạng LAN | | |
| 15 | **Xác nhận thủ công ("Không đúng thiết bị" / "Đổi / chọn danh mục")** | Luôn cho phép đổi thiết bị từ catalog DB và nạp đúng danh sách dịch vụ thật của thiết bị mới | | |
