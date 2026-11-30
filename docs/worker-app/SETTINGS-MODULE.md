# Settings module — kết quả triển khai

## Current Implementation Analysis

Worker dùng Expo SDK 52, Expo Router, Zustand, AsyncStorage, expo-location,
expo-camera. Profile đã có route `/common/settings`. Bản Settings có sẵn trong
working tree chỉ lưu state riêng từng hook, không nối vào luồng nhận đơn, bỏ qua
lỗi storage và chưa kiểm tra GPS. Tiếp tục phát triển trên bản này, không reset.

`components/layout` ban đầu là placeholder; không có ScreenContainer/ScreenHeader.
Nay bổ sung hai component dùng safe-area, header quay lại, scroll và khoảng đệm đáy.
Màu và typography lấy từ WorkerUI của các tab chính. Không dùng Sites vì đây là
ứng dụng React Native trong repository.

Home nhận `order.new` và `order.taken` qua socket; popup, countdown và trạng thái
nhận đơn thuộc Home. Notifications tổng hợp đơn từ API, chưa có inbox/push service
hoặc API preferences. Schema không có notification preferences. Auth có reset
password bằng OTP nhưng chưa có change-password bằng mật khẩu hiện tại. Không
thấy privacy policy chính thức, dynamic theme hoặc i18n hoàn chỉnh.

Có thay đổi FaceStatus đồng thời trong Home; giữ nguyên, phần tích hợp Settings
chỉ thêm import và lời gọi useIncomingOrderAlert. Không sửa backend/schema/FSM.

## Implementation Summary và Architecture Decisions

- Settings có nhóm thông báo, âm/rung, quyền ứng dụng, bảo mật/dữ liệu và metadata.
  Không có switch theo loại hoặc nút trỏ tới tính năng chưa hỗ trợ.
- Zustand dùng chung cho Settings và Home; chỉ whitelist boolean cho âm/rung.
  Storage versioned ở cấp thiết bị, không chứa preference riêng theo tài khoản.
  Không nhập các key settings cũ theo user vì chúng chưa có hành vi runtime.
- Load có lỗi/thử lại; chặn ghi trước hydrate hoặc khi đọc lỗi. Ghi một lần tại
  một thời điểm, disable switch khi ghi, rollback nếu lỗi. Không gửi API preferences.
- Âm báo WAV được tạo riêng cho app, expo-av phát một lần; rung React Native một
  lần 400ms. Dedupe theo orderId, reset khi đổi tài khoản; dọn âm/rung khi đóng
  offer, nhận đơn, có conflict, background hoặc unmount. Không loop, không đổi
  payload/countdown/FSM. Audio failure không chặn popup. Không bật phát nền hoặc
  ép phát qua silent mode iOS. Cần kiểm tra ringer/DND của Android trên thiết bị.
- Permission service tách khỏi presentation: đọc từng quyền độc lập, GPS service
  riêng, request hoặc mở system settings tùy trạng thái; refresh khi foreground.
  Không yêu cầu background location. Web hướng dẫn quản lý quyền trình duyệt.
- expo-notifications chỉ để đọc/request quyền OS; tạo channel Android khi request
  quyền để hỗ trợ Android 13+. Không đăng ký push token, không tuyên bố có push.
- Phiên bản/build từ expo-application và expo-constants; logo dùng asset sẵn có.

## Trạng thái SET-01 đến SET-20

| Task | Status | Kết quả / dependency |
|---|---|---|
| SET-01 | DONE | Screen, header/back, nhóm danh sách, safe area, scroll |
| SET-02 | PARTIAL | Bảo toàn popup nhận đơn; chưa có backend preferences/push để tắt theo loại |
| SET-03 | BLOCKED | Thiếu API thông báo công việc; dữ liệu công việc vẫn đồng bộ như cũ |
| SET-04 | BLOCKED | Thiếu API preferences thu nhập; không sửa payment/commission |
| SET-05 | BLOCKED | Chưa có kênh thông báo hệ thống và policy cảnh báo bắt buộc |
| SET-06 | DONE | Âm báo đơn mới, lưu thiết bị, tích hợp offer thực tế |
| SET-07 | DONE | Rung một lần, lưu thiết bị, dedupe và cleanup |
| SET-08 | DONE | Foreground location permission và GPS service thực |
| SET-09 | DONE | Camera permission thực, request/settings/foreground refresh |
| SET-10 | DONE | Quyền notification OS thực, cảnh báo denied, phân biệt push |
| SET-11 | DONE | Sáng/Tối/Theo hệ thống, lưu thiết bị, theme dùng chung toàn bộ navigation |
| SET-12 | NOT APPLICABLE | Ẩn chọn ngôn ngữ; cần i18n toàn app trước |
| SET-13 | BLOCKED | Chưa có API đổi mật khẩu authenticated và account capability |
| SET-14 | NOT APPLICABLE | Chưa có cache manager phân loại dữ liệu tạm an toàn; không xóa AsyncStorage/uploads |
| SET-15 | BLOCKED | Thiếu chính sách riêng tư chính thức |
| SET-16 | DONE | Logo, tên, version/build từ configuration/native metadata |
| SET-17 | PARTIAL | Local persistence hoàn thành; đồng bộ account preferences cần backend |
| SET-18 | DONE | Profile → Settings, quay lại, guard tài khoản thợ |
| SET-19 | DONE | Loading/saving/read-write error/retry; local dùng offline không cần mạng |
| SET-20 | PARTIAL | Automated checks có; còn manual QA trên native build |

