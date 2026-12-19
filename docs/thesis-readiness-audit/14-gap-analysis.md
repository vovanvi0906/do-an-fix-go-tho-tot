# GAP và ưu tiên hoàn thiện

Nguồn yêu cầu chính là [baseline người dùng cung cấp](18-user-provided-baseline.md), với 18 yêu cầu B01–B18 được truy vết trong [RTM](02-requirement-traceability-matrix.md). Danh sách 19 vấn đề dưới đây hợp nhất các phát hiện từ code, kiểm thử và tài liệu; không thay thế một cuộc audit bảo mật toàn diện.

P0 là vấn đề chặn luồng chính, demo hoặc thiếu bằng chứng cốt lõi. P1 ảnh hưởng đáng kể đến tiêu chí LO. P2 cải thiện chất lượng. P3 là nội dung nâng cao. Một số giải pháp cần sinh viên và GVHD chốt phạm vi; audit chỉ đề xuất, chưa thay đổi đề tài hoặc sửa ứng dụng.

Ước lượng ngày công phục vụ lập kế hoạch cho kỹ sư đã quen code, chưa tính thời gian chờ thiết bị, dữ liệu hoặc quyết định của GVHD. Không cộng các khoảng ước lượng thành thời hạn cam kết.

Có ba nhóm công việc: sửa source code (G01, G02, G05, G06, G13–G18 tùy phạm vi); bổ sung tài liệu, sơ đồ và bằng chứng (G08–G12, G16, G19); sinh viên kiểm thử và chuẩn bị kiến thức bảo vệ (G03, G07, G10, G12). Các nhóm có thể giao nhau. Không bắt buộc viết thêm code cho nội dung đã được điều chỉnh phạm vi hợp lệ.

## G01 — P0: Fallback trả .92/PASS, response rỗng trả .9/PASS

- **Nhóm việc:** Source code. **LO:** LO02, LO05, LO06. **Requirement:** B08. **Module:** AI/Backend.
- **Hiện trạng và bằng chứng:** `ai-service/main.py:532`; `server/src/modules/orders/orders.service.js:639`; `evidence/reproduce-compare-fallback.log`. AI mất kết nối hoặc thiếu dữ liệu trả về vẫn có thể được báo nghiệm thu đạt.
- **Ảnh hưởng:** Tạo kết luận nghiệm thu không có căn cứ; chặn tuyên bố chất lượng của chức năng cốt lõi.
- **Giải pháp:** Kiểm tra chặt response contract, đặt timeout và trả `unavailable`/`INCONCLUSIVE` khi thiếu bằng chứng; khách vẫn được xem ảnh để quyết định. **File dự kiến:** `ai-service/main.py`; `server/src/infrastructure/external/ai/fastapi-ai.client.js`; `aiFallbackHelper.js`; `orders.service.js`. Audit chưa sửa.
- **Acceptance Criteria:** Outage, response thiếu trường hoặc `{}` không được tạo điểm PASS; hiển thị engine và giới hạn đánh giá rõ ràng. **Test Case:** TC08, TC09, TC33.
- **Dependencies:** Không. **Công sức sơ bộ:** 1–3 ngày công nếu contract và UI đã thống nhất.

## G02 — P0: Chưa ghi có thu nhập ròng vào ví; hiện chỉ trừ commission từ ví vận hành

