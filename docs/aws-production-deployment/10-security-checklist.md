# Security checklist

| Check | Trạng thái / bằng chứng |
|---|---|
| Không mở DB/Redis/backend/AI trên host production | PASS config validation; runtime full stack NOT_RUN |
| Docker/UFW/SG | AWS chưa truy cập; cần SG chỉ22 quản trị và80/443; Docker có thể vượt UFW |
| JWT fallback | Production startup validator chặn missing/weak/default secrets; unit tests PASS |
| REST/Socket CORS | Production exact HTTPS origins; WebSocket allowRequest kiểm origin; native no-Origin vẫn yêu cầu JWT từng namespace |
| Root admin socket | Bổ sung production middleware active ADMIN/access token/expiry; unit tests PASS; 12 HTTP/Socket network checks trên image cũng PASS; xem backend-image-results.json |
| Swagger | Tắt trong production; Caddy chặn api/docs* |
| Trust proxy | 1 hop chỉ an toàn khi backend private sau Caddy; không publish3000 |
| Redis | Requirepass private file, noeviction, AOF và internal network; auth/anonymous rejection disposable PASS |
| Firebase | Mount service account riêng; project mismatch cần chốt. Không có AWS credential/real private key mới được tạo |
| Cloudinary/SMTP/ESMS/Google | Templates và inventory; chưa test providers production, không gửi SMS/email thật |
| Bank/Face encryption keys | Không thay thuật toán/keys local; cần bảo toàn keyring khi import/recovery |
| AI Face/PAD | Readiness từ chối empty PAD approval; không dùng experimental ở production |
| Observer | Research files giữ nguyên; production flag false/subset loại Observer theo approval |
| Upload | Caddy20MB, app-level face/scan limits giữ nguyên; AI chỉ internal, không public legacy decoder |
| Rate limiting | OTP đã có cooldown/attempt limit; global login/upload/socket rate limiting chưa đầy đủ. Cần cấu hình/review trước public Internet |
| Payment webhook | Source payment provider còn stub, không được bật mock-success public; Caddy chặn path, PaymentsModule chưa load |
| Logging | Docker rotation10MBx3/service; mobile.log volume chưa rotate và legacy logs có thể chứa email/user metadata; cần retention/redaction trước dữ liệu thật |
| Image contents | Backend allowlist và final filesystem kiểm tra ở11; AI actual image allowlist/no private env/venv/weights/eval/dataset scan PASS trong phase2-ai-image-results.json |
| Release provenance | Full commit SHA và image digests khi release; hiện working tree dirty, chưa commit/push |

Nguồn vận hành: [Docker packet filtering/firewalls](https://docs.docker.com/engine/network/packet-filtering-firewalls/) giải thích tương tác published ports/UFW; [Caddy reverse_proxy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy) mô tả WebSocket proxy và transport timeout. AWS SG/UFW thực tế chưa được agent kiểm tra.

Không có security assessment đầy đủ từ các unit tests trên. Production provider credentials, host hardening, ingress abuse controls, app auth regression và dữ liệu/biometric approval vẫn là điều kiện trước public release.

## Phase2 dependency audit

Actual backend image runtime29(12moderate/14high/3critical) → **0**. Full including development22moderate/0high/0critical. Exact versions,GHSA/advisoryURLs,direct/transitive chains,exposure/fix assessment từng finding trong evidence/phase2-security-remediation.json. Compatible lock updates rồi targeted Cloudinary2/overrides; không auditfixforce, không downgradeJest19 hoặc upgradePrisma7 mùquáng. Runtime artifact được audit lại sau build, không chỉ lockfile.

22 moderate development qua Jest29/Babel7/NestCLI/nodemon/glob/minimatch: không có trong production runtime closure đã scan. Residual risk build/test trên file/glob/config không tin cậy; giới hạn CI inputs/branches/cache/installscripts, review dependency PR, không chạy external repo tựđộng với credentials. Fix triệt để cần nâng toolchain và regression riêng; không xem như zero toànrepo hoặc tựchấpnhận risk. Số findings npm là package nodes, không phải29advisoriesđộc lập; via-only entries có inherited severity.

| Package before runtime | Severity | Direct | Before → after | Result |
|---|---|---|---|---|
| @nestjs/platform-express | high | True | 11.1.28 → 11.2.14 | PASS |
| @nestjs/swagger | high | True | 11.4.6 → 11.4.8 | PASS |
| @prisma/config | high | False | 6.19.3 → 6.19.3 | PASS |
| body-parser | high | False | 2.3.0 → 2.4.0 | PASS |
| bullmq | moderate | True | 6.3.4 → 6.9.0 | PASS |
| cloudinary | high | True | 1.41.3 → 2.12.0 | PASS |
| cross-spawn | critical | False | 7.0.6 → 7.1.2 | PASS |
| deepmerge-ts | high | False | 7.1.5 → 8.0.3 | PASS |
| effect | high | False | 3.21.0 → 3.22.6 | PASS |
| engine.io | high | False | 6.6.9 → 6.6.13 | PASS |
| fast-xml-parser | moderate | False | 5.11.2 → 5.12.1 | PASS |
| gaxios | moderate | False | 6.7.1, 7.1.3 → 6.7.1, 7.1.3, 7.3.1 | PASS |
| gcp-metadata | moderate | False | 8.1.4 → 6.1.1, 8.1.4, 9.0.4 | PASS |
| glob | moderate | False | 10.5.0 → 13.0.6, 14.0.9, 7.2.3 | PASS |
| google-gax | moderate | False | 5.0.8 → 5.0.8, 6.10.0 | PASS |
| js-yaml | high | False | 5.2.1 → 3.15.3, 4.3.3, 5.5.0 | PASS |
| minimatch | moderate | False | 9.0.9 → 10.2.6, 11.0.19, 3.1.5 | PASS |
| multer | high | True | 2.2.0, 2.4.0 → 2.5.0 | PASS |
| multer-storage-cloudinary | high | True | 4.0.0 → 4.0.0 | PASS |
| nodemailer | moderate | True | 10.0.13 → 10.6.8 | PASS |
| prisma | high | True | 6.19.3 → 6.19.3 | PASS |
| proxy-addr | critical | False | 2.0.7 → 2.0.8 | PASS |
| qs | moderate | False | 6.15.3 → 6.17.2 | PASS |
| rimraf | moderate | False | 5.0.10 → 5.0.10 | PASS |
| semver | moderate | False | 7.8.5 → 5.7.3, 6.3.2, 7.8.6 | PASS |
| socket.io-adapter | high | False | 2.5.8 → 2.5.9 | PASS |
| uuid | moderate | False | 9.0.1 → 11.1.1 | PASS |
| websocket-driver | critical | False | 0.7.5 → 0.8.3 | PASS |
| ws | high | False | 8.21.3 → 8.23.4 | PASS |

Backend496unit/123business/12HTTPsocket assertions và real storageadapter4tests PASS; không gọi Cloudinary/provider thật. Raw private env/key/dump không đưa vàoGit; heuristic tracked/untracked scan và manual file classification trong phase2-secret-scan.json/phase2-git-review.json. Chưa fullcontainerOS/image CVE scan hoặc fullrepository dependencyaudit cho mọiapp; kết quả0 chỉ backendnpmruntime.
