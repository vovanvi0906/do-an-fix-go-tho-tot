# Phase 3 — final release readiness, 20/12/2026

> **Kết luận mới nhất:** owner đã duyệt riêng experimental/0.60 cho AWS Demo; đã implement scope thesis-demo/Compose/templates/Caddy allowlist, production NODE_ENV/APP_ENV và commercial gate giữ nguyên. Targeted104testsPASS; realmodel/localparity/liveNestbridge và local runtime normal startup/ready200/PADfalse/HTTPS/WSS/accessnegativePASS. Các ghi chú “pending PAD decision”, provider/STAGE-CORE và manifest blocker ở snapshot dưới đã được supersede. Không chạy lại phases; xem00/07/11/13/14 và final manifest cho review hiện hành.

Nhánh `deploy/aws-production`, baseline `dce73368cdbd95a1a7d51d3dfa3f72227d12b5da`. Không lặp toàn bộ Phase1/2. Giữ kết quả đã PASS trong11/16, chỉ bổ sung audit và integration mới. Sau phê duyệt riêng đã tạo/link duy nhất Worker EAS project; không tạo Firebase/signing/push resources. Chưa commit/push/merge/SSH/deploy hoặc cloud build, không đổi DB thật, tải corpus, thu mặt hoặc xóa dữ liệu laptop. Kết quả hiện hành: [tracker](13-progress-tracker.md), [handover](14-handover.md).


## Snapshot Final blocker resolution — phạm vi trước khi chủ dự án điều chỉnh

Đây là follow-up quyết định phạm vi và chuẩn bị triển khai, **không chạy lại Phase1/2/3**. Lượt này chỉ sửa tài liệu/evidence; không đổi runtime/PAD/FSM/schema/signing/Firebase, không build/download/cleanup hoặc cloud mutation. Những kết quả Phase3 ở dưới là evidence lịch sử, không được nâng thành acceptance mới.

1. **PAD:** đề xuất **C — prototype khóa luận minh bạch giới hạn**, kết hợpB khi có corpus licensed, chờ owner/giảng viên chọn. 60 người/30–30/1.200 trial là kế hoạch nội bộ, không tìm thấy trong yêu cầuT hoặc clauseISO đã dẫn. Runtime gate30 test subjects/metrics vẫn enforce, không hạ threshold/approval. C không tự mở protected Face/full order E2E. Nguồn commit, so sánh effort/cost/confidence trong [PAD scope review](../faceid-improvement/PAD-DATA-AND-COLLECTION.md).
2. **Payment sandbox:** đề xuất **VNPAY Sandbox**; formdeveloper/Node/hostedcheckout/testcards phù hợp nhất, chưa đăng ký. MoMo/Zalopay cótest nhưng onboarding cần xác minh; payOS không có sandbox nên loại theo ràng buộc no-real-money. Đã kiểm tra **PaymentsModule không mount** vào AppModule, adapter/repo cũ làdead stub cóschema drift/method missing; cash/direct+WorkerWallet ledger mới là nhánhthực. [Kế hoạch PAY-S01–S10](../payment-wallet-audit/18-IMPLEMENTATION-ROADMAP.md) giữcash flow và tránhdoublecommission, receipt/ledgeronline cần review riêng. Chưa implement/transactionPASS.
3. **Firebase/Expo:** EAS identity không làm lại. Customer có remote JKS fingerprints; Worker chưa cócredentialrecord cho com.fixgo.worker. Không thấy FCM v1 assignment cho hai package; debug cert local cómetadata. FirebaseConsole chưa truy cập, project/audience mismatch cần owner đối chiếu; pushsource còn thiếu token registration/backend dispatch, hiệnchỉ Socket.IO→local notification. [09](09-mobile-production-build.md) có fingerprints và7bướcConsole/Expo, không key material/mutations.
4. **AWS staging:** **core staging không cần production PAD/merchant live/push/fullrollback trước lần đầu**, nhưng hiện thiếu approved core profile/validator/launcher, reproducible candidate artifact, scopedprivateconfig/access/test data/stop plan và permissionEC2/deploy. Ba cản trở cụ thể của workflow production: preflightregistryguard, Caddy depends_on AI healthy, release.sh--wait AI. [Controlled staging proposal](07-aws-deployment-runbook.md) giữFace fail-closed vàAI /ready 503, không tự chỉnh source hoặc dùng--no-deps nhưdeployrunbook.
5. **Git:** reviewer có thể bắt đầu **ngay**. Merge toàn branch sau owner approval và xử lý **hai productionConfig unit tests phụ thuộc ignored native manifest** (sẽ ENOENT trên checkout sạch); không cần chờ60 người hoặc merchantproduction để review configfail-closed. Localmain/HEAD/remote main cùngdce7336 ởread-onlycheck,20migrationchecksums giữnguyên; chưa có committed patch/actual merge tree. Scan/manifest cuối dùngfilephase3hiện có, không tạo thêm bộaudit.

