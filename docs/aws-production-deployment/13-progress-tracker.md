# Tiến độ — AWS Demo được phê duyệt

20/12/2026, deploy/aws-production, baseline dce73368cdbd95a1a7d51d3dfa3f72227d12b5da. Owner đã duyệt restricted experimental/0.60 demo; không làm lại các phase. Chưa stage/commit/push/merge/SSH/AWS/Vercel/EASbuild.

| Việc | Trạng thái |
|---|---|
| Scope demo riêng | **DONE**: FIXGO_DEPLOYMENT_SCOPE=thesis-demo; demoCompose/templates/Caddy riêng; giữ production NODE_ENV/APP_ENV, healthchecks và network/security |
| Face/PAD local parity | **PASS technical**: real existing weights/inference; crop/MN3 scores khớp local; padEvaluated=false, nonface/auth rejection. Không human identity/PAD accuracy acceptance |
| Commercial policy | **PASS negative guards**: defaultcommercial/evaluated-only; experimental bị từ chối, empty registry còn blocked; approved registry/criteria không thay |
| Backend targeted | **64/64PASS**,4suites; scope/threshold/secrets/CORS/Face/session/security |
| Python targeted | **31/31PASS**, gồm2actual-model cases và2live Nest→real FastAPI bridge cases, chi tiết11 |
| Demo deployment config | **9/9PASS**: fullprivateinputs, commercialreject, allowlist/shelloverride, project/network/readonlymodelpins |
| Runtime smoke mới | **PASS_LOCAL_TARGETED_DEMO**: normal dependencies, real AI/catalogready200/PADfalse, trusted localCA HTTPS/WSS, auth/private routes, deniedpeer/XFFspoof. Existingimages+sourcebinds,0build/pull, QA stopped |
| Android reproducibility | **PASS trước đó**:8tests khôngandroid/; source không đổi tronglượt demo |
| Apps/FSM/finance | **PRESERVED**: không đổi Customer/Worker/Admin tronglượt này; core inference/proof/orders/cash/commission/wallet/ledger giữ nguyên |
| Git/security/migrations | **186paths (+12),6groups; secret-indicatorPASS/0findings;20migrationchecksMATCH; full-patch temporaryindexapplyPASS/realindexunchanged**, finalmanifest trong phase3-git-review.json và phase3-secret-scan.json; chưa commit |
| AWS payload/runbook | **PREPARED**: sourceSHA,model13files663037149bytes, DBtest/consented snapshot, privateenv/compatiblekeys;07/08/09/05 |
| AWS/device/fullorder | **NOT_RUN**: cần host/domain/access/privateinputs/build/data approval; signing/APK/Vercel cần approval riêng |

READY_FOR_REVIEW=YES. DEMO_CONFIGURATION_READY=YES trong phạmvi đãđo. READY_FOR_MERGE=PENDING_OWNER_REVIEW_AND_APPROVAL, không còn known demo-policy/portability blocker sau tests; temporaryindex check không merge thật. READY_FOR_AWS_EXECUTION=PENDING_PRIVATE_CONFIG_HOST_ARTIFACT_DATA_AND_DEPLOY_APPROVAL. Commercial release không được chứng nhận.

Không corpus60người/1.200trial, paymentgateway mới, remoteFCM mới hoặc benchmarkcommercial làm demo blocker. Không mới dataset/venv/imagebuild/cleanup; QA writes chỉ startup vào synthetic volumes cũ, không businesswrites hoặc DBthật. Toàn bộ evidence Phase2/3 lịch sử giữ nguyên; follow-up mới bổ sung đúng scoped evidence11.
