# RTM theo đề tài người dùng xác nhận

## Baseline và quy tắc tính

Nguồn chính: [18-user-provided-baseline.md](18-user-provided-baseline.md), tên **“Xây dựng hệ thống phần mềm kết nối dịch vụ gia đình theo mô hình On-Demand tích hợp xử lý ảnh và AI”**, người dùng cung cấp khi audit đang tiến hành16/12/2026. Đã thay mẫu suy từ code bằng **18 outcome gốc B01–B18**, không loại bỏ chat/thu nhập ròng/sự cố ảnh chỉ vì chưa thực hiện. Chưa có bản SRS/acceptance được GVHD duyệt và mẫu KLTN chính thức; vì vậy tỷ lệ vẫn là **ước lượng có baseline người dùng, cần nghiệm thu**, không chứng nhận hoàn thành chính thức.

Phạm vi B01–B18: **THUỘC_ĐỀ_TÀI_NGƯỜI_DÙNG_XÁC_NHẬN**. Auth/ownership/recovery là yêu cầu dẫn xuất cần thiết, không tăng mẫu số riêng; “mượt mà/chính xác” là constraint cross-cutting cần định lượng, không tách nhiều mục hoàn tất để cộng điểm. React/Vue/Flutter/RN/Spring/Node là lựa chọn thay thế, không phải phải làm tất cả.

Mục tiêu và dữ liệu: kết nối customer-worker-admin theo thời gian thực, đảm bảo minh bạch ảnh/đơn/dòng tiền. Schema lưu User/Profile/address/catalog/order/history/media/GPS/biometric/payment/commission/wallet/ledger/support. Các dữ liệu/actors truy `server/prisma/schema.prisma`. Tính cấp thiết chưa có khảo sát/số liệu nguồn thực; kế hoạch hiện có master-plan kỹ thuật nhưng chưa kế hoạch học kỳ approved.

## RTM chính

C=Customer;W=Worker;A=Admin;B=Backend;I=AI. Rxx là checklist kỹ thuật phụ ban đầu, mapping giữ để tra các test/sơ đồ cũ, **không phải mẫu số chính**. `IMPLEMENTED` xác nhận source đáp ứng acceptance hạn định, chưa VERIFIED runtime đầy đủ.

