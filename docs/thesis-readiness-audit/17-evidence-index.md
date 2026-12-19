# Danh mục bằng chứng

## Snapshot và truy vết

Audit ngày 16/12/2026 (Asia/Ho_Chi_Minh), branch `vanvi-hoan-thien-2-app`, commit `a625753468caff4bae1ece16c5a29e57beb3dd78`. `evidence/source-snapshot.json` lưu hash của 1.631 file source; `evidence/environment-probe.json` ghi nhận các probe HTTP/TCP/ADB an toàn; `evidence/technology-versions.json` ghi phiên bản từ lockfile và dependency đã cài. Audit không chủ động ghi secrets từ môi trường hoặc PII.

Nguồn yêu cầu chính là [baseline số 18](18-user-provided-baseline.md) và RTM/JSON gồm 18 ID nhóm B. Mẫu khảo sát 26 ID nhóm R trước khi nhận đề tài được giữ trong `evidence/exploratory-rtm.md` và `evidence/exploratory-requirement-assessment.json` để đối chiếu lịch sử, không dùng làm phạm vi chính. Có 25 mobile failures không đồng nghĩa với 25 bug production; hai lần tái hiện compare là hai lỗi logic đã quan sát được.

## Bằng chứng mới

Các artifact trong bảng nằm dưới `docs/thesis-readiness-audit/evidence/`.

| Artifact | Nội dung và cấp độ |
|---|---|
| `backend-unit-results.json`, `backend-unit.log` | 52 suites, 467 pass; unit test có mock. |
| `customer-jest.json`, `customer-jest.log`, `worker-jest.json`, `worker-jest.log` | Customer: 296 pass/9 fail; Worker: 363 pass/16 fail. Mock native/API; Customer có một suite lỗi parse. |
| `admin-vitest.json`, `admin-vitest.log`, `apps-test-summary.json` | Admin: 121 pass trong 32 file test; có danh sách mobile failures. |
| `backend-build.log`, `admin-build.log` | Biên dịch Babel/Vite; không chứng minh nghiệp vụ. Output đặt trong `/tmp`. |
| `customer-app-typecheck.log`, `worker-app-typecheck.log` | Customer exit 0, log rỗng; Worker exit 2 với 10 lỗi typed route. |
| `travel-disposable.log`, `travel-disposable-result.json` | Hai GPS integration test PASS trên DB QA có tên ngẫu nhiên, đã dọn sau kiểm thử; không dùng DB ứng dụng. |
| `reproduce-compare-fallback.cjs`, `reproduce-compare-fallback.log` | Harness thực thi với fetch/AI/Prisma stub, không truy cập network/DB; tái hiện hai lỗi fallback/phản hồi rỗng. |
| `ai-safe-reproduction.json` | Gọi hàm compare với ảnh không tồn tại; heuristic vẫn cho 0,92/PASS. |
| `ai-contract-tests.txt`, `ai-detector-tests.txt` | Ba contract test và chín detector runtime gate test; không đo accuracy. |
| `ai-face-metrics-tests.txt`, `ai-pad-threshold-tests.txt` | Năm metric helper test và bảy PAD threshold unit test; không đo PAD accuracy. |
| `ai-face-real-model-tests.txt` | Năm test load model/hash/ảnh trống/ảnh tổng hợp PASS với weights local. |
| `ai-face-models-tests.txt` | Lần đầu có ba pass/hai skip; được thay bằng lần opt-in năm pass, không cộng trùng. |
| `ai-artifact-recheck.json` | Hash model/evaluation khớp; 60 dòng training; đo lại trùng hash chính xác trong dataset classification. |
| `ai-python-versions.json`, `ai-runtime-readonly.json` | Phiên bản trong venv và probe AI; serving hiện tại vẫn NOT_VERIFIED. |
| `requirement-assessment.json` | 18 ID nhóm B, phạm vi, nguồn, trạng thái, module và tử số/mẫu số tính tỷ lệ. |

Raw log được lưu để review. Khi chia sẻ ngoài repository, cần dùng bản đã che đường dẫn hệ thống và fixture ID phù hợp; không sao chép `.env`, access token, refresh token hoặc embedding. Output trong `/tmp` không được cam kết lưu dài hạn; source, hash và log cho phép build lại.

