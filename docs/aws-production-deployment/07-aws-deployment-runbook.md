# AWS — tái lập hệ thống local cho demo khóa luận

20/12/2026. **Chưa SSH, chuyển dữ liệu, build hoặc deploy.** Các lệnh dưới là kế hoạch operator, chỉ thực hiện sau phê duyệt tương ứng. Scope mới thay thế đề xuất STAGE-CORE/VNPAY cũ: demo gồm chức năng hiện có, Face và thanh toán trực tiếp. Không yêu cầu dataset60người/1.200trial; không tuyên bố commercial readiness.

## 1. Khác biệt local và commercial trước khi có demo override (đối chiếu lịch sử)

| Hạng mục | Quan sát local / main | Candidate production / hệ quả |
|---|---|---|
| PAD | Backend development; Backend/AI experimental, threshold0.60 | NODE_ENV/APP_ENV production; AI Compose ép evaluated; Backend experimental bị từ chối |
| Chính sách trên main | face_pad.py và face-core.config.js đã cấm experimental trong production; cả hai registry approved rỗng | Không phải chỉ gate mới. Face evaluated không thể cấp proof khi chưa approved |
| Tiền xử lý PAD | Expanded bbox1.10×1.05 + INTER_CUBIC128 | Evaluated tight bbox + INTER_LINEAR128; không được coi hai chế độ tương đương |
| Capture/identity | captureApproved=true; consent mặc định experimental-v1; identity cosine mặc định0.60 | Template capture=false, consent placeholder; không chỉ thiếu một PAD flag |
| Models | YuNet/SFace/MN3 hiện có, SHA đúng | Mount weights/cache readonly; đổi path tuyệt đối sang container, giữ hash/model/preprocess/keyring |
| AI readiness mới | Local Face có thể dùng padExperimentalReady thật | production_readiness yêu cầu padEvaluated; /health200 nhưng /ready503, không phải model đã mất |
| Backend readiness | /api/health là liveness | /api/health/ready kiểm DB SELECT1 + Redis ping có timeout; không chứng nhận AI/Face/order full flow |
| Gate deployment mới | Không bắt buộc global startup đạt evaluated PAD khi chạy local | validate-inputs chặn registry rỗng; AI healthcheck /ready; Caddy chờ AIhealthy; release start --wait cả stack |
| Firebase | .env Backend/Customer/Worker: fixgo-mobile-app | Production chưa điền private env; fallback source fixgo-a0c01 không phải bằng chứng runtime local sai. Không migrate project |
| Catalog/object models | SYMPTOM_CATALOG_ENABLED unset→false; object detector unset→false. Observer research không được tích hợp vào serving | Template catalog=false giữ baseline; Observer production=false có chủ đích, không bật để đủ readiness |
| Networking | localhost/LAN, CORS phát triển | service DNS, internal token, exact CORS, TLS/WSS; APK và Vercel phải dùng URL build-time đúng |
| Orders/payment | acceptCompletion→COMPLETED với directPayment=CASH; settlement/fee ledger cùng transaction | Source FSM/commission/wallet không đổi; cần DB settings/catalog/test actors/balances hợp lệ và keys đọc dữ liệu đã restore |

Quan sát `.env` không chứng minh mọi process đã nạp đúng env; local hoạt động là xác nhận của chủ dự án. Không chạy lại Face/capture hay sửa DB để tạo bằng chứng mới. Token AI đã thấy cấu hình khớp hai `.env`; keyring/nonce/bank keys có cấu hình, không export giá trị. Firebase service-account runtime/Console chưa xác minh.

## 2. Scope Face demo đã được chủ dự án phê duyệt và implement

**Approval hiện hành:** experimental/0.60 chỉ cho demo khóa luận với người dùng/tài khoản được phép và consent thật. Không cần xin lại approval này. Không tạo exception cho commercial hoặc dùng NODE_ENV=development.