- **Nhóm việc:** Chốt phạm vi và source code. **LO:** LO01, LO04, LO05. **Requirement:** B11, B12. **Module:** Finance.
- **Hiện trạng và bằng chứng:** `server/src/modules/worker-wallet/wallet.domain.js:102` (`settleDirectPayment`); baseline tại tài liệu 18. Luồng hiện tại là khách trả trực tiếp và ví thợ bị trừ phí FixGo, khác yêu cầu chuyển phần còn lại vào ví người lao động.
- **Ảnh hưởng:** Mô hình dòng tiền chưa đáp ứng đề tài gốc.
- **Giải pháp:** Cùng GVHD chốt cách đáp ứng ledger thu nhập ròng hoặc phê duyệt điều chỉnh phạm vi. Chưa tự viết lại hệ thống. **File dự kiến:** `wallet.domain.js`; worker-wallet service; tích hợp Payment/CommissionRecord; UI thu nhập và tài liệu.
- **Acceptance Criteria:** Theo chính sách được duyệt, payment 100000 và phí 15000 tạo đúng một khoản ghi có thu nhập 85000; retry không ghi trùng. Nếu thay đổi yêu cầu thì phải có xác nhận điều chỉnh phạm vi. **Test Case:** TC23, TC24 và TC34 (ghi có thu nhập ròng; NOT_RUN).
- **Dependencies:** Chốt nguồn tiền, ledger và trạng thái pending/available; không cần giao dịch ngân hàng thật. **Công sức sơ bộ:** Chưa đủ cơ sở ước lượng trước khi chốt mô hình.

## G03 — P0: Chưa kiểm thử quy trình xuyên suốt hai app, Admin và database

- **Nhóm việc:** Kiểm thử. **LO:** LO05, LO06, LO08. **Requirement:** B01–B18. **Module:** Toàn hệ thống.
- **Hiện trạng và bằng chứng:** `evidence/environment-probe.json`; tài liệu 08 và 09. Chưa có kết quả thực thi quy trình đầy đủ giữa các ứng dụng.
- **Ảnh hưởng:** Chưa thể xác nhận demo bảo vệ hoạt động xuyên suốt.
- **Giải pháp:** Dựng môi trường QA riêng, thực hiện các case ưu tiên trong bộ 35 case và chạy quy trình đầy đủ. **File dự kiến:** QA runbook và artifacts kiểm thử; không thay đổi database ứng dụng đang dùng.
- **Acceptance Criteria:** Video/log truy vết cùng `orderId`, history, media, payment và ledger; có kết quả thực tế cho nhánh lỗi, race và reconnect. **Test Case:** TC14–TC33.
- **Dependencies:** G01, G02; thiết bị, storage và Face Verification hợp lệ. **Công sức sơ bộ:** 2–5 ngày sau khi môi trường và code sẵn sàng; phụ thuộc các blocker.

## G04 — P1: Nhận diện object/category chưa thay thế phân loại dạng sự cố

- **Nhóm việc:** Chốt phạm vi, source code và dữ liệu. **LO:** LO01, LO02, LO05. **Requirement:** B07. **Module:** AI.
- **Hiện trạng và bằng chứng:** `ai-service/recommendation/router.py:14`; tài liệu 07 và 18. Pipeline nhận diện đối tượng/danh mục chưa đủ chứng minh phân loại lỗi hư hỏng theo yêu cầu.
- **Ảnh hưởng:** Tuyên bố về AI có thể không khớp mục tiêu đã đăng ký.
- **Giải pháp:** Xác định các lớp sự cố, ground truth, metric và tính khả thi; hoặc có điều chỉnh mục tiêu được duyệt. Giữ lựa chọn dịch vụ thủ công. **File dự kiến:** Model card, dataset, evaluation, router, UI và tài liệu tùy quyết định.
- **Acceptance Criteria:** Có đánh giá độc lập theo đúng nhãn sự cố và phạm vi bao phủ, hoặc mục tiêu điều chỉnh được duyệt; không đổi tên object thành fault để coi là hoàn thành. **Test Case:** TC13.
- **Dependencies:** GVHD, quyền sử dụng dữ liệu và evaluation protocol. **Công sức sơ bộ:** Chưa thể ước lượng nghiên cứu khi chưa có dataset phù hợp.

## G05 — P1: Chưa thấy chat Customer–Worker đang hoạt động

