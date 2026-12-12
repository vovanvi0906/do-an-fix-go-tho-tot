# Báo cáo bàn giao UI/UX — 10/12/2026

**Trạng thái toàn nhiệm vụ: IN_PROGRESS.** Đã triển khai một đợt chuẩn hóa diện rộng và kiểm tra phần có thể thực hiện an toàn; chưa thể tuyên bố toàn bộ màn hình đạt Definition of Done.

1. **Kết quả:** semantic token adoption, UI chung được dùng thật ở login/AI/support/approval, booking styles được chia nhỏ, trạng thái đơn và biểu diễn số tiền rõ hơn; không commit/push.
2. **Khảo sát:**885 module source và88 route declarations (Customer 32,Worker 24,Web 32; gồm redirect/DEV/non-admin). Inventory cũ139 module không đồng nghĩa139 screen. Import graph là kiểm tra tĩnh.
3. **Màn hình chuẩn hóa có visual evidence:** Admin login; login Customer/Worker có kiểm tra React Native Web. Có12 tình huống browser tổng cộng. Không đếm việc đổi token thành màn hình native đã hoàn tất; mọi native screen vẫn NOT_VERIFIED trên thiết bị.
4. **Tokens:**23 semantic colors light/dark ở native,light CSS đồng bộ; spacing/radius/typography/control/icon/motion/focus adapters hiện có được áp dụng. Thêm declarations typed; không ghi đè foundation của phiên trước.
5. **Components:** CustomerLoginForm,OrderStatusBadge,Worker SearchField,Admin LoginView; dùng lại Button/Input/Skeleton/FeedbackState; refactor AI banner/capture,WalletBalanceCard và booking style groups. Xem04-shared-component-inventory.md.
6. **Customer:** login,AI,booking,orders/profile/settings/feedback/service consumers được cập nhật. Bỏ địa chỉ mẫu và deadline20 phút suy đoán; finalPrice0 không mất; load failure có retry. Auth/booking/AI contracts giữ nguyên.
7. **Worker:** input/button/text/token migration trong jobs,evidence,timer,wallet,bank,services,support/auth. Mapper trạng thái thay label riêng. Không đổi income,threshold,readiness,state transition hay wallet writes.
8. **Admin:** login responsive/keyboard/error đã kiểm tra;47 supporting modules có utility migration. Shell/primitives/main pages nhiều file đang được bảo vệ, cần tích hợp tiếp sau.
9. **File thay đổi:** `evidence/change-manifest-20261210.json` và `git diff --stat` (diff toàn workspace gồm cả thay đổi có trước; không nhận các thay đổi này là của phiên hiện tại). Protected baseline và final integrity report phân định ownership.
10. **Kiểm tra:** Customer249 assertions pass nhưng exit1 do late socket logging có sẵn;Worker316 pass/7 fail như baseline;Admin104 pass;Customer tscpass;Worker10 lỗi route legacy;Vite/web export/Android JS bundle pass. Không có lint script. Xem10-test-report.md.
11. **Lỗi có trước:** Admin mock auth fallback khi mất mạng;Worker legacy typed routes và7 failing assertions;Jest socket lifecycle;legacy raw styles/UI assumptions.
12. **Blockers:** các file code có thay đổi từ trước không được ghi đè;không có native device;không có phiên Admin được dùng để kiểm thử authenticated journeys. Các phần này giữ BLOCKED/NOT_VERIFIED.
13. **Quyết định:** giữ styling architecture/dependencies/routes/semantics;React/RN adapters riêng;giữ dark preference;logo gốc được tái sử dụng;giữ camera/dedicated brand asset colors có lý do;không bẻ enums/FSM vì UI. Stylesheet helper `app/index.styles.js` chuyển về feature auth vì không phải screen có default export. Các screen monolithic còn lại giữ handler/business code với sizefile exception để tránh rewrite nghiệp vụ;backlog tách tiếp được ghi rõ.
14. **Còn lại:** tích hợp protected UI với owners;review từng screen trên thiết bị;kiểm tra dark/large font/permissions/offline/critical journeys;remediate auth fallback ở nhiệm vụ auth riêng;hoàn tất legacy styles/mock assumptions. Xem11-remaining-issues.md và route audit.
15. **Kiểm tra trên máy thật:** theo hướng dẫn bên dưới.

## Hướng dẫn kiểm tra thiết bị thật

- Dùng backend và tài khoản test được cấp. Không dùng Admin mock login fallback. Không chạy migration/seed/reset để kiểm thử UI.
- Customer: `cd customer-app && npm run start:debug`. Worker: `cd worker-app && npm run start:debug`. Dùng development build tương thích các native modules hiện có; không mặc định Expo Go hỗ trợ Face ID.
- Nếu dùng thiết bị Android qua USB, xác nhận `adb devices -l`, cấu hình reverse theo thiết bị/môi trường trong `.agents/SETUP_AND_RUN.md` và docs/mobile-debugging.md. Hướng dẫn Customer cũ có trường hợp reverse8083→8081; kiểm tra port của phiên thật trước khi dùng. Không sửa IP/env của người khác đang chạy.
- Kiểm tra login và lỗi/pending, font lớn150–200%, thanh điều hướng/safe area, keyboard, tiếng Việt dài ở màn nhỏ; chụp ảnh thật cho mỗi trạng thái.
- Với đơn test: chọn dịch vụ/AI uncertainty→booking→matching→travel→BEFORE→quote→work→AFTER→acceptance→direct payment. Sau mỗi thao tác kiểm tra snapshot server; không coi local state/toast là bằng chứng thành công.
- Worker: kiểm tra offer expiry thật,camera/GPS denied,foreground/background,reconnect,Face ID server confirmation,available/pending wallet. Admin: kiểm tra narrow sidebar,table overflow/keyboard,filter/page retention,confirmation,RBAC và mutation conflict với backend test.
- Lưu ảnh/checklist vào evidence và chỉ đổi task sang COMPLETED khi acceptance criteria cùng bằng chứng tương ứng đã đủ.