- `FIXGO_DEPLOYMENT_SCOPE=thesis-demo` phải khớp compose/backend/AI private files. common.sh chọn `docker-compose.prod.yml` + `docker-compose.demo.yml`, project mặc định `fixgo-demo`, từ chối dùng project production; commercial mặc định không load override.
- Demo yêu cầu NODE_ENV/APP_ENV=production, Face bật, PAD experimental0.60 và identity cosine0.60. Backend giữ captureApproved=true/consentVersion=experimental-v1 như local; consent/key/nonce/worker/order/proof checks trong service không đổi. Tài khoản test phải được owner cho phép, không nhập biometrics chưa consent. Không chuyển dữ liệu sinh trắc học thật theo mặc định.
- AI dùng đúng ThresholdMn3Pad hiện có, expanded1.10×1.05/intercubic128, YuNet/SFace/MN3 đã pin hash. Không chạm inference/quality/identity algorithm. Model missing/hashbad/error/timeout/outputinvalid/scorelow vẫn reject. Hai approved registries và acceptance evaluated giữ nguyên.
- `/ready` demo200 chỉ khi mọi model/catalog và actual experimental capabilities đúng version/threshold đều sẵn sàng. Response luôn công bố `deploymentScope=thesis-demo`, `padEvaluated=false`, `padEvaluationStatus=NOT_EVALUATED`. Model/scope/threshold error→not_ready503; commercial còn yêu cầu padEvaluated/approved. Backend readiness vẫn kiểm PG/Redis; không dùng riêng endpoint đó chứng nhận full Face/order.
- Caddy vẫn chờ Backend+AI **healthy**, không đổi healthcheck hoặc dùng --no-deps. Demo Caddyfile thêm peer-IPallowlist trước proxy/deny rules. `DEMO_ALLOWED_CIDRS` là IP/VPN range được owner duyệt (IPv4 /24+ hoặc IPv6 /64+, ưu tiên /32 hoặc /128), không 0.0.0.0/0 hoặc::/0. Mobile IP động dùng VPN hoặc cập nhật allowlist qua review; không đổi auth/app. common.sh không cho inherited shell override scope/allowlist. SG vẫn giới hạn access, không public internal ports. Ưu tiên VPN với user/device được cấp quyền; IPallowlist không thay JWT/role authorization. DBdemo chỉ các tài khoản test được owner cho phép; không mở môi trường đăng ký cho công chúng.

Targeted tests và local runtime smoke đãPASS trong11. Đây là cấu hình đầy đủ cho demo được duyệt, không commercial certification. Caddy HTTPS/WSS smoke dùng local trustedCA; publicDNS/ACME và human/device E2E trênAWS vẫn phải kiểm sau deploy.

## 3. Laptop — hoàn tất candidate, chưa commit/build

```bash
git status --short
git diff --check
python3 scripts/production/review-worktree.py --phase phase3
```

Review 6 nhóm trong14; giữ20legacy migration checksums. Manifest tests đã sửa và kiểm isolated-copy PASS, không chạy lại Phase1–3. Scope§2 đã được duyệt và targeted-checkPASS; chỉ chạy thêm checks khi có code/config thực sự đổi. Chủ dự án duyệt commit/merge/push riêng. Release phải dùng reviewed committed fullSHA, không lấy HEAD cũ gắn dirty worktree.

Laptop chỉ~1.5GiB free: không tạo thêm image/modelarchive/dataset/venv, không prune/cleanup. Build candidate trên máy/AWS đủ dung lượng sau approval; image QA cũ không tự retag thành release.

## 4. AWS — host, source và private configuration, chưa thực hiện

Chốt instance/architecture amd64, RAM/disk, domain và phương thức truy cập. SG22 chỉ IP quản trị;80/443 giới hạn người demo bằng VPN/allowlist hoặc quy tắc edge đã duyệt. Không public5432/6379/3000/8000. TLS phải được APK/browser trust; không dùng curl -k hoặc bật cleartext. Không tự tạo/resize tài nguyên trả phí.

Sau approval SSH/deploy, kiểm read-only trên host:

```bash
uname -m
free -h
df -h / /var/lib/docker
docker version
docker compose version
```

Build workflow hiện yêu cầu>=12GiB free; cộng headroom DB/backup/models/rollback, kiểm trên AWS chứ không ép laptop đạt. Nếu không đủ thì báo phương án, không tự dọn.

Sau commit/push được duyệt, lấy source đúng SHA:

```bash
git clone --branch main --single-branch https://github.com/vovanvi0906/do-an-fix-go-tho-tot.git /opt/fixgo/source
git -C /opt/fixgo/source checkout --detach REVIEWED_FULL_SHA
git -C /opt/fixgo/source rev-parse HEAD
```

