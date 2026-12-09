# Kịch bản kiểm thử trực tiếp Customer App FixGo sau GPU V2 (RESEARCH_ONLY)

> [!CAUTION]
> **Điều kiện tiên quyết (Fail-Closed):** Chỉ kích hoạt thử nghiệm `OBJECT_DETECTOR_ENABLED=true` trong môi trường `development` **SAU KHI** export từ Colab vượt toàn bộ gates (`Precision >= 0.85`, `Recall >= 0.80`, `mAP50 >= 0.85`, `mAP50-95 >= 0.60`, `OOD FPR <= 0.05`) trên **Fresh Holdout V4**. Khi chưa đạt, giữ `OBJECT_DETECTOR_ENABLED=false` (CLIP + manual fallback) và không chạm FaceID hoặc DB.

## 1. Khởi chạy kiểm thử an toàn (khi candidate ĐÃ đạt V4 gate)

1. Khởi động Backend (`server` terminal riêng, read-only/dev catalog sẵn có):
   `cd server && npm run dev`
2. Khởi động AI Service ở chế độ candidate development (`không truyền Roboflow key, không sửa FaceID`):
   ```bash
   NODE_ENV=development OBJECT_DETECTOR_ENABLED=true \
   OBJECT_DETECTOR_MANIFEST=/absolute/path/to/v2-candidate/model-manifest.json \
   node scripts/start-usb-ai.cjs
   ```
3. Kiểm tra `/health` trước khi mở app: xác nhận `objectDetector.status == "READY"`, `modelVersion` khớp `SHA-256` ứng viên, `classes == 10`.
4. Khởi động Customer App: `bash build-run/run-customer-app.sh`.

## 2. Kịch bản E2E trực tiếp bằng ảnh thực tế mới (chưa từng nằm trong V1/V2/V3/V4)

| STT | Kịch bản kiểm thử | Kết quả kỳ vọng | Ghi nhận vào CSV |
|---|---|---|---|
| 1 | Cấp / từ chối quyền Camera & Thư viện | Hiển thị thông báo quyền rõ ràng, cho chọn thủ công, không crash | `customer-acceptance.csv` |
| 2 | Quét đơn thiết bị đủ sáng/góc nghiêng (10 class) | Box bám khít đối tượng, `modelVersion` khớp candidate, đúng target slug | Target UUID, conf, latency |
| 3 | Quét cảnh nhiều thiết bị (`sink + faucet`, `blender + outlet`, `AC + outlet`) | Hiển thị nhiều box/ứng viên độc lập; người dùng tự chọn, **không auto-select** | Multi-target UX |
| 4 | Vật nhỏ/che khuất (`outlet`, `faucet`, `air_conditioner` trên cao) | Nếu không tự tin -> không ép chọn dịch vụ, cho chụp lại hoặc chọn thủ công | Fallback accuracy |
| 5 | Mapping target → Danh sách dịch vụ & giá từ PostgreSQL | Đúng `targetId` / `categoryId`, chỉ hiển thị `isActive=true`, đúng `basePrice`/`maxPrice` | Đối chiếu DB read-only |
| 6 | Bước tiếp tục sang màn hình đặt lịch | Truyền đúng dịch vụ đã chọn, **dừng trước bước tạo đơn thật** | Order lifecycle an toàn |
| 7 | OOD/Lookalike (`nồi cơm`, `ấm siêu tốc`, `quạt cây`, tường trống) & lỗi mạng | `unknownRejection`, báo lỗi thân thiện + fallback thủ công, không rò stacktrace | OOD FPR thực tế |
| 8 | Rollback: đặt `OBJECT_DETECTOR_ENABLED=false` + restart | Trở về `CLIP + YOLOv8n-cls` bình thường, không còn box candidate cũ | Rollback PASS/FAIL |

## 3. Nghiệm thu cuối & Bảo toàn phạm vi

- Ghi đầy đủ `modelSha256`, thiết bị/OS, đường dẫn ảnh mới, target UUID, dịch vụ/giá và ảnh chụp màn hình vào `customer-acceptance.csv`.
- Giữ nhãn **`RESEARCH_ONLY`** trên toàn bộ metadata model và báo cáo đồ án; không triển khai thương mại khi còn dữ liệu/weights hạn chế thương mại.
