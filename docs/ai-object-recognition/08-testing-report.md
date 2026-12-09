# Báo cáo kiểm thử và giới hạn xác minh

Ngày:04/12/2026 (Asia/Ho_Chi_Minh). Không có test bị skip/disable để che regression. Các test symptom/visual cũ được thay bằng assertion nghiệp vụ mới: không hiển thị/không tin damage và phải xác nhận target.

## Kiểm thử đã thực hiện

| Check | Kết quả | Evidence/giới hạn |
| --- | --- | --- |
| Python object/category/API/security + FaceID/PAD + research isolation + real-model fixture execution | 80 PASS | python-tests.log; ASGI/in-memory mocks kiểm hợp đồng, không accuracy |
| Backend diagnosis/catalog/booking validation | 61 PASS / 8 suites | server-object-tests.log + re-run sau chỉnh Services/Admin sync; thêm inactive target/cross-target/category checks; không DB write |
| Customer focused scan/booking/api | 75 PASS / 14 suites (gồm flow riêng) | customer-tests.log + re-run sau sửa `AiScanResultStep`/`HomeScreen`/`DiagnoseScreen` |
| Customer real-payload UI flow | 5 PASS | objectRecognitionFlow.test.jsx; genuine AI/DB payload fixture, mocked transport; not device E2E |
| Admin full configured Vitest | 76 PASS / 17 files | admin-tests.log + re-run sau bổ sung sync-ai button test trong ObjectRecognitionPanel.test.jsx; payments/bank/review retained |
| Worker face/API/active-order/wallet/payment/bank regression | 94 PASS / 16 suites | worker-regression.log + re-run |
| Server full Jest | 368 PASS + 6 FAIL / 40 suites | server-tests.log + re-run; all 6 fail in existing face-capture-blocked harness missing OrderAfterMediaService provider |
| Customer full Jest | 205 tests PASS,1suite setup FAIL /44suites | customer-full-tests.log;roleGuard mock tokenStorage missing onClear |
| Backend Babel build | PASS | server-build.log;289sourcefiles at recorded run |
| Admin Vite build | PASS | admin-build.log;existing large-chunk warning |
| Customer tsc --noEmit | PASS | customer-typecheck.log empty success;checked again after final types |
| Expo web export offline | PASS | /tmp/fixgo-object-customer-web;1044modules,web bundle generated;not Android/iOS native build |
| git diff --check | PASS | final whitespace check;no reset/stash/checkout/commit |

Các full-suite failures không bị gọi là PASS hoặc bỏ mẫu. OrdersController/face-core/worker files dirty từ trước còn nguyên hash task-start;provider thiếu thuộc harness trước task. roleGuard failure nằm storage/settings/theme dependency,mã auth/account không sửa trong refactor. Chưa có before-task execution log cho toàn suite nên bằng chứng “preexisting” dựa source hashes/dependency mismatch,không tự bịa baseline test run.

## Runtime thật và DB

- 75real images trước/sau qua FastAPI HTTP;80missing synthetic được ghi lỗi rõ. Live edges:OOD cartoon UNKNOWN,blur noise INVALID_IMAGE,D107 chỉ một target không bbox,V1 D011 object-only.
- Live backend→AI với public Cloudinary demo image,HTTP201,recognized target;ảnh demo không cóground truth,không quality metric.
- D011 response thật replay vào resolver với **Prisma transaction READ ONLY**:initial recognition→confirm target→12dịch vụ→manual service selection,AI call count1. Đây là integration replay,không gọi giả là live entire mobile pipeline.
- Live backend target confirmation HTTP201 trả12dịch vụ;unknown target/foreign service/local file path HTTP400. Không gọi POST /orders hoặc cloud upload.
- Admin real sync/status trảsynced,70targets/66visual/6categories,hai recommendation models ready. Không CRUD target hay sửaDB để thửsync.
- Counts read-only6categories,70targets,693services,0symptom,0mapping,0AIAnalysis;không migration/seed/reset/drop.

Evidence:backend-integration.json,backend-http.json,backend-ai-http.json,admin-runtime.json,edge-http.json,final-http.json.

## Bảo toàn chức năng khác

preservation.json ghi SHA task-start của12dirty trackedfiles.11file không thuộc task giữ nguyên;orders.service có sửa có chủ đích cho catalog/booking,giữ edits dispatch trước đó. AST các hàm decode_image_to_cv2,compute_ssim_opencv,compute_hist_correlation,analyze_before_after_opencv,compare_before_after trongmain giữ nguyên;sync_targets đổi có chủ đích sang internal object catalog sync. Face loader block/code/proof/payment/wallet/bank/FSM không sửa. COCO loader bỏ riêng vì không được algorithm before/after sử dụng;body comparison vẫn nguyên. Weights classifier/COCO hashes giữ nguyên;không xóa model caches/datasets/history.

## Chưa xác minh

Không có physical-device camera→Cloudinary→authenticated booking/payment end-to-end. Không tạo order/session identity thật vàoondemand_db. Không tuyên bố live Admin UI sau login đã bấm;panel component tests vàread/service runtime riêng. Native Android/iOS build vàproduction load/capacity NOT_VERIFIED. Independent expert model accuracy/calibration/OOD FAR BLOCKED_DATA.

## Lệnh tái chạy

```bash
PYTHONPATH=ai-service:ai-service/eval ai-service/.venv/bin/python -m unittest test_object_recognition test_target_matcher test_recommendation_pipeline test_recommendation_debug test_diagnose_contract test_face_security test_face_metrics test_pad_contract
npm --prefix server test -- --runInBand --testPathPattern=diagnosis
npm --prefix customer-app run test:ci -- --testPathPattern='diagnosis|aiService|aiScanUi|booking'
npm --prefix customer-app run test:ci -- --runTestsByPath __tests__/objectRecognitionFlow.test.jsx
npm --prefix client test -- --maxWorkers=2
npm --prefix worker-app test -- --runInBand --testPathPattern='face|workerActiveOrder|apiClient|wallet|payment|bank'
node customer-app/node_modules/typescript/bin/tsc --noEmit -p customer-app/tsconfig.json
npm --prefix server run build
npm --prefix client run build
```

Các suite logic dùng mocks là bình thường để kiểmvalidation/state;không được cộng số PASS thành tỷ lệ nhận diện chính xác. Không chạy scripts disposable/migration hoặc tests ghi shared production database.

Historical training entrypoint thêm guard leakage/deployed-weight protection;test xác minh bị chặn trước model construction. Không cóepoch training nào được chạy.