- **Nhóm việc:** Source code và chốt phạm vi. **LO:** LO01, LO04, LO05. **Requirement:** B17. **Module:** Realtime chat.
- **Hiện trạng và bằng chứng:** `server/src/app.module.js` (`AppModule`); danh sách `SubscribeMessage` trong `server/src/modules/orders/orders.gateway.js`; tài liệu 18. Chưa thấy luồng chat giữa khách và thợ được nối vào runtime.
- **Ảnh hưởng:** Thiếu chức năng backend được nêu rõ trong sản phẩm đăng ký.
- **Giải pháp:** Thiết kế chat theo đơn hàng, ownership và retention; hoặc có điều chỉnh phạm vi được duyệt. **File dự kiến:** `modules/chat`, màn hình chat trên web/mobile và schema nếu cần, sau audit.
- **Acceptance Criteria:** Hai actor gửi/nhận và xem lịch sử đúng quyền; xử lý offline/reconnect; từ chối người ngoài đơn. Nếu bỏ chức năng, cần xác nhận điều chỉnh phạm vi. **Test Case:** TC35 (chat; NOT_RUN) và TC33.
- **Dependencies:** Chốt phạm vi và chính sách riêng tư. **Công sức sơ bộ:** Chưa đủ thiết kế để ước lượng.

## G06 — P1: Có ticket workflow nhưng trạng thái DISPUTED chưa có nhánh thoát

- **Nhóm việc:** Source code và chốt phạm vi. **LO:** LO03, LO04, LO05. **Requirement:** B16. **Module:** Disputes.
- **Hiện trạng và bằng chứng:** `server/src/modules/orders/constants/order-status.js:59`; chức năng support/adminDisputes. FSM chưa khai báo chuyển trạng thái ra khỏi DISPUTED.
- **Ảnh hưởng:** Đơn hoặc thợ có thể tồn ở trạng thái chưa kết thúc; chưa chứng minh xử lý tranh chấp trọn quy trình.
- **Giải pháp:** Chốt chính sách resolution, rework/refund/close và các invariant tài chính; liên kết ticket với kết quả xử lý đơn. **File dự kiến:** FSM, support/admin service, UI và tài liệu.
- **Acceptance Criteria:** Admin xử lý đơn theo chính sách mà không bỏ qua settlement; có audit trail và cập nhật availability đúng. **Test Case:** TC27.
- **Dependencies:** Chính sách được duyệt và G02. **Công sức sơ bộ:** 2–5 ngày nếu các nhánh xử lý đã rõ; chưa bao gồm tích hợp refund provider.

## G07 — P1: 25 assertion thất bại, một suite Customer lỗi parse và socket chưa cleanup

- **Nhóm việc:** Kiểm thử và source code. **LO:** LO05, LO06. **Requirement:** B01, B03, B05, B12, B18. **Module:** Mobile.
- **Hiện trạng và bằng chứng:** `evidence/apps-test-summary.json` và log mobile. Có lỗi assertion, parse và open handles cần phân loại.
- **Ảnh hưởng:** Bằng chứng regression chưa đạt; các lỗi ACK/timeout chưa được giải thích đầy đủ.
- **Giải pháp:** Phân biệt assertion lỗi thời, native font/ESM mock và regression thật; sửa test hoặc ứng dụng theo acceptance; cleanup transport. **File dự kiến:** `jest.setup.js`, tests và file ứng dụng nếu xác nhận regression.
- **Acceptance Criteria:** Các suite đạt, hoặc mỗi lỗi còn lại có giải thích và reproduction rõ; không xóa test để đạt kết quả xanh; kiểm tra GPS/ACK đúng phạm vi. **Test Case:** TC14, TC31 và bộ unit hiện có.
- **Dependencies:** Không. **Công sức sơ bộ:** 1–3 ngày phân loại, thêm thời gian nếu có regression ứng dụng.

## G08 — P1: Trùng hash giữa train–validation và train–test; validation 100% chưa độc lập

