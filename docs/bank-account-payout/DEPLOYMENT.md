> **Cập nhật luồng lưu:** Thêm/sửa tài khoản chỉ cần nhập và xác nhận lưu; không phụ thuộc SMS hoặc bằng chứng/private storage. Catalog ngân hàng, database schema và encryption key vẫn cần sẵn sàng. Dữ liệu lưu là tự khai/chưa xác minh; không tự tạo quyền chi trả.

# Triển khai và rollback

## Configuration

- `BANK_ACCOUNT_ENCRYPTION_KEY`: 32 bytes base64 từ secret manager. Có thể tạo
  ngoại tuyến bằng `openssl rand -base64 32`, đưa trực tiếp vào secret store/.env
  không commit. Không ghi key vào log; backup an toàn. Thay key mà không re-encrypt
  sẽ làm mất khả năng đọc số tài khoản cũ.
- `BANK_ACCOUNT_MAX_ACTIVE=3`: giới hạn active tập trung.
- `BANK_EVIDENCE_RETENTION_DAYS=180`: hạn truy cập bằng chứng; phạm vi 7–3650 ngày.
  Cần cấu hình lifecycle xóa binary riêng trên private storage theo policy dự án.
- `ESMS_BANK_ACCOUNT_TEMPLATE`: nội dung SMS đã được nhà cung cấp chấp thuận,
  có placeholder `{code}`; không tự thay bằng mẫu đăng ký hoặc giả gửi thành công.
- eSMS API credentials/brandname và Cloudinary credentials: tái sử dụng cấu hình
  hiện có của Auth và Support. Không đưa secret vào báo cáo/source.

Ở lượt giai đoạn 1 trước yêu cầu mới, khóa local đã được sinh trong `.env` bị
Git ignore và migration `20261130010000_worker_bank_accounts` đã áp local.
Không in hoặc đưa giá trị key vào tài liệu. Bản mở rộng 030000 vẫn chưa áp DB dự án.

## Backup và migration — chỉ thực hiện khi người phụ trách yêu cầu riêng

Xác định target từ secret configuration, tránh in connection string. Trong môi
trường bảo vệ, cung cấp PGHOST/PGPORT/PGDATABASE/PGUSER và credentials qua secret
manager/pgpass; không đặt password trong command history:

```sh
pg_dump --format=custom --file=fixgo-before-bank.dump
pg_restore --list fixgo-before-bank.dump > fixgo-before-bank.manifest
```

Bảo vệ file backup/manifest, vì backup có dữ liệu cá nhân và dữ liệu mã hóa.
Xác minh restore trên một DB riêng trước khi thay đổi DB dự án.

Từ thư mục `server`, sau khi có yêu cầu triển khai và backup đã xác nhận:

```sh
npm run prisma:generate
npx prisma migrate status
npx prisma migrate deploy
```

`migrate deploy` có thể áp **mọi migration pending**, gồm task worker-services
đang phát triển song song. Phải review danh sách trước; không chạy lệnh này
máy móc. Không dùng `db push`, `migrate reset` hoặc `migrate dev` trên DB dùng chung.

Bank migrations cần theo thứ tự 010000 → 030000. Nếu bản đầu đã áp thì giữ nguyên
file/checksum; chỉ triển khai bản nâng cấp sau khi review. Có partial unique index
và CHECK trong SQL cần được giữ nguyên. Migration chỉ thay cấu trúc bank-related,
không đổi commission, Payment, Order FSM hoặc ví.

## Kiểm thử migration riêng

Tạo một database **mới, rỗng** local, tên `fixgo_bank_disposable_<suffix>`.
Cấp `BANK_DISPOSABLE_DATABASE_URL` qua environment không in giá trị, rồi:

```sh
npm run test:bank-accounts:disposable
```

Script từ chối DB khác hoặc DB đã có bảng, không reset schema, chỉ chạy forward
baseline + bank migrations, kiểm tra no-drift, giữ fixture user cũ và integration
suite. Không chạy rollback hoặc xóa DB. Việc dọn DB test sau này do người quản lý
môi trường thực hiện theo quy trình của họ.

## Sau triển khai

1. Kiểm tra schema/migration status và default unique index. Backend tự bổ sung catalog ngân hàng còn thiếu; có thể chạy `npm run banks:seed` riêng (không chạy seed tổng).
2. Admin → Ngân hàng của thợ → Danh mục: cấu hình ngân hàng thật được hỗ trợ;
   chỉ điền độ dài tài khoản nếu có quy tắc tin cậy.
3. Dùng tài khoản test, kiểm tra upload private/URL expiry, OTP FixGo, pending,
   admin proof review, default/inactive và notification đúng owner.
4. Kiểm tra ứng dụng native, màn nhỏ/font lớn, background/session switch.
5. Không chuyển tiền thật, không dùng adapter payment giả lập để xác nhận payout.

## Rollback

Ưu tiên rollback application bằng feature disable/ẩn route, giữ nguyên additive
schema và dữ liệu. Không drop bảng đang có dữ liệu hoặc được tham chiếu bởi lịch
sử. File `rollback/worker_bank_accounts.sql` là bản giai đoạn 1, **không dùng trực
 tiếp sau nâng cấp multi-account**. Nếu phải rollback dữ liệu: dừng ghi, backup
hiện trạng, xác định phạm vi/khả năng mất dữ liệu, có phê duyệt riêng và restore
backup đã xác minh vào target phù hợp. Không tự chạy rollback trong task này.
