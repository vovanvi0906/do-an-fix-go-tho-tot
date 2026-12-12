# Customer App progress

32 route entries đã kiểm kê; có route legacy dành cho worker trong Customer app. Không xóa hoặc đổi đường dẫn đang hoạt động.

| ID | Scope / files | Initial issue → solution | Acceptance criteria | Status / evidence |
|---|---|---|---|---|
| C-01 | `app/index.jsx`, `CustomerLoginForm.jsx`, `customerLogin.styles.js` | Login xanh đặc, thiếu label → canvas/surface, logo gốc, shared controls, field error và font fallback | 5 login tests; form không gửi khi thiếu trường; navigation cũ giữ nguyên | Tests pass; native NOT_VERIFIED |
| C-02 | Home AI banner + capture steps | Trang trí dày → bề mặt phẳng, CTA có tên rõ, mô tả giới hạn AI | Giữ image selection, focus crop, target confirmation, service selection | aiScanUi pass; native NOT_VERIFIED |
| C-03 | Booking route + `booking*.styles.js` | Arbitrary metrics, footer không dùng insets → token và bottom safe area | Không đổi payload, schedule window, matching; CTA không che nội dung | Bundle/tests; native keyboard NOT_VERIFIED |
| C-04 | Orders history/detail + OrderStatusBadge | Label khác nhau, state lạ bị hiểu là searching; countdown 20 phút suy đoán | Mapper dựa enum backend; bỏ suy đoán deadline; giữ guards/mutations | Added zero/status/deadline tests pass |
| C-05 | History error and amount/address | Lỗi tải bị nuốt, địa chỉ mẫu, zero bị mất | Error/retry persistent; giữ cache khi refresh lỗi; missing ≠ zero; bỏ địa chỉ mẫu | Unit/static coverage; real API unavailable journey NOT_VERIFIED |
| C-06 | Profile/settings/feedback/service price/auth UI | Text nhỏ, spacing/radius tùy ý | Token migration và profile label wrap, logout CTA 52dp | Static + suites; per-screen native review TODO |
| C-07 | Legacy monolithic screens | Còn raw colors, tiny inline controls, mock assumptions | Cần từng màn hình và thiết bị; không đánh dấu xong từ codemod | TODO / see audit |

`app/index.styles.js` là stylesheet helper nằm trong thư mục route và không có default screen export. Đã chuyển helper sang feature auth; giữ nguyên route `/`. Đây không phải xóa một màn hình hoạt động.

Chưa xác minh: camera/gallery permission denial trên máy thật, booking restore, GPS stale/reconnect, quote conflict, acceptance, paid confirmation, cold start và Vietnamese font scaling trên Android/iOS.