- **Nhóm việc:** Dữ liệu và tài liệu. **LO:** LO02, LO06, LO08. **Requirement:** B07. **Module:** Classification.
- **Hiện trạng và bằng chứng:** `evidence/ai-artifact-recheck.json`; `ai-service/training/prepare_dataset.py`. Có 210 ảnh trùng hash train–validation và 109 ảnh trùng hash train–test.
- **Ảnh hưởng:** Không thể dùng kết quả validation 100% làm bằng chứng khả năng tổng quát hóa.
- **Giải pháp:** Công bố leakage, khử trùng theo nguồn và khóa tập ảnh thật kiểm thử độc lập. Không cần huấn luyện thêm nếu loại classifier này khỏi tuyên bố kết quả. **File dự kiến:** Dataset manifest, train/evaluation protocol, báo cáo và model card.
- **Acceptance Criteria:** Không trùng ảnh hoặc rò rỉ nguồn giữa các split; metric ghi rõ split và quyền dữ liệu; không dùng 100% trên dữ liệu synthetic để khẳng định chất lượng ảnh thật. **Test Case:** TC13.
- **Dependencies:** Ảnh có quyền sử dụng và annotation phù hợp. **Công sức sơ bộ:** Chưa ước lượng được thời gian thu thập dữ liệu.

## G09 — P1: Detector V2 chưa đạt gate; AP50 .481, OOD 18.84%, chỉ 10 target

- **Nhóm việc:** Dữ liệu và tài liệu. **LO:** LO02, LO06. **Requirement:** B07. **Module:** Detector.
- **Hiện trạng và bằng chứng:** Manifest và evaluation V2 được dẫn trong tài liệu 07. Model còn giới hạn về chất lượng, coverage và quyền sử dụng; đang ở mức research-only.
- **Ảnh hưởng:** Chưa đủ căn cứ tuyên bố đạt quality gate hoặc sẵn sàng production.
- **Giải pháp:** Giữ nhãn experimental; báo cáo metric, failure cases và quyền sử dụng; đặt acceptance phù hợp phạm vi được duyệt. **File dự kiến:** Model card, evaluation, hồ sơ quyền sử dụng và báo cáo; không xóa weights.
- **Acceptance Criteria:** Không tuyên bố production-ready; truy vết được test set, threshold, version và hash; không chỉ chọn metric thuận lợi. **Test Case:** TC13.
- **Dependencies:** Dữ liệu độc lập và evaluation protocol. **Công sức sơ bộ:** Chưa đủ cơ sở ước lượng việc nâng chất lượng.

## G10 — P1: PAD registry trống, ngưỡng experimental .60; còn nhiều lỗi thu nhận ảnh khuôn mặt

- **Nhóm việc:** Dữ liệu và kiểm thử. **LO:** LO02, LO05, LO06. **Requirement:** B06. **Module:** Face/PAD.
- **Hiện trạng và bằng chứng:** `ai-service/pad_policy.py:34` và kết quả FaceID được dẫn trong tài liệu 07; `docs/faceid-improvement/evidence/results-summary.json`.
- **Ảnh hưởng:** Chưa chứng minh đầy đủ xác minh chính chủ/liveness theo phạm vi chất lượng mong muốn.
- **Giải pháp:** Hiệu chỉnh identity/quality và đánh giá PAD bằng dữ liệu hợp lệ; công bố rõ chế độ experimental; không bypass kiểm tra để demo. **File dự kiến:** Face protocol, model card, tests và cấu hình sau khi được duyệt.
- **Acceptance Criteria:** Báo cáo FMR/FNMR và acquisition failures; nếu tuyên bố PAD thì có APCER/BPCER; threshold và test split độc lập; demo Face thật với quyền và consent phù hợp. **Test Case:** TC18, TC19.
- **Dependencies:** Consent, quyền dữ liệu và thiết bị. **Công sức sơ bộ:** Chưa đủ cơ sở ước lượng thu thập dữ liệu.

## G11 — P1: Có baseline từ người dùng, còn thiếu acceptance, NFR, kế hoạch và sơ đồ đồng bộ