## Source index hiện hành

Mọi đường dẫn dưới đây đều tính từ repository root. Các function/class được ghi để hỗ trợ truy vết khi số dòng thay đổi.

| Requirement/chủ đề | Đường dẫn, class/function hoặc số dòng |
|---|---|
| B01 | `server/src/modules/orders/orders.service.js:createOrder` (dòng 112); `customer-app/src/features/booking/services/bookingService.js:createBooking`. |
| B02 | `server/src/modules/orders/orders.service.js:matchNearbyWorkers` (dòng 433); `server/src/modules/orders/order-queue.service.js`; `server/src/modules/orders/radius-expansion.js:7`. |
| B03 | `server/src/modules/orders/order-travel.service.js:13`; `server/src/modules/orders/travel-domain.js`; `worker-app/src/features/travel/travelTracking.js`. |
| B04 | `server/src/modules/auth/auth.service.js`; `server/src/modules/admin/admin.service.js`; `worker-app/src/features/auth/components/WorkerApprovalForm.jsx`. |
| B05 | `server/src/modules/orders/order-workflow.service.js:81`; `worker-app/app/(worker)/(tabs)/index.jsx:544`; `worker-app/app/(worker)/job/[id].jsx`. |
| B06 | `server/src/modules/workers/face/face-core.service.js`; `server/src/modules/workers/face/template-crypto.js`; `ai-service/face_models.py`; `ai-service/face_core.py`; `ai-service/face_pad.py`; `ai-service/pad_policy.py`. |
| B07 | `ai-service/recommendation/router.py:14`; `ai-service/clip_classifier.py`; `ai-service/recommendation/object_prompts.py`; `ai-service/recommendation/detector/runtime.py`; `server/src/modules/orders/diagnosis/`. |
| B08 | `ai-service/main.py:106`, `:311`, `:532`; `server/src/infrastructure/external/ai/fastapi-ai.client.js:52`; `server/src/infrastructure/external/ai/aiFallbackHelper.js:10`; `server/src/modules/orders/orders.service.js:612`. |
| B09–B12 | `server/src/modules/worker-wallet/wallet.domain.js:31`, `:47`, `:102`; `server/src/modules/worker-wallet/worker-wallet.service.js`; `server/src/modules/orders/orders.service.js:669`; `server/prisma/schema.prisma:410`, `:429`, `:444`, `:470`. |
| B13 | `server/src/modules/orders/orders.service.js:687`; `customer-app/src/features/orders/components/OrderReviewCard.jsx`. |
| B14–B16 | `client/src/routers/routes.jsx:63`; `client/src/features/services/services/adminCategories.service.js`; `client/src/features/services/services/adminServices.service.js`; `client/src/features/payments/financeService.js`; `client/src/features/disputes/services/adminDisputes.service.js`; `server/src/modules/admin/`; `server/src/modules/support/`. |
| B17 | `server/src/app.module.js:25`; danh sách handler `SubscribeMessage` trong `server/src/modules/orders/orders.gateway.js`. Support messages không thay thế chat Customer–Worker. |
| B18 | `docs/`; Swagger tại `server/src/main.js:38`; `server/prisma/schema.prisma`; `.github/workflows/test.yml`; `ai-service/Dockerfile`; `docker-compose.yml`; `server/docker-compose.yml`. |
| Bảo mật | `server/src/modules/auth/auth.module.js:24`; `server/src/modules/auth/strategies/jwt.strategy.js`; `server/src/modules/orders/orders.gateway.js:110`; `server/src/modules/logs/logs.controller.js:21`; `server/src/modules/logs/logs.service.js:45`; `customer-app/src/services/storage/tokenStorage.js`; `worker-app/src/services/storage/tokenStorage.js`; `client/src/services/storage/tokenStorage.js`. |
| Lỗi web portal | `client/src/features/customer/services/customerOrderService.js:54`; `client/src/features/customer/services/customerHomeService.ts:26`; `client/src/features/workers/services/worker.service.js`; `server/src/modules/customer-home/customer-home.service.js:128`. |

Các file audit khác có thể dùng tên class/function viết gọn để dễ đọc; bảng này cung cấp đường dẫn chuẩn. Đối chiếu chi tiết trong `working-apps.md`, `working-backend.md` và `working-ai.md`. Lần chạy GPS của agent chính tại tài liệu 08 thay thế trạng thái NOT_RUN ban đầu trong ghi chú backend, chỉ đối với phần GPS.

