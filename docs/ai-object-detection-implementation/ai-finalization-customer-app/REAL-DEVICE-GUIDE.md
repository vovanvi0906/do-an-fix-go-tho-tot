# Kiểm thử điện thoại thật — môi trường đã xác minh

**DEVICE_CONNECTIVITY_VERIFIED; CUSTOMER_FLOW_NOT_VERIFIED.** Chưa chụp ảnh, xác nhận target hay chọn dịch vụ trên điện thoại trong phiên này. Không dùng trạng thái kết nối làm bằng chứng chất lượng model.

Ngày kiểm tra theo phiên người dùng: 08/12/2026, Asia/Ho_Chi_Minh. Host LAN hiện `192.168.0.104`; IP có thể đổi khi đổi Wi-Fi. PostgreSQL/Redis healthy, Backend3000, AI8000 và Metro8081 đang chạy từ workspace này. Customer `com.fixgo.app`1.0.0 đã cài, DEBUGGABLE; không cần tải/build lại để thử thay đổi JS hiện tại. Native camera permissions và khả năng mở app vẫn cần người dùng kiểm tra.

## Dùng stack đang chạy qua USB

Từ thư mục gốc repo:

```bash
adb devices -l
adb reverse tcp:3000 tcp:3000
adb reverse tcp:8000 tcp:8000
adb reverse tcp:8083 tcp:8081
adb reverse --list
curl http://127.0.0.1:8000/health
curl http://127.0.0.1:8081/status
```

Điện thoại đang có listener riêng ở8081; `adb reverse tcp:8081 tcp:8081` gặp Address already in use. Không dừng listener đó. Đã dùng cổng8083 trên điện thoại chuyển tới Metro8081 của máy tính. Trong Development Build FixGo Khách Hàng, nhập URL bundler `http://127.0.0.1:8083`. API vẫn là `http://127.0.0.1:3000/api`, đúng với customer-app/.env.local hiện tại. Probe HTTP từ Android shell tới Backend3000 và Metro8083 đã nhận200; đây là network probe, chưa phải tương tác app.

## Nếu cần khởi động lại thành phần đang dừng

Kiểm tra cổng trước; không mở process thứ hai vào cổng đã được dùng. Các lệnh dưới không migration, seed hay db push:

```bash
# Kiểm tra, không tái tạo volume/container:
docker inspect --format '{{.State.Health.Status}}' ondemand_postgres ondemand_redis
docker exec ondemand_postgres pg_isready -U postgres -d ondemand_db
docker exec ondemand_redis redis-cli ping

# Terminal Backend, từ repo root:
(cd server && npm run start:dev)

# Terminal AI: baseline CLIP, detector tắt; chỉ chạy sau khi dừng process AI cũ:
(cd ai-service && NODE_ENV=development OBJECT_DETECTOR_ENABLED=false .venv-detector/bin/uvicorn main:app --host 0.0.0.0 --port 8000)

# Terminal Metro, dùng Development Build đã có:
(cd customer-app && ./node_modules/.bin/expo start --dev-client --host lan --port 8081)
```

Không chạy setup/dev-local.sh để thử AI vì có các bước đồng bộ DB ngoài phạm vi. Không chạy `expo run:android`/Gradle nếu không cần đổi native module; hiện disk chỉ khoảng7GiB, phải giữ≥6GiB.

## LAN nếu không dùng USB

Probe từ điện thoại tới `http://192.168.0.104:8081/status` và Backend3000 đã nhận200. Nếu chuyển hoàn toàn sang LAN, dừng Metro hiện tại rồi chạy:

```bash
(cd customer-app && EXPO_PUBLIC_API_URL=http://192.168.0.104:3000/api EXPO_PUBLIC_SOCKET_URL=http://192.168.0.104:3000 ./node_modules/.bin/expo start --dev-client --host lan --port 8081)
```

Mở Development Build với `http://192.168.0.104:8081`. Chỉ dùng Wi-Fi nội bộ tin cậy; không tạo tunnel/public hosting. Phiên này không đổi file .env.local. Khi quay lại USB, khởi động Metro bằng cấu hình .env.local và URL8083 như trên.

## Preview và rollback

AI hiện có opt-in `fixgo-mc10-v2-experimental`, không phải default production. Không bật full-catalog. Nếu cần so sánh V2 với baseline, dùng riêng preview hiện hữu từ [hướng dẫn V2](../v2-final-evaluation/CUSTOMER-APP-USER-TEST-GUIDE.md), đối chiếu SHA trong MODEL-REGISTRY.md, chỉ development/RESEARCH_ONLY. Rollback: dừng riêng process AI preview và dùng lệnh baseline ở trên; giữ các cấu hình private cần thiết từ môi trường hiện có, không thay DB/weights. Không thực hiện rollback/restart AI trong phiên này.

Theo [checklist](REAL-DEVICE-CHECKLIST.md), dừng ở màn hình chọn dịch vụ/chuyển sang booking. Không nhấn tạo đơn, đặt cọc hoặc thanh toán. Chỉ đánh dấu REAL_DEVICE_VERIFIED sau khi người dùng thực hiện và ghi nhận kết quả.
