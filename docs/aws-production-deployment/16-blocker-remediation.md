# Phase 2 — Production blocker remediation

**NOT_READY** — tiếp tục nhánh `deploy/aws-production`, baseline `dce73368cdbd95a1a7d51d3dfa3f72227d12b5da`. Không commit/push/merge/SSH/cloud deploy, không sửa `.env` thật hoặc database thật. Chủ dự án đã duyệt baseline workflow/disposable QA, loại Observer nghiên cứu khỏi production và hai lần dọn đúng danh sách; chưa duyệt cutover DB/cloud.

Snapshot Phase2 được giữ nguyên bên dưới. Kết quả mới và quyết định hiện hành trong [Phase3](17-phase3-release-readiness.md), [tracker](13-progress-tracker.md), [handover](14-handover.md). Trong lượt Phase3 ban đầu chỉ sửa runtime Caddy route ordering; không hạ PAD threshold hoặc phê duyệt model. Sau approval riêng, Worker EAS identity đã tạo/link và PASS theo09; bảng Phase2 bên dưới vẫn giữ nguyên lịch sử.

| Blocker | Root cause | Resolution | Test evidence | Status |
|---|---|---|---|---|
| 01 Database | Lịch sử db push có DDL không nằm trong 20 migrations; replay đầu tiên lỗi targetId | Chain production song song, giữ 20 files/checksums và archive nguyên 20 records | phase2-baseline-results.json; phase2-disposable-db-results.json; backend image startup | PASS |
| 02 Dependencies | Direct/transitive runtime dependencies cũ | Compatible updates + reviewed overrides; Cloudinary2, giữ Prisma6 | phase2-security-remediation.json; image audit0; build/496 unit/123 integration tests | PASS |
| 03 AI image | Disk thiếu; context/layers lớn | Dọn đúng 3+15 image IDs và npm cache đã duyệt; allowlist context/CPU-only/layers tối ưu | phase2-approved-*.json; phase2-ai-image-build-results.json; phase2-ai-image-results.json | PASS |
| 04 PAD | Artifact chạy được nhưng registry approval rỗng, chưa có corpus/kết quả acceptance hợp lệ | Giữ evaluated/fail-closed; không đổi threshold hoặc tắt Face Core | phase2-ai-image-results.json: PAD_BLOCKED_DATA; 88 AI tests | BLOCKED |
| 05 Observer | Registry RESEARCH_ONLY/NOT_IN_OBJECT_FLOW/AcceptanceApproval false | Production flag false; loại khỏi yêu cầu artifact production, giữ nghiên cứu | Registry; readiness tests; production artifact subset; actual inference không có observer output | PASS |
| 06 Mobile | Baseline TS routes chết và tests/mocks cũ | Sửa contracts/mocks/config; bỏ 2 bản sao không được gọi | Customer327/Worker399 tests và cả hai tsc PASS; bảng M01–M08 | PASS |
| 07 EAS | Worker dùng Customer projectId | Slug/scheme/package riêng, bỏ duplicate ID; validator từ chối ID thiếu/trùng | phase2-mobile-build-config.json; phase2-eas-readonly-projects.json | NEEDS_APPROVAL |
| 08 Git | Source/config/test lẫn raw/generated evidence | Ignore raw logs, giữ JSON summaries; phân loại diff và scan tracked/untracked | phase2-git-review.json; phase2-secret-scan.json | PASS |

PASS ở đây là remediation trong source/local QA, không cho phép thao tác DB thật hoặc chứng nhận production deployment. 22 findings development moderate vẫn cần quyết định toolchain, xem [10](10-security-checklist.md).

## Database và recovery

Schema commit đầu sau tách apps `c431ac3` (11/11/2026) đã có ServiceTarget/services.targetId nhưng init SQL 27/08 không tạo chúng. Lỗi replay đầu quan sát: `20261114000000_symptom_catalog_v3`; đây không phải migration xóa cột. Lịch sử thiếu cả feedback/FSM DDL, nên không chỉ thêm targetId. Chi tiết [05](05-database-migration-backup.md) và [baseline README](../../server/prisma/production-baseline/README.md).

Baseline DDL-only từ public schema read-only PG16.4, giữ business objects, không business rows. Fresh → deploy; restore fixture → archive → resolve; interruption/retry/idempotence; metadata recovery; migration tương lai; backend startup đều PASS. Snapshot so trước/sau: 28 functions,51 triggers,168 constraints,159 indexes,2 required extensions. Có 4 CHECKs được PG dump/reparse deparse khác casts/parentheses nhưng tương đương; code chỉ chấp nhận một trong hai **toàn bộ** pinned manifests, không bỏ qua constraints. 20 files cũ không sửa. Fixture dùng actual schema/history metadata và 1 category/1 target/2 services tổng hợp, có targetId NULL; không phải phục hồi full customer dataset.

