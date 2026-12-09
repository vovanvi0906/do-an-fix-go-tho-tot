# Evidence index

## Intake và integrity

- [Audit input integrity](evidence/audit-input-integrity.json):34 artifacts đọc/hash matched; [audit text read](evidence/audit-text-read.txt) là phần tài liệu bổ sung được đọc, audit gốc giữ nguyên.
- [Git start](evidence/git-start.txt), [working-tree hashes](evidence/worktree-start-sha256.json): baseline dirty tree, không reset.
- [Final source hashes](evidence/source-sha256-final.json), [final integrity](evidence/integrity-final.json), [Git final](evidence/git-final.txt): tập file task sửa và observed concurrent protected-doc changes tách rõ; critical shared Core engine/AI/model policies/Prisma schema không thay.
- [Results summary](evidence/results-summary.json): aggregate số đo thật và latest selected tests; [artifact hashes](evidence/artifact-sha256.json) định danh files trong bàn giao, không hash chính manifest để tránh tự tham chiếu.

## Software và integration evidence cuối

| Phạm vi | Latest result | Evidence | Mức |
|---|---|---|---|
|6 capture-gate regressions ban đầu |6 pass | [capture log](evidence/capture-gate-tests.log) | Nest HTTP fixtures/mocked services |
| Backend Face/Research/AI/media/FSM |225 pass | [backend](evidence/backend-final-tests.log) | UNIT/MOCK; base engine và transport contracts, không thay36 current-policy DB cases |
| Worker Face/API/camera/order/clock |85 pass | [Worker](evidence/worker-release-tests.log) | UNIT/MOCK; gồm pending capture confirmation, refresh trusted, no pre-consent camera |
| Admin supervised panel + quality utils |8 pass | [Admin](evidence/admin-final-tests.log) | UNIT/MOCK; no claim physical supervision |
| Python Face, real-negative bridge, evaluator |72 pass | [Python Face](evidence/python-face-final-tests.log) | UNIT/MOCK + synthetic real-model transport |
| Python PAD + new authorization/leakage tests |35 pass | [Python PAD](evidence/python-pad-final-tests.log) | UNIT/MOCK, không APCER/BPCER |
| Current supervised policy + real PostgreSQL/Nest |36 pass | [Supervised DB](evidence/supervised-db-release-tests.log) | INTEGRATION_TEST_PASS; synthetic AI evidence, real transactions/triggers |
| Prisma schema validation |Valid | [Prisma](evidence/prisma-validate.log) | No DB access/schema mutation |
| Unauthorized PAD manifest |Expected rejection | [negative auth](evidence/pad-authorization-negative.log) | Không metric/proof/output dataset giả |

Tổng cuối461 pass,0 fail.6 capture cases nằm trong225, không cộng trùng.75 old self-enrollment DB cases đã pass ở giai đoạn trước đổi policy, lưu [old baseline](evidence/isolated-db-pass.log), **không** tính như current supervised validation. `core.integration.js` còn là legacy engine regression; current runner chọn `jest.supervised.config.cjs`. Failed attempts cũng giữ nguyên để review schema drift, initdb và fixture failures; không đánh đồng với logs cuối.

Source chính:

- [Supervised policy](../../server/src/modules/workers/face/supervised-face-core.service.js), [DI binding](../../server/src/modules/workers/face/face-core.module.js), [review controllers](../../server/src/modules/workers/face/face-core.controller.js).
- [SQL migration](../../server/prisma/migrations/20261206000000_supervised_face_enrollment/migration.sql), [owned isolated runner](../../server/test/face/run-reliability-isolated.cjs), [36 current-policy tests](../../server/test/face/supervised.integration.js).
- [Worker screen](../../worker-app/app/(worker)/verification/face.jsx), [pending/trusted card](../../worker-app/src/features/face-verification/components/FaceEnrolledCard.jsx), [hook](../../worker-app/src/features/face-verification/hooks/useFaceVerification.js), [status labels](../../worker-app/src/features/face-verification/utils/faceStatus.js), [supervised hook tests](../../worker-app/__tests__/faceSupervisedFlow.test.js).
- [Admin panel](../../client/src/features/workers/components/FaceReviewPanel.jsx), [tests](../../client/src/features/workers/components/FaceReviewPanel.test.jsx); service API URLs hiện có được tái dùng.

