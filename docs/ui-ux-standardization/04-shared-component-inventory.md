# Shared component inventory

| Component / task | Initial issue | Implementation | Acceptance / evidence | Status |
|---|---|---|---|---|
| Mobile Button / Input / FeedbackState / Skeleton | Foundation đang sửa từ trước | Giữ nguyên runtime; thêm `.d.ts` khớp props optional và TextStyle | TS + consumer tests; không ghi đè file đang sửa | IN_PROGRESS |
| CustomerLoginForm | Form riêng, nhãn chỉ có placeholder | Dùng Input/Button chung; label, error, pending, Google, password toggle | 5 test login và browser web; device pending | NOT_VERIFIED |
| Customer OrderStatusBadge | Label/tone trùng và trạng thái lạ bị suy ra đang tìm | Dùng mapper chung đã có; text + tone, cho phép wrap | Order detail tests + 18 backend statuses | COMPLETED (component contract) |
| Worker SearchField | Hai search input khác nhau, nút xóa nhỏ | Dùng chung ở ServiceSearchInput/SupportSearchInput; 56dp input, 48dp clear, focus | Source/import check + existing suites; visual device pending | NOT_VERIFIED |
| AI banner / idle / scanning | Glow, gradient, loop không cần thiết | Bề mặt phẳng; shared Button; preview thật; bỏ animation vô hạn | Luồng chọn ảnh → xác nhận thiết bị → dịch vụ trong aiScanUi test | NOT_VERIFIED (native visual) |
| WalletBalanceCard | Green gradient, chữ quá nhỏ | Surface/border, text/tabular money, warning/success semantic | Existing wallet API hooks giữ nguyên; baseline test issue còn tồn tại | IN_PROGRESS |
| Booking style groups | Một stylesheet 790+ dòng, nhiều số tùy ý | 8 nhóm style ngắn qua facade `createBookingStyles` | Web/Android bundler; booking behavior tests | NOT_VERIFIED (native layout) |
| Admin LoginView / LoginForm / BrandingPanel | Dark decorative form, thiếu label/focus | Shared Web Input/Button; logo gốc; error persistent; responsive grid | 6 browser scenarios + 2 behavioral tests | COMPLETED (login presentation) |
| Admin catalog/support/finance confirmation components | Utility màu/size khác nhau | Migrate semantic utilities tại consumer; không chỉnh primitive đang được agent khác sửa | 104 test + Vite build | IN_PROGRESS |

Không tạo runtime chung giữa React Web và React Native. Không thêm component chỉ để đáp ứng danh sách mục tiêu. Kiểm kê đầy đủ component và import nằm trong `evidence/source-audit-20261210.json`; danh sách này không coi sự tồn tại của file là chức năng đã hoạt động.