## PAD: phân loại nguyên nhân và coverage

| Hạng mục | Kết luận |
|---|---|
| Artifact/runtime | MN3/OpenVINO load và finite inference PASS kỹ thuật; không có approval cho quality/release |
| Cấu hình | FACE_CORE_ENABLED=true và FACE_PAD_MODE=evaluated; không phải lỗi tắt nhầm model |
| Dataset | Chưa có corpus hợp lệ/được phép đủ protocol, calibration/evaluation subject-disjoint |
| Acceptance/kết quả | NOT_RUN trên corpus thật; chưa có measured APCER/BPCER/FTA và report được duyệt, không kết luận model đã fail accuracy |
| Approval | APPROVED_EVALUATIONS rỗng; PAD_BLOCKED_DATA là từ chối đúng policy |
| Luồng backend | Unit face-worker-flow/face-security bao gồm enrollment/verify/proof/check-in/online/accept-order và authorization; gateway mock không phải real PAD acceptance |
| Luồng actual image | Identity models load, internal token reject, blank enrollment NO_FACE/no template; chưa có người thật hoặc presentation attacks được phép |

Code đề xuất tối thiểu300 bona fide trials/30 subjects và100 attack trials cho từng print/screen/video_replay, targets APCER≤0.05/BPCER≤0.10/FTA≤0.05. Đây là proposed criteria trong pad_policy.py, chưa phải policy/model acceptance được reviewer phê duyệt. Owner cần duyệt protocol/dataset provenance/consent/calibration, independent evaluation và record gắn exact artifact/preprocess/crop/report hashes. Không tự cấp approval hoặc giảm ngưỡng.

## Dependency changes

Runtime trước29 =12moderate/14high/3critical → image sau0. Full including dev22moderate/0high/0critical. `phase2-security-remediation.json` liệt kê từng package/version, advisory IDs/URLs, direct/transitive, chain, exposure assessment và residual development findings. Compatible group và targeted group đều đã npm ci/generate/build/unit trong isolated Node22; không force audit fix. Cloudinary storage adapter4 tests xác minh real adapter/upload metadata/error/remove với uploader stub, không gọi provider. Prisma6 CLI migrate/diff/resolve đã chạy thực tế. Dev node_modules thật không được thay bằng production dependency snapshot.

Observer được phân loại **C: model nghiên cứu ngoài runtime production**; registry cũng xác nhận chưa có acceptance approval. Đây là quyết định scope đã được chủ dự án duyệt, không tự kích hoạt model. CLIP, Face Recognition và PAD không bị loại hoặc đổi weights.

## Mobile baseline inventory

| Error ID | App / file | Nguyên nhân; có trên main | APK/runtime | Ưu tiên / sửa / test |
|---|---|---|---|---|
| M01 | Worker: 2 file trong phase2-worker-dead-code.json | 10 TS errors, bản sao Customer không có import; tái hiện main | Chặn typecheck; không được route runtime gọi | P1: bỏ đúng 2 bản sao, giữ bản Customer; tsc PASS |
| M02 | Customer package.json / Jest | lucide ESM bị Jest CJS parse; main có | Test infrastructure; không kết luận lỗi APK | P1: map dist/cjs; full tests PASS |
| M03 | Customer jest.setup.js | Expo font/native mock không hỗ trợ loadedNativeFonts; main có | Test infrastructure | P1: mock vector icons; full tests PASS |
| M04 | Customer VisualAnalysisSummary.test.jsx | Assertion text cũ so với object-only contract; main có | Không sửa UI/AI runtime | P1: assert header/accessibility hiện hành; PASS |
| M05 | Customer customerProfile.test.js | Voucher demo expectations cũ; lộ sau sửa ESM | Không thay API runtime | P1: mock API /vouchers, code selection/empty/failure; PASS |
| M06 | Worker registerWorker.test.js | Facebook expectation cũ, implementation chỉ Google; main có | Không đổi auth provider | P1: assert Google và Facebook absent; PASS |
| M07 | Worker wallet/tabs/realtime tests | Ký hiệu tiền ₫ và mock once queue tồn dư; main có | Không đổi payment/wallet runtime | P1: sửa currency assertion, mockReset; PASS |
| M08 | Cả hai plugins/withCleartextTraffic.js | Cho phép cleartext ở release trước đây | Ảnh hưởng network policy Android | P1: false preview/production/production-apk, true dev; 4 config tests/app PASS |


