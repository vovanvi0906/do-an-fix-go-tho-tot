# Hành trình thợ đến khách — triển khai và nghiệm thu

## Phạm vi đã triển khai

Luồng nhận thợ hiện dùng GPS + ghim khách xác nhận + địa chỉ khách tự nhập. Không gọi API tra địa chỉ và không cần key bản đồ cho luồng đặt lịch này.

- Khách chọn/kéo ghim nhận thợ và xác nhận trước khi đặt lịch tiêu chuẩn. Đổi địa chỉ yêu cầu xác nhận ghim lại. Payload đặt đơn dùng chính tọa độ đã xác nhận; địa chỉ/số nhà và ghi chú giữ nguyên trong đơn.
- Thợ chọn xe máy (mặc định) hoặc ô tô trước khi bắt đầu. Phương tiện lưu vào đơn.
- Google Maps mở bằng URL `api=1`, `destination`, `travelmode=two-wheeler` cho xe máy, `driving` cho ô tô, và `dir_action=navigate`. Không cần API key cho việc mở ứng dụng bản đồ. Google Maps quyết định khả năng dẫn đường thực tế trên thiết bị/khu vực.
- Không dùng tuyến OSRM ô tô cho đơn xe máy. Khi chưa có provider xe máy, FixGo chỉ hiển thị GPS/vệt đã đi và thông báo chưa có tuyến/ETA xe máy; Google Maps cung cấp dẫn đường ngoài app.
- GPS theo đơn có thời điểm ghi nhận và độ chính xác. Máy chủ xác thực thợ phụ trách đang di chuyển, bỏ bản tin cũ/trùng, giới hạn ghi mỗi 3 giây, từ chối GPS quá 120 giây, vượt tương lai 30 giây hoặc sai số trên 100 m.
- Lưu GPS vào `order_travel_locations`. Snapshot trả tối đa 1.000 điểm gần nhất theo thợ hiện được phân công. Vệt GPS là mẫu vị trí thực tế, không phải hình học đã map-match lên đường. Khoảng mất mẫu trên 30 giây tách thành các đoạn, tránh nối xuyên khu vực không có dữ liệu.
- HTTP hỗ trợ tác vụ nền và kết nối lại; Socket.IO thông báo điểm mới. Redis chuyển thông báo giữa backend instances. Khách polling bổ sung 15 giây/lần khi app hoạt động.
- Tracking do authenticated worker layout quản lý. Đổi màn hình không dừng watcher; mở lại app, reconnect và trạng thái đơn kích hoạt khôi phục. Đến nơi/hủy đơn/logout dừng chia sẻ; backend luôn từ chối GPS sau trạng thái di chuyển.
- Task vị trí nền được đăng ký tại module scope. Chỉ bật sau khi có quyền background. Có nút cấp quyền riêng và thông báo Android foreground service.
- Bản đồ WebView tạo một lần, cập nhật marker/đường bằng JavaScript, giữ mức zoom của người dùng. Nét xanh dương là tuyến dự kiến; nét xanh lá đứt là vệt GPS đã ghi nhận.
- GPS quá 60 giây hoặc mất mạng được đánh dấu, không hiển thị ETA như dữ liệu hiện thời. Lỗi routing không dựng tuyến thẳng giả. Tuyến ô tô được tính lại khi di chuyển đủ xa/lệch tuyến, có giới hạn tần suất.
- “Đã đến nơi”: GPS tối đa 90 giây và trong 200 m. Nếu không đạt, thợ nhập lý do ít nhất 10 ký tự; lý do có tiền tố `[ARRIVAL_OVERRIDE]` được lưu trong lịch sử trạng thái hiện có.

## Cấu hình và triển khai

1. Backend: `cd server && npx prisma migrate deploy && npm run prisma:generate && npm run build`.
2. Database local đã áp dụng migration `20261212010000_order_travel_tracking` trong phiên triển khai này; không cần chạy lại riêng SQL.
3. Khởi động lại backend và cả hai Metro bundler. App native cần cấu hình `expo-location` background và `expo-task-manager` (dự án đã có). Nếu bản đang cài chưa có cấu hình đó, build lại worker-app và cấp quyền vị trí “Luôn cho phép”.
4. URL tùy chọn `EXPO_PUBLIC_MOTORCYCLE_ROUTING_URL` trên **cả hai app** phải trỏ đến dịch vụ tương thích OSRM Route API, thực sự cấu hình profile xe máy. Không đặt URL ô tô vào biến này. Không đặt khóa bí mật trong biến `EXPO_PUBLIC_*`.
5. `EXPO_PUBLIC_ROUTING_URL` giữ vai trò endpoint OSRM ô tô. Tuyến ưu tiên thời gian theo dữ liệu của provider, không chứng nhận ngắn nhất theo km hoặc có giao thông trực tiếp.
6. Backend và app GPS mới phải phát hành cùng nhau: bản tin socket cũ thiếu `accuracy`/`capturedAt` không còn được chấp nhận.