### Lỗi portability cần xử lý trước merge toàn bộ

`customer-app/__tests__/productionConfig.test.js` và `worker-app/__tests__/productionConfig.test.js` gọi fs.readFileSync('../android/app/src/release/AndroidManifest.xml'). `git ls-files` không có native folders; `git check-ignore -v` xác nhận mỗi app ignore android/. Vì vậy PASS trênlaptop có generated manifest không chứng minh suite chạy được từsourcecheckout sạch. Đây là finding từsource/Git, **không chạy lại suites để tạo cùnglỗi**.

Khắc phục đề xuất: giữ unit coverage cho plugin/profile từtrackedsource, tách validation nativecompiled manifest thành opt-in integration check sau officialprebuild/manifestmerge trong môi trường được phép. Không thêmgeneratedandroidtree vàoGit, không đơn giảnskipproduction security assertion rồi tuyên bốnative PASS. Chỉ chạy lại hai targetedfiles vàaffectedconfigchecks saupatch; không fullregressionPhase1–3. Chưa sửa app/test trong lượt này để giữ phạm vikhảo sát và tránh đổi Customer khi chưa chốt patch.

Nếu táchPRcorekhông mang mobiletestchanges thì review/merge theo đúng subset vàdependency đã chốt; không giấu hai test lỗi trongfull branchPASS. Providerlegacydeadcode không mounted nên không phải một route đang thu tiền không chữ ký; không được bật lại bằng import module đơn thuần.


## P3-01 — 14 câu trả lời PAD