## Artifact lịch sử đã đối chiếu, không đo mới

- `docs/architecture-analysis/`: có AS-IS, sequence và ERD; một số path `doan-kltn-backend` và contract đã cũ. Không sao chép lỗi cũ thành finding mới.
- `docs/worker-implementation/10-arc01-report.md`: FSM ban đầu; cần cập nhật acceptance/payment CASH hiện tại.
- `docs/faceid/ONE-SCAN-FINAL-IMPLEMENTATION.md`: daily gate cũ đã được thay thế; review/enrollment có thay đổi sau đó. Ưu tiên source hiện tại.
- `docs/payment-wallet-audit/`: tài liệu lịch sử/TO-BE; không mặc nhiên chứng minh gateway đang hoạt động.
- `.detector-data/models/fixgo-mc10-v2-experimental/model-manifest.json` và `independent-evaluation.json`: metric lưu từ trước, hash được kiểm lại trong audit; chưa chạy lại inference benchmark.
- `.detector-data/multiclass-v2-research/yolo/dataset-manifest.json` và args/results CSV của lần chạy GPU 60 epoch: lịch sử training; không training lại trong audit.
- `ai-service/runs/classify/fixgo_cls_v1/`: năm epoch, có trùng dữ liệu giữa các split; không chứng minh accuracy thực tế 100%.
- `docs/ai-object-detection-implementation/targeted-ai-readiness/evidence/business-metrics.json`: metric trên catalog đã khóa; không ghép thành accuracy của serving hiện tại.
- `docs/faceid-improvement/evidence/results-summary.json`: bằng chứng identity/acquisition lịch sử; không phải bằng chứng PAD production.
- `/home/vanvi/Work/BaoCao/content/mo-dau.md`: tài liệu TTDN, không phải báo cáo KLTN FixGo hoặc mẫu khóa luận đúng loại.

## Tài liệu đầu ra

- [README.md](README.md)
- [00-executive-summary.md](00-executive-summary.md)
- [01-iuh-evaluation-rubric.md](01-iuh-evaluation-rubric.md)
- [02-requirement-traceability-matrix.md](02-requirement-traceability-matrix.md)
- [03-technology-evaluation.md](03-technology-evaluation.md)
- [04-business-analysis-modeling.md](04-business-analysis-modeling.md)
- [05-system-design-evaluation.md](05-system-design-evaluation.md)
- [06-implementation-audit.md](06-implementation-audit.md)
- [07-ai-evaluation.md](07-ai-evaluation.md)
- [08-testing-evaluation.md](08-testing-evaluation.md)
- [09-test-cases.md](09-test-cases.md)
- [10-thesis-report-readiness.md](10-thesis-report-readiness.md)
- [11-defense-questions.md](11-defense-questions.md)
- [12-defense-demo-script.md](12-defense-demo-script.md)
- [13-scoring-assessment.md](13-scoring-assessment.md)
- [14-gap-analysis.md](14-gap-analysis.md)
- [15-prioritized-action-plan.md](15-prioritized-action-plan.md)
- [16-progress-checklist.md](16-progress-checklist.md)
- [17-evidence-index.md](17-evidence-index.md)
- [18-user-provided-baseline.md](18-user-provided-baseline.md)
- [working-apps.md](working-apps.md), [working-backend.md](working-backend.md), [working-ai.md](working-ai.md)
- [Thư mục evidence](evidence/)

## Kiểm tra tính nhất quán cuối audit

`evidence/audit-validation.json` đối chiếu 1631 source hash: không thay đổi file application so với snapshot; chỉ có thay đổi tracked sẵn `build-run/run-worker-app.sh`. Tổng kết quả mới: 1303 test/assertion được báo cáo, 1278 PASS / 25 FAIL; suite parse được ghi riêng. `evidence/travel-cleanup-verification.json` xác nhận bằng truy vấn chỉ đọc `pg_database` rằng đúng database QA do audit tạo đã không còn tồn tại. Không đọc hoặc sửa các hàng dữ liệu ứng dụng trong phép kiểm cleanup.