DONE mô tả implementation; không thay cho kiểm thử thiết bị.

## Nguồn lưu trữ

| Dữ liệu | Nguồn |
|---|---|
| Âm/rung | AsyncStorage `fixgo_worker_device_settings_v1`, cấp thiết bị |
| Thông báo theo tài khoản | Chưa có backend hỗ trợ; không tạo local switch giả |
| Theme | AsyncStorage `fixgo_worker_device_settings_v1.theme`: light/dark/system |
| Ngôn ngữ | Chưa triển khai |
| GPS/camera/notification permission | Hệ điều hành, không lưu boolean mô phỏng |
| Mật khẩu | Backend authentication hiện có; Settings không lưu/ghi log |
| Version/build | Native application metadata, fallback Expo configuration |
| Token/session/uploads/FaceID | Không bị xóa bởi module Settings |

## File thay đổi

- `worker-app/app/common/settings.jsx`
- `worker-app/app/_layout.jsx`
- `worker-app/app/(worker)/(tabs)/index.jsx` (hai dòng tích hợp feedback; giữ thay đổi FaceStatus đồng thời)
- `worker-app/src/components/layout/index.js`
- `worker-app/src/features/settings/settingsStore.js`
- `worker-app/src/features/settings/permissionService.js`
- `worker-app/src/features/settings/useWorkerSettings.js`
- `worker-app/src/features/settings/useIncomingOrderAlert.js`
- `worker-app/src/features/settings/settings.test.js`
- `worker-app/src/features/settings/SettingsScreen.test.jsx`
- `worker-app/assets/sounds/new-order.wav`
- `worker-app/package.json`, `worker-app/package-lock.json` (expo-av, expo-notifications theo SDK)
- `worker-app/jest.setup.js` (AsyncStorage native mock)
- Báo cáo này.

## Backend dependencies — đề xuất để thống nhất, chưa triển khai

1. GET/PATCH `/workers/me/notification-preferences` theo authenticated account,
   categories `newOrder`, `jobUpdate`, `earnings`, `system`, phân biệt kênh push
   và in-app. Response có revision; PATCH dùng If-Match/revision chống ghi đè.
   Backend phải công bố category/channel nào hỗ trợ và cảnh báo nào bắt buộc.
   Không cho preference ảnh hưởng dispatch, order receipt, trạng thái online,
   đồng bộ dữ liệu hoặc thông báo bảo mật bắt buộc. Cần pipeline push/token và
   lọc preference server trước khi bật UI push theo loại.
2. API đổi mật khẩu xác thực currentPassword/newPassword, capability tài khoản
   có mật khẩu/Google và validation chuẩn; thống nhất revoke/refresh session.
3. Privacy policy chính thức/URL được duyệt, gồm vị trí, khuôn mặt và ảnh bằng chứng.

Không có backend agent được khởi tạo hoặc API/schema nào bị sửa trong task này.

## Remaining Issues và kiểm thử thiết bị

Cần native rebuild sau khi thêm expo-av/expo-notifications; JS export không phải
APK build hay kiểm thử âm/rung/permission trên thiết bị. Chưa có screenshot của
bản mới. Máy có adb/device nhưng bản cài sẵn chưa được xác nhận chứa hai native
module mới nên không dùng ảnh màn hình cũ làm chứng cứ.

Manual QA còn lại: nhận đơn với âm/rung tắt; background/đóng popup; khởi động lại;
đổi tài khoản; GPS off; deny/blocked từng quyền và quay lại foreground; notification
Android 13+/iOS provisional; silent/DND; màn nhỏ/font lớn; storage lỗi/offline.
Không thể kiểm thử API preferences/password thất bại khi API đó chưa tồn tại.

## Kết quả kiểm thử thực tế

- `npm run test:ci`: **26 suites / 188 tests đạt**, **4 suites / 13 tests lỗi**,
  tổng 30 suites / 201 tests. Hai suite Settings mới: **9/9 tests đạt**.
