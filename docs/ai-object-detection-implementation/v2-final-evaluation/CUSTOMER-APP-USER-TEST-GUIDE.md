# Hướng Dẫn Người Dùng Tự Kiểm Thử Customer App FixGo

> [!IMPORTANT]
> Mặc định hệ thống chạy chế độ an toàn **`CLIP ViT-B/32 (66 đối tượng)` + xác nhận thủ công (`OBJECT_DETECTOR_ENABLED=false`)** vì `YOLO V2` chưa đạt cổng nghiệm thu cho toàn bộ catalog (`10/66` targets, `RESEARCH_ONLY`). Hướng dẫn dưới đây hỗ trợ bạn kiểm thử cả **chế độ mặc định an toàn** và **chế độ Preview Thử Nghiệm V2** ngay trên máy cục bộ.

## 1. Khởi chạy hệ thống cục bộ

### Cách A — Chế độ Mặc định An toàn (Khuyên dùng cho luồng đầy đủ 66 thiết bị)
```bash
# Terminal 1: PostgreSQL + Backend NestJS (port 3000)
cd server && npm run start:dev

# Terminal 2: AI Service (port 8000, detector TẮT mặc định)
cd ai-service && .venv-detector/bin/uvicorn main:app --host 0.0.0.0 --port 8000

# Terminal 3: Customer App (Expo)
cd customer-app && npx expo start
```

### Cách B — Chế độ Preview Thử Nghiệm V2 (`RESEARCH_ONLY`, chỉ 10 thiết bị + OOD preview)
Chỉ bật khi muốn tận mắt xem bounding box & nhận diện 10 class từ GPU V2 (`best.pt`):
```bash
# Terminal 2: Chạy AI Service ở chế độ Dev Experimental Preview
cd ai-service
NODE_ENV=development \
OBJECT_DETECTOR_ENABLED=true \
OBJECT_DETECTOR_EXPERIMENTAL_PREVIEW=true \
OBJECT_DETECTOR_MANIFEST=../.detector-data/models/fixgo-mc10-v2-experimental/model-manifest.json \
.venv-detector/bin/uvicorn main:app --host 0.0.0.0 --port 8000
```
Kiểm tra nhanh tình trạng nạp model: `curl http://localhost:8000/health` (kiểm tra trường `objectDetector.status == "EXPERIMENTAL_PREVIEW"`).

### Lệnh Rollback ngay lập tức (khi muốn quay lại mặc định)
Ngắt Terminal 2 (`Ctrl+C`) và khởi động lại không kèm biến `OBJECT_DETECTOR_*` (hoặc đặt `OBJECT_DETECTOR_ENABLED=false`).

## 2. Kịch bản tự chụp ảnh & kiểm thử trên Customer App

1. **Test nhóm nhận diện tốt (`YOLO V2` mạnh nhất)**:
   - Chụp ảnh **Quạt trần**, **Máy xay sinh tố**, **Bồn cầu**, **Tủ lạnh**, **Lò vi sóng** trong khoảng cách `1–2.5m`, ánh sáng rõ.
   - Quan sát khung bounding box hiển thị kèm nhãn `"Thử nghiệm nội bộ (RESEARCH_ONLY, 10 thiết bị) — Vui lòng xác nhận hoặc chọn thủ công nếu chưa đúng"`.
   - Nhấn **Đúng thiết bị này** -> kiểm tra danh sách dịch vụ & đơn giá khớp 100% với PostgreSQL.
2. **Test chi tiết nhỏ (`Vòi nước`, `Ổ cắm`, `Máy lạnh`)**:
   - Thử chụp từ xa (`>2.5m`) rồi chụp cận cảnh (`0.5–1m`). Quan sát sự cải thiện khi lại gần và kiểm tra thao tác chọn thủ công trong danh sách 70 thiết bị nếu AI trả `UNKNOWN` hoặc nhận nhầm.
3. **Test ảnh nhiều đối tượng**:
   - Chụp bồn rửa có cả **Lavabo** và **Vòi nước**, hoặc bếp có **Tủ lạnh** + **Lò vi sóng**.
   - Kiểm tra app liệt kê các đối tượng phát hiện, **không** tự chốt 1 thiết bị hay tự tạo đơn.
4. **Test ảnh ngoài phạm vi (`OOD / Không hợp lệ`)**:
   - Chụp bàn phím laptop, sách, thú cưng hoặc ảnh tối/mờ.
   - Kiểm tra app từ chối hoặc yêu cầu chọn danh mục/chụp lại rõ một đối tượng thay vì bịa dịch vụ.
5. **Xác nhận luồng hoàn tất đặt đơn nháp (`không ảnh hưởng dữ liệu nhạy cảm`)**:
   - Chỉ chọn đối tượng -> chọn dịch vụ thực từ DB -> kiểm tra màn hình chi tiết giá khớp DB.