Đích clone phải chưa tồn tại. Tạo `/opt/fixgo/deploy/private` mode0700 và copy ba `deploy/demo/*.env.example` tương ứng ra ngoài Git, env mode0600. Không dùng nhầm templates commercial. Điền private values, domain và RELEASE_ID; không source `.env` như shell. Không copy nguyên local.env: đổi DB/Redis/AI host sang service DNS, port/password đồng nhất, Firebase secret mount đúng project, API token Backend=AI, exact CORS_ORIGINS gồm Admin Vercel. Giữ Firebase project đang hoạt động; no provider keys.

**Quan trọng:** templates/validator/Compose demo đã có scope§2, nhưng placeholders/private values và dữ liệu consent phải do owner điền/xác nhận thật trước deploy. Không tự tạo/chỉnh signing/Firebase/FCM keys. FIXGO_DEPLOYMENT_SCOPE=thesis-demo phải nằm trong cảba file. DEMO_ALLOWED_CIDRS phải là actual peer IP hoặc VPN đã duyệt, không lấy client-suppliedheader làm access rule.

## 5. Chuyển model và database, chưa thực hiện

- Chuyển **production subset13files/663037149bytes** từ model/cache sẵn có theo04 và stage-artifacts.py; không copy cảai-service/venv/cache nghiên cứu. Model YuNet SHA8f2383e4…, SFace0ba9fbfa…, MN3c4c99af0… đã kiểm lại khớp đầy đủ trong evidence. Giữ license notices/hash manifest; không tải lại. Stage chỉ lên external disk đã duyệt đủ chỗ, hoặc transfer có checksum từng file; không tạo bundle mới trên laptop.
- Review plan `python3 scripts/production/stage-artifacts.py --help`; sau approval dùng `--output /PATH/TO/APPROVED_EXTERNAL_DISK/fixgo-models-REVIEWED_SHA`, rồi `sha256sum -c checksums.sha256` ở bundle và sau transfer. Không SCP/SSH trong task chuẩn bị này.
- Chọn **DB test hợp lệ**: fresh baseline + approved test fixture hoặc snapshot local được owner duyệt export/import và consent. Không dump/restore DB thật khi chưa cho phép, không tự import personal/biometric data. Không sửa status/balance để dựng demoPASS.
- Giữ BANK_ACCOUNT_ENCRYPTION_KEY, Face template key IDs/keyring tương thích nếu restore dữ liệu mã hóa; không rotate làm mất khả năng đọc. Không đưa keys/dump vào Git hoặc chat.
- Theo05: checksum + pg_restore-list + restore rehearsal; target rỗng cho restore.sh. Fresh DB dùng migrate-reviewed; restored legacy dùng reviewed adoption trước migrate. Không chạy cả hai chiến lược bừa, không reset/db push/seed/drop/down -v. Giữ20migration gốc.


### Private layout và payload cần chuyển — chưa thực hiện transfer

| Payload | Đích / điều kiện |
|---|---|
| Source | `/opt/fixgo/source` clean reviewed fullSHA từ main sau approval/publish; gồm Dockerfiles, prod+demoCompose, deploy/demo và scripts/baseline; không .env/node_modules/venv/nativeoutputs |
| Model artifacts | `/opt/fixgo/deploy/models/weights` và `cache`; exact13paths/hash trong04/model-artifacts.json,663037149bytes; kèm checksums.sha256 và notices có sẵn. Không chuyển Observer/dataset hoặc cả30file bundle nghiên cứu |
| Database | approvedtestdump + checksum ngoàiGit trong `/opt/fixgo/import`; nếu freshDB thì approvedtestfixture và baseline thaydump. Cảexport/import/restore/adoption đều cần permission riêng; không ghi DB thật trong task chuẩn bị |
| Compose/private env | `/opt/fixgo/deploy/private/{compose,backend,ai}.env`,mode0600 dưới directory0700; dùng demo templates, điền domain/IPallowlist/RELEASE_ID/full DB/Redis/internal URLs/JWT/OTP/shared AI token/Facebankkeyrings/consent/providerconfighiệncó |
| Secret files | postgres-password,redis-password và existingFirebase service-account đúng project qua kênhprivate, khôngGit/chat; uidcontainer đọc được theo05/production templates. Không tạo/rotate credentials như bước ngầm |
| Release record | reviewed sourceSHA,image IDs/digests, model manifest revision, config revision, DBsnapshot/checksum, consent scope và stop/rollback plan; không ghi secret values |

