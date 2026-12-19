# Bộ câu hỏi phản biện dựa trên source hiện tại

Đây là gợi ý học và luyện, không chứng minh sinh viên đã nắm kiến thức. Không chấm kỹ năng thuyết trình/LO08 khi chưa bảo vệ thử. Dùng đường dẫn dưới cùng thư mục root repository; shorthand file/class có thể tra trong17 và ghi chú thành phần. Các số metric lịch sử luôn giữ split/version; không thuộc kết quả đo mới của audit.

## Q01. Vì sao chọn FixGo, bài toán có cấp thiết không?

**Trả lời đề xuất:** Dự án giải quyết lựa chọn dịch vụ, kết nối thợ và theo dõi công việc tại nhà. Code chứng minh workflow; tính cấp thiết xã hội cần khảo sát có nguồn, hiện chưa đủ bằng chứng định lượng.

**Bằng chứng kỹ thuật/sơ đồ:** `README.md:1; RTM02`.

**Cần tự nắm:** Tự trình bày mục tiêu, phạm vi được GVHD duyệt; không bịa thị trường.

## Q02. Khác gì hệ thống đặt dịch vụ CRUD?

**Trả lời đề xuất:** Có tìm thợ theo khoảng cách/eligibility, FSM/row-lock, theo dõi GPS, proof Face theo đơn, media và ledger hoa hồng. Không lấy số màn hình làm đóng góp.

**Bằng chứng kỹ thuật/sơ đồ:** `OrderWorkflowService.transition; OrderTravelService; wallet.domain`.

**Cần tự nắm:** Nắm invariant từng bước và demo thật; sơ đồ04–05.

## Q03. Kiến trúc hoạt động như thế nào?

**Trả lời đề xuất:** Ba client gọi Nest modular monolith; Prisma→PostgreSQL, Redis/BullMQ/PubSub cho queue/realtime; Nest gọi FastAPI inference qua HTTP. AI tách process, chưa là hệ microservice đầy đủ.

**Bằng chứng kỹ thuật/sơ đồ:** `server/src/app.module.js:25; docker-compose.yml:63`.

**Cần tự nắm:** Phân biệt modular monolith/microservice, DI/dependency inversion; sơ đồ05.

## Q04. Vì sao Expo, Nest, PostgreSQL và Python?

**Trả lời đề xuất:** React chung kỹ năng web/mobile; Nest cấu trúc module/guard; PostgreSQL phù hợp transaction/row lock/ledger; Python có model/image ecosystem. Trade-off native QA, coupling ORM, network AI và cold start.

**Bằng chứng kỹ thuật/sơ đồ:** `03-technology-evaluation.md; evidence/technology-versions.json`.

**Cần tự nắm:** Tự học so sánh với Flutter/Express/SQL trực tiếp, không khẳng định mới nhất.

## Q05. AI đóng góp gì, có chẩn đoán lỗi điện/nước không?

**Trả lời đề xuất:** Nhận diện đối tượng và gợi ý danh mục/dịch vụ, khách xác nhận. CLIP/YOLO không chứng minh lỗi kỹ thuật hay sửa chữa an toàn. BEFORE/AFTER chỉ image signals và đang có fallback sai.

**Bằng chứng kỹ thuật/sơ đồ:** `ai-service/recommendation/router.py:14; main.py:311; 07`.

**Cần tự nắm:** Phân biệt target/fault/sign/service và uncertainty.

## Q06. Model tự train hay pretrained?

**Trả lời đề xuất:** CLIP/YuNet/SFace/PAD là pretrained; category YOLO có fine-tune5epochs; detector V2 fine-tune60epochs từ checkpoint. Không gọi train from scratch.

**Bằng chứng kỹ thuật/sơ đồ:** `ai-service/runs/classify/fixgo_cls_v1/args.yaml; V2 manifest; 07`.

**Cần tự nắm:** Nắm transfer learning, model architecture, checkpoints/hash và đóng góp tích hợp.

## Q07. Dataset từ đâu và split có đáng tin?

**Trả lời đề xuất:** Classification có ảnh synthetic, exact hash trùng210 train–val và109 train–test;100%val không generalize. V2 có manifest research,1179/227/237 train/val/test, source/rights cần hoàn thiện.

**Bằng chứng kỹ thuật/sơ đồ:** `evidence/ai-artifact-recheck.json; .detector-data/multiclass-v2-research/yolo/dataset-manifest.json`.

**Cần tự nắm:** Giải thích leakage, source grouping, near duplicates, rights và test lock.

## Q08. Độ chính xác AI là bao nhiêu?