## Model/dataset evidence thật

- ORL [download hash](evidence/dataset-download.json), [final manifest](evidence/att-baseline-final/dataset-manifest.json), [pairs](evidence/att-baseline-final/pair-manifest.jsonl), [scores](evidence/att-baseline-final/pair-scores.jsonl), [acquisition](evidence/att-baseline-final/acquisition.json), [duplicates](evidence/att-baseline-final/duplicate-check.json), [frozen policy](evidence/att-baseline-final/frozen-policy.json), [report](evidence/att-baseline-final/report.json), [ROC](evidence/att-baseline-final/roc.json), [plot](evidence/att-baseline-final/identity-evaluation.png).
- FEI [download hash](evidence/fei-download.json), [rights](evidence/fei-rights-review.json), [final manifest](evidence/fei-baseline-final/dataset-manifest.json), [pairs](evidence/fei-baseline-final/pair-manifest.jsonl), [scores](evidence/fei-baseline-final/pair-scores.jsonl), [acquisition](evidence/fei-baseline-final/acquisition.json), [duplicates](evidence/fei-baseline-final/duplicate-check.json), [frozen policy](evidence/fei-baseline-final/frozen-policy.json), [report](evidence/fei-baseline-final/report.json), [ROC](evidence/fei-baseline-final/roc.json), [plot](evidence/fei-baseline-final/identity-evaluation.png).
- [Identity runner](../../ai-service/eval/face_reliability.py), [8 protocol tests](../../ai-service/eval/test_face_reliability.py); [PAD runner](../../ai-service/eval/pad_reliability.py), [5 PAD protocol tests](../../ai-service/eval/test_pad_reliability.py), [unauthorized template](PAD-MANIFEST.template.json).
- Fetch evidence: [API discovery](evidence/dataset-discovery-api.json), [source follow-up](evidence/dataset-source-followup.json), [CelebA source summary](evidence/celeba-spoof-source.txt). Primary URLs và điều kiện sử dụng cạnh từng nguồn trong dataset/PAD docs. Không dùng mirror tự gắn license.

Files baseline ban đầu và quality30 exploratory run giữ lịch sử nhưng không được chọn làm primary/final metrics. Frozen evaluator hash của hai final reports khớp source hiện tại; frozen file SHA trong report được đối chiếu. Không ảnh/embedding/key/token thật trong docs; pseudonyms/hash/scores vẫn phải quản lý như research metadata.

## Lệnh kiểm tra

```bash
# repo root: chỉ disposable DB
node server/test/face/run-reliability-isolated.cjs
# cwd ai-service
PYTHONDONTWRITEBYTECODE=1 FACE_TEST_MODEL_DIR="$PWD/weights" .venv/bin/python -m unittest discover -s eval -p 'test_face*.py' -v
PYTHONDONTWRITEBYTECODE=1 .venv/bin/python -m unittest discover -s eval -p 'test_pad*.py' -v
# cwd server
node node_modules/jest/bin/jest.js --runInBand --no-cache --testPathPattern='(modules/workers/face/.*spec|infrastructure/external/ai/face.*spec|face-research/research.spec|modules/orders/order-before-media.spec|modules/orders/validators/order-transition.validator.spec)'
# cwd worker-app
node node_modules/jest/bin/jest.js --runInBand --no-cache --watch=false --testPathPattern='(face.*|liveFaceCamera|workerActiveOrder|apiClient|serverClock)\.test\.js$'
# cwd client
node node_modules/vitest/vitest.mjs run --no-cache src/features/workers/components/FaceReviewPanel.test.jsx src/pages/test-ai/utils/faceQuality.test.js
```

Dùng `--out` mới cho evaluator; không overwrite artifact đã báo. Không tự chạy command migration/db push trên project. [Handover](HANDOVER.md) nêu dữ liệu/cấu hình và phần còn thiếu.
