# Test plan và kết quả — Phase 2 + Phase 3

**NOT_READY**. Các kết quả dưới đây được chạy lại trên worktree Phase2. Evidence Phase1 giữ nguyên làm before; kết quả FAIL/NOT_RUN của Phase1 không phải trạng thái hiện tại nếu đã có check Phase2 tương ứng. Raw logs ở local được ignore; JSON summaries đã loại secrets và scripts tái chạy là evidence review. Không giao dịch/provider thật hoặc cloud deploy.

| Check | Status | Evidence / phạm vi |
|---|---|---|
| Backend Node22 install/generate/build/unit sau compatible updates | PASS | phase2-backend-compatible-results.json |
| Backend Node22 targeted updates/build/unit | PASS | phase2-backend-security-targeted-results.json;58 suites/496 tests |
| Backend production image build + actual runtime npm audit | PASS | phase2-backend-image-build-results.json; phase2-runtime-image-npm-audit.json;0 findings |
| HTTP/Socket/CORS/docs + startup/restart | PASS | phase2-backend-image-results.json;12 checks, actual image, isolated migrated PG/Redis |
| Fresh baseline, drift, validated FKs | PASS | phase2-baseline-results.json; no real DB writes |
| Restore existing-schema fixture / history adoption | PASS | 20 archived records preserved, synthetic catalog/target/service data stable |
| Interrupted archive/retry/idempotence/recovery/future migrations | PASS | phase2-baseline-results.json; refuses history rollback after forward migration |
| Custom objects/indexes/constraints/extensions before/after | PASS | 28 functions/51 triggers/168 constraints/159 indexes/2 required extensions |
| backup.sh/restore.sh full baseline, checksum/readback/nonempty refusal | PASS | phase2-disposable-db-results.json; tmpfs synthetic probe, Redis auth/refusal also PASS |
| Symptoms/support/bank/worker-services/wallet/vouchers/admin notifications | PASS | phase2-business-results.json; respectively11/22/11/31/21/14/13 tests =123,12 suites |
| AI production CPU image build | PASS | phase2-ai-image-build-results.json; Python3.12,pip check, CUDA null |
| AI model hashes/start/restart/no public ports/private-file scan | PASS | phase2-ai-image-results.json;30 staged files verified; image source allowlist |
| AI inference and local/image semantic smoke parity | PASS | phase2-ai-image-results.json; phase2-ai-local-parity.json;3 synthetic fixtures, not quality metrics |
| AI regression actual model tests | PASS | phase2-regression-summary.json;88 tests,0 skipped |
| AI production readiness / PAD acceptance | BLOCKED | health200,ready503; standalone catalog offline plus PAD_BLOCKED_DATA; no approved evaluation |
| Face internal auth / blank enrollment refusal / identity model load | PASS | phase2-ai-image-results.json; no real face corpus; no FMR/FNMR/APCER/BPCER certification |
| Observer production scope | PASS | Registry NOT_IN_OBJECT_FLOW, production flagfalse, research artifacts excluded requirements |
| Admin build/tests | PASS | phase2-regression-summary.json;30 files/118 tests; bundle-size warning remains |
| Customer typecheck/tests | PASS | phase2-regression-summary.json;64 suites/327 tests |
| Worker typecheck/tests | PASS | phase2-regression-summary.json;66 suites/399 tests;2 dead Customer copies removed |
| Production mobile config | PASS Customer / NEEDS_APPROVAL Worker | phase2-mobile-build-config.json; sampleHTTPS validator; real Worker ID missing |
| Worker Android release manifest merge | PASS | phase2-worker-release-manifest-results.json; cleartextfalse; local ignored generated release overlay, not signed APK/EAS build |
| EAS existing project lookup | PASS read-only | phase2-eas-readonly-projects.json; Customer verified, Worker requested slugs not found/access denied |
| Compose / Caddy config / shell static | PASS | phase2-regression-summary.json; parser/config checks, no public ACME/proxy smoke |
| Runtime dependency audit | PASS |29→0 in actual image; full dev22moderate remain, see10 |
| Git changed/new paths and tracked secret indicators | PASS scan scope | phase2-git-review.json;phase2-secret-scan.json; heuristic scan not proof no possible secret |
| Signed APK/device/Google/Firebase/push/HTTPS | NOT_RUN | Requires real identities/domain/signing review and approval for cloud work |
| Full Compose/public TLS/WSS/persistence/load/update rollback | NOT_RUN | PAD unresolved; no AWS/SSH authorization |