**Trả lời đề xuất:** Không có một Accuracy chung. Detector V2 artifact: AP50=.4810, AP50–95=.2281, microP=.5984/R=.3959/F1=.4765; OOD13/69=18.84%, fail acceptance. Đây metric lưu trước, không phép đo mới.

**Bằng chứng kỹ thuật/sơ đồ:** `07-ai-evaluation.md; V2 independent-evaluation.json`.

**Cần tự nắm:** Nắm IoU/AP/P/R/F1/threshold, macro/micro, OOD và confidence interval.

## Q09. CLIP score có phải xác suất đúng?

**Trả lời đề xuất:** Không. Là cosine image/text, prompt và margin/negative hỗ trợ abstain. Cần calibration/test phù hợp, không diễn giải score.8 là80% đúng.

**Bằng chứng kỹ thuật/sơ đồ:** `ai-service/clip_classifier.py; recommendation/object_prompts.py`.

**Cần tự nắm:** Nắm embedding normalization, cosine, prompt bias, OOD.

## Q10. Nếu AI sai hoặc chết thì sao?

**Trả lời đề xuất:** Object scan cho unknown/manual catalog selection. Compare hiện có lỗi trả.92/PASS khi chết và.9/PASS với{}; phải sửa contract/unavailable, không dùng fallback làm nghiệm thu AI.

**Bằng chứng kỹ thuật/sơ đồ:** `FastApiAiClient.diagnoseIncident:26; compareBeforeAfter:52; evidence/reproduce-compare-fallback.log`.

**Cần tự nắm:** Giải thích safe degradation, timeout, giữ khách quyết định; TO-BE05.

## Q11. Tìm thợ có thật dùng PostGIS không?

**Trả lời đề xuất:** Database có PostGIS/GiST, nhưng query dispatch dùng acos khoảng cách cầu trên lat/lng; lọc online/approved/service/wallet, sort distance LIMIT20. Không tuyên bố spatial index tối ưu query hiện tại.

**Bằng chứng kỹ thuật/sơ đồ:** `server/src/modules/orders/orders.service.js:433`.

**Cần tự nắm:** Nắm Haversine vs spherical law of cosines, ST_DWithin/index; cần EXPLAIN trước tối ưu.

## Q12. Không có thợ thì mở bán kính đến đâu?

**Trả lời đề xuất:** Initial5km,3phút mở thêm2km, default attempts khiến chuỗi5→7→9→11. Comment15km chưa khớp điều kiện attempts.

**Bằng chứng kỹ thuật/sơ đồ:** `server/src/modules/orders/order-queue.service.js::scheduleRadiusExpansion; radius-expansion.js:7`.

**Cần tự nắm:** Tự tính điều kiện dừng, stale jobs/recheck, không demo claim15km.

## Q13. Hai thợ nhận một đơn thì sao?

**Trả lời đề xuất:** Workflow transaction lock worker trước order, kiểm assigned/status/busy/eligibility, updateMany predicate status+updatedAt. Thiết kế serialize cùng đơn và cùng thợ; unit PASS nhưng DB race chưa chạy mới.

**Bằng chứng kỹ thuật/sơ đồ:** `order-workflow.service.js:88–110,211–227,295`.

**Cần tự nắm:** Nắm lock ordering/deadlock/transaction isolation; TC16–17.

## Q14. Đồng bộ giữa ứng dụng có đảm bảo tuyệt đối?

**Trả lời đề xuất:** REST mutation commit rồi emit socket; client refetch snapshot/rejoin. Socket không phải durable truth; không có outbox nên có failure window sau commit trước event/enqueue.

**Bằng chứng kỹ thuật/sơ đồ:** `order-workflow.service.js:330; orders.service.js:248; useOrderRecovery`.

**Cần tự nắm:** Nắm at-least-once/exactly-once/idempotency, stale-response fencing; TC31.

## Q15. Mất WebSocket hoặc tắt app thì làm gì?

**Trả lời đề xuất:** Worker recovery focus/foreground/reconnect và customer detail refetch lấy state DB. Chưa có device outage run; không replay accept/payment mù và không đổi thành success local.

**Bằng chứng kỹ thuật/sơ đồ:** `worker-app/src/features/orders/hooks/useOrderRecovery.js; customer-app/src/features/orders/hooks/useOrderDetailSync.js`.

**Cần tự nắm:** Tự học room lifecycle, ACK, generation/version, UI offline; cần kiểm path từ evidence index.

## Q16. GPS chính xác đến đâu, có giả mạo không?

