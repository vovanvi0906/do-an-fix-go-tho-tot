# USER ACCEPTANCE TEST (UAT) & STARTUP GUIDE — FIXGO MANAGER

## 1. Hướng dẫn khởi động hệ thống tại local
1. **Database & Redis**: Đảm bảo PostgreSQL (`ondemand_db` cổng `5432`) và Redis (`6379`) đang chạy.
2. **Backend NestJS (cổng 3000)**:
   ```bash
   cd /home/vanvi/Work/do-an-fix-go-tho-tot/server
   npm run dev
   ```
3. **AI Service (cổng 8000)**:
   ```bash
   node /home/vanvi/Work/do-an-fix-go-tho-tot/scripts/start-usb-ai.cjs
   ```
4. **Admin Web (cổng 5173)**:
   ```bash
   cd /home/vanvi/Work/do-an-fix-go-tho-tot/client
   npm run dev -- --strictPort
   ```
5. Truy cập `http://localhost:5173/login` bằng tài khoản quản trị (`role = ADMIN`).

## 2. Kịch bản nghiệm thu người dùng (Manual UAT Checklist)
| STT | Chức năng | Thao tác kiểm thử | Kết quả kỳ vọng |
|---|---|---|---|
| 1 | Sidebar & Điều hướng | Kiểm tra 6 nhóm menu, bấm thu gọn sidebar, mở trang con | Giữ trạng thái collapse khi reload, Breadcrumb hiển thị đúng, badge đếm đúng DB |
| 2 | Tổng quan hệ thống | Truy cập `/admin/dashboard`, chuyển `Hôm nay / 7 ngày / 30 ngày` | Phân biệt rõ `GMV` và `Hoa hồng đã ghi nhận`, hàng đợi link tới đúng trang xử lý |
| 3 | Hoa hồng & Chiết khấu | Mở `/admin/commissions`, lọc thời gian, xem chi tiết 1 dòng, bấm `Xuất CSV` | Tỷ lệ 15%, phân biệt dự kiến vs ghi nhận vs đã trừ ví, tải CSV có UTF-8 BOM |
| 4 | Khiếu nại & Tranh chấp | Mở `/admin/disputes`, kiểm tra cảnh báo đơn `DISPUTED` (nếu có), mở chi tiết & chuyển `Đang xem xét` | Hiển thị bằng chứng đơn hàng/thanh toán, `ConfirmDialog` khi đóng/giải quyết |
| 5 | Thanh toán & Ví tiền | Mở `/admin/payments`, duyệt lần lượt 8 tab (`Tổng quan` -> `Đối soát ledger`) | `Đối soát ledger` phát hiện lệch `+500.000đ` ở ví seed dạng chỉ đọc |
| 6 | Quản lý góp ý | Mở `/admin/feedback`, lọc theo ngày, click góp ý, đánh dấu đã đọc hoặc phản hồi | Pagination hoạt động, trạng thái cập nhật từ `NEW` -> `READ` -> `REPLIED` |
| 7 | Quản lý đơn hàng | Mở `/admin/orders`, mở chi tiết 1 đơn, thử chuyển trạng thái | Hiển thị giá dự kiến/cuối, thanh toán, hoa hồng, ảnh; không cho nhảy cóc FSM |
| 8 | Người dùng & Thợ | Mở `/admin/users` -> icon mắt chi tiết -> `/admin/users/:id`; mở `/admin/workers` -> chi tiết | Xem lịch sử đơn/hỗ trợ, khóa/mở khóa tài khoản có confirm; ví thợ & ngân hàng che số |
| 9 | Danh mục & Cài đặt | Mở `/admin/categories` (thử bấm xóa đối tượng), mở `/admin/settings` | Xóa đối tượng dùng `ConfirmDialog` (không `window.confirm`); lưu cấu hình có confirm |
| 10 | Quản lý AI | Mở `/admin/ai01`, kiểm tra card AI Monitor & Model Registry | Trạng thái AI Service live, 4 model phân tách `SERVING` vs `ACCEPTANCE_FAILED` |
| 11 | Báo cáo & Thống kê | Mở `/admin/reports`, đổi bộ lọc ngày | Không còn số `+28.4%`/`+15.8%` giả; tách GMV vs Hoa hồng |
