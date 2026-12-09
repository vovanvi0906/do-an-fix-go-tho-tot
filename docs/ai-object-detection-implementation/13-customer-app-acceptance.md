<!-- CODEX_CURRENT_2026_12_06 -->
## Nghiệm thu hiện tại — 06/12/2026

Chưa có detector được phát hành; mở app hiện chỉ kiểm tra CLIP/manual fallback. Stage 2 10 lớp đã train 8 CPU epochs nhưng không đạt gate. Hướng dẫn GPU và checkpoint mới ở [handover hiện tại](recovery/HANDOVER-TO-CODEX.md). Chưa kiểm thử điện thoại thật; không có thiết bị ADB kết nối.

Sau khi có candidate đủ điều kiện, approval và kích hoạt **development**:

| Thao tác với ảnh MỚI | Kết quả cần quan sát | Kết quả thực tế |
|---|---|---|
| Trang chủ → quét AI → Camera / thư viện; thử cho phép và từ chối quyền | Ảnh preview đúng, hủy được, thông báo quyền rõ | NOT RUN |
| Chụp một thiết bị được release ở nhiều góc/ánh sáng | Box đúng vị trí và extent; modelVersion đúng candidate | NOT RUN |
| Ảnh nhiều đồ vật | Hiện nhiều box/candidate riêng; khách chọn và xác nhận target | NOT RUN |
| Đồ vật nhỏ/che khuất hoặc ngoài phạm vi | Không tự chọn dịch vụ; cho chụp lại/chọn thủ công | NOT RUN |
| Xác nhận một target → danh sách dịch vụ | UUID/category đúng DB; chỉ active services; basePrice/maxPrice từ DB | NOT RUN |
| Chọn dịch vụ → tiếp tục đặt lịch | Chuyển bước booking đúng lựa chọn, không tự tạo đơn để chứng minh QA | NOT RUN |
| Ảnh unknown/lookalike, file lỗi, mạng tắt/timeout | Trạng thái lỗi rõ, retry/manual, không chẩn đoán lỗi kỹ thuật | NOT RUN |
| Tắt feature flag + restart; quét lại | CLIP/manual fallback, không còn box giả/candidate detector cũ | NOT RUN |

Ghi model SHA/version, ảnh gốc (không từ train/val/test/contact sheet), thiết bị/OS, target UUID, dịch vụ/giá, ảnh chụp màn hình, Pass/Fail và lý do vào `customer-acceptance.csv`; không tự ghi Pass từ unit tests. Không coi ảnh nghiệm thu đã dùng để tune là holdout mới. Các lệnh khởi động lịch sử bên dưới vẫn mở CLIP khi chưa có candidate; placeholder manifest không phải model sẵn sàng.

<!-- END_CODEX_CURRENT -->

## Historical record (superseded for current status)

# Customer acceptance và lệnh khởi động

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

## Trạng thái nghiệm thu

Main Sink đã train9epochs và independent evaluate,nhưng failed metrics; model fixgo-sink-main-v1-experimental bị loader từ chối. Detector vẫn DISABLED,supported targets=0. Xem [recovery report và kết quả thật](recovery/RECOVERY-REPORT.md). Các lệnh dưới mở CLIP hiện tại,chưa phải nghiệm thu YOLO mới. customer-acceptance.csv không tự ghi Pass.

Sau khi cóPclass thật được release,cân nhắc10–20 ảnh mới/class cộng independent OOD/hard negatives,multi-object,thiếu sáng,occlusion và lookalikes. Không mặc định100–150 ảnh đủ cho mọi quy mô. Dữ liệu nghiệm thu không lấy từ train/val/test hoặc contact sheet đã dùng. Nếu dùng ảnh nghiệm thu cải tiến, giữ holdout mới cho lượt chấp nhận cuối.

## Lệnh từ project hiện tại

Từ repo root, sử dụng các terminal riêng khi các port tương ứng chưa có listener. Không chạy chồng lên service đang hoạt động.

```bash
# AI với detector disabled hiện tại
OBJECT_DETECTOR_ENABLED=false node scripts/start-usb-ai.cjs

# Backend (terminal riêng)
cd server
npm run dev

# Customer Android USB (từ repo root, terminal riêng)
bash build-run/run-customer-app.sh
```

Launcher Customer gọi scripts/dev-usb-connect.sh rồi expo start --dev-client --port8081 --localhost. Không dùng dev-local.sh có thao tác DB ngoài phạmvi. scripts/start-usb-ai.cjs dùng .venv inference,đọc hai setting FaceID cũ và kế thừa env; không chuyển key Roboflow vào serving process.

Sau này khi có bundle CANDIDATE đã được gate chấp nhận:

```bash
NODE_ENV=development OBJECT_DETECTOR_ENABLED=true \
OBJECT_DETECTOR_MANIFEST=/absolute/path/to/evaluated-candidate/model-manifest.json \
node scripts/start-usb-ai.cjs
curl -s http://127.0.0.1:8000/health
```

Đường dẫn trên là placeholder có chủ ý, không phải artifact đang ready. Không dùng smoke manifest (loader từ chối). Kiểm health.objectDetector.status=READY và modelVersion đúng; kiểm source/target từ resultdebug/optionalmetadata,one/multiobject,manual fallback,service scope từ DB. Flagfalse+restart để so với CLIP. Người dùng tự nghiệm thu mới ghi Pass/Fail,không tạo đơn thật chỉ để chứng minh automated tests.