**Trả lời đề xuất:** Server kiểm range/accuracy/time/stage và throttle, arrival gần/fresh hoặc audit override có reason. GPS client vẫn spoof được; ETA distance×4 là heuristic. GPS DB2test PASS không chứng minh accuracy ngoài đường.

**Bằng chứng kỹ thuật/sơ đồ:** `order-travel.service.js:36; travel-domain.js::assertArrival; travel-disposable.log`.

**Cần tự nắm:** Nắm timestamp/receivedAt, background permission, privacy/retention.

## Q17. Tại sao Start cần Face proof và BEFORE?

**Trả lời đề xuất:** Proof gắn worker/order/template/model/epoch/expiry, consume trong transaction; BEFORE sau ARRIVED và quote approved ngăn nhảy bước. Ảnh khách ISSUE không thay BEFORE thợ.

**Bằng chứng kỹ thuật/sơ đồ:** `order-workflow.service.js:229; order-before-media.service.js`.

**Cần tự nắm:** Nắm authentication vs authorization, single-use proof/replay; TC18.

## Q18. Xác thực khuôn mặt hoạt động ra sao?

**Trả lời đề xuất:** YuNet tìm mặt, SFace tạo embedding128 chiều, cosine so template đã mã hóa; session/proof backend quản quyền. Không phải Apple Face ID. Threshold.60 provisional cần calibration.

**Bằng chứng kỹ thuật/sơ đồ:** `ai-service/face_models.py; face_core.py; workers/face/template-crypto.js`.

**Cần tự nắm:** Nắm genuine/impostor/FMR/FNMR, acquisition rejection, consent/key rotation.

## Q19. PAD/liveness đã an toàn chưa?

**Trả lời đề xuất:** Chưa chứng minh. MN3/OpenVINO experimental threshold.60, approved registry trống, chưa APCER/BPCER hợp lệ; không gọi production anti-spoof.

**Bằng chứng kỹ thuật/sơ đồ:** `ai-service/pad_policy.py:34; face_pad.py; ai-face-real-model-tests.txt`.

**Cần tự nắm:** Tự học print/screen/video-replay, tách identity/test, acquisition và ethical data collection.

## Q20. So ảnh trước sau chứng minh sửa tốt không?

**Trả lời đề xuất:** Không. ORB/RANSAC/SSIM/histogram/change là độ tương đồng/thay đổi, ảnh sạch không chứng minh điện an toàn. Fallback heuristic đang sai và đã tái hiện.

**Bằng chứng kỹ thuật/sơ đồ:** `ai-service/main.py:311–547; orders.service.js:635`.

**Cần tự nắm:** Giới hạn CV và ground truth chất lượng, manual acceptance; không nói model phát hiện lỗi đã hết.

## Q21. Tiền đi từ khách tới thợ/hệ thống như thế nào?

**Trả lời đề xuất:** Khách trả trực tiếp CASH/BANK_TRANSFER cho thợ ngoài app; app ghi nhận payment và trừ phí FixGo trong ví vận hành thợ. acceptCompletion hiện mặc định CASH+COMPLETED. Không có xác minh ngân hàng tự động.

**Bằng chứng kỹ thuật/sơ đồ:** `wallet.domain.js:102; orders.service.js:669`.

**Cần tự nắm:** Nắm ledger, gross/net/payable, manual declaration; sequence04, TC22–24.

## Q22. Hoa hồng và retry xử lý thế nào?

**Trả lời đề xuất:** fee=round(gross×percent/100), ledger COMMISSION âm key order-fee:id; voucher có BONUS riêng. Worker lock và unique idempotency key chống ghi phí lặp trong flow. Cần DB duplicate-payment test để xác minh.

**Bằng chứng kỹ thuật/sơ đồ:** `wallet.domain.js:31,47,118; schema.prisma::WalletTransaction`.

**Cần tự nắm:** Ví600000,giá100000,15%→phí15000,ví585000 là expected fixture, chưa actual E2E.

## Q23. VNPAY trong repo có đang hoạt động không?

**Trả lời đề xuất:** Không thấy PaymentsModule trong AppModule/OrdersModule; mock webhook ở legacy không là public runtime endpoint. Chỉ mô tả direct payment; gateway tùy phạm vi duyệt.

**Bằng chứng kỹ thuật/sơ đồ:** `server/src/app.module.js:25; modules/payments; working-backend.md`.

**Cần tự nắm:** Nắm reachable code vs dead code, signature/idempotent callback nếu mở scope sau.

## Q24. Khiếu nại resolve thế nào?