| Câu hỏi | Kết quả kiểm tra source/artifact |
|---|---|
| 1. Model | `anti-spoof-mn3.onnx`, không phải MiniFASNet candidate metadata |
| 2. Kiến trúc/nguồn | MobileNetV3 binary real/spoof, khoảng3.02M parameters, nguồn PyTorch; kprokofi/light-weight-face-anti-spoofing qua Open Model Zoo public2022.1; CPU OpenVINO đọc ONNX đã hash |
| 3. Pretrained/tự train | Pretrained upstream; không có evidence FixGo train/fine-tune PAD. YOLO training trong repo không phải PAD |
| 4. Phiên bản/checksum | `experimental:anti-spoof-mn3:c4c99af04603b62d7e44f6f4daeb33e0daeccc696008c0b1d62f6f5cebbb3262`;12270179bytes. Phase3 đọc lại bundle: SHA256 khớp. Tên version có experimental nhưng production adapter là **evaluated**, không bật experimental mode |
| 5. Giấy phép | [Pinned OMZ card](https://raw.githubusercontent.com/openvinotoolkit/open_model_zoo/2c9b5c563ab3a202d085a42e2bbfc48f77961f4b/models/public/anti-spoof-mn3/README.md) ghi MIT; [upstream MIT](https://raw.githubusercontent.com/kprokofi/light-weight-face-anti-spoofing/82a2c26bacff5462c6f9320c34ae0363ccbed497/LICENSE) yêu cầu giữ copyright/license notice, có disclaimer. Descriptor dẫn license training_extensions lưu hash riêng. Quyền weights/software và quyền dataset cần review riêng; chưa chứng nhận mọi mục đích phát hành |
| 6. Dataset đã dùng | Upstream train trên CelebA-Spoof theo model card. Không có authorized FixGo presentation corpus đã evaluate; synthetic fixtures chỉ xác minh kỹ thuật |
| 7. Dataset còn thiếu | Presentation bona fide, print, static screen, video_replay miền camera Worker thật; quyền/consent và ground truth có provenance; calibration/test subject-disjoint, group/media/near-duplicate checks |
| 8. Acceptance criteria | `pad_policy.py` đề xuất ≥300 bona fide trials, ≥30 bona fide subjects và ≥100 attacks **mỗi** print/screen/video_replay trong evaluation; APCER mỗi loại≤.05, BPCER≤.10, FTA≤.05. Cần duyệt protocol; không xem đây là policy đã ký. Model/preprocessing/crop phải khớp exact record |
| 9. Metrics | APCER từng instrument, BPCER, worst-instrument ACER, FTA và technical failures riêng, k/n+Wilson95% CI, subject/clip uncertainty, p50/p95 inference/end-to-end; đủ breakdown device/light, không biến missing/null thành0 |
| 10. Số mẫu bổ sung | Chưa xác minh được sample hợp lệ nên còn toàn bộ sàn: **held-out300 bona fide/30 người+100 print+100 screen+100 video**; calibration độc lập thêm300 bona fide+100 mỗi attack theo kế hoạch hiện có. Đề xuất60 người/1.200 trial cả hai split; dự phòng acquisition failure được reviewer chốt |
| 11. PAD_BLOCKED_DATA | `APPROVED_EVALUATIONS={}`; không record metrics/provenance/approval khớp exact model/crop. Đây không phải kết luận model fail accuracy hoặc thiếu weights |
| 12. Điều kiện PASS | Protocol/rights duyệt; corpus hợp lệ đủ minima; chọn threshold chỉ calibration; test độc lập đạt criteria, CI/limitations được review; Python record hợp lệ và Backend allowlist cùng modelVersion/approvalReference qua code review; focused tests+actual readiness PASS. Không tự thêm record khi chưa có evidence |
| 13. Thẩm quyền | Code chỉ nhận `SECURITY_LEAD` hoặc `PRODUCT_OWNER_AND_SECURITY_LEAD`, approval_reference không rỗng; chưa có tên người giữ role được xác nhận. Chủ dự án chỉ định reviewer; agent không tự approve. Code role/reference không thay thế governance/sign-off thật |
| 14. HTTP503 phạm vi | AI `/ready` trả503 khi pad_approved=false dù model/catalog khác loaded. `/health` vẫn200 và các route inference độc lập có thể chạy. Docker AI healthcheck dùng `/ready`; Compose Caddy depends_on service_healthy nên **chặn start public REST/WSS toàn stack**, không chỉ Face. Backend readiness chỉ kiểm PG/Redis, không bảo đảm Face/AI/provider readiness |

Preprocess production: input crop128×128 BGR uint8 → RGB, mean `[151.2405,119.5950,107.8395]`, scale `[63.0105,56.4570,55.0035]`, NCHW; output1×2 probabilities. Crop `yunet-tight-bbox-floor-ceil-clamped-linear-128-v1`, khác crop expanded cubic của experimental adapter; không trộn báo cáo hai mode. Gate Backend `APPROVED_FACE_PAD={}` là lớp kiểm độc lập. Source `face_core.py`, `face_models.py`, `face_pad.py`, `pad_policy.py`, `face_router.py`, gateway/config/backend face services cùng existing Face audit đã được đối chiếu; không thay security policy.

Dataset review và hướng dẫn cụ thể nằm trong [PAD-DATA-AND-COLLECTION](../faceid-improvement/PAD-DATA-AND-COLLECTION.md#phase-3--hướng-dẫn-thao-tác-cụ-thể-20122026); dùng template hiện có, không tạo dataset trùng. Public metadata không đồng nghĩa quyền sử dụng. OULU cần institutional EULA; Replay-Attack Restricted và official test chưa đủ minima; Replay-Mobile license package chưa xác minh; CelebA-Spoof không độc lập với train MN3. **PAD evaluation NOT_RUN, APCER/BPCER/ACER/FTA=null**, không dùng kết quả smoke làm acceptance.

## P3-02 — EAS

Snapshot trước approval: [phase3-eas-readonly.json](evidence/phase3-eas-readonly.json). **Sau approval, P3-02 EAS identity/link PASS:** tạo @vanvi1906/fixgo-worker trên plan Free, UUID7870510e-0a6a-4c9d-b924-d84dd3a9dd7a; remote query và resolved config xác minh độc lập Customer UUID8c2161b8-c8d6-48f0-a368-b3265441210b. 380 file Customer giữ nguyên hash; package com.fixgo.worker giữ nguyên. Xem [evidence mới](evidence/phase3-worker-eas-link.json) và [09](09-mobile-production-build.md) cho thao tác thực tế, chi phí và Firebase/signing/push còn thiếu. Chưa build/submit/update hoặc thay credential.

## P3-03/04 — isolated integration và bounded load

Script tái tạo `scripts/production/phase3-stack-qa.py`, probe TLS/WSS `phase3-stack-probe.cjs`; chỉ chạy với local Unix Docker daemon. Dùng exact backend/AI images Phase2; không rebuild. Caddy2.10 image là image nhỏ được pull sau disk check, digest ghi trong evidence. Docker project riêng, synthetic actors/catalog/orders, private env mới ngoài repo, Caddy ports bind127.0.0.1; QA thêm fixture/localCA mounts. Probe nối DB qua IP bridge lấy từ đúng container/network của session, không publish DB port. Không dùng ondemand_postgres/redis thật đang chạy. Named volumes được **giữ lại**, chỉ stop containers của QA; không down-v/rm/prune.

Production startup phải được báo BLOCKED_PAD khi `/ready`503 và Caddy không start. Chỉ bước chẩn đoán local dùng `up --no-deps caddy` để kiểm các feature độc lập; **không phải cách triển khai staging/production được duyệt**. Healthcheck và PAD không thay đổi. TLS dùng Caddy internalCA; client trust rootCA cụ thể, hostname localhost, verify certificate bật. Không chứng nhận publicDNS/ACME/production cert chain/renewal/Android trust bằng localCA. [Caddy TLS documentation](https://caddyserver.com/docs/caddyfile/directives/tls) mô tả issuer internal.

**Đề xuất kiến trúc cần owner/security quyết định:** có thể tách dependency startup của Caddy chỉ chờ Backend healthy để các API độc lập vẫn phục vụ, giữ AI `/ready`503/PAD feature blocked và Face request fail-closed; hoặc thiết kế core-service readiness và feature-readiness riêng có contract/tests rõ. Cả hai cần review security/product về degraded availability, status/monitoring và staging access; Phase3 **không áp dụng** phương án nào. Full-system release gate vẫn yêu cầu PAD+business/device acceptance dù process liveness và object inference chạy được.

**Lỗi mới đã phát hiện:** Caddy default directive sorting đặt proxy handler trước `respond @private`, `/api/health/ready` bị lộ200. Đã sửa `deploy/production/Caddyfile` bằng `route` để deny trước proxy; [before-fix evidence](evidence/phase3-proxy-before-fix.json) giữ lần phát hiện. Đây là thay đổi runtime duy nhất ở Phase3; integration qua HTTPS kiểm lại deny routes và WSS. Không giảm readiness/PAD để xử lý lỗi này.

Các kết quả, số đếm, latency/resource sample và exit states đọc từ [phase3-stack-results.json](evidence/phase3-stack-results.json); bảng hiện hành trong11. Không tuyên bố Cloudinary upload/Google auth/provider payment/customer acceptance/wallet settlement/full order completed nếu chưa có evidence thật; Phase2 business tests giữ nguyên giá trị isolated/mock tương ứng, không đổi thành E2E.

Load giới hạn: REST40request/concurrency4; WSS10connections/concurrency5, có200ms stability observation; AI8inference/concurrency2 trên fixture tổng hợp. Đo latency và error rate, docker stats sampledCPU/memory, disk before/after. Đây là smoke ngắn, không benchmark capacity, không sustained stress; sampled maximum không phải peak thực. Không suy từ laptop sang EC2 2vCPU/7.6GiB. EC2 load **NOT_RUN**; runbook07 có giới hạn và stop conditions.

## P3-05 — update/rollback audit

[12](12-update-and-rollback.md) là quy trình chính. App tags dự kiến fullSHA, clean checkout gate trước build; localQA tag chứa dirty worktree nên không được publish như release. Base images và PG/Redis/Caddy tags còn mutable, không phải digest pins; release cần ghi reviewed digests/image IDs vào ledger và cân nhắc digest-lock config qua review, không tự đổi dependency version. Chưa có registry-published prior reviewed release để kiểm rollback thật. Không lấy backend image cũ có runtime CVE chưa remediated làm mục tiêu rollback an toàn.

Backup trước migrate/adopt có checksum+pg_restore-list; cần chứng minh restore+business validation trước cutover, không chỉ có dump file. Script backup có retention deletion sau verified new backup; **chưa chạy cleanup/retention trên laptop**, owner duyệt retention trước AWS. App rollback `--no-build --pull never`, giữ volumes/schema. Schema/API/queue payload/model preprocess/template keyring cần backward-compatible, code không tự chứng minh compatibility. Model byte hashes phải pin cùng release; đổi embedding model/crop cần review riêng, không mix templates.

Startup failure: giữ healthy prior release/config nếu có; script `start` fail không tự phục hồi traffic và không phải blue-green deployment. Migration failure: giữ backup/state/history và maintenance; chỉ reviewed resolve-forward/adoption retry, không schema down/reset. Phase2 metadata recovery/migration failure evidence tái sử dụng vì source không đổi. Full app rollback trên hai version **NOT_RUN**; tài nguyên không phải blocker duy nhất, thiếu cặp version được review và PAD readiness cũng là điều kiện thiếu. Không tự rollback DB hoặc xóa volumes.

## P3-06 — review/merge plan

[phase2-git-review.json](evidence/phase2-git-review.json) có158paths là snapshot Phase2, không ghi đè. Phase3 manifest mới có hashes/categorization trong `phase3-git-review.json`, scan riêng `phase3-secret-scan.json`; self-output hashes để null để tránh self-reference. Diff review gồm tracked source/test/config, untracked deployment/baseline/evidence; lockfile đọc theo package/version/override cùng audit Phase2, không coi số dòng lockfile là thay đổi nghiệp vụ. Phân loại đủ production source, dependencies, Docker, baseline, scripts, tests, docs, evidence. Không có thêm dataset/weights/face media/SSH keys/dumps/image archives/rawlogs trong tập commit; heuristic scan không đảm bảo mọi credential đều sạch, chủ dự án vẫn review provider configs và DDL-only metadata.

Manifest sau EAS link: **175 paths**, tăng17 so với Phase2 và không bỏ path nào. Phân loại21production source/config,4dependency/config,11Docker/deployment config,7database baseline,30deployment/QA scripts,18tests,21docs,63evidence summaries. Secret-indicator/path scan **PASS**, không findings trong phạm vi công cụ;20legacy migrations khớp cả HEAD lẫn pinned legacy-checksums. Chưa có file staged. Caddy là runtime fix trong Phase3; Worker app.json thêm UUID thật sau approval. Không thay business/Face model policy hoặc Customer identity.

20 legacy migration.sql phải khớp HEAD và pinned legacy-checksums; không db-push/replay broken legacy chain. DDL-only baseline chứa functions/triggers/constraints/indexes, không approved personal dump. Các rawlogs/privateworkdirs dưới/tmp không thuộc commit. Hai bản Worker dead copies đã review Phase2, không xóa thêm.

Đề xuất commit groups để owner review, **chưa stage/commit**:

1. `feat(db): add reviewed production baseline adoption` — schema default actions, production-baseline, adoption script và focused DB test context; giữ20migrationcũ. Là dependency trước Docker packaging.
2. `fix(deps): remediate production runtime dependencies` — server package/lock/overrides và Cloudinary compatibility test, giữ audit/runtime evidence liên quan.
3. `feat(deploy): add production readiness and secure reverse proxy` — Backend config/gateways/health và tests, AI readiness/test, Docker/Compose/Caddy/templates, Vercel config/.gitignore; dùng baselinegroup1.
4. `fix(mobile): separate Worker identity and align release checks` — UUIDthật/slug/scheme, profiles/cleartext/validator, Jest/mock/fixture/deadcopychanges. **Portability đã sửa và8targeted testsPASS trong scope demo follow-up**, không build/signing hoặc credentials.
5. `test(deploy): add isolated release verification tooling` — deployment/QA scripts/probes và business fixture corrections, dependency là source/baseline/config ởcácgrouptrước. Không đưa private/tmp/rawlogs.
6. `docs(deploy): record blocker decisions and handover` — tài liệuhiện có, provider/PAD/staging plans và sanitizedJSONscan/manifests; không datasets/biometrics/weights/archives. Khi chốt commits phải phân mỗi path/hunk vào đúnggroup, không stage tự động.

Đề xuất này cần chia file/hunks khi source và tests phụ thuộc cùng thay đổi; không cherry-pick một group rồi triển khai thiếu các group phụ thuộc. Trước commit update manifest cuối, diff-check/secret review, owner chốt model license/dev22moderate residual và architecture blocker.

Read-only local main/HEAD/merge-base và remote `git ls-remote origin refs/heads/main` cùng baseline dce7336 tại audit. **Không conflict divergence hiện tại**, nhưng thay đổi chưa commit nên chưa có candidate merge tree toàn patch và remote có thể đổi. Sau owner duyệt commit: fetch origin, tạo integration checkout riêng (không đụng dirty tree), merge candidate main+branch, giải quyết conflict có reviewer, chạy checks **chỉ affected paths**; full regression trước merge nếu main/dependency/security flow đã đổi. Dùng Phase2 PASS nếu exact sources không đổi, chạy Caddy/Phase3 smoke mới. Ghi reviewed commit/merge SHA, manifest/image digests; owner duyệt merge/push riêng. Trước deploy, rollback source là reviewed revert commit/PR (không reset/rewrite main); app rollback dùng12 và tương thích schema/queues, không down-migrate.

## P3-07 và quyết định release

[07](07-aws-deployment-runbook.md) được bổ sung các bước laptop/AWS, restore/checksum/baseline, TLS/WSS/persistence/load/backup/rollback. Không thực hiện SSH/SCP/deploy. Quyền filesystem/network hiện tại không phải approval cloud/merge/Face acceptance.

| Trạng thái | Kết luận |
|---|---|
| READY_FOR_MERGE | **REVIEW_NOW / MERGE_PENDING**: cần owner review/approval và portable targeted tests cho full branch. PAD corpus/provider live không phải gate bắt đầu review; không tự commit/merge |
| READY_FOR_STAGING_AWS | **BLOCKED_SCOPE_PROFILE_CONFIG_ARTIFACT_APPROVAL** cho core. Production workflow còn3gatePAD nêu trong 07; phải có controlled profile thay vì fakePAD. Không bắt buộc productiondump/domain/merchant live/push/full business cho firstcore staging |
| READY_FOR_PRODUCTION_RELEASE | **NO — BLOCKED**: PAD acceptance, Firebase/signing/push, full business/provider/device acceptance, AWS TLS/load/recovery và rollback gates chưa đầy đủ; EAS identity riêng đã hoàn thành |

Phân biệt merge được review một cấu hình fail-closed và release toàn hệ thống. Không tự nâng staging thành production, hoặc coi one-feature readiness là process liveness.

## Sau EAS link — các điều kiện nghiệm thu còn thiếu

### PAD: BLOCKED_DATA, chưa được approve

- Người có thẩm quyền chốt protocol/consent/retention và acceptance reference thật; không chỉ định hoặc ký thay reviewer. Criteria hiện có không đổi: evaluation ≥300 bona fide trials/≥30 bona fide subjects, ≥100 trials mỗi print/screen/video_replay, APCER mỗi loại≤5%, BPCER≤10%, FTA≤5%; đây vẫn là đề xuất cần protocol được duyệt, không phải giấy chứng nhận đã đạt.
- Corpus thật có quyền, calibration/test tách người và clip/material, hashes/labels có nguồn. Kế hoạch hiện có là60 người và1.200 trial cả hai split, chưa gồm dự phòng acquisition failure. Không có dữ liệu đủ điều kiện được cung cấp trong lượt này.
- Chạy đúng model SHA/preprocess/tight evaluated crop, chọn threshold chỉ trên calibration, khóa trước test; xuất calibrated APCER/BPCER/ACER, k/n+CI, subject CI, FTA/technical failure và device/condition breakdown. Không lấy baseline .60 hoặc technical smoke làm accepted PAD.
- Sau measured report đạt và approval thật: cập nhật Python registry và Backend allowlist cùng exact modelVersion/reference qua review, focused tests rồi actual readiness. Hiện cả hai registry vẫn nguyên, không bypass Face/PAD.

Hướng dẫn operator từ thu media → labels.csv → tạo manifest/hash → chạy Python environment hiện có → đọc report và tính calibrated CI: [PAD-DATA-AND-COLLECTION](../faceid-improvement/PAD-DATA-AND-COLLECTION.md). Chỉ kiểm `--help` trong lượt này, không tải corpus, thu mặt hoặc inference trên người thật. Dùng ổ ngoài/workstation đủ RAM; không rebuild Docker hoặc đổ dataset vào root disk còn~1.52 GiB.

### Firebase / signing / push: NOT_VERIFIED

| Gate | Bằng chứng còn cần |
|---|---|
| Firebase project | Owner xác nhận project Backend tin cậy; source fallback fixgo-a0c01 khác native/EAS preview fixgo-mobile-app. Đối chiếu runtime selected environment, không suy từ file fallback |
| Android app/config | Console xác minh Android app com.fixgo.worker và appId/OAuth IDs thật. File hiện có nhiều package entries dùng chung appId/OAuth metadata, chưa coi là config được xuất đúng. Chưa sửa google-services.json |
| Google auth | Backend accepted Firebase project/Google web audience, client IDs và token issuer/audience khớp; signed device Google login thành công, reject sai audience/role/account, refresh/re-login đúng. EAS UUID không tự sửa auth audience |
| Signing | Xác minh cert đang dùng của từng kênh: debug, approved release/upload và Play App Signing nếu có. Đối chiếu SHA-1/SHA-256, package, quyền sử dụng key; không cần giả định mọi kênh cùng key. Chưa tạo/chỉnh/xóa key |
| Push credentials | FCM v1 project/service account/quyền gửi gắn đúng Worker EAS projectId thật; owner kiểm metadata trong Expo/Firebase. Không upload/download/rotate credential trong lượt này |
| Push E2E | Device token lấy với UUID Worker mới, backend lưu đúng worker/device, permissions/channel, foreground/background/terminated receipt, logout/token rotation, không gửi sang Customer. Chưa signed build/device/token/receipt; Socket.IO/local notifications không thay bằng chứng FCM |

Mọi thay đổi Firebase/signing/push cần approval riêng ngoài quyền tạo/link EAS. Không đổi Customer để giải quyết mismatch của Worker. Những thứ đã có: EAS project riêng, canonical resolved identity và build config guard; chưa có chứng nhận APK, Google auth hoặc push hoạt động.

### Full order lifecycle: PARTIAL_PASS, còn positive E2E

Đã có local negative/transport và synthetic create/list/empty-wallet checks; chưa đủ nghiệm thu luồng hoàn tất. Cần môi trường isolated được phép với private HTTPS đúng, tài khoản test customer/worker/admin, approved PAD, signing/device config và storage test credentials. Dùng synthetic order/wallet/bank references, giữ Face/Bank keyring test riêng, không import personal data thật mặc định.

Chuỗi phải đo thực tế qua API/device: customer chọn đúng target/service → tạo đơn → PostGIS match worker đủ service approval/online/wallet policy → worker nhận đơn → WORKER_EN_ROUTE → ARRIVED → Face session/verify/proof theo PAD approved → before-media → IN_PROGRESS → after-media → AWAITING_ACCEPTANCE → customer acceptance → settlement theo kênh được chọn → COMPLETED và wallet/ledger/realtime nhất quán. Không update DB status hoặc fake proof để nối chuỗi. Cash/direct-settlement của app là nhánh riêng; không ép provider checkout vào workflow cash hiện có mà chưa thiết kế/review.

Cần kiểm thêm wrong actor/order/role, TTL/one-use proof, duplicate/concurrent accept/start/finish/settlement, insufficient wallet/offline/revoke, cancellation/dispute, upload/retry/timeout, reconnect/background/restart và queue retry. Evidence gồm build/release/model/protocol IDs, status/history, ledger deltas và event counts; không tokens, photos, templates hoặc raw provider secrets. Các bước dùng PAD/provider/device chưa đủ được ghi BLOCKED/NOT_RUN thay vì biến unit mocks thành E2E PASS.

### Payment: MOCK khác SANDBOX, khác giao dịch thật

Audit source hiện tại `server/src/infrastructure/external/payment/payment.client.js`: `createPaymentUrl` trả URL **payment-gateway.example.com**, transactionId tự sinh; `verifyPaymentWebhook` luôn `isValid:true`. Đây là **stub/mock**, chưa có adapter provider sandbox được nghiệm thu. Endpoint `webhook/mock-success` là giả lập nội bộ và Caddy production chặn404; không mở route đó hoặc dùng nó làm evidence provider callback.

| Môi trường | Có thể chứng minh gì / còn thiếu |
|---|---|
| Mock/local synthetic | Logic bookkeeping/state/ledger trong test có kiểm soát. Không chứng minh chữ ký webhook, kết nối merchant hoặc tiền thực |
| Provider sandbox — NOT_IMPLEMENTED / NOT_RUN | Chốt provider được chọn, merchant/test credentials, official sandbox endpoints và callback URL. Triển khai adapter thật, validate signature theo SDK/docs chính thức, bind order/owner/amount/currency, idempotency/exactly-once ledger effects, transaction status/server verification, fail/cancel/timeout/duplicate/delayed/invalid callback và reconciliation. Chạy bằng test instruments của provider, không dùng tài khoản/thẻ/tiền thật. Credentials thôi chưa đủ khi adapter vẫn stub |
| Production/live | Merchant live credentials, production approval, controls và operational review riêng. **Không được thực hiện trong task này**; không authorize debit/transfer/top-up/payout thật, kể cả giá trị nhỏ |

Nếu khóa luận chỉ nghiệm thu cash/direct payment: dùng synthetic data và xác nhận scope rõ, không tuyên bố VNPay/MoMo sandbox hoặc live đã PASS. Không khởi tạo provider transaction hay gọi mock-success trong lượt EAS này. Source payment được đọc để audit, không sửa.

### Rollback hai release: NOT_RUN

1. Cần hai release A/B **đã review**, source SHA và immutable image digests thật, A là known-good và còn local/registry được duyệt. QA dirty-worktree tags hiện có không là release pair; không chọn image cũ chưa vá security làm fallback.
2. Review compatibility của DB schema/migration head, API, Redis queue/job payload, model/preprocess/crop/template versions và Face/Bank key IDs. Giữ keys/models/config phù hợp A; không trộn embeddings khác version. Nếu B migration phá compatibility A thì dừng kế hoạch app rollback trước khi rollout.
3. Chuẩn bị synthetic stack riêng, backup trước migration và restore rehearsal vào DB rỗng khác, disk/RAM đủ cho hai images+DB+backup. Không rebuild, tải thêm images hoặc dọn laptop hiện tại nếu chưa duyệt tài nguyên.
4. Chạy A và lưu evidence health/HTTPS/WSS/order/ledger/queue/persistence; update B, kiểm startup/migration/service/feature readiness; quay về A bằng reviewed prior RELEASE_ID và `release.sh rollback-app-reviewed` (`--no-build --pull never`). Đo recovery time và so state/queue/job/ledger trước-sau. Chưa chạy các bước này trong lượt EAS.
5. Rehearse startup failure và migration failure đúng phạm vi isolated, giữ maintenance/traffic plan; không auto down-migrate, restore đè hoặc xóa volumes. Nếu cần DB recovery, restore vào DB mới và duyệt cutover/RPO/RTO riêng. One-off invalid-config refusal và PG/Redis restart/recreate đã PASS không thay cho A→B→A.
