# Danh mục ngân hàng Việt Nam

Đã bổ sung snapshot 65 lựa chọn ngân hàng/chi nhánh từ danh mục công khai
[VietQR Bank API](https://www.vietqr.io/api-bank), lấy ngày 30/11/2026 từ
`https://api.vietqr.io/v2/banks`. Loại ví điện tử, công ty tài chính và các thương
hiệu số trùng ngân hàng mẹ; không coi transferSupported=0 là ngân hàng ngừng hoạt
động (đó là khả năng VietQR, không phải trạng thái giấy phép).

Tên thương hiệu BVBank và VCBNeo được đối chiếu tại [BVBank](https://bvbank.net.vn/)
và [VCBNeo](https://vcbneo.com.vn/Pages/About.aspx?ab=0); vẫn tìm được bằng tên cũ.
Snapshot là dữ liệu tham chiếu ứng dụng, không phải danh sách giấy phép chính thức
hoặc bảo đảm tình trạng hoạt động vĩnh viễn. Cần review cập nhật khi ngân hàng đổi tên.

- `vietnam-banks.catalog.js`: metadata công khai đã kiểm tra, không chứa dữ liệu người dùng.
- `BankCatalogBootstrap`: thêm các mã còn thiếu khi backend khởi động.
- `npm run banks:seed` trong `server`: nạp lại thủ công, idempotent.
- Không thay ID, trạng thái admin tắt, nhãn hoặc quy tắc độ dài đã cấu hình.
- Không dùng seed tổng của dự án, không reset DB, không thay schema/migration.
- API `/banks` trả row đã lưu cùng shortName/aliases để tìm kiếm; app không có
  switch/list ngân hàng giả với ID không được backend chấp nhận.
- Picker mở ra hiện ngay danh sách có cuộn; tìm theo thương hiệu/mã/tên có hoặc
  không dấu. Các tên đầy đủ dài được xuống dòng.
- Không gửi số tài khoản hoặc gọi API xác minh/chuyển tiền tới VietQR; không có
  dependency mạng runtime để mở danh sách (snapshot được đóng gói trong backend).

Admin vẫn có thể bổ sung hoặc tắt ngân hàng trong catalog. Việc nạp mặc định giữ
nguyên các cấu hình đó khi backend khởi động lại.