| Requirement ID | Yêu cầu gốc / acceptance sơ bộ | Nguồn trong đề tài | Trạng thái | Module | Checklist phụ | Bằng chứng class/function/file | Giới hạn |
|---|---|---|---|---|---|---|---|
| B01 | Tìm/chọn dịch vụ, ảnh sự cố và tạo đơn On-Demand | Mô tả; sản phẩm Customer; chuẩn đầu ra | IMPLEMENTED | C,B | R03,R06 | OrdersService.createOrder:112; bookingService.createBooking | Catalog active, giá server, order/history; runtime chưa full |
| B02 | GPS tìm/phát đơn cho thợ phù hợp gần nhất | Mô tả; mục tiêu nền tảng | IMPLEMENTED | C,W,B | R07,R08 | OrdersService.matchNearbyWorkers:433; radius-expansion.js:7 | SQL distance+eligibility+queue; chưa DB race dispatch |
| B03 | Theo dõi vị trí thợ, điều hướng/tiến độ realtime | Sản phẩm Customer/Worker; mục tiêu đa nền tảng | IMPLEMENTED | C,W,B | R10,R13,R26 | OrderTravelService; travelTracking.js; job/[id].jsx | 2 GPS DB tests PASS; native/navigation/reconnect chưa runtime |
| B04 | Đăng ký hồ sơ người lao động và Admin duyệt | Sản phẩm Worker/Admin | IMPLEMENTED | W,A,B | R01,R02,R22 | AuthService; AdminService; WorkerApprovalForm | Có route/API/action thật, unit không chứng minh KYC thật |
| B05 | Người lao động nhận/từ chối đơn và cập nhật công việc | Sản phẩm Worker; chuẩn đầu ra | IMPLEMENTED | W,B | R08,R12,R13 | OrderWorkflowService.transition; worker dashboard:544 | Bỏ qua offer là từ chối tại UI; chưa ledger từ chối riêng; Start guards có |
| B06 | Face Verification người lao động trước ca làm | Mô tả; mục tiêu AI; chuẩn đầu ra | PARTIAL | W,A,B,I | R09,R12 | FaceCoreService; face_models.py; workflow:229 | Pretrained identity+proof; PAD experimental; chưa thực nghiệm người thật đủ và thời điểm ca cần chốt |
| B07 | Nhận diện/phân loại sự cố từ ảnh, gợi ý dịch vụ và chi phí | Mô tả; mục tiêu AI | PARTIAL | C,B,I | R04,R05,R06 | recommendation/router.py; clip_classifier.py; OrdersService.createOrder | Có object/category→catalog+giá; chưa chứng minh phân loại fault/hư hỏng |
| B08 | Before–After validation hỗ trợ nghiệm thu chất lượng | Mô tả; mục tiêu AI; chuẩn đầu ra | BROKEN | C,W,B,I | R14,R15 | main.py:311/532; FastApiAiClient.compareBeforeAfter; verifyCompletion:639 | Heuristic/CV không quality classifier;2lỗi giả PASS tái hiện |
| B09 | Thanh toán và kết thúc đơn theo nghiệp vụ | Mô tả; sản phẩm Customer; chuẩn đầu ra | IMPLEMENTED | C,W,B | R15,R16 | OrdersService.acceptCompletion:669; wallet.domain:settleDirectPayment | Có direct receipt và COMPLETED; không bank/gateway proof; B11 đánh giá riêng phần chuyển ví |
| B10 | Tự tính/khấu trừ hoa hồng cấu hình theo đơn | Mô tả; Admin; mục tiêu giao dịch | IMPLEMENTED | W,A,B | R17,R23 | wallet.domain:orderAmounts/postLedger; adminCommissions.service.js | Có commission record/debit và setting; fee chưa phải tiền đã chuyển ra ngân hàng |
| B11 | Sau thanh toán chuyển thu nhập ròng vào ví người lao động | Mô tả câu dòng tiền | NOT_IMPLEMENTED | W,A,B | R16,R17 | wallet.domain.js:102–162; AppModule:25 | Flow active trừfee khỏi ví vận hành, không credit net; legacy payout chưa active |
| B12 | Quản lý thu nhập và rút tiền của người lao động | Sản phẩm Worker; mục tiêu đa nền tảng | PARTIAL | W,A,B | R17,R18 | worker-wallet.service.js; earnings.jsx; WalletActionForm.jsx | Có earnings/withdraw operating balance; thiếu liên hệ rút income credit B11 |
| B13 | Khách đánh giá sau sử dụng dịch vụ | Sản phẩm Customer | IMPLEMENTED | C,W,B | R21 | OrdersService.reviewOrder:687; OrderReviewCard.jsx | Có owner/stage logic và UI; HTTP DB chưa runtime mới |
| B14 | Admin quản lý danh mục dịch vụ | Sản phẩm Admin | IMPLEMENTED | A,B | R03,R22 | adminCategories.service.js; adminServices.service.js; AdminService | List/detail/filter/CRUD/status source; chưa browser CRUDlive |
| B15 | Admin quản lý giao dịch và dòng tiền | Sản phẩm Admin; mục tiêu giao dịch | IMPLEMENTED | A,B | R17,R18,R23 | financeService.js; walletService.js; AdminService | Có ledger/reconciliation/review; cần reconcile theo mô hình đề tài B11 |
| B16 | Admin giải quyết tranh chấp | Sản phẩm Admin | PARTIAL | C,W,A,B | R20,R24 | order-status.js:59; adminDisputes.service.js; SupportService | Ticket workflow có, Order.DISPUTED không outgoing; chưa end-to-end resolution |
| B17 | Chat thời gian thực qua WebSocket | Sản phẩm Backend định vị/chat | NOT_IMPLEMENTED | C,W,B | R26 | AppModule; orders.gateway.js SubscribeMessage inventory | Có support messages nhưng chưa chat Customer–Worker; không tính socket GPS thành chat |
| B18 | Bàn giao source, tài liệu PT-TK/DB/API và kết quả test | Chuẩn đầu ra/bàn giao | PARTIAL | C,W,A,B,I | R01–R26 | docs; schema; Swagger;08;10 | Có source/tài liệu/test,thiếu đồng bộ baseline,báo cáo KLTN/thực nghiệm đầy đủ |

