# Mobile production build — Phase 3 audit

Expo52/RN0.76.9; production-apk extends production/android.buildType=apk, production AAB giữ nguyên. Both tsc PASS; Customer64suites327tests và Worker66suites399tests PASS. [16](16-blocker-remediation.md) ghi errorIDs/M01–M08, baseline proof và actual fixes; không redesign UI hoặc bỏ financial guards.

| Identity | Customer | Worker |
|---|---|---|
| Name | FixGo Khách Hàng | FixGo Đối Tác Thợ |
| Owner | vanvi1906 | vanvi1906 |
| Slug | doan-kltn-mobile | fixgo-worker |
| ProjectId | 8c2161b8-c8d6-48f0-a368-b3265441210b | 7870510e-0a6a-4c9d-b924-d84dd3a9dd7a |
| Android package | com.fixgo.app | com.fixgo.worker |
| Scheme | fixgocustomer | fixgoworker |

**P3-02 identity PASS sau phê duyệt riêng của chủ dự án.** Đã xác minh tài khoản vanvi1906 và plan Free, kiểm tra Worker chưa tồn tại rồi tạo/link duy nhất @vanvi1906/fixgo-worker. Expo cấp UUID thật ở bảng trên. Đã query lại remote, chạy eas project:info và resolve Expo config của cả hai app: owner/slug/package đúng, projectId khác nhau. Customer remote identity và toàn bộ 380 file Customer trong phạm vi Git giữ nguyên hash so với đầu lượt này. Firebase/signing/push vẫn là các gate riêng, chưa PASS. Evidence: [phase3-worker-eas-link.json](evidence/phase3-worker-eas-link.json).


EXPO_PUBLIC_API_URL=https://HOST/api; EXPO_PUBLIC_SOCKET_URL=https://HOST, inject build-time từ private profile; không secret vào EXPO_PUBLIC vars. Templates deploy/production/mobile.env.example. Cleartext plugin false cho preview/production/production-apk và true dev;4tests/app PASS. Local Worker Gradle processReleaseMainManifest PASS với ignored generated release overlay, merged cleartextfalse; không build/signedAPK hoặc chứng minh EAS artifact. Native android/ios directories là generated ignored, production fresh prebuild phải chạy plugin và kiểm tra merged manifest lại.

Firebase fallback source và EAS profile project/audience khác nhau cần owner đối chiếu console: service-accountproject,google-services.json,GoogleWEB/ANDROIDclientIDs,com.fixgo.worker/com.fixgo.app,SHA1/SHA256signing fingerprints và URL callback schemes. Không tựđổi credentials hoặc keyfiles. Không FACE_RESEARCH_APP=true cho Worker production. Notification permissions/local scheduling/background đã có nhưng không tìm thấy end-to-end Expo push-token registration proof; cần device/token/backend/provider check trước tuyên bố remotepushPASS.

Chưa chạy EAS cloud build/signing hoặc APK install/distribute. Sau domain/Firebase/cert thực dùng, demo Face policy đã implement ở07 và approval cloud/build riêng, review production-apk profile rồi build. Device acceptance: HTTPS certificate/RESTauth/tokenrefresh/roles,Google login/deeplink,Socket.IO /orders foreground/background/reconnect,media permissions,AI refusal/availability,Face enrollment/verify/checkin/PAD,worker online/receiveorder,payment/wallet bằng QA data,notifications. Không cleartext/bypassPAD/giao dịchtiền thật. Chưa đủ điều kiện phân phốiAPK production.

## P3-02 — đã tạo/link trong phạm vi được phê duyệt

**Snapshot trước phê duyệt:** `eas whoami` ngày20/12/2026: account vanvi1906, Owner của vanvi1906 và vanvi1906s-team. `node scripts/production/phase3-eas-readonly.cjs` truy vấn lại qua CLI chính thức: Customer FOUND đúng ID; Worker trên cả hai account trả EXPERIENCE_NOT_FOUND (không phân biệt chắc chắn chưa tạo với không được access). Xem [evidence](evidence/phase3-eas-readonly.json). Không query/export private signing credentials; Firebase Console chưa có phiên/API được cấp quyền để kiểm cloud state.