EAS Customer: owner vanvi1906, slug doan-kltn-mobile, package com.fixgo.app, scheme fixgocustomer, projectId 8c2161b8-c8d6-48f0-a368-b3265441210b. Worker: owner vanvi1906, slug fixgo-worker, package com.fixgo.worker, scheme fixgoworker, projectId chưa có. Read-only official EAS query tìm được Customer, không tìm thấy/không truy cập được @vanvi1906/fixgo-worker và @vanvi1906s-team/fixgo-worker. Không tạo resource/ID giả/signing/cloud build. Firebase source fallback vs EAS profile audience vẫn cần owner đối chiếu console và signing fingerprints; push token end-to-end chưa được chứng minh.

## Images, disk và resources

AI `fixgo/ai-service:aws-phase2-local-dce7336` (d4ab0abec70c): Docker CLI reported2.95GB. Backend `fixgo/backend:aws-phase2-local-dce7336` (f586926093f9):937MB. Exact byte metrics/API accounting trong phase2-runtime-inventory.json; không cộng chúng thành dung lượng unique disk hoặc network transfer. Tag này là QA trên worktree chưa commit, không phải release SHA có thể publish.

AI context khoảng0.22MB, không dataset/venv/eval/.env/weights. CPU torch2.14.1+cpu/Python3.12, pip check PASS, CUDA null. Kiểm tra SHA256 đủ30 files staged lịch sử; production sau loại Observer cần 13 files/663037149 bytes. Giữ nguyên research files/weights/results.

AI inference trên 3 synthetic fixtures: 0.134/0.294/0.207s; server RSS sau inference: 1223630848 bytes (~1.14GiB); idle sau restart: 434.9MiB/CPU 0.15%. Backend idle: 77.39MiB/CPU 0.32%. Đây không phải peak/percentile/concurrent load benchmark. `/health`200; `/ready`503 đúng vì backend standalone offline và PAD chưa được duyệt. Readiness production **chưa PASS**.

Dọn official `docker image rm --no-prune`, không force; npm verify và clean từng cache key chính thức, không đụng Docker storage nội bộ. AI build disk free4.863GB→2.027GB; backend2.774GB→1.497GB; native Gradle metadata download dùng thêm cache, free cuối ghi trong runtime inventory. Không xóa volume/container của user/model/dataset/training/code/node_modules/venv/.env. Không còn nhu cầu build để vượt disk guard trong phiên; nếu cần dọn thêm phải đề xuất riêng.

## Regression và giới hạn

[11](11-test-plan-and-results.md) là bảng kết quả hiện hành. Backend 496 unit + 123 business integration; 12 HTTP/Socket checks; AI 88; Admin 118; Customer 327; Worker 399 đều PASS trong phạm vi test. Backup.sh/restore.sh trên full baseline synthetic QA PASS (checksum/readback/nonempty refusal). Không live OTP/SMS/email/payment, không identity/PAD accuracy corpus; native manifest merge PASS không phải signed APK. Mobile Jest dùng forceExit để kết thúc legacy open handles; không chứng nhận không có leak.

## Chủ dự án và release gates

1. Cung cấp/duyệt dataset PAD hợp lệ và acceptance protocol, chạy đánh giá subject-disjoint và quality review; approval registry chỉ cập nhật sau kết quả đạt. Không bypass/đổi threshold.
2. Cho phép tạo hoặc cung cấp real Worker EAS project riêng; review Firebase/Google/signing/push và môi trường HTTPS trước build/distribute APK. Tạo resource chưa được duyệt.
3. Review DDL baseline/custom manifests/retention/history recovery và dữ liệu được phép import; duyệt riêng backup/cutover DB thật. Chạy orphan/business/security checks trên release dataset được phép trước cutover.
4. Review diff/lock overrides và22 dev moderate, model licenses, limiter/log retention/DB least privilege; rồi mới duyệt commit/merge. Danh sách file trong phase2-git-review.json. Chưa commit.
5. Trước AWS: PAD ready, identities/config/secrets/domain rõ ràng, reviewed commit+immutable images, full Compose health/Caddy HTTPS/WSS/persistence/restore/load/update rollback đạt, cấp quyền SSH/deploy/cost riêng. Chưa đủ điều kiện READY_WITH_CONDITIONS để rollout.