## Reproduce

From repository root, local-only with existing images and isolated Node22 setup described by prepare-isolated-backend.py:

```bash
python3 scripts/production/baseline-qa.py
python3 scripts/production/local-db-qa.py
python3 scripts/production/backend-image-qa.py
python3 scripts/production/business-baseline-qa.py
python3 scripts/production/ai-image-qa.py
python3 scripts/production/ai-local-parity.py
python3 scripts/production/validate-compose.py
```

`local-db-qa.py --legacy-history` reproduces historical-chain failure; default tests approved production chain. Original business-qa.py retains Phase1 harness behavior; use business-baseline-qa.py for current chain. Tests guard local Docker/loopback/session-owned resources; no .env copy or development database writes. Port55439 must be free; do not stop another service to take it. Model staging path in evidence is temporary and must be regenerated if missing.

Mobile Jest assertion success used --forceExit due legacy socket handles; not a leak test. Backend face flow assertions include mocks and are not substitute for end-to-end identity/PAD acceptance. Source/adoption-script checksum matches built backend image. Exact image/disk/resource snapshots: phase2-runtime-inventory.json and phase2-ai-image-results.json. Isolated tests do not certify combined EC2 capacity, load latency or production provider correctness.

## Phase 3 — kết quả mới, không chạy lại regression không đổi

Bảng Phase2 phía trên là snapshot lịch sử. Bảng này cập nhật các hạng mục full-stack trước đây NOT_RUN; không thay PAD acceptance bằng smoke. Evidence [stack](evidence/phase3-stack-results.json), [resources](evidence/phase3-resource-summary.json), [host](evidence/phase3-host-resources.json), [PAD](evidence/phase3-pad-audit.json), [mobile](evidence/phase3-mobile-audit.json).

| Kiểm tra | Kết quả thực tế | Giới hạn |
|---|---|---|
| PostgreSQL/PostGIS + Redis + Backend + AI startup/network/catalog | PASS kỹ thuật | Compose project riêng, named volumes và synthetic data, images Phase2 không rebuild |
| AI liveness / service readiness / Face feature |200 /503 /PAD_BLOCKED_DATA | Tất cả model và backend_catalog checks true; pad_approved=false |
| Production Caddy dependency gate | BLOCKED_PAD, Caddy không chạy, exit1 | Full stack **không ready**; không thay healthcheck |
| Caddy private route trước sửa | FAIL: /api/health/ready lộ200 | phase3-proxy-before-fix.json; default directive sorting |
| Caddy private routes sau ordered route fix | PASS8HTTP assertions | Liveness200,6private routes404, authenticated profile anonymous401 |
| HTTPS/WSS với localCA | PASS20proxy/auth/business checks | Diagnostic chỉ khởi Caddy riêng; verify CA/hostname bật; public ACME/DNS/renewal NOT_RUN |
| REST auth/CORS, refresh token, WSS roles/namespaces/Origin | PASS | Root,/orders,/face-reviews,/admin-notifications; chưa có signed mobile/device test |
| Backend→actual AI | PASS201,engine=model,AMBIGUOUS | Vendor public Cloudinary demo flower, chỉ read-only fetch qua unchanged HTTPS allowlist; không upload hoặc gọi paid account |
| PostGIS nearby + order creation/list + worker empty wallet | PASS giới hạn | Không eligible workers; synthetic unapproved worker wallet0 không được nhận đơn; không chứng nhận positive matching/PAD flow |
| Invalid image upload | PASS400 trước provider | Cloudinary successful upload NOT_RUN, thiếu test credentials |
| PG/Redis restart và force-recreate container | PASS | Target row và Redis marker còn trong named volumes; không host reboot/DR |
| Invalid config startup refusal | PASSexit1, backend hiện tại vẫn ready | One-off JWT too short, không traffic rollback hoặc migration recovery |
| Stop cả5services | PASSprocess exit trong0.82s, không OOM/exit137 | Backend/AI exit143, PG/Redis/Caddy exit0; không chứng minh mọi in-flight request/job đã drain |
| Full application rollback2version | NOT_RUN | Chưa có cặp prior/current reviewed releases tương thích; PAD readiness chưa đạt |
| Full order/customer acceptance/payment/wallet settlement | BLOCKED_PAD / NOT_RUN | Không fake proof, forced status hoặc giao dịch thật; Phase2 business tests giữ phạm vi cũ |
| Worker EAS | NEEDS_APPROVAL | Lookup mới không tìm/access Worker; Firebase/signing/push console/device chưa xác minh |
| AWS TLS/WSS/load/backup/cutover | NOT_RUN | Không SSH/deploy hoặc cloud approval |

