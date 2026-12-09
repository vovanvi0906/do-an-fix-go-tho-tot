# Test results — current audit

Chạy trực tiếp trên working tree hiện tại, ngày 06/12/2026. Không install dependencies, không sửa tests để làm pass, không truy cập project DB, không migration/DDL, không lấy ảnh người thật. Existing mock gateway/memory fixtures chỉ tồn tại trong tiến trình test; không cấp proof DB thật. Các nhóm độc lập chạy đồng thời rồi kiểm log/exit code.

| Nhóm | Kết quả mới | Mức bằng chứng | Log |
|---|---|---|---|
| Python Face discovery | **64/64 pass**, không skipped | UNIT_TEST_PASS / MOCK_TEST_PASS; có 2 real model smoke cases và 1 real transport case | [python-face-tests.log](evidence/python-face-tests.log) |
| Python PAD discovery | **30/30 pass** | UNIT_TEST_PASS / MOCK_TEST_PASS; không attack dataset | [python-pad-tests.log](evidence/python-pad-tests.log) |
| Backend Face/Research/AI contracts | **176 pass, 6 fail**, 10 suites pass, 1 fail | Crypto/pure UNIT_TEST_PASS; gateway/DB mock MOCK_TEST_PASS; một số local Nest HTTP tests pass | [backend-tests.log](evidence/backend-tests.log) |
| Worker App Face/camera/order/API/clock | **80/80 pass**, 12 suites | UNIT_TEST_PASS / MOCK_TEST_PASS, không camera thật | [worker-tests.log](evidence/worker-tests.log) |
| Admin FaceReviewPanel + quality utils | **5/5 pass**, 2 files | MOCK_TEST_PASS / UNIT_TEST_PASS | [admin-tests.log](evidence/admin-tests.log) |
| BEFORE media + status validator | **43/43 pass**, 2 suites | MOCK_TEST_PASS / UNIT_TEST_PASS | [order-tests-corrected.log](evidence/order-tests-corrected.log) |
| YuNet/SFace/MN3 trực tiếp | PASS hash/load/synthetic inference; evaluated PAD remains blocked | REAL_MODEL_VERIFIED **chỉ plumbing**, không accuracy | [JSON](evidence/real-model-smoke.json), [log](evidence/real-model-smoke.log), [script](evidence/run-model-smoke.py) |
| GET existing loopback AI capabilities | Không kết nối được tại thời điểm chạy | BLOCKED về process hiện hữu; không suy toàn bộ deployment down | [read-only-readiness.json](evidence/read-only-readiness.json) |
| PostgreSQL full integration | **Không chạy** | BLOCKED bởi phạm vi không migration/DB write | `server/test/face/run-isolated.cjs` có DDL, migration diff, rollback |
| Physical Android/iOS/web camera, positive human identity/PAD E2E | **Không chạy** | NOT_VERIFIED / chưa REAL_DEVICE_VERIFIED | Chưa fixture cohort/protocol/device run |

Tổng chính: **404 cases, 398 pass, 6 fail**; không tính lần chạy phụ trùng 18 media cases. “Pass” của mock chỉ chứng minh logic trên fixture, không xác nhận DB constraints, khả năng chống spoof, identity accuracy hoặc deployment readiness.

**Lỗi backend được xác định:** `face-capture-blocked.spec.js` tạo Nest TestingModule chứa OrdersController nhưng thiếu provider `OrderAfterMediaService` ở constructor index 1. Cả 6 cases fail ở beforeAll, không chạy được assertion capture guard. Module thật `orders.module.js` có provider đó; evidence hiện tại chỉ xác nhận **test wiring regression**, không đủ kết luận ứng dụng thật thiếu dependency hoặc guard bị bypass. Không sửa source/test vì audit-only.

**Sai sót lệnh audit được giữ công khai:** lệnh Orders phụ đầu tiên nhập `order-workflow.service.spec.js` không tồn tại → 1 suite ENOENT và 18 media tests pass. Đã dùng `rg --files` xác định file validator thật và chạy lệnh đúng, 43/43 pass. [Log lần đầu](evidence/order-tests.log) được giữ, không giấu lỗi và không gọi nó là lỗi sản phẩm.

Smoke MN3 đầu tiên qua stdin có subprocess forkserver warning do `<stdin>` không tồn tại; kết quả main inference vẫn thành công. Đã chuyển thành script evidence có `__main__` guard và chạy lại sạch (còn warning OpenCV engine target), exit 0; JSON/log chính thức là lần chạy lại. Không benchmark/training script chuyển đổi model vì script benchmark hiện có ghi IR vào cache, vượt phạm vi chỉ tạo audit docs.

**Lệnh tái lập** (từ thư mục ứng dụng tương ứng; redirect vào evidence như log hiện hữu). Python dùng `PYTHONDONTWRITEBYTECODE=1`, Jest `--no-cache`, Vitest `--no-cache` để tránh tạo cache source:

```bash
# cwd ai-service; absolute weights path của repo hiện tại
PYTHONDONTWRITEBYTECODE=1 FACE_TEST_MODEL_DIR="$PWD/weights" .venv/bin/python -m unittest discover -s eval -p 'test_face*.py' -v
PYTHONDONTWRITEBYTECODE=1 .venv/bin/python -m unittest discover -s eval -p 'test_pad*.py' -v

# cwd server
node node_modules/jest/bin/jest.js --runInBand --no-cache --testPathPattern='(modules/workers/face/.*spec|infrastructure/external/ai/face.*spec|face-research/research.spec)'
node node_modules/jest/bin/jest.js --runInBand --no-cache --runTestsByPath src/modules/orders/order-before-media.spec.js src/modules/orders/validators/order-transition.validator.spec.js

# cwd worker-app
node node_modules/jest/bin/jest.js --runInBand --no-cache --watch=false --testPathPattern='(face.*|liveFaceCamera|workerActiveOrder|apiClient|serverClock)\.test\.js$'

# cwd client
node node_modules/vitest/vitest.mjs run --no-cache src/features/workers/components/FaceReviewPanel.test.jsx src/pages/test-ai/utils/faceQuality.test.js

# cwd repo; synthetic input only, no experimental decision adapter
PYTHONDONTWRITEBYTECODE=1 ai-service/.venv/bin/python docs/faceid-current-audit/evidence/run-model-smoke.py
```

**INTEGRATION_TEST_PASS có giới hạn:** `test_face_live_bridge` thực sự khởi động FastAPI loopback ở port tạm, gọi Nest FastApiAiClient qua bridge, load YuNet/SFace thật và gửi ảnh trống; xác nhận NO_FACE, INCONCLUSIVE, no embedding/proof, PAD_NOT_EVALUATED. Nó là integration transport **negative**, không positive biometric enrollment/verification và không PostgreSQL. TestClient/router + Nest HTTP fixture khác cũng không có DB thật.

Runtime smoke mới: Python 3.14.4, OpenCV 5.0.0, NumPy 2.5.4, OpenVINO 2026.4.1 (full string trong JSON). Versions khác lockfile research lịch sử; không suy kết quả hiện tại là tái lập môi trường paper. Không thu latency p50/p95 mới và không đưa latency benchmark cũ thành kết quả lần chạy này.
