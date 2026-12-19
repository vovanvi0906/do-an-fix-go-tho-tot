> LỊCH SỬ: mẫu khảo sát trước khi người dùng cung cấp đề tài. Không dùng các tỷ lệ dưới đây làm kết luận hiện hành. RTM chính tại ../02-requirement-traceability-matrix.md.

# Ma trận yêu cầu và bằng chứng (RTM)

## Baseline và giới hạn LO01

**Chưa tìm thấy đề cương/đặc tả được phê duyệt và tên đăng ký chính thức.** Tên ở README: “FixGo Pro - Hệ Thống Đặt Lịch Thợ Dịch Vụ Gia Đình”; không xem đó là tên trường đã duyệt. Bài toán có thể viết: kết nối nhu cầu dịch vụ tại nhà với thợ, giảm khó khăn chọn dịch vụ/tìm thợ/theo dõi/đối soát. Tính cấp thiết hiện mới là lập luận kỹ thuật, thiếu số liệu khảo sát có nguồn và mục tiêu nghiệm thu định lượng.

Mẫu tạm **26 outcome**, tổng hợp từ 17 nhóm khảo sát người dùng cộng yêu cầu chất lượng/tài chính và docs kế hoạch; không dùng toàn bộ danh sách file/API làm mẫu số. Mỗi outcome là một kết quả nghiệp vụ, không tách các endpoint đã xong để tăng điểm. Chưa loại outcome chưa xong. Cả 26 đều có nguồn phân loại **CHƯA_XÁC_NHẬN_ĐỀ_CƯƠNG**: chưa biết bắt buộc/phát sinh/nâng cao/ngoài phạm vi. Cần GVHD xác nhận cột phạm vi trước khi tính tỷ lệ chính thức.

Actors: khách, thợ, admin; AI/Cloudinary/map/email/SMS là hệ thống ngoài. Dữ liệu cần lưu: identity/profile/address, catalog target/service, đăng ký dịch vụ thợ, đơn/history/media/GPS, biometric consent/template/proof/audit, payment/commission/wallet/ledger, yêu cầu ví/ngân hàng, hỗ trợ/feedback/notifications/vouchers. Bằng chứng vật lý: `server/prisma/schema.prisma`, các model tương ứng; không chứng minh đã áp dụng migrations trên DB thật.

Mục tiêu, phạm vi, tiến độ tham khảo: `.agents/context/architecture.md`, `docs/master-plan/00-master-roadmap.md`. Đây là tài liệu kỹ thuật/kế hoạch phát triển, không phải đề cương duyệt. Thiếu NFR định lượng latency/throughput/availability/privacy-retention, trách nhiệm nghiệm thu và lịch thực hiện học kỳ được xác nhận.

## Ma trận

C=Customer, W=Worker, A=Admin, B=Backend, I=AI. Đường dẫn không có số dòng dùng tên module/class/function để truy xuất. Tên test được định vị trong evidence index và ghi chú thành phần. Cột status là **mức hiện thực theo source**; test bên cạnh không mặc nhiên xác minh toàn outcome.

