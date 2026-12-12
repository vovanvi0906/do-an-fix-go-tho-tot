# Admin Web progress

32 route declarations đã thống kê, gồm index/redirect, DEV AI lab và non-admin surfaces. Các route `/admin/*` thực tế và screen files nằm trong `evidence/source-audit-20261210.json`.

| ID | Scope | Initial issue → solution | Acceptance criteria | Status |
|---|---|---|---|---|
| A-01 | `/login` | Dark/glass/gradient, thiếu persistent label → clean two-column layout, logo gốc, shared controls | Five widths + CSS zoom; keyboard; pending/error/retain fields | COMPLETED for presentation; auth E2E NOT_VERIFIED |
| A-02 | Catalog / hierarchy components | Spacing/colors/radii thiếu nhất quán → semantic utilities | Existing handlers và API params không đổi; build/tests | IN_PROGRESS, visual authenticated route pending |
| A-03 | Support | Table text/status/filter/detail consistency | Semantic utilities; ticket-code button truy cập bằng keyboard; actual pagination giữ nguyên | Unit/build; authenticated visual NOT_VERIFIED |
| A-04 | Worker/service review + confirmations | Component style lệch | Token utilities; giữ reason/confirmation/RBAC contracts | Unit/build; visual NOT_VERIFIED |
| A-05 | Analytics / finance / feedback supporting UI | Utility colors và text nhỏ | Consistent supporting surfaces; missing money = `—`, zero = `0 ₫` | Unit/build; business reconciliation NOT_VERIFIED |
| A-06 | Sidebar, shell, primitives, main orders/dashboard/payments/settings pages | Concurrent dirty files | Không ghi đè code của phiên khác | BLOCKED for direct integration |

Không đăng nhập bằng tài khoản giả để chụp Admin. Browser test chỉ mở trang login và kiểm tra lỗi phía UI; không gửi thông tin đăng nhập. Nhánh mock login khi mất mạng tồn tại từ trước trong LoginPage, được giữ nguyên theo giới hạn không đổi authentication; đã ghi P0 trong remaining issues. Không dùng nhánh này để chứng minh chức năng Admin.

Không tạo sorting/filtering/pagination giả; giữ các API/query hiện tại. Sidebar/navigation routes được giữ nguyên.