- Đối chiếu `git archive HEAD` trong thư mục riêng với cùng node_modules:
  **24 suites / 179 tests đạt, cùng 4 suites / 13 tests lỗi** (192 tests).
  Các suite lỗi: workerActiveOrder, workerTabsData, faceScreen, faceNavigation.
  Không sửa các lỗi ngoài phạm vi hoặc thay đổi FaceStatus đồng thời.
- `npx tsc --noEmit`: thất bại với 11 lỗi route trong HomeScreen.tsx,
  useSelectServiceWizard.ts, PriceEstimateScreen.tsx. HEAD với cùng generated route
  types có danh sách lỗi giống hệt, không có lỗi TypeScript mới từ Settings.
- `npm run check:build`: đạt development configuration check.
- `npx expo export --platform android --output-dir /tmp/fixgo-settings-export-final`:
  đạt, tạo Android Hermes bundle và assets. Không phải native APK compilation.
- `git diff --check`: đạt.
- Không có lint script/config chuyên dụng trong worker-app nên chưa chạy lint.
- Không báo PASS cho manual/native QA, screenshot, API preferences hoặc đổi mật khẩu.

Ghi nhận cuối phiên: working tree xuất hiện thay đổi đồng thời ở
`server/prisma/schema.prisma`, migration `20261130000000_support_tickets` và
`server/prisma/rollback/support_tickets.sql`. Đây không phải thay đổi của Settings;
module này không tạo, chạy hoặc sửa migration đó và giữ nguyên các file này.


## Bổ sung: đổi theme Worker App

Đã triển khai Sáng, Tối và Theo hệ thống ở Settings → Giao diện. Mặc định
`system`; dữ liệu cũ không có theme vẫn khôi phục được với mặc định này. Chỉ
nhận ba giá trị hợp lệ, lưu cùng các preference cấp thiết bị. Lỗi ghi hoàn tác
lựa chọn/màu và hiển thị lỗi để thử lại; không ghi đè lựa chọn âm/rung.

`src/theme/palettes.js` chứa màu theo vai trò (nền, surface, chữ, viền, input,
trạng thái, chữ trên nút/hero). `AppThemeProvider` theo dõi `useColorScheme` và
preference được hydrate từ store chung; không remount navigation hoặc form.
`useWorkerUI` trả palette và StyleSheet tương ứng; `C/u` tĩnh được giữ để tương
thích consumer cũ, các màn đang hoạt động chuyển sang hook.

Phạm vi áp dụng: 5 tab, Settings, Help hiện tại, header/stack/tab/status bar,
login/register/forgot-password và OTP/step indicator, hồ sơ đăng ký duyệt,
chi tiết việc, chụp BEFORE, trang FaceID và các card/modal liên quan. Nền camera
xem trước và các lớp hướng dẫn camera được giữ tối có chủ đích. Màu cờ Việt Nam,
nhận diện Google/Facebook, hiệu ứng scan ảnh không bị đổi theo theme.

Giao diện native alerts/pickers dùng Appearance khi API có sẵn; trở về
`setColorScheme(null)` khi chọn Theo hệ thống. React Native Web không có setter
này nên gọi có điều kiện, theme web cập nhật context và CSS color-scheme.
NavigationThemeProvider và expo-system-ui đồng bộ nền hệ thống; không cần API
hoặc migration. Khai báo trực tiếp @react-navigation/native (đã có qua Expo Router).

Kiểm tra sau bổ sung theme:

- 15/15 test tập trung vào settings/theme đạt (3 suites).
- Toàn bộ worker-app: 27 suites/194 tests đạt, cùng 4 suites/13 tests lỗi đã biết;
  tổng 31 suites/207 tests. Không phát sinh suite lỗi mới.
- Typecheck vẫn 11 lỗi route cũ, không có lỗi theme mới.
- Expo export web + Android đạt tại `/tmp/fixgo-theme-final`.
- `git diff --check` đạt. Chưa chạy native APK/iOS build hoặc xác minh DND/native
  alerts trên thiết bị trong lần bổ sung theme này.

Kiểm tra trình duyệt thực tế bằng Chromium, viewport 390×844, dùng profile/token
fixture chỉ trong browser và chặn API để không ghi dữ liệu vào backend:

- Mở Settings, bấm Tối: palette đổi ngay, storage nhận `theme: dark`, không có
  JavaScript exception.
- Chọn Theo hệ thống: mô phỏng OS sáng/tối đổi nền từ `rgb(245,247,248)` sang
  `rgb(14,23,21)`.
- Radio có `aria-checked` cho web và accessibilityState cho native.
- Ảnh web: [Sáng](screenshots/theme-light.png), [Tối](screenshots/theme-dark.png).
  Đây là ảnh browser, không phải screenshot Android/iOS.
- Kiểm tra reload thực tế: sau khi chọn Tối và tải lại trang, theme được khôi phục
  và radio Tối có `aria-checked=true`. Browser test cuối không có JS exception.