| ID | Outcome / acceptance tối thiểu | Module | Hiện trạng | Bằng chứng thiết kế/hiện thực | Kiểm thử / giới hạn |
|---|---|---|---|---|---|
| R01 | Đăng ký, đăng nhập, refresh theo vai trò | C,W,A,B | IMPLEMENTED | server/src/modules/auth/auth.service.js::login/refreshToken | backend-unit-results.json; customerLogin.test.js; loginWorker.test.js |
| R02 | Hồ sơ, địa chỉ, tài khoản và cài đặt | C,W,A,B | IMPLEMENTED | server/src/modules/customers/customers.service.js; server/src/modules/workers/workers.service.js | customerProfile.test.js; customerSettings.test.js |
| R03 | Danh mục → đối tượng → dịch vụ active | C,W,A,B | IMPLEMENTED | server/src/modules/services/services.service.js; server/prisma/schema.prisma:148 | bookingCatalog.test.js; catalogPresentation.test.js |
| R04 | Nhận diện đối tượng từ ảnh, thể hiện uncertainty | C,B,I | PARTIAL | ai-service/main.py; ai-service/clip_classifier.py; server/src/modules/orders/diagnosis | ai-contract-tests.txt; xem 07, chưa fresh runtime |
| R05 | Đề xuất dịch vụ từ catalog, khách xác nhận | C,B,I | IMPLEMENTED | server/src/modules/orders/diagnosis; ai-service/service_catalog.py | objectRecognitionFlow.test.jsx; ai-contract-tests.txt |
| R06 | Tạo đơn, giá server và lịch hẹn | C,B | IMPLEMENTED | server/src/modules/orders/orders.service.js:112 | bookingCatalog.test.js; backend-unit-results.json |
| R07 | Tìm thợ hợp lệ, mở rộng bán kính | C,W,B | IMPLEMENTED | server/src/modules/orders/orders.service.js:433; radius-expansion.js:7 | radius-expansion.spec.js; worker-offers.spec.js |
| R08 | Nhận đơn duy nhất, kiểm dịch vụ và số dư | W,B | IMPLEMENTED | server/src/modules/orders/order-workflow.service.js:81 | orders.service.spec.js; workerWallet.test.js |
| R09 | FaceID có consent/template/proof đúng đơn | W,A,B,I | PARTIAL | server/src/modules/workers/face/face-core.service.js; ai-service/face_models.py | backend-unit-results.json; ai-face-real-model-tests.txt; chưa thiết bị/PAD production |
| R10 | Tracking GPS, arrival, snapshot đúng quyền | C,W,B | IMPLEMENTED | server/src/modules/orders/order-travel.service.js:13 | travel-disposable.log: 2 PASS; travel-domain.spec.js |
| R11 | Khảo sát và duyệt điều chỉnh giá trước Start | C,W,B | PARTIAL | server/src/modules/orders/orders.service.js:765; order-workflow.service.js:252 | API/guard có; UI PROPOSE/ACCEPT chưa truy vết được route thật |
| R12 | BEFORE của thợ sau ARRIVED, Start có proof | W,B | IMPLEMENTED | server/src/modules/orders/order-before-media.service.js; order-workflow.service.js:229 | order-before-media.spec.js; oneScanBefore.test.js |
| R13 | Thực hiện, thời gian và AFTER trước gửi kết quả | W,B | IMPLEMENTED | server/src/modules/orders/order-workflow.service.js:267; worker-app/app/(worker)/job/[id].jsx | workFinishFlow.test.js; afterPhoto.test.js |
| R14 | So sánh BEFORE/AFTER không giả kết quả AI | C,W,B,I | BROKEN | ai-service/main.py:532; server/src/modules/orders/orders.service.js:639 | reproduce-compare-fallback.log: 2 lỗi tái hiện |
| R15 | Khách nghiệm thu theo snapshot backend | C,B | IMPLEMENTED | server/src/modules/orders/orders.service.js:669; customer-app/src/features/orders/components/OrderAcceptanceCard.jsx | orderAcceptance.test.js; backend-unit-results.json |
| R16 | Ghi nhận tiền mặt/chuyển khoản trực tiếp | C,W,B | IMPLEMENTED | server/src/modules/worker-wallet/wallet.domain.js:102; orders.service.js:682 | directPayment.test.js; backend-unit-results.json |
| R17 | Hoa hồng, sổ ví và thu nhập nhất quán | W,A,B | IMPLEMENTED | server/src/modules/worker-wallet/wallet.domain.js:47; schema.prisma:429 | workerWallet.test.js; workerWalletRealtimeFlow.test.js |
| R18 | Yêu cầu nạp/rút và duyệt ví vận hành | W,A,B | IMPLEMENTED | server/src/modules/worker-wallet/worker-wallet.service.js | backend-unit-results.json; chưa chuyển tiền ngân hàng thật |
| R19 | Hủy đơn, báo phí và lưu lịch sử | C,W,A,B | IMPLEMENTED | server/src/modules/orders/cancellation-policy.js; order-workflow.service.js:278 | order-cancellation.spec.js; orderCancellation.test.jsx |
| R20 | Khiếu nại và giải quyết vòng đời đơn tranh chấp | C,W,A,B | PARTIAL | server/src/modules/orders/constants/order-status.js:59; server/src/modules/support | DisputesPage + support có code; thiếu cạnh resolve DISPUTED |
| R21 | Đánh giá sau đơn và lịch sử | C,W,B | IMPLEMENTED | server/src/modules/orders/orders.service.js:687 | backend-unit-results.json; workerTabsData.test.js |
| R22 | Admin CRUD tài khoản/catalog và duyệt thợ | A,B | IMPLEMENTED | client/src/routers/routes.jsx:65; server/src/modules/admin/admin.service.js | admin-vitest.json; runtime từng action NOT_VERIFIED |
| R23 | Admin vận hành đơn, giao dịch, thống kê, cài đặt | A,B | IMPLEMENTED | client/src/routers/routes.jsx:74; server/src/modules/admin/admin.service.js | admin-vitest.json; chưa kiểm đối soát DB live |
| R24 | Hỗ trợ, phản hồi, thông báo theo người dùng | C,W,A,B | IMPLEMENTED | server/src/app.module.js:41; modules/support; modules/worker-notifications | supportScreens.test.js; workerNotifications.test.jsx; admin-vitest.json |
| R25 | Bảo mật token, ownership, dữ liệu và tài chính | C,W,A,B,I | PARTIAL | server/src/modules/auth/auth.module.js:24; server/src/main.js:18; Face template-crypto | unit quyền có PASS; chưa pentest/rotation evidence/production config |
| R26 | Phục hồi kết nối, lỗi trung thực, đồng bộ đa client | C,W,A,B | PARTIAL | worker-app/src/features/orders/hooks/useOrderRecovery.js; server/src/modules/orders/orders.service.js:248 | socketConnection.test.js; workerOfferRecovery.test.js; chưa fault-injection E2E |