## Chưa được xác nhận

- Chưa có tài khoản/provider tính tuyến xe máy trong FixGo. Chưa thể nghiệm thu tuyến dự kiến và ETA xe máy ngay trong app.
- Chưa nghiệm thu đi đường trên hai điện thoại. Không đánh dấu hoàn thành 100% trước các phép thử dưới đây.
- Hệ điều hành có thể hạn chế background/force-stop, đặc biệt khi tắt nguồn, cưỡng bức dừng hoặc hạn chế pin. Giao diện khách đánh dấu dữ liệu GPS cũ thay vì giả lập di chuyển.
- TypeScript toàn worker-app có các lỗi route cũ trong `HomeScreen.tsx` và `useSelectServiceWizard.ts`, ngoài phạm vi hành trình.

## Checklist hai điện thoại

| Tình huống | Kết quả cần kiểm tra | Trạng thái |
|---|---|---|
| Khách đặt đơn tại ghim khác vị trí hiện tại | Địa chỉ/ghim đúng và Google Maps thợ mở đúng điểm đó | Chưa chạy thực địa |
| Đổi chữ địa chỉ sau khi chọn ghim | Phải xác nhận lại ghim trước khi đặt | Chưa chạy thiết bị |
| Thợ bắt đầu di chuyển | Khách nhận GPS của đúng đơn, thấy dấu thời gian | Chưa chạy thực địa |
| Thợ rời màn chi tiết / mở lại đơn | Không mất GPS, không nhân watcher | Chưa chạy thiết bị |
| Mở Google Maps chế độ xe máy | Đúng đích, chế độ xe máy nếu khu vực/thiết bị hỗ trợ | Chưa chạy thiết bị |
| Khóa màn hình / chuyển ứng dụng 3–5 phút | Background có quyền thì GPS tiếp tục; không có quyền thì khách thấy GPS cũ | Chưa chạy thiết bị |
| Tắt mạng 2 phút rồi bật | Không phát lại GPS cũ; vị trí mới khôi phục; vệt tách ở khoảng mất mẫu | Chưa chạy thực địa |
| GPS bị tắt / từ chối quyền | Có thông báo, nút cài đặt hoặc bật lại; không marker giả | Chưa chạy thiết bị |
| Đi lệch tuyến ô tô/provider xe máy đã cấu hình | Tính lại có giới hạn; không đổi zoom bản đồ liên tục | Chưa chạy thực địa |
| Đường một chiều / cầu / hẻm / đường cấm xe máy | Đối chiếu tuyến provider và biển báo thực tế | Chưa chạy thực địa |
| Thợ xác nhận đến gần khách | Trạng thái hai bên cập nhật và dừng chia sẻ hành trình | Chưa chạy thực địa |
| GPS lệch / khách đón đầu hẻm | Bắt buộc lý do, lý do xuất hiện trong tiến trình đơn | Chưa chạy thiết bị |
| Hủy đơn hoặc logout | Không gửi tiếp GPS; người ngoài đơn không xem được lịch sử | Chưa chạy thiết bị |

## Kiểm tra tự động

- Backend unit tests: travel-domain, order-travel-gateway; hồi quy cancellation/accept-completion/presence.
- `cd server && node scripts/test-travel-disposable.cjs`: tạo PostgreSQL riêng, kiểm tra quyền, bản tin cũ/trùng, ghi đồng thời và dừng nhận sau arrival/cancellation; tự xóa database tạm.
- Customer: bookingPin, bookingForm, travelSnapshot, travelRoute, routingService, orderDetailActions.
- Worker: travelTracking, travelNavigation, orderFsm, workFinishFlow, loginWorker, backgroundAvailabilityManager.

Nguồn đối chiếu: [Google Maps URLs](https://developers.google.com/maps/documentation/urls/get-started), [Expo Location](https://docs.expo.dev/versions/v52.0.0/sdk/location/), [OSRM Route service](https://project-osrm.org/docs/v5.24.0/api/#route-service).