| Hạng mục | Quan sát local / việc còn thiếu |
|---|---|
| Worker Expo identity | **PASS:** @vanvi1906/fixgo-worker, UUID 7870510e-0a6a-4c9d-b924-d84dd3a9dd7a; resolved owner/slug/scheme/package đúng. Chỉ app.json thêm UUID; app.config.js/eas.json giữ nguyên |
| Firebase native | Worker google-services.json khai báo fixgo-mobile-app (579509931869), có com.fixgo.worker; **ba package entries dùng cùng mobilesdk_app_id và cùng Android OAuth client IDs**, nên không chứng nhận đây là config được console xuất đúng cho Worker. Cần tải lại file của Android app com.fixgo.worker từ project được chọn sau review; không tự sửa IDs trong JSON |
| JS Firebase | firebaseConfig.js fallback fixgo-a0c01 (255047379055), appId 1:255047379055:android:d984d72c63a8d10b22059a; EAS preview lại fixgo-mobile-app và appId của JSON. Production không khai báo Firebase env ngay trong eas.json nên phụ thuộc EAS environment hoặc fallback; chưa đọc secret EAS environment |
| Google Sign-In | useGoogleAuth.js default web client thuộc 579509931869; phải khớp Firebase Auth/Backend accepted audience của project được owner chọn. Không tự đổi Customer hoặc project auth thật |
| SHA-1 trong file | com.fixgo.worker: 5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25 và E9:5E:ED:B7:56:6D:CD:5A:CB:A7:6B:0C:71:19:09:9B:FC:A9:86:6E; đây là metadata local, **chưa đối chiếu cert ký thật** |
| SHA-256 | Không có trong google-services.json; NOT_VERIFIED cho debug/release/EAS/Play App Signing |
| Signing | Chưa xác minh Worker keystore riêng hoặc quyền dùng key; không tạo/chỉnh/download keystore trong audit |
| Push | Chưa xác minh FCM v1 credential gắn Worker EAS ID, token registration/backend/device receipt. Notifications local/Socket.IO không chứng nhận remote push |
| Profiles | development dev-client; preview internal APK; production AAB; production-apk extends production, APK. Validator local PASS với UUID thật và fixture HTTPS URLs ở cả3profiles; negative tests từ chối Customer ID/slug. Chưa xác minh production endpoints thực; không chạy EAS Build |

Đã chạy trên laptop, WD worker-app:

```bash
eas whoami
eas init --account vanvi1906 --non-interactive --json --no-icon
eas project:info
node node_modules/expo/bin/cli config --type public --json
```

Lệnh init dùng owner rõ ràng, kiểm tra/reuse trước khi tạo, tắt upload icon; không --force, không đăng ký signing hoặc cấu hình Firebase. `app.config.js` đã đọc extra.eas.projectId từ app.json nên không cần sửa. Khi kiểm tra đã bỏ EXPO_EAS_PROJECT_ID/EXPO_EAS_SLUG/FACE_RESEARCH_APP khỏi process environment để xác minh cấu hình canonical; các override sai sang Customer vẫn bị build validator từ chối.