| Smoke load local | Samples/concurrency | P50 | P95 | Errors |
|---|---|---|---|---|
| REST /api/health qua HTTPS |40 /4 |1.22ms |5.19ms |0/40 |
| WSS /orders authenticated |10 /5 |214.56ms |226.33ms |0/10 |
| AI inference, synthetic appliance |8 /2 |393.66ms |523.16ms |0/8 |

WSS bao gồm200ms quan sát kết nối ổn định, không phải thuần handshake latency. AI là HTTP roundtrip đến inference service trong container; không phải riêng kernel forward time. P95 dùng nearest-rank;8samples không đủ cho estimate ổn định. Không có acceptance performance threshold mới hoặc AWS capacity claim.

48container resource samples trên project, bao gồm các lần resume harness: CPU sampled max Postgres19.79%,Redis2.93%,Backend12.63%,AI117.63%,Caddy0.03%; Docker100% tương đương một logical CPU. Memory sampled max tương ứng62.87/5.20/89.94/562.50/39.97MiB. Đây là **sample maxima, không true peak**, có thể bỏ lỡ inference burst; không lấy tổng làm RAM reservation. Host samples gồm workloads khác của người dùng, không quy toàn bộ CPU/RAM/swap cho FixGo. Disk project sau Caddy pull/before final fixture1.63GiB→1.52GiB free; initial phase khoảng1.83GiB. Không cleanup laptop; named volumes và private QA dirs vẫn giữ.

Harness được sửa các lỗi setup gặp trong quá trình thực thi: chờ TLS listener, Docker internal-network port mapping, fixture dataURL bị decoder từ chối đúng policy. Cuối cùng dùng session-derived bridge DB address và vendor public HTTPS fixture. Không sửa imageURL allowlist để làm test PASS; không tạo public database port. Raw failed-attempt details chỉ ở private/tmp, final structured status là PARTIAL_PASS_RELEASE_BLOCKED.

Tái chạy chỉ khi affected sources cần xác minh lại, từ root: `python3 scripts/production/phase3-stack-qa.py`. Guard yêu cầu disk>1.2GiB, MemAvailable>4GiB và existing verified model bundle/images; tạo resources mới nên cần kiểm disk trước. Resume đúng project từ evidence bằng FIXGO_PHASE3_RESUME khi debugging; script giữ lại volumes và chỉ stop containers của chính nó. Không chạy lại toàn Phase1/2 để bù thiếu PAD/provider/device evidence.

## Follow-up đã duyệt — Worker EAS project riêng

P3-02 identity/link **PASS**: account vanvi1906/plan Free trước-sau; trước init Worker chưa tồn tại, sau init project7870510e-0a6a-4c9d-b924-d84dd3a9dd7a đúng owner/slug. Customer remote UUID8c2161b8-c8d6-48f0-a368-b3265441210b giữ nguyên. Expo public resolved config của hai app có UUID riêng, Worker packagecom.fixgo.worker giữ nguyên. Validator3profiles PASS với fixture HTTPS URLs,2negativechecks từ chối Customer ID/slug. Đây là identity/config validation, không signed build, production URL hoặc Firebase/provider/device acceptance.

380 file Customer và tổng386protectedfiles giữ nguyên hash so với đầu follow-up, gồm Worker google-services.json/firebaseConfig.js/eas.json/app.config.js và hai PAD registry source files. Chỉ worker-app/app.json thêm UUID thật; không signing/Firebase/push/build/submit/update/deploy operations. Evidence [phase3-worker-eas-link.json](evidence/phase3-worker-eas-link.json). Python PAD evaluator `--help` PASS trong environment hiện có; corpus evaluation vẫn NOT_RUN. Những hàng NEEDS_APPROVAL/notfound phía trên là snapshot trước approval, được kết quả này thay thế riêng phần EAS identity.