File DBtest không được tự biến thành live financial data; giữ SystemSetting/commission snapshot, catalog/targets/service relations và worker-wallet minimum policy. Nếu restore dữ liệu mã hóa thì compatible bank/template keyring bắt buộc. Không cộng giả tiền vào ví để đủ demo; dùng opening/admin-reconciliation flow được duyệt hoặc fixtures có ledger hợp lệ.

## 6. Khởi chạy sau approval riêng cho cloud/build/data

WD `/opt/fixgo/source`. Scope/demo gate đã được xử lý bằng chính sách được duyệt. Lệnh dưới chỉ chạy sau owner approval commit/merge/push và AWS/build/data, privateinputs hợp lệ; **chưa chạy trên AWS**:

```bash
export FIXGO_COMPOSE_ENV=/opt/fixgo/deploy/private/compose.env
export FIXGO_BACKUP_DIR=/opt/fixgo/backups
scripts/production/preflight.sh
scripts/production/release.sh build
scripts/production/release.sh dependencies
# Fresh DB ONLY (restored legacy: follow05/adopt first, with separate permission):
scripts/production/release.sh migrate-reviewed
scripts/production/release.sh start
scripts/production/release.sh status
FIXGO_SMOKE_ORIGIN=https://YOUR_APPROVED_API_HOST scripts/production/smoke.sh
```

Giữ no-public-internalports, deny private routes, read-only models, persistent volumes và fail-closed. AI ready phải thực sự có pad_experimental_ready=true và padEvaluated=false; /health200 riêng không đủ. Private configs/logs giữ ngoài Git; không log biometric/secret/token.

## 7. Admin Vercel, APK và nghiệm thu thực tế

Theo08: rootclient, Vite, Node22, installnpmci/buildnpmrunbuild/outputdist, VITE_API_BASE_URL=https://HOST/api và VITE_WS_URL=https://HOST. CORS exact origin. Chưa publish.

Theo09: giữ hai EAS project/package, production-apk profiles, public Firebase env đúng project/app và cert thực ký. Owner xác nhận/reuse Worker signing có sẵn trước build; không để auto-generate credential. EAS Build/Submit/Update chưa được phép; không chạy local Gradle build để thay thế khi thiếu disk. Test unit không chứng minh APK đã được build.

**Sau deploy được duyệt**, chạy với accounts/test data của dự án: đăng nhập/refresh/roles; AI ảnh thật được phép; Face enrollment/daily verification/check-in thật (consent, wrong person/spoof rejection, không bypass); tạo đơn→tìm/nhận thợ→di chuyển→đến nơi→bắt đầu→hoàn tất→khách xác nhận→COMPLETED. So `Payment=PAID`, `paidAt`, số tiền, CommissionRecord, debit commission ledger một lần và wallet balanceBefore/After; retry/reconnect không charge trùng. Tiền khách trả trực tiếp cho thợ **không cộng net/gross vào ví lần nữa**. Commission lấy order snapshot theo SystemSetting; giữ voucher bonus và minimum-wallet policy. Không chuyển tiền thật để thử, không đánh dấu provider sandboxPASS.

Kiểm thêm Socket.IO/local notification foreground/background/reconnect, Admin, upload/OTP/Google theo feature đang dùng, persistence restart, TLS/CORS/deny routes, backup/restore test và load nhỏ trên EC2. Chỉ ghi PASS sau thao tác thực; chủ dự án xác nhận local không thay thế AWS evidence.

Dừng traffic khi auth leak, proof sai, ledger mismatch, OOM hoặc dữ liệu sai; giữ volumes/logs/backup. Lần đầu chưa có previous release: stop project an toàn, sửa reviewed candidate rồi thử lại. Khi có hai releases, dùng12 để kiểm A→B→A/schema/keyring compatibility trước update có rủi ro; không bắt buộc có hai production releases trước demo đầu, không hứa rollback đã PASS.