- **Nhóm việc:** Tài liệu. **LO:** LO01, LO03, LO04, LO07. **Requirement:** B18. **Module:** Requirements/design.
- **Hiện trạng và bằng chứng:** Tài liệu 18, 04, 10; `.agents/context/api-specs.md`. Các mục tiêu định tính chưa đủ tiêu chí nghiệm thu và truy vết thiết kế.
- **Ảnh hưởng:** Khó đánh giá coverage và bảo đảm báo cáo khớp code.
- **Giải pháp:** Chốt 18 Requirement ID, nhu cầu khảo sát, acceptance/NFR và thay đổi phạm vi; đồng bộ Use Case, ERD, FSM và Sequence Diagram. **File dự kiến:** RTM, SRS, báo cáo và sơ đồ; không sửa ứng dụng cho riêng việc tài liệu.
- **Acceptance Criteria:** GVHD review; mỗi Bxx liên kết design/source/test; ghi rõ quyết định thay đổi B07, B11 và B17 nếu có. **Test Case:** TC33 và review báo cáo.
- **Dependencies:** Baseline tại tài liệu 18; quyết định G02, G04 và G05. **Công sức sơ bộ:** 2–4 ngày tài liệu, kèm sinh viên review.

## G12 — P1: Chưa có báo cáo KLTN FixGo, mẫu chính thức và buổi bảo vệ thử

- **Nhóm việc:** Tài liệu và chuẩn bị của sinh viên. **LO:** LO07, LO08. **Requirement:** B18. **Module:** Report/defense.
- **Hiện trạng và bằng chứng:** Tài liệu 10, 11, 12 và kết quả khảo sát workspace. Chưa tìm thấy đủ bản báo cáo và hướng dẫn KLTN chính thức phù hợp để kiểm tra.
- **Ảnh hưởng:** Chưa thể chấm đầy đủ LO07 và LO08.
- **Giải pháp:** Lấy mẫu chính thức; viết báo cáo, trích dẫn và render; thu ảnh thực tế; luyện phản biện theo thời lượng được quy định. **File dự kiến:** Báo cáo, slide, video và QA artifacts.
- **Acceptance Criteria:** Đúng mẫu, có nguồn trích dẫn; giới hạn AI và mô hình tài chính khớp code; có bảo vệ thử và feedback. **Test Case:** Review báo cáo và TC33.
- **Dependencies:** G11 và bằng chứng thực tế. **Công sức sơ bộ:** Chưa đủ kế hoạch học kỳ để ước lượng tổng.

## G13 — P1: Route web Customer/Worker truy cập được nhưng có mock success khi API lỗi

- **Nhóm việc:** Source code. **LO:** LO04, LO05. **Requirement:** B01, B05, B18. **Module:** Web portal.
- **Hiện trạng và bằng chứng:** Các hàm trong `client/src/features/customer/services/customerOrderService.js:54`, `client/src/features/workers/services/worker.service.js:79,113` và `client/src/routers/routes.jsx`, được truy vết tại `working-apps.md`. Các route ngoài Manager vẫn có thể được truy cập.
- **Ảnh hưởng:** Người dùng hoặc người xem demo có thể hiểu nhầm đơn/trạng thái giả là dữ liệu thật.
- **Giải pháp:** Không trả thành công khi API lỗi; mock chỉ tồn tại trong demo mode có nhãn rõ, hoặc ẩn route không thuộc sản phẩm. **File dự kiến:** `client/src/features/customer/services`, worker services và routes.
- **Acceptance Criteria:** Lỗi 401/403/409 hoặc mạng không được chuyển order/status local thành thành công. **Test Case:** Bổ sung case API lỗi cho các route này.
- **Dependencies:** Chốt phạm vi web portal. **Công sức sơ bộ:** 0.5–2 ngày.

## G14 — P1: Secret mặc định, refresh token stateless và lưu token ở AsyncStorage/localStorage