Payment source audit bổ sung: PaymentClient hiện là stub (example payment URL, webhook verification luôn true); **chưa có provider sandbox integration được nghiệm thu**, không chỉ thiếu credentials. Chi tiết mock/sandbox/live và requirements trong17. Không gọi provider transaction hoặc chuyển tiền thật.


## Final blocker review — không chạy lại các phase

Chỉ source/history/official-doc/read-only metadata review, không có test/runtime build mới để thay Phase1–3. Current provider module không được mount trong AppModule; stub không phải gateway đang thu tiền. Source cash/direct dùng snapshot commission từ SystemSetting và WorkerWallet ledger; audit tài chính cũ có những dòng đã stale.

Finding mới trước full merge: hai productionConfig.test.js đọc android/app/src/release/AndroidManifest.xml bị Git ignore ở cả app. Git index không chứa những file này; checkout sạch sẽ thiếu đầu vào cho fs.readFileSync. Các4tests/app PASS cũ đúng với laptop đã có generated files, không chứng nhận clean-checkout reproducibility. Cần patch unit/integration separation và chỉ chạy targeted checks sau sửa; chưa xóa assertion hoặc skip test để che lỗi.

Read-only Expo query lần này chỉ trả credential presence/public fingerprints: Customer com.fixgo.app có JKS, FCMv1=false; Worker com.fixgo.worker credential list rỗng. Local debug certificate đã đọc bằng keytool-list, không viết/export keystore. Source push chưa có token registration/remote dispatch; local notification không là push E2E. Scope và metadata trong09/phase3-mobile-audit.json. Không Firebase/Expo credential mutation hoặc network payment request.

Staging core proposal tách scoped readiness khỏi production acceptance nhưng chưa áp dụng; current production launcher vẫn blockPAD. Vì không có runtime change, không rerun full-stack load/Face/provider suites. Source/policy/schema/deployment hashes được so trước/sau lượt này; secret scan và20migration checks là final Git checks, không lặp phase remediation.

## Điều chỉnh demo — targeted verification mới, không chạy lại Phase1–3

- Customer và Worker productionConfig: **8/8 PASS**. Mỗi app được copy đúng test/plugin/app.json tracked vào /tmp, không có android/, chạy Jest có sẵn bằng node, no install/prebuild. Unit test kiểm preview/production/production-apk cleartextfalse và developmenttrue, giữlabel; không đọc ignored native overlay nữa. Đây là resolved finding của snapshot phía trên.
- scripts/production/check-android-release-manifest.py: **5/5 cases PASS** gồm false được chấp nhận, true/thiếu attribute/XML lỗi/thiếufile bị từ chối. Hai overlay hiện hữu đều false. Không chạy Gradle merge mới hoặc chứng nhận signedAPK/EAS artifact.
- YuNet/SFace/MN3 SHA256 kiểm lại **MATCH** inventory. Không tải/copy model, không Face capture/inference accuracy test. Local .env PAD experimental0.60, production evaluated; source main production ban giữ nguyên.
- Environment inventory regeneration **PASS**,227 component-variable rows, bỏ .venv* và third-party/build trees; SYMPTOM_CATALOG_ENABLED=false khớp source default của local unset. Không đọc secret values vào report.
- Full AWS/device/order lifecycle/cash settlement/commission/wallet: **NOT_RUN trên AWS**. Local hoạt động do owner xác nhận; không thay isolated/mockPASS thành E2E. Gateway sandbox/remote FCM mới/corpus60người không còn là demo blocker.
- Git diff --check **PASS**,0stagedfiles;174paths trong candidate, secret-indicator scan **PASS/0findings**,20legacy migrations khớpHEAD+pinned; final summaries trong phase3-git-review.json và phase3-secret-scan.json; scan có giới hạn heuristic, không certify mọisecret. Không stage/commit/merge/cloudmutation.

Kết quả8test và5validatorcases lưu bổ sung phase3-mobile-audit.json; local-policy comparison trong phase3-pad-audit.json. Các raw logs/tmp không vàoGit. Runtime/Face policy/FSM/ledger không đổi trong follow-up; không lý do chạy lại full suites/load/build.

## Approved AWS Demo — kết quả mới nhất, không chạy lại phase

