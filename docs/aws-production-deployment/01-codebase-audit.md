# Audit codebase

## Repository và công cụ

Baseline clean, main=origin/main=HEAD sau fetch. Lockfiles npm v3 cho cả bốn JS apps. Host Node 20.20.2/npm 10.8.2 thấp hơn engines của một số runtime dependencies; image backend Node 22 giải quyết yêu cầu >=22. Đây là audit baseline Phase1; Phase2 đã cập nhật dependency tương thích và kiểm thử lại trên isolated Node22, không audit fix --force. Kết quả hiện hành ở16/11; phần baseline dưới đây được giữ để đối chiếu.

## Backend

| Hạng mục | Đối chiếu source / kết luận |
|---|---|
| Build | server/.babelrc: preset-env node current, legacy decorators, loose class properties. npm run build = babel src -d dist; production = node dist/main.js |
| Runtime | NestJS 11, @prisma/client/Prisma 6.19.3, bcrypt 6; dotenv/config import ở main; Babel không bật transform-runtime nên helpers hiện tại được inline |
| DB | schema datasource postgres, extensions btree_gist/postgis; PrismaService connect/disconnect lifecycle; migration replay fail, xem 05 |
| REST | port 3000, global prefix cố định /api; API_PREFIX trong config chưa điều khiển main; /api/health liveness, thêm /api/health/ready |
| Socket | Socket.IO default /socket.io; namespaces root admin, /orders, /face-reviews, /admin-notifications; /orders và face/admin notifications xác minh JWT; root admin production được bổ sung active ADMIN guard |
| Queues | BullMQ order-matching-expansion, Redis HOST/PORT/PASSWORD riêng; RedisService dùng REDIS_URL; deadline reconciliation interval 30s; giữ noeviction cho Redis |
| Jobs | Matching expansion worker, notifications/outbox dispatchers bằng interval, DB trigger cho admin inbox; không thấy @nestjs/schedule dependency |
| Integrations | Firebase Admin ID token; Google OAuth audiences; Cloudinary uploads/evidence; SMTP; ESMS OTP; VietMap source config; S3 config tồn tại nhưng không giả định đã hoạt động |
| Payment | infrastructure/external/payment/payment.client.js còn URL example và signature stub; PaymentsModule không được AppModule import. Không khẳng định có PSP/webhook production thật; order/payment/wallet nội bộ cần regression QA riêng |
| Runtime artifacts | Prisma schema/migrations, config/ai01-review.example.json, /logs. Admin AI monitor đọc ba JSON từ docs/ai-object-detection-implementation/v2-final-evaluation ngoài server context; image hiện trả metadata unavailable nếu không cung cấp. AI01 review bridge có scripts Python ngoài src nhưng module chưa được AppModule import; không tự bật |
| Security | JWT fallback ở nhiều module: production validator chặn thiếu/weak secret; Swagger tắt production, trust proxy=1 chỉ dùng khi backend private sau Caddy. OTP có cooldown/max attempts; chưa có global ingress limiter |

Các URL localhost/LAN còn tồn tại dưới dạng development fallback. Templates production chỉ định cả AI_SERVICE_URL/FASTAPI_AI_URL và cả hai kiểu Redis connection để không vô tình dùng localhost trong container. Không sửa file .env local.

## AI

- main.py lifespan load YOLO category classifier, YuNet/SFace (hash pinned), configured_pad, CLIP cache offline và optional object detector. FastAPI /health luôn online ngay cả model thiếu, nên bổ sung /ready riêng.
- clip_classifier.py chỉ local_files_only; target catalog lấy BACKEND_API_URL/service-targets, có static fallback. Production readiness đòi catalog thực từ backend.
- recommendation router nhận image upload/URL; backend chặn host theo AI_IMAGE_ALLOWED_HOSTS trước khi chuyển; AI không public. Legacy before/after image decoder còn hỗ trợ URL/local path: network isolation không thay thế input policy; cần giữ API private.
- Face Core dùng OpenCV YuNet/SFace, không dùng package face_recognition/dlib. Inline captures và internal token, PAD gate; không chuyển ảnh/template cá nhân.
- pad_mn3.py pin SHA256 và dùng OpenVINO CPU, timeout/busy gates. OpenVINO local 2026.4.1 đã import/infer. Registry PAD empty; experimental mode bị code chặn khi APP_ENV/NODE_ENV production.
- Multiservice observer default enabled trong module và Compose; release v2-gated gồm general/crack experts, taxonomy và evaluation checksums. Không có serving caller ngoài tests. Main pipeline object-only không trả observableSigns/visualAnalysis; không tự thay API contract để đưa observer vào.
- Optional object detector default disabled, không tự bật preview. Observer release v1/v2/v2-tested/v3 tồn tại nhưng không thay default v2-gated.
- Local Python 3.14.4, torch 2.14.1+cu130, torchvision 0.29.1, Transformers 5.20.2, NumPy 2.5.4; production closure pin riêng, CPU wheel availability/resolution còn cần build. Local pip check đạt.

## Admin / mobile

| App | API / socket | AI connectivity | Production configuration |
|---|---|---|---|
| client | VITE_API_BASE_URL có /api; VITE_WS_URL origin | Các API nghiệp vụ qua backend; face test helper /api/test-face cùng origin chỉ dev, route UI đang redirect | Vite build-time; Vercel root client, dist, SPA rewrites |
| customer-app | EXPO_PUBLIC_API_URL và EXPO_PUBLIC_SOCKET_URL; Expo host/emulator fallback nếu thiếu | src/services/api/aiService gọi backend /ai endpoints qua apiClient, không trực tiếp 8000 | Expo 52 / RN 0.76.9; production-apk kế thừa production EAS |
| worker-app | Cùng resolver, /orders namespace realtime | AI/face gọi backend; research/lab source không được mở production | Google Sign-In, Firebase, camera/location, native face assets; EAS project riêng cần xác minh |

Deep links và Android package đọc app.json/app.config.js: customer com.fixgo.app, worker com.fixgo.worker; research app scheme riêng chỉ khi FACE_RESEARCH_APP=true. Google OAuth cần khớp package, signing fingerprint và Firebase project. Không tự đổi deep links/OAuth audiences. Android development có network policy riêng; chưa build APK/kiểm thử thiết bị HTTPS trong phiên này. EAS checker bắt buộc public HTTPS, path /api đúng, socket origin; production-apk được thêm vào guard.

Xem inventory môi trường 03; tồn tại hardcode public Firebase configuration không đồng nghĩa server private key. Không in hoặc thay API key thật trong báo cáo.

Bổ sung audit: AuthService.generateTokens/refreshToken hiện ký và verify cả access/refresh bằng JWT_SECRET; JWT_REFRESH_SECRET được khai báo config nhưng chưa được luồng này dùng. Template/validator yêu cầu secrets độc lập để tránh fallback, không có tuyên bố đã tách signing keys hoặc thay token contract. BankCatalogBootstrap tự insert reference banks khi startup; seedVietnamBanks dùng createMany(skipDuplicates=true), không overwrite IDs/labels/rules. Đã kiểm tra source và unit bank-catalog; không chạy seed nghiệp vụ hay seed lên development/production trong phiên. RedisService startup cũng write/read key thesis:test; readiness mới dùng ping/query-only.