Remote trước/sau xác nhận Customer vẫn @vanvi1906/doan-kltn-mobile với cùng UUID, Worker mới đúng owner/slug, account vẫn Free/price_free. Theo [pricing chính thức](https://expo.dev/pricing.md), project metadata nằm trong quota Free; [billing policy](https://docs.expo.dev/billing/plans/) không cho Free phát sinh overage. Không đổi plan, add-on hoặc chạy dịch vụ tính phí. Gói Free còn giới hạn số project; CLI không được phép nâng gói để vượt quota. Không tạo Firebase project/app/OAuth/signing/push resources.

Chỉ tạo project chưa giải quyết Firebase mismatch bên trên. Chủ dự án cần xác minh project Firebase đúng với Backend, Android app com.fixgo.worker và cấu hình Console xuất thật trước khi cân nhắc thay Worker google-services.json. Mọi thay đổi Firebase/Google/SHA/FCM v1/signing cần approval riêng; không sửa Customer.

Owner đối chiếu signing bằng certificate metadata (không chia sẻ key/password): Android Studio signingReport cho existing debug/release config, hoặc `keytool -list -v -keystore /PRIVATE/worker-existing.keystore -alias APPROVED_ALIAS` (password nhập kín, không trên command line). Play App Signing và upload key có thể khác nhau; đăng ký SHA-1/SHA-256 của cert thực sự ký từng kênh trong đúng Firebase Android app. Đọc signing metadata qua Expo dashboard nếu đã có key; không chọn Generate/Replace/Delete. Cấp quyền/view metadata riêng nếu cần agent xác minh.

Tạo/link project không yêu cầu chạy build. Không phát sinh cloud build hay thay đổi gói trong audit này; EAS build/update usage tương lai có quota/chi phí phụ thuộc account plan, Firebase usage có thể tính theo plan. Không cam kết miễn phí mọi bước: owner kiểm [Expo pricing](https://expo.dev/pricing) và [Firebase pricing](https://firebase.google.com/pricing) trước bật paid usage; chưa tạo paid resource. Tham chiếu [Expo credentials](https://docs.expo.dev/app-signing/app-credentials/), [Firebase Android setup](https://firebase.google.com/docs/android/setup), [Expo push setup](https://docs.expo.dev/push-notifications/push-notifications-setup/).

## Final blocker review — đã xác minh thêm metadata, không đổi credentials

Không tạo/link EAS lần nữa. Chỉ query read-only schema credential metadata của hai package: **không yêu cầu keystore bytes/password/keyAlias/private-key JSON/server key**, không chạy interactive credentials manager. Đọc certificate debug có sẵn bằng `keytool -list`, không generate/export hoặc ghi keystore.

| Vị trí | Kết quả xác minh mới |
|---|---|
| Customer EAS, com.fixgo.app | Có default Android build credential/keystore JKS gắn project; SHA-1 `E9:5E:ED:B7:56:6D:CD:5A:CB:A7:6B:0C:71:19:09:9B:FC:A9:86:6E`; SHA-256 `3B:AE:E7:75:78:9E:E5:06:F8:D3:64:F7:73:79:A1:88:7C:0D:FF:69:FA:36:29:12:B2:55:79:E2:C5:D1:DD:AC` |
| Worker EAS, com.fixgo.worker | `androidAppCredentials=[]` cho đúng project/package tại thời điểm query. Chưa có credential record gắn package này; không kết luận mọi account/storage đều không có key có thể được owner chọn reuse |
| FCM trên Expo | Customer package record: legacyFCM=false, FCM v1=false. Worker không có package credential record nên chưa có FCM assignment quan sát được. Không chứng minh Firebase Console không có service account; có thể có key chưa được gán |
| Debug certificate local, cả hai app | SHA-1 `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25`; SHA-256 `FA:C6:17:45:DC:09:03:78:6F:B9:ED:E6:2A:96:2B:39:9F:73:48:F0:BB:6F:89:9B:83:32:66:75:91:03:3B:9C`. SHA-1 này có trong native JSON; không chứng nhận SHA-256 đã đăng ký Console |
| Generated local Android Gradle | Cả local debug/release signing config trỏ debug.keystore. EAS có thể inject credentials khi build; không suy từ file generated thành cert ký mọi EAS release. Chưa build/inspect APK mới |
| Google auth source | Cả JS fallback fixgo-a0c01; native/EASpreview fixgo-mobile-app; Google web client default thuộc579509931869. Backend `googleLogin` có audience allowlist gồm env và legacy client IDs, Firebase Admin mặc định fixgo-a0c01. Đây là mismatch cần đối chiếu runtime/Console, chưa đủ kết luận mọi login đang hỏng |
| Remote push implementation | Tìm source không thấy getExpoPushTokenAsync/getDevicePushTokenAsync, token-registration/send pipeline hay expo-server-sdk. `WorkerBackgroundAvailability.jsx` nhận `order.new` từ Socket.IO rồi `scheduleNotificationAsync`: **notification local**, không FCM push. Credential setup một mình chưa giải quyết feature |

Metadata mới được lưu bổ sung vào `evidence/phase3-mobile-audit.json`; snapshot trước đó vẫn phân biệt rõ. Không có Firebase CLI/gcloud authenticated session được xác minh, nên Firebase Android app registry, enabled Google provider, SHA registration, IAM và Cloud Messaging API trên cloud vẫn **NOT_VERIFIED**. Không yêu cầu người dùng gửi private key/token vào chat.

### Chủ dự án — Console/Expo, làm theo thứ tự

1. **Read-only trước:** Firebase Console → Project settings → General. Chọn project đúng với Backend dự kiến dùng cho staging; ghi project ID/number. Đối chiếu source/native/EAS environment và Firebase Admin project, không tự chọn một bên chỉ vì fallback. Không sửa Customer để làm Worker hết lỗi.
2. Trong **Your apps**, chọn đúng Android app `com.fixgo.app` và `com.fixgo.worker`; ghi Firebase appId riêng, OAuth client và package. App đã tồn tại thì reuse. Nếu thiếu app, dừng để duyệt đăng ký app trong project đã chọn; không tạo Firebase project/app trùng. Sau quyết định và approval chỉnh config, tải `google-services.json` của **đúng app** về; không tự sửa appId/OAuth IDs bằng tay. File JS/native không thay thế Console verification. [Firebase project identifiers](https://firebase.google.com/docs/projects/learn-more)
3. Xác định cert thực ký **kênh đang test**: local debug metadata ở trên; Customer EAS cert ở trên; Worker release credential chưa được gán. Expo dashboard → đúng project → Project settings → Credentials → Android/application identifier: chỉ xem metadata, không Generate/Replace/Delete/Download key. Quyết định reuse existing credential hợp lệ hoặc tạo key là approval riêng; EAS project riêng không bắt buộc mọi app phải có private key khác nhau. Nếu qua Play, lấy **App signing certificate** và Upload certificate trong Play Console riêng, không nhầm hai loại.
4. **Chỉ sau approval thay cấu hình cloud:** trong đúng Firebase Android app, thêm SHA-1/SHA-256 của cert từng kênh được dùng. Firebase Authentication → Sign-in method/providers → kiểm Google enabled và support email. Google Cloud → APIs & Services → Credentials: Android client đúng package+SHA-1, Web client đúng project/audience; Backend phải verify token bằng audience thực, không chỉ dựa hardcoded fallback. Tải lại config sau thay Google/SHA. [Firebase Google sign-in](https://firebase.google.com/docs/auth/android/google-signin)
5. Firebase/Google Cloud → Cloud Messaging/IAM: xác minh FCM HTTPv1 API và service account có quyền cần thiết theo hướng dẫn Expo. **Ưu tiên kiểm key hiện có**, không Generate new private key mặc định. Expo → đúng Worker UUID7870510e-0a6a-4c9d-b924-d84dd3a9dd7a → Credentials → Android com.fixgo.worker → Service credentials → FCM v1: xem assignment. Nếu cần upload/gán key có sẵn, xin approval riêng; lưu/upload bằng kênh private, không Git/chat, không dùng nhầm key Submit. Làm tương tự Customer chỉ khi owner cho phép thay Customer. [Expo FCM v1](https://docs.expo.dev/push-notifications/fcm-credentials/)
6. **Cần task source riêng cho remote push:** app lấy token với `Constants.expoConfig.extra.eas.projectId` đúng app; endpoint authenticated bind token→user/device/app, rotate/logout/unregister; backend dispatch đúng người và xử lý Expo ticket/receipt/retry/DeviceNotRegistered; notification deeplink vẫn kiểm order ownership. Không log token. Hiện chưa triển khai những phần này, không coi việc gán FCM key là PUSH_PASS. [Expo push setup](https://docs.expo.dev/push-notifications/push-notifications-setup/)
7. Khi build/device testing được duyệt riêng: test Google login/refresh/re-login với đúng cert, reject sai audience/role; gửi push chỉ tới test device, foreground/background/process terminated, logout/token rotation và không lẫn Customer/Worker. OS force-stop có thể chặn delivery cho đến mở app lại; ghi giới hạn thực, không hứa mọi trạng thái đều nhận được. Không chạy Build/Submit/Update trong task hiện tại.

Core staging có thể ghi social login/remote push là **OUT_OF_SCOPE/BLOCKED_FEATURE** và hạn chế endpoint tương ứng; đây không là cớ khai Firebase/push PASS. Signed device/Google/push trở thành gate khi staging scope thực sự kiểm các tính năng này hoặc khi phát hành mobile cho người dùng.

## Kế hoạch hai APK cho demo — thay thế commercial gates, chưa build

Cấu hình local.env Backend/haiapp hiện đều `fixgo-mobile-app`; source fallback khác không đủ để kết luận login local lỗi. Điền **public Firebase env của đúng app đang hoạt động** vào environment build Production sau kiểm tra runtime/Console. Không đổi Customer/Firebase project/google-services hoặc tạo credentials trong task này. Remote FCM mới không thuộc deployment scope; vẫn kiểm Socket.IO→local notification hiện có và ghi giới hạn khi app đóng.

1. Chốt API HTTPS/trusted đúng thiết bị, Socket.IO origin và IP/VPN allowlist demo; điền mobile.env.example vào build environment riêng từng project (không đưa server secrets). projectId/appId Firebase khác nhau theo loại identity, không lấy EAS UUID thayFirebase appId.
2. Owner kiểm existing signing: Customer đã có record, Worker chưa thấy package assignment. Chọn reuse existing valid credential có quyền; chưa đủ thì dừng build và xin quyết định riêng, không để build tự sinh key. Đăng kýSHA đúngcert trên Firebase chỉ sau approval nếu còn thiếu.
3. Chạy validator config trước; review production-apk resolved owner/slug/projectId/package/endpoints. Production AAB giữ nguyên. Sau **approval build riêng** và xác minh credentials đã đủ, operator có thể chạy từngapp:

```bash
# WD customer-app, rồi WD worker-app; CHƯA CHẠY:
eas build --platform android --profile production-apk --non-interactive --freeze-credentials
```

Cờ freeze-credentials đã đối chiếu README/source của EAS CLI đang cài: chặn cập nhật credentials trong non-interactive; nếu thiếu credentials lệnh phải fail, không retry bỏcờ. Không Submit/Update. Kiểmquota/cost riêng trước approval, không cam kết build miễnphí.

4. Trên máy đủchỗ sau authorized native build, truyền **manifest đã merge thực tế** cho `python3 scripts/production/check-android-release-manifest.py /PATH/TO/MERGED_RELEASE/AndroidManifest.xml`. Validator đọc source overlay chỉ kiểmoverlay, không thay inspect/install APK. Không chạy localbuild trong laptop thiếudisk.
5. Cài cảhai APK cùngthiếtbị: packages com.fixgo.app/com.fixgo.worker giữ nguyên; kiểm Google/login/refresh, TLS/WSS, Face/model/nonce/actor refusals, fullcash order/commission/ledger/wallet với testdata. Ghi từngcasePASS/FAIL, cert/hash/version/APIhost; không tuyênbố trước khi chạy.

Approval PAD demo đã có và scope backend/AI đã implement/targeted-checkPASS; không cần corpus hoặc commercialPAD trước APKdemo. Không sửa Customer/Worker/Admin source trong lượt scope này; giữ EAS identity/package/Firebase/signing. Model local smoke không thay device/consentinghuman full Face acceptance. Build và credential operation tiếp tục cần approval riêng.