- **Nhóm việc:** Source code và triển khai. **LO:** LO04, LO05. **Requirement:** B18 và yêu cầu bảo mật dẫn xuất. **Module:** Auth/storage.
- **Hiện trạng và bằng chứng:** `server/src/modules/auth/auth.module.js:24`; `auth.service.js:55`; các hàm tokenStorage được dẫn trong `working-apps.md`. Local có khai báo JWT secret; chưa kết luận instance dùng giá trị mặc định.
- **Ảnh hưởng:** Rủi ro cấu hình sai, token replay và trích xuất dữ liệu lưu cục bộ; chưa khai thác trên môi trường thật.
- **Giải pháp:** Từ chối khởi động khi thiếu key; dùng kho lưu token phù hợp; mô tả hoặc bổ sung revocation theo phạm vi. **File dự kiến:** Auth config, tokenStorage, tests và runbook.
- **Acceptance Criteria:** Không dùng key mặc định khi triển khai; quy định rõ logout/replay; token không xuất hiện trong log. **Test Case:** TC11, TC32.
- **Dependencies:** Threat model. **Công sức sơ bộ:** 1–3 ngày cho cấu hình/lưu trữ; rotation policy tùy phạm vi.

## G15 — P1: Public client log nhận payload tự do; xử lý URL/đường dẫn ảnh cần giới hạn

- **Nhóm việc:** Source code và triển khai. **LO:** LO04, LO06. **Requirement:** B18. **Module:** Logging/AI I/O.
- **Hiện trạng và bằng chứng:** `server/src/modules/logs/logs.controller.js:21`; `logs.service.js:45`; `ai-service/main.py:106`. Log ghi đồng bộ, còn dữ liệu tự do từ client; decoder nhận nguồn ảnh cần đánh giá giới hạn.
- **Ảnh hưởng:** Rủi ro dung lượng đĩa, PII, fetch URL và đường dẫn cục bộ; chưa thực hiện khai thác thật.
- **Giải pháp:** Validation, giới hạn kích thước/tần suất, redaction, rotation và timeout; giới hạn nguồn ảnh, scheme và redirect. **File dự kiến:** Logs service, AI decoder và network runbook.
- **Acceptance Criteria:** Từ chối payload quá lớn hoặc nguồn ảnh không hợp lệ; không log ảnh sinh trắc/key; request có timeout giới hạn. **Test Case:** TC32 và các case decoder nhận đầu vào không hợp lệ.
- **Dependencies:** Threat model. **Công sức sơ bộ:** 1–3 ngày review và bổ sung guard.

## G16 — P1: Compose mới bao gồm data/AI; chưa kiểm chứng khôi phục và tải hệ thống

- **Nhóm việc:** Triển khai và kiểm thử. **LO:** LO04, LO06. **Requirement:** B18. **Module:** Runtime/deployment.
- **Hiện trạng và bằng chứng:** `docker-compose.yml`; `server/src/main.js:18`; `evidence/environment-probe.json`. CORS phản chiếu origin, các cổng data được publish; chưa có bằng chứng phạm vi mạng thực tế.
- **Ảnh hưởng:** Chưa chứng minh khả năng dựng lại môi trường demo hoặc triển khai production.
- **Giải pháp:** Viết QA runbook với phiên bản được cố định; thiết kế proxy/TLS và ranh giới mạng theo môi trường; thử backup/restore riêng. **File dự kiến:** Runbook, CI và cấu hình triển khai sau audit.
- **Acceptance Criteria:** Máy khác dựng được môi trường mà không `db push` lên database ứng dụng; restore trên QA đạt; có readiness và log. **Test Case:** TC32, TC33.
- **Dependencies:** Hạ tầng riêng; không dùng tiền thật. **Công sức sơ bộ:** 1–3 ngày cho demo runbook; chưa ước lượng production.

## G17 — P2: 10 lỗi TypeScript ở route legacy; query active order trên web sai ID/trạng thái