Với R16/R18, acceptance chỉ là ghi nhận giao dịch trực tiếp/yêu cầu và duyệt vận hành; không bao gồm cổng thanh toán, xác nhận ngân hàng tự động hoặc tiền thật. R09/R25/R26 có acceptance rộng nên giữ PARTIAL. R14 là lỗi thực tế đã tái hiện bằng fixture an toàn. Không có outcome được công nhận VERIFIED end-to-end đầy đủ trong lượt này.

## Công thức và kết quả

Implementation tạm = số outcome `IMPLEMENTED` / toàn bộ outcome tương ứng; `PARTIAL`, `BROKEN`, `MOCK`, `NOT_VERIFIED` không được cộng vào tử số. Không trọng số, không gán PARTIAL=50%. Một outcome liên module xuất hiện trong bảng module nhưng chỉ đếm một lần ở toàn hệ thống; không lấy trung bình các tỷ lệ module.

| Phạm vi | Tử / mẫu | Hiện thực theo source, tạm tính |
|---|---:|---:|
| Customer App | 12/18 | 66.67% |
| Worker App | 14/20 | 70.0% |
| Admin Web | 9/13 | 69.23% |
| Backend | 19/26 | 73.08% |
| AI Service | 1/5 | 20.0% |
| Toàn hệ thống | 19/26 | 73.08% |

`evidence/requirement-assessment.json` chứa danh sách ID và phép tính có thể kiểm tra. Tỷ lệ này đo hiện diện đường thực thi trong acceptance hạn định, **không đo độ tin cậy runtime hay tỷ lệ hoàn thành chính thức**.

| Chỉ số bắt buộc | Kết quả hiện tại | Lý do / cách đo sau khi có baseline |
|---|---|---|
| Requirement Identification Coverage | NOT_VERIFIED | Yêu cầu nhận diện / yêu cầu gốc được duyệt; chưa biết mẫu số |
| Requirement Analysis Coverage | NOT_VERIFIED | Yêu cầu có use case/ngoại lệ được đối chiếu / baseline |
| Business Process Modeling Coverage | NOT_VERIFIED | Quy trình có sơ đồ đúng và được duyệt / quy trình thuộc baseline |
| Solution Design Coverage | NOT_VERIFIED | Yêu cầu có thiết kế được đối chiếu / baseline; code không thay tài liệu |
| Implementation Coverage | Tạm theo bảng; chính thức NOT_VERIFIED | `IMPLEMENTED` có acceptance, còn runtime chưa đủ |
| Verified Implementation Coverage | 0/26 = 0% ở cấp toàn outcome E2E | Không có run mới chứng minh toàn acceptance của một outcome liên client; không có nghĩa zero code chạy được |
| Test Coverage theo yêu cầu | NOT_VERIFIED toàn diện | Có test map cho nhiều ID nhưng chưa review toàn assertion; không lấy tỷ lệ pass làm coverage |
| Report Readiness | NOT_VERIFIED | Không có báo cáo KLTN FixGo/mẫu chính thức; không ước lượng phần trăm từ số file Markdown |

Sau khi nhận đề cương: thêm Requirement ID gốc, cột bắt buộc/phát sinh/nâng cao/ngoài phạm vi, mapping nhiều-một tới bảng tạm, tiêu chí pass, LO, test case, source, chủ sở hữu và ngày nghiệm thu. Giữ lịch sử thay đổi mẫu số, không bỏ tính năng dở dang.