**Trả lời đề xuất:** Order.DISPUTED không có outgoing transition; support/admin có ticket workflow riêng. Chưa được tuyên bố resolve ticket đồng thời đóng đơn/hoàn tiền đúng. Cần chốt policy và test.

**Bằng chứng kỹ thuật/sơ đồ:** `order-status.js:59; modules/support; adminDisputes.service.js`.

**Cần tự nắm:** Nắm aggregate boundaries, refund/rework/worker availability; TC27.

## Q25. Bảo vệ dữ liệu người dùng/biometric thế nào?

**Trả lời đề xuất:** Có bcrypt, ACTIVE DB check, RBAC/ownership/socket, template mã hóa và tránh log capture trong một số paths. Còn token AsyncStorage/localStorage, default secret risk, public client log và retention chưa đủ evidence.

**Bằng chứng kỹ thuật/sơ đồ:** `auth.module.js:24; tokenStorage.js; template-crypto.js; logs.controller.js:21`.

**Cần tự nắm:** Tự học threat model/XSS/token replay, consent/retention/rights; không tuyên bố đã pentest.

## Q26. Hệ thống mở rộng và kiểm thử thế nào?

**Trả lời đề xuất:** Có modules/PubSub/queue nhưng chưa load/horizontal test.1303 assertion mới gồm1278pass25fail, GPS DB2case; full mobile E2E chưa chạy. Build không chứng minh business.

**Bằng chứng kỹ thuật/sơ đồ:** `08-testing-evaluation.md; .github/workflows/test.yml`.

**Cần tự nắm:** Nắm throughput/p95/workload/DB locks; không lấy detector latency làm E2E SLA.

## Q27. Hạn chế và hướng phát triển ưu tiên là gì?

**Trả lời đề xuất:** Sửa compare giả PASS, triage25mobile failures, chốt scope/báo giá/dispute, thực hiện E2E và báo cáo nhất quán; AI giữ giới hạn model/data/license. Không cần thêm LLM/microservices để tăng số công nghệ.

**Bằng chứng kỹ thuật/sơ đồ:** `14-gap-analysis.md;15-prioritized-action-plan.md`.

**Cần tự nắm:** Tự liên hệ LO01–08 và minh chứng, không hứa điểm hội đồng.

## Q28. Vì sao ví hiện tại không nhận thu nhập ròng như đề tài?

**Trả lời trung thực:** Đây là khoảng cách đối với yêu cầu B11. Trong flow hiện tại, khách trả trực tiếp cho thợ và ví vận hành của thợ bị trừ phí. `CommissionRecord.workerEarnings` chỉ là số liệu, không phải khoản ghi có thu nhập ròng vào ví. Vì vậy, chưa thể coi B11 đã được đáp ứng. Cần triển khai ledger thu nhập đúng baseline, hoặc có thay đổi phạm vi được GVHD duyệt trước khi đánh dấu hoàn thành.

**Kỹ thuật và bằng chứng:** `server/src/modules/worker-wallet/wallet.domain.js:102–162`; `server/src/app.module.js:25`; yêu cầu B11 trong [RTM](02-requirement-traceability-matrix.md).

**Cần tự nắm:** Phân biệt gross, net và payable; giải thích nguồn tiền, nghĩa vụ phải trả, double-entry hoặc các bất biến của ledger, số dư pending/available và idempotency. Audit không tích hợp hay thực hiện giao dịch tiền thật.

## Q29. Đề tài nói chat và phân loại sự cố; hai phần đó ở đâu?

**Trả lời trung thực:** Chưa tìm thấy chức năng chat Customer–Worker đang hoạt động; support messages không tự thay thế chat. AI hiện nhận diện object/category và gợi ý dịch vụ từ catalog, chưa chứng minh được khả năng phân loại sự cố hoặc hư hỏng. Theo baseline, B17 được đánh giá NOT_IMPLEMENTED và B07 là PARTIAL. Cần triển khai, nghiệm thu hoặc điều chỉnh phạm vi được duyệt; WebSocket GPS và tên file YOLO không chứng minh hai yêu cầu này đã hoàn thành.

**Bằng chứng:** `server/src/app.module.js:AppModule`; danh sách handler `SubscribeMessage` trong `server/src/modules/orders/orders.gateway.js`; `ai-service/recommendation/router.py:14`; [baseline số 18](18-user-provided-baseline.md).

**Cần tự nắm:** Phân biệt chức năng nghiệp vụ với realtime transport; phân biệt classification, detection và suy luận sự cố. Nếu điều chỉnh phạm vi, phải có xác nhận của GVHD.