- **Nhóm việc:** Source code. **LO:** LO05, LO06. **Requirement:** B18. **Module:** Worker legacy/Customer widget.
- **Hiện trạng và bằng chứng:** `evidence/worker-app-typecheck.log`; `server/src/modules/customer-home/customer-home.service.js:128`.
- **Ảnh hưởng:** Typecheck thất bại; widget web có thể bỏ sót đơn. Không quy lỗi widget này cho Customer Expo.
- **Giải pháp:** Truy import để dọn hoặc sửa route legacy; dùng đúng User ID và canonical states trong query. **File dự kiến:** Worker `HomeScreen`/`useSelectServiceWizard`; `customer-home.service.js`.
- **Acceptance Criteria:** Typecheck đạt; widget thấy đúng đơn của user; mobile flow không regression. **Test Case:** Bổ sung widget test; TC31.
- **Dependencies:** Không. **Công sức sơ bộ:** 0.5–2 ngày.

## G18 — P2: Backend có báo giá, UI action mới chỉ tìm thấy ở luồng legacy

- **Nhóm việc:** Source code và tài liệu. **LO:** LO03, LO05. **Requirement:** R11, yêu cầu phát sinh. **Module:** Quote/UX.
- **Hiện trạng và bằng chứng:** `working-apps.md`; `server/src/modules/orders/orders.service.js:765`. Chưa xác minh action báo giá có thể truy cập trong luồng UI đang dùng.
- **Ảnh hưởng:** Nếu tiếp tục trình bày đây là tính năng hoàn chỉnh thì demo UI chưa đủ bằng chứng.
- **Giải pháp:** Chốt có giữ tính năng trong phạm vi không; nếu giữ, nối UI và kiểm thử accept/reject. Không đưa yêu cầu phát sinh vào mẫu số core để tăng điểm. **File dự kiến:** Order/job UI, sơ đồ và báo cáo.
- **Acceptance Criteria:** Action báo giá truy cập được, hoặc báo cáo ghi đúng giới hạn; giữ guard cho quote pending/rejected. **Test Case:** TC20.
- **Dependencies:** Phạm vi được GVHD xác nhận. **Công sức sơ bộ:** 1–3 ngày nếu cần nối UI.

## G19 — P2: Comment và môi trường chưa nhất quán; bundle Admin lớn

- **Nhóm việc:** Tài liệu và source code. **LO:** LO02, LO04. **Requirement:** B02, B18. **Module:** Docs/performance.
- **Hiện trạng và bằng chứng:** `server/src/modules/orders/order-queue.service.js:176` mặc định dừng ở 11 km dù comment nêu 15 km; `orders.controller.js:473` nói cộng ví trái với code trừ phí; `evidence/admin-build.log` có bundle khoảng 1.47 MB; `ai-service/requirements.txt` dùng giới hạn phiên bản `>=`.
- **Ảnh hưởng:** Dễ trả lời sai khi phản biện hoặc không lặp lại được môi trường. Bundle có thể ảnh hưởng mạng yếu nhưng chưa có phép đo người dùng.
- **Giải pháp:** Đồng bộ tài liệu AS-IS và comment, khóa phiên bản môi trường; cân nhắc lazy loading sau khi đo. **File dự kiến:** Docs, comments, requirements lock và client routes.
- **Acceptance Criteria:** Tài liệu mô tả đúng 11 km và debit commission; ghi hash/phiên bản môi trường; không tuyên bố latency/RAM chưa đo. **Test Case:** Review tài liệu và TC15.
- **Dependencies:** Không. **Công sức sơ bộ:** 0.5–2 ngày.

## P3 — Không cần mở rộng để đáp ứng khóa luận

Chưa có bằng chứng cần thêm chatbot/LLM, microservices, CQRS, event sourcing, model nghiên cứu mới, Kubernetes, thanh toán production hoặc thương mại hóa. Có thể đưa vào hướng phát triển; không dùng các tính năng này thay cho B07, B08, B11 và B17 còn thiếu. Không xóa model hoặc dữ liệu để làm gọn audit.
