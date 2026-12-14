# Tích hợp tra địa chỉ tùy chọn — đang tắt

**Lựa chọn hiện tại:** GPS đặt ghim, khách tự nhập địa chỉ và xác nhận điểm tại cổng nhà. Màn đặt lịch không tra địa chỉ, không hiện gợi ý và không gọi VIETMAP hoặc geocoder thiết bị. `MapsModule` không được nạp trong backend. Không cần API key cho luồng này.

Các phần bên dưới ghi lại mã tích hợp tùy chọn từ lần thử trước. Chúng không mô tả luồng đang hoạt động. Chỉ bật lại khi người dùng chủ động đổi phương án.

## Hành vi của tính năng tùy chọn (hiện không dùng)

- Nhập địa chỉ nhận thợ rồi bấm **Tìm địa chỉ này trên bản đồ**. Chỉ gửi yêu cầu khi người dùng bấm tìm.
- Có tối đa 5 kết quả, ưu tiên quanh ghim hiện tại. Kết quả có số nhà khác được đánh dấu; kết quả xa ghim trên 5 km cũng được cảnh báo.
- Khách chọn một kết quả để lấy tọa độ và di chuyển ghim. Không tự chọn kết quả đầu, không ghi đè địa chỉ khách đã nhập.
- GPS tiếp tục là một lựa chọn độc lập, có sai số và kiểm tra độ mới của mẫu.
- Tra địa chỉ từ GPS/ghim chỉ cập nhật **Địa chỉ gợi ý**, kèm nguồn `© VIETMAP` hoặc `Dịch vụ địa chỉ của thiết bị`.
- Khi chưa cấu hình VIETMAP, tìm kiếm/tra ngược có thể dùng geocoder của hệ điều hành. Kết quả này được ghi rõ chưa xác minh số nhà. Nếu VIETMAP đã cấu hình nhưng lỗi, app hiển thị lỗi thay vì âm thầm đổi nguồn.

## Provider và API

Backend dùng VIETMAP Autocomplete v4 → Place v4 khi khách chọn; Reverse v4 khi tra ghim. API key chỉ nằm tại backend.

| Route (JWT bắt buộc) | Body | Kết quả |
|---|---|---|
| POST `/api/maps/search` | `text`, `lat?`, `lng?` | Danh sách reference ID và nhãn địa chỉ; chưa gọi Place |
| POST `/api/maps/place` | `referenceId` | Tọa độ và địa chỉ từ kết quả đã chọn |
| POST `/api/maps/reverse` | `lat`, `lng` | Các địa chỉ gần ghim và khoảng cách tới ghim |

- Validate DTO rõ ràng cho JS controller với `@Bind`, giới hạn input và tọa độ.
- Timeout provider 7 giây, cache bộ nhớ tối đa 500 mục trong 60 giây, giới hạn theo người dùng và loại thao tác.
- Không trả URL chứa `apikey` hoặc lỗi nguyên bản của provider về client.
- `houseNumberMatched` chỉ đối chiếu số nhà trong chuỗi kết quả, không chứng nhận cửa nhà hoặc vị trí đã khảo sát.

Nguồn đặc tả: [VIETMAP Search & Geocoding](https://maps.vietmap.vn/docs/assets/agents/search-geocoding.txt), [Quickstart](https://maps.vietmap.vn/docs/map-api/quickstart/).

## Kích hoạt

Người dùng xác nhận chưa có API key. Chưa gọi được provider thật trong phiên này.

1. Đăng ký [VIETMAP Services key](https://maps.vietmap.vn/docs/map-api/console/register-api-key/).
2. Thêm vào `server/.env`:
   ```dotenv
   VIETMAP_API_KEY=<services-key-của-bạn>
   ```
3. Nếu quyết định dùng lại tính năng này, đăng ký `MapsModule` trong `server/src/app.module.js`, nối lại giao diện tìm kiếm và khởi động lại backend để nạp biến môi trường. Không đặt key vào `EXPO_PUBLIC_*`, code app, log hoặc Git.
4. Reload customer-app. Không cần migration database cho phần tìm kiếm địa chỉ.
5. Chạy trong `server`:
   ```bash
   node scripts/check-vietnam-address.cjs
   ```
   Script chỉ đọc dữ liệu provider, tìm tối đa 3 ứng viên, đối chiếu Place và Reverse, không ghi vào đơn và không tự chứng nhận tọa độ chính xác.

## Đối chiếu 306 Lê Đức Thọ

- Truy vấn kiểm tra: `306 Lê Đức Thọ, Gò Vấp, Hồ Chí Minh`.
- Báo cáo [VIETMAP](./vietmap-306-verification.json): `NOT_CONFIGURED`, `verified: false` vì thiếu Services key.
- Báo cáo [thiết bị](./device-306-verification.json): probe qua app không hoàn tất trong 30 giây, chưa thu được ứng viên để đối chiếu.
- Không có tọa độ cửa nhà chuẩn để tự khẳng định kết quả đúng. Cần chọn kết quả thật của provider, đối chiếu số nhà/đường/khu vực và kiểm tra ghim ở cổng nhà trên điện thoại.
- Fixtures tọa độ trong unit tests chỉ kiểm thử logic và định dạng response; không phải dữ liệu định vị số 306.

## Kiểm thử

- Backend: `npm test -- --runInBand --runTestsByPath src/modules/maps/maps.spec.js`.
- Customer: addressSearchService, bookingAddressSearch, bookingLocation, bookingPin, bookingForm.
- Bao phủ: focus ưu tiên gần ghim, giữ nguyên ref ID, gọi Place sau chọn, số nhà 306 khác 306/5, giữ địa chỉ nhập, request cũ bị hủy, fallback chỉ khi thiếu cấu hình, nguồn dữ liệu và che khóa API trong lỗi.