## Tỷ lệ theo yêu cầu gốc

Implementation = số ID `IMPLEMENTED` / toàn bộ ID liên quan; không cộng PARTIAL/BROKEN/NOT_IMPLEMENTED, không trọng số; mỗi Bxx chỉ tính một lần ở toàn hệ thống. Bxx liên module có mặt ở nhiều bảng thành phần, không lấy trung bình tỷ lệ module. Có thể kiểm phép tính trong `evidence/requirement-assessment.json`.

| Phạm vi | Tử / mẫu | Hiện thực theo source, cần nghiệm thu |
|---|---:|---:|
| Customer App | 5/10 | 50.0% |
| Worker App | 7/14 | 50.0% |
| Admin Web | 4/9 | 44.44% |
| Backend | 10/18 | 55.56% |
| AI Service | 0/4 | 0.0% |
| Toàn hệ thống | 10/18 | 55.56% |

**10/18 IMPLEMENTED, 5/18 PARTIAL, 1/18 BROKEN, 2/18 NOT_IMPLEMENTED.** Không diễn giải tỷ lệ thấp của AI thành “không có code”: bốn outcome AI gồm Face, fault recognition, validation, tài liệu bàn giao; acceptance chất lượng còn thiếu nên không cộng vào implemented-complete.

| Chỉ số | Kết quả | Cách tính/giới hạn |
|---|---|---|
| Requirement Identification Coverage |18/18 = 100% ở cấp nhóm nội dung được trích, chưa chứng minh elicitation đầy đủ|Tất cả nhóm nêu trong nội dung người dùng có ID; thiếu acceptance NFR/rule/ngoại lệ/tiến độ, không tự chấm LO01 10 |
| Requirement Analysis Coverage |NOT_VERIFIED|Chưa có đặc tả/usecase được duyệt theo18ID; sơ đồ audit tái dựng không thay hồ sơ phân tích sinh viên |
| Business Process Modeling Coverage |NOT_VERIFIED|Có FSM/sequence/ERD; chưa ma trận quy trình/sơ đồ đúng theo baseline được nghiệm thu |
| Solution Design Coverage |NOT_VERIFIED|Thiếu design signoff; B11 / B17 thiếu active solution đúng yêu cầu, không suy từ source |
| Implementation Coverage |10/18 = 55.56% nguồn code, acceptance sơ bộ|Có5 PARTIAL/1 BROKEN/2 NOT_IMPLEMENTED; không gán PARTIAL = 50% |
| Verified Implementation Coverage |0/18 = 0% ở cấp toàn outcome xuyên runtime|Có unit/load/GPS verified cục bộ; chưa outcome liên hệ thống đầy đủ |
| Test Coverage theo requirement |NOT_VERIFIED đầy đủ|TC09 có mapping và evidence; chưa full acceptance cho từngB, không dùng pass rate98.08% làm coverage |
| Report Readiness |NOT_VERIFIED|Thiếu KLTN FixGo và đúng mẫu trình bày, không %cảm tính |

## Phân loại phần phát sinh/nâng cao

- **Dẫn xuất hỗ trợ:** JWT/RBAC/ownership, history/idempotency/error handling/recovery: cần cho các outcome gốc nhưng acceptance chưa được lượng hóa.
- **Phát sinh chưa bắt buộc gốc:** báo giá phát sinh R11, voucher, ngân hàng versioning, support center/feedback riêng, cấu hình threshold ví; không được đưa vào mẫu số gốc để kéo tỷ lệ.
- **Nâng cao:** AI data-labeling/labs, nhiều detector research candidate, evaluated PAD chuyên sâu/multi-instance. Face chính chủ vẫn là yêu cầu gốc, không được gán toàn Face ngoài phạm vi.
- **Ngoài phạm vi đã được duyệt:** chưa có văn bản xác định. Không tự loại bỏ payout/chat/fault classification; cần điều chỉnh đề tài được chấp thuận nếu chọn mô hình direct cash/object recognition hiện tại.

ChecklistR26 trước khi nhận đề tài được giữ ở `evidence/exploratory-rtm.md` và exploratory JSON, **không dùng để chấm LO05 sau khi đã có baseline gốc**.