Owner phê duyệt restricted experimental/0.60; đây là scope mới tách riêng, không sửa evaluated acceptance. **104 targeted tests PASS,0skip trong các lượt ghi nhận:**

| Nhóm | Kết quả / phạm vi |
|---|---|
| Backend Jest4suites |64/64PASS: demo đúngscope/0.60/captureconsent; commercial/unknownscope/wrongthreshold/weakJWT/broadCORS rejected; existing face workerflow/security/livecontract guards |
| Python policy/readiness/MN3/enrollment |29/29PASS: giữ real adapter/crop, readinesshonest, modelerror/invalidscores/timeout/busy/missinghash reject;2actualmodel cases với weights có sẵn, không đọc ảnh người |
| Live Nest→FastAPI |2/2PASS: real client/gateway/HTTP transport đến YuNet/SFace; demo exact realMN3 capabilities accepted/PADfalse; blankcapture không proof/embedding; baseline noPAD còn failclosed |
| Private env/effectiveCompose |9/9PASS: demo đủ secrets/keys/modelhash được chấp nhận dù evaluatedregistryrỗng; commercial vẫn PAD_BLOCKED_DATA; wrongscope/threshold/consent/env/keys/token/HTTP/allowlist rejected; shell không mở rộng access; separateproject/internalports/readonlymodels |
| Bash |common.sh/release.sh/preflight.sh syntaxPASS |
| Narrow runtime smoke |PASS_LOCAL_TARGETED_DEMO: existingQAimages + boundupdatedsource, synthetic volumes cũ, nobuild/pull/migrate/businesswrites; actual AI/catalogready200+PADfalse; normalCaddydependency startup; HTTPStrustedlocalCA/WSSadminsuccess/anonymousreject, private404/auth401, peer403/XFFspoofreject; restoredallowlist200; QAcontainersstopped |

Commands tái lập bằng dependencies/artifacts đã có (WD repositoryroot, không download/install):

```bash
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=ai-service FACE_TEST_MODEL_DIR="$PWD/ai-service/weights" FIXGO_PAD_TEST_MODEL_PATH="$HOME/.cache/fixgo-pad-mn3/anti-spoof-mn3.onnx" ai-service/.venv/bin/python -m unittest ai-service/eval/test_pad_threshold.py ai-service/eval/test_production_readiness.py ai-service/eval/test_pad_mn3.py ai-service/eval/test_face_pad_integration.py ai-service/eval/test_face_live_bridge.py
python3 scripts/production/demo-config-qa.py --model-bundle /EXISTING_VERIFIED_MODEL_BUNDLE
bash -n scripts/production/common.sh scripts/production/release.sh scripts/production/preflight.sh
```

Backend WDserver: `node node_modules/jest/bin/jest.js --runInBand --no-cache src/config/production.config.spec.js src/modules/workers/face/face-worker-flow.spec.js src/modules/workers/face/face-security.spec.js src/infrastructure/external/ai/face-live-contract.spec.js`. Runtime smoke script là `scripts/production/demo-runtime-smoke.py`, chỉ chạy khi có previous stopped syntheticQA evidence/volumes/privatefiles và local images/modelbundle, localdaemon, >=1.2GiBfree và >=4GiBavailableRAM. Không chạy trên AWS hoặc DB khác, không tự tạo/copy dataset nếu thiếu prereq.

Real model smoke so crop/realMN3measurements với local và realSFacefeatures trên randomarrays, YuNetblank rejection; **không positive identity/PAD accuracy evaluation**, không dùng ảnh người chưaconsent. CI/unit fixtures/mockeddecisions không được ghi thành humanE2E. Runtime smoke dùng localCA và sourcebinds: chưa chứng nhận publicACME/AWSperformance hoặc imagebuild từ candidate cuối.

Detailed counts/source-policy/protection trong phase3-pad-audit.json.approved_demo_execution; runtime states trong phase3-stack-results.json.thesis_demo_runtime_smoke. Giữ nguyên historicalPhase3 blockedPAD snapshots để audit trail; trạng thái đó không còn mô tả approveddemo. Android8tests trước đó không chạy lại vì apps không thay đổi. Existing proof/FSM/ledger/evaluatedcriteria11files khớpHEAD;18 app/webcandidate paths không đổi so với trước lượt demo.
