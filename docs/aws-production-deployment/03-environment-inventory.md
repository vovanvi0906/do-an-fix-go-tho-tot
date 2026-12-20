# Inventory biến môi trường

Trích xuất tĩnh từ code không phải test/training và production templates. Không đọc hoặc sao chép giá trị .env thật.

Bắt buộc = runtime production hoặc luồng tính năng cần dùng; tùy tính năng = cần xác minh trước khi bật, không đồng nghĩa có thể bỏ qua khi tính năng hoạt động. Các config S3/AI01/research có thể tồn tại trong source nhưng chưa được AppModule sử dụng. Không bật chúng chỉ để điền inventory.

Nguồn: secrets lấy từ chủ dự án/provider console; URL/domain từ cấu hình triển khai; cờ và ngưỡng từ policy đã được phê duyệt. `EXPO_PUBLIC_*` và `VITE_*` được đưa vào bundle công khai, tuyệt đối không chứa server secret.

| Biến | Thành phần | Bắt buộc | Mục đích / nguồn code | Mẫu an toàn | Secret | Thời điểm |
|---|---|---|---|---|---|---|
| `AI_FACE_SERVICE_TOKEN` | AI | Có | `ai-service/face_app.py`, `ai-service/face_router.py` | `CHANGE_ME_SHARED_INTERNAL_TOKEN` | Có | runtime |
| `AI_IMAGE_ALLOWED_HOSTS` | AI | Tùy tính năng | `ai-service/recommendation/scan_images.py` | `res.cloudinary.com` | Không | runtime |
| `APP_ENV` | AI | Tùy tính năng | `ai-service/demo_scope.py`, `ai-service/face_pad.py` | `production` | Không | runtime |
| `BACKEND_API_URL` | AI | Có | `ai-service/recommendation/catalog_manager.py` | `http://backend:3000/api` | Không | runtime |
| `FACE_CORE_ENABLED` | AI | Có | `ai-service/demo_scope.py`, `ai-service/production_readiness.py` | `true` | Không | runtime |
| `FACE_IDENTITY_THRESHOLD` | AI | Tùy tính năng | `ai-service/face_router.py` | `0.60` | Không | runtime |
| `FACE_MODEL_DIR` | AI | Có | `ai-service/face_app.py`, `ai-service/main.py` | `/app/weights` | Không | runtime |
| `FACE_PAD_MODE` | AI | Tùy tính năng | `ai-service/demo_scope.py`, `ai-service/face_pad.py` | `evaluated` | Không | runtime |
| `FACE_PAD_MODEL_PATH` | AI | Có | `ai-service/face_pad.py` | `/opt/models/pad/anti-spoof-mn3.onnx` | Không | runtime |
| `FACE_PAD_THRESHOLD` | AI | Tùy tính năng | `ai-service/face_pad.py` | `0.60` | Không | runtime |
| `FACE_RESEARCH_AI_TOKEN` | AI | Tùy tính năng | `ai-service/face_research_app.py` | `CHANGE_ME_PRIVATE` | Có | runtime |
| `FACE_RESEARCH_CAPTURE_APPROVED` | AI | Tùy tính năng | `ai-service/face_research_app.py` | `Theo policy / default trong source` | Không | runtime |
| `FACE_RESEARCH_ISOLATED` | AI | Tùy tính năng | `ai-service/face_research_app.py` | `Theo policy / default trong source` | Không | runtime |
| `FACE_RESEARCH_MODEL_DIR` | AI | Tùy tính năng | `ai-service/face_research_app.py` | `Theo policy / default trong source` | Không | runtime |
| `FACE_RESEARCH_PAD_MODEL` | AI | Tùy tính năng | `ai-service/face_research_app.py` | `Theo policy / default trong source` | Không | runtime |
| `FACE_RESEARCH_PROTOCOL_REFERENCE` | AI | Tùy tính năng | `ai-service/face_research_app.py` | `Theo policy / default trong source` | Không | runtime |
| `FACE_TEST_LOCAL_ONLY` | AI | Tùy tính năng | `ai-service/face_test_app.py` | `Theo policy / default trong source` | Không | runtime |
| `FACE_TEST_MODEL_DIR` | AI | Tùy tính năng | `ai-service/face_test_app.py` | `Theo policy / default trong source` | Không | runtime |
| `FACE_TEST_PAD_MODEL` | AI | Tùy tính năng | `ai-service/face_test_app.py` | `Theo policy / default trong source` | Không | runtime |
| `FACE_TEST_TOKEN` | AI | Tùy tính năng | `ai-service/face_test_app.py` | `CHANGE_ME_PRIVATE` | Có | runtime |
| `FIXGO_DEPLOYMENT_SCOPE` | AI | Có | `ai-service/demo_scope.py`, `ai-service/production_readiness.py` | `commercial` | Không | runtime |
| `HF_HOME` | AI | Tùy tính năng | `ai-service/Dockerfile.production` | `/opt/models/huggingface` | Không | runtime |
| `HF_HUB_OFFLINE` | AI | Tùy tính năng | `ai-service/Dockerfile.production` | `1` | Không | runtime |
| `MKL_NUM_THREADS` | AI | Tùy tính năng | `ai-service/Dockerfile.production` | `2` | Không | runtime |
| `MPLBACKEND` | AI | Tùy tính năng | `ai-service/Dockerfile.production` | `Theo policy / default trong source` | Không | runtime |
| `MULTISERVICE_OBSERVER_ENABLED` | AI | Tùy tính năng | `ai-service/production_readiness.py`, `ai-service/recommendation/multiservice_observer.py` | `false` | Không | runtime |
| `MULTISERVICE_OBSERVER_MANIFEST` | AI | Tùy tính năng | `ai-service/recommendation/multiservice_observer.py` | `/app/weights/multiservice-observer-v2-gated/release.json` | Không | runtime |
| `NODE_ENV` | AI | Tùy tính năng | `ai-service/demo_scope.py`, `ai-service/face_pad.py`, `ai-service/recommendation/detector/runtime.py`, `ai-service/recommendation/router.py` | `production` | Không | runtime |
| `NUMEXPR_NUM_THREADS` | AI | Tùy tính năng | `ai-service/Dockerfile.production` | `2` | Không | runtime |
| `OBJECT_DETECTOR_ENABLED` | AI | Tùy tính năng | `ai-service/production_readiness.py`, `ai-service/recommendation/detector/runtime.py` | `false` | Không | runtime |
| `OBJECT_DETECTOR_EXPERIMENTAL_PREVIEW` | AI | Tùy tính năng | `ai-service/recommendation/detector/runtime.py` | `Theo policy / default trong source` | Không | runtime |
| `OBJECT_DETECTOR_MANIFEST` | AI | Tùy tính năng | `ai-service/recommendation/detector/runtime.py` | `Theo policy / default trong source` | Không | runtime |
| `OBJECT_DETECTOR_TIMEOUT_SECONDS` | AI | Tùy tính năng | `ai-service/recommendation/detector/runtime.py` | `Theo policy / default trong source` | Không | runtime |
| `OBSERVABLE_CANDIDATE_ENABLED` | AI | Tùy tính năng | `ai-service/recommendation/observable_candidate.py` | `Theo policy / default trong source` | Không | runtime |
| `OBSERVABLE_CANDIDATE_MANIFEST` | AI | Tùy tính năng | `ai-service/recommendation/observable_candidate.py` | `Theo policy / default trong source` | Không | runtime |
| `OMP_NUM_THREADS` | AI | Tùy tính năng | `ai-service/Dockerfile.production` | `2` | Không | runtime |
| `OPENBLAS_NUM_THREADS` | AI | Tùy tính năng | `ai-service/Dockerfile.production` | `2` | Không | runtime |
| `PORT` | AI | Tùy tính năng | `ai-service/main.py` | `3000` | Không | runtime |
| `PYTHONDONTWRITEBYTECODE` | AI | Tùy tính năng | `ai-service/Dockerfile.production` | `Theo policy / default trong source` | Không | runtime |
| `PYTHONUNBUFFERED` | AI | Tùy tính năng | `ai-service/Dockerfile.production` | `Theo policy / default trong source` | Không | runtime |
| `RECOMMENDATION_DEBUG_ENABLED` | AI | Tùy tính năng | `ai-service/recommendation/router.py` | `Theo policy / default trong source` | Không | runtime |
| `RECOMMENDATION_DEBUG_TOKEN` | AI | Tùy tính năng | `ai-service/recommendation/router.py` | `CHANGE_ME_PRIVATE` | Có | runtime |
| `TRANSFORMERS_OFFLINE` | AI | Tùy tính năng | `ai-service/Dockerfile.production` | `1` | Không | runtime |
| `VISUAL_SERVICE_DETECTOR_ENABLED` | AI | Tùy tính năng | `ai-service/recommendation/visual_detector.py` | `Theo policy / default trong source` | Không | runtime |
| `VISUAL_SERVICE_MODEL_MANIFEST` | AI | Tùy tính năng | `ai-service/recommendation/visual_detector.py` | `Theo policy / default trong source` | Không | runtime |
| `YOLO_CONFIG_DIR` | AI | Tùy tính năng | `ai-service/Dockerfile.production` | `Theo policy / default trong source` | Không | runtime |
| `VITE_API_BASE_URL` | Admin | Có | `client/src/config/env.js`, `client/src/services/api/client.js`, `client/src/services/auth/session.js` | `https://api.example.com/api` | Không | build-time |
| `VITE_WS_URL` | Admin | Có | `client/src/features/admin-notifications/AdminNotificationsProvider.jsx`, `client/src/features/workers/hooks/useFaceReviewRealtime.js`, `client/src/services/socket/socketService.js` | `https://api.example.com` | Không | build-time |
| `AI01_PILOT_DIR` | Backend | Tùy tính năng | `server/src/modules/ai01-review/ai01-permissions.service.js`, `server/src/modules/ai01-review/ai01-review.service.js` | `Theo policy / default trong source` | Không | runtime |
| `AI01_REVIEW_ENABLED` | Backend | Tùy tính năng | `server/src/modules/ai01-review/ai01-review.service.js` | `Theo policy / default trong source` | Không | runtime |
| `AI01_REVIEW_POLICY_FILE` | Backend | Tùy tính năng | `server/src/modules/ai01-review/ai01-permissions.service.js`, `server/src/modules/ai01-review/ai01-review.service.js` | `Theo policy / default trong source` | Không | runtime |
| `AI01_REVIEW_PYTHON` | Backend | Tùy tính năng | `server/src/modules/ai01-review/ai01-review.service.js` | `Theo policy / default trong source` | Không | runtime |
| `AI01_REVIEW_STATE_DIR` | Backend | Tùy tính năng | `server/src/modules/ai01-review/ai01-permissions.service.js`, `server/src/modules/ai01-review/ai01-review.service.js` | `Theo policy / default trong source` | Không | runtime |
| `AI_FACE_SERVICE_TOKEN` | Backend | Có | `server/src/infrastructure/external/ai/fastapi-ai.client.js` | `CHANGE_ME_SHARED_INTERNAL_TOKEN` | Có | runtime |
| `AI_IMAGE_ALLOWED_HOSTS` | Backend | Tùy tính năng | `server/src/modules/orders/diagnosis/diagnosis-input-validator.js` | `res.cloudinary.com` | Không | runtime |
| `AI_SERVICE_URL` | Backend | Có | `server/src/infrastructure/external/ai/fastapi-ai.client.js`, `server/src/modules/admin-operations/admin-ai-monitor.helpers.js`, `server/src/modules/admin/admin.service.js`, `server/src/modules/ai01-review/ai01-review.service.js`, `server/src/modules/orders/diagnosis/recommendation-debug.js` | `http://ai-service:8000` | Không | runtime |
| `API_PREFIX` | Backend | Tùy tính năng | `server/src/config/app.config.js` | `Theo policy / default trong source` | Không | runtime |
| `APP_ENV` | Backend | Tùy tính năng | `server/src/modules/workers/face/face-core.config.js` | `production` | Không | runtime |
| `AWS_ACCESS_KEY_ID` | Backend | Tùy tính năng | `server/src/config/storage.config.js` | `CHANGE_ME_PRIVATE` | Có | runtime |
| `AWS_REGION` | Backend | Tùy tính năng | `server/src/config/storage.config.js` | `Theo policy / default trong source` | Không | runtime |
| `AWS_S3_BUCKET` | Backend | Tùy tính năng | `server/src/config/storage.config.js` | `Theo policy / default trong source` | Không | runtime |
| `AWS_SECRET_ACCESS_KEY` | Backend | Tùy tính năng | `server/src/config/storage.config.js` | `CHANGE_ME_PRIVATE` | Có | runtime |
| `BANK_ACCOUNT_ENCRYPTION_KEY` | Backend | Có | `server/src/modules/bank-accounts/bank-account.crypto.js` | `CHANGE_ME_BASE64_32_BYTES` | Có | runtime |
| `BANK_ACCOUNT_MAX_ACTIVE` | Backend | Tùy tính năng | `server/src/modules/bank-accounts/bank-account.policy.js` | `Theo policy / default trong source` | Không | runtime |
| `BANK_EVIDENCE_RETENTION_DAYS` | Backend | Tùy tính năng | `server/src/modules/bank-accounts/bank-account.policy.js` | `Theo policy / default trong source` | Không | runtime |
| `CLOUDINARY_API_KEY` | Backend | Tùy tính năng | `server/src/config/cloudinary.config.js` | `CHANGE_ME` | Có | runtime |
| `CLOUDINARY_API_SECRET` | Backend | Tùy tính năng | `server/src/config/cloudinary.config.js` | `CHANGE_ME` | Có | runtime |
| `CLOUDINARY_CLOUD_NAME` | Backend | Tùy tính năng | `server/src/config/cloudinary.config.js` | `CHANGE_ME` | Không | runtime |
| `DATABASE_URL` | Backend | Có | `server/src/config/database.config.js` | `postgresql://fixgo:CHANGE_ME_HEX_PASSWORD@postgres:5432/fixgo?schema=public&connection_limit=12` | Có | runtime |
| `ESMS_API_KEY` | Backend | Tùy tính năng | `server/src/modules/auth/esms.service.js` | `CHANGE_ME` | Có | runtime |
| `ESMS_API_URL` | Backend | Tùy tính năng | `server/src/modules/auth/esms.service.js` | `Theo policy / default trong source` | Không | runtime |
| `ESMS_BANK_ACCOUNT_TEMPLATE` | Backend | Tùy tính năng | `server/src/modules/auth/esms.service.js` | `Theo policy / default trong source` | Không | runtime |
| `ESMS_BRANDNAME` | Backend | Tùy tính năng | `server/src/modules/auth/esms.service.js` | `CHANGE_ME` | Không | runtime |
| `ESMS_SANDBOX` | Backend | Tùy tính năng | `server/src/modules/auth/esms.service.js` | `1` | Không | runtime |
| `ESMS_SECRET_KEY` | Backend | Tùy tính năng | `server/src/modules/auth/esms.service.js` | `CHANGE_ME` | Có | runtime |
| `ESMS_SMS_TYPE` | Backend | Tùy tính năng | `server/src/modules/auth/esms.service.js` | `2` | Không | runtime |
| `FACE_BIOMETRIC_CAPTURE_APPROVED` | Backend | Tùy tính năng | `server/src/modules/workers/face/face-core.config.js` | `false` | Không | runtime |
| `FACE_CONSENT_VERSION` | Backend | Tùy tính năng | `server/src/modules/workers/face/face-core.config.js` | `CHANGE_ME_APPROVED_VERSION` | Không | runtime |
| `FACE_CORE_ENABLED` | Backend | Có | `server/src/modules/workers/face/face-core.config.js` | `true` | Không | runtime |
| `FACE_IDENTITY_THRESHOLD` | Backend | Tùy tính năng | `server/src/infrastructure/external/ai/fastapi-ai.client.js` | `0.60` | Không | runtime |
| `FACE_NONCE_KEY_BASE64` | Backend | Có | `server/src/modules/workers/face/face-core.config.js` | `CHANGE_ME_BASE64_32_BYTES` | Có | runtime |
| `FACE_PAD_MODE` | Backend | Tùy tính năng | `server/src/modules/workers/face/face-core.config.js` | `evaluated` | Không | runtime |
| `FACE_TEMPLATE_KEYS_JSON` | Backend | Có | `server/src/modules/workers/face/face-core.config.js` | `{"v1":"CHANGE_ME_BASE64_32_BYTES"}` | Có | runtime |
| `FACE_TEMPLATE_KEY_ID` | Backend | Có | `server/src/modules/workers/face/face-core.config.js` | `v1` | Không | runtime |
| `FASTAPI_AI_URL` | Backend | Tùy tính năng | `server/src/config/app.config.js`, `server/src/infrastructure/external/ai/fastapi-ai.client.js`, `server/src/modules/orders/diagnosis/recommendation-debug.js` | `http://ai-service:8000` | Không | runtime |
| `FIREBASE_PROJECT_ID` | Backend | Có | `server/src/config/firebase.config.js` | `CHANGE_ME_VERIFIED_PROJECT` | Không | runtime |
| `FIREBASE_SERVICE_ACCOUNT_KEY` | Backend | Tùy tính năng | `server/src/config/firebase.config.js` | `CHANGE_ME_PRIVATE` | Có | runtime |
| `FIREBASE_SERVICE_ACCOUNT_PATH` | Backend | Tùy tính năng | `server/src/config/firebase.config.js` | `/run/secrets/firebase_service_account` | Không | runtime |
| `GOOGLE_ANDROID_CLIENT_ID` | Backend | Tùy tính năng | `server/src/modules/auth/auth.service.js` | `CHANGE_ME_ANDROID_CLIENT_ID` | Không | runtime |
| `GOOGLE_CLIENT_ID` | Backend | Tùy tính năng | `server/src/modules/auth/auth.service.js` | `CHANGE_ME_WEB_CLIENT_ID` | Không | runtime |
| `GOOGLE_FIREBASE_WEB_CLIENT_ID` | Backend | Tùy tính năng | `server/src/modules/auth/auth.service.js` | `CHANGE_ME_FIREBASE_WEB_CLIENT_ID` | Không | runtime |
| `JWT_ACCESS_EXPIRES_IN` | Backend | Tùy tính năng | `server/src/modules/auth/auth.service.js` | `15m` | Không | runtime |
| `JWT_EXPIRES_IN` | Backend | Tùy tính năng | `server/src/config/jwt.config.js` | `Theo policy / default trong source` | Không | runtime |
| `JWT_REFRESH_EXPIRES_IN` | Backend | Tùy tính năng | `server/src/config/jwt.config.js`, `server/src/modules/auth/auth.service.js` | `30d` | Không | runtime |
| `JWT_REFRESH_SECRET` | Backend | Có | `server/src/config/jwt.config.js` | `CHANGE_ME_DIFFERENT_RANDOM_AT_LEAST_32_BYTES` | Có | runtime |
| `JWT_SECRET` | Backend | Có | `server/src/config/jwt.config.js`, `server/src/modules/admin-notifications/admin-notifications.module.js`, `server/src/modules/admin/admin.gateway.js`, `server/src/modules/ai01-review/ai01-auth-configuration.guard.js`, `server/src/modules/auth/auth.module.js`, `server/src/modules/auth/auth.service.js`, `server/src/modules/auth/otp.service.js`, `server/src/modules/auth/strategies/jwt.strategy.js`, `server/src/modules/orders/orders.gateway.js`, `server/src/modules/workers/face/face-review.gateway.js` | `CHANGE_ME_RANDOM_AT_LEAST_32_BYTES` | Có | runtime |
| `NODE_ENV` | Backend | Tùy tính năng | `server/Dockerfile`, `server/src/config/app.config.js`, `server/src/main.js`, `server/src/modules/admin/admin.gateway.js`, `server/src/modules/orders/diagnosis/recommendation-debug.js`, `server/src/modules/workers/face/face-core.config.js` | `production` | Không | runtime |
| `OBJECT_DETECTOR_ENABLED` | Backend | Tùy tính năng | `server/src/modules/admin-operations/admin-ai-monitor.helpers.js` | `false` | Không | runtime |
| `OTP_HASH_SECRET` | Backend | Tùy tính năng | `server/src/modules/auth/otp.service.js` | `CHANGE_ME_RANDOM_AT_LEAST_32_BYTES` | Có | runtime |
| `PATH` | Backend | Tùy tính năng | `server/src/modules/ai01-review/review-engine.js` | `Theo policy / default trong source` | Không | runtime |
| `PORT` | Backend | Tùy tính năng | `server/Dockerfile`, `server/src/config/app.config.js`, `server/src/main.js` | `3000` | Không | runtime |
| `RECOMMENDATION_DEBUG_ENABLED` | Backend | Tùy tính năng | `server/src/modules/orders/diagnosis/recommendation-debug.js` | `Theo policy / default trong source` | Không | runtime |
| `RECOMMENDATION_DEBUG_TOKEN` | Backend | Tùy tính năng | `server/src/modules/orders/diagnosis/recommendation-debug.js` | `CHANGE_ME_PRIVATE` | Có | runtime |
| `REDIS_HOST` | Backend | Có | `server/src/config/redis.config.js`, `server/src/modules/orders/order-queue.service.js` | `redis` | Không | runtime |
| `REDIS_PASSWORD` | Backend | Có | `server/src/config/redis.config.js`, `server/src/modules/orders/order-queue.service.js` | `CHANGE_ME_HEX_PASSWORD` | Có | runtime |
| `REDIS_PORT` | Backend | Tùy tính năng | `server/src/config/redis.config.js`, `server/src/modules/orders/order-queue.service.js` | `6379` | Không | runtime |
| `REDIS_URL` | Backend | Có | `server/src/config/redis.config.js`, `server/src/infrastructure/redis/redis.service.js` | `redis://:CHANGE_ME_HEX_PASSWORD@redis:6379` | Có | runtime |
| `SMTP_HOST` | Backend | Tùy tính năng | `server/src/modules/auth/email.service.js` | `smtp.gmail.com` | Không | runtime |
| `SMTP_PASS` | Backend | Tùy tính năng | `server/src/modules/auth/email.service.js` | `CHANGE_ME` | Có | runtime |
| `SMTP_PORT` | Backend | Tùy tính năng | `server/src/modules/auth/email.service.js` | `587` | Không | runtime |
| `SMTP_USER` | Backend | Tùy tính năng | `server/src/modules/auth/email.service.js` | `CHANGE_ME` | Không | runtime |
| `STORAGE_DRIVER` | Backend | Tùy tính năng | `server/src/config/storage.config.js` | `Theo policy / default trong source` | Không | runtime |
| `SYMPTOM_CATALOG_ENABLED` | Backend | Tùy tính năng | `server/src/modules/symptoms/symptom-catalog.js` | `false` | Không | runtime |
| `VIETMAP_API_KEY` | Backend | Tùy tính năng | `server/src/modules/maps/maps.service.js` | `CHANGE_ME_PRIVATE` | Có | runtime |
| `EAS_BUILD_PROFILE` | Customer | Tùy tính năng | `customer-app/plugins/withCleartextTraffic.js` | `Theo policy / default trong source` | Không | build-time |
| `EXPO_EAS_PROJECT_ID` | Customer | Tùy tính năng | `customer-app/app.config.js` | `CHANGE_ME_APP_SPECIFIC_UUID` | Không | build-time |
| `EXPO_EAS_SLUG` | Customer | Tùy tính năng | `customer-app/app.config.js` | `Theo policy / default trong source` | Không | build-time |
| `EXPO_PUBLIC_API_URL` | Customer | Có | `customer-app/src/config/connection.js` | `https://api.example.com/api` | Không | build-time |
| `EXPO_PUBLIC_FIREBASE_API_KEY` | Customer | Tùy tính năng | `customer-app/src/services/firebaseConfig.js` | `CHANGE_ME_PUBLIC_FIREBASE_CLIENT_KEY` | Không | build-time |
| `EXPO_PUBLIC_FIREBASE_APP_ID` | Customer | Tùy tính năng | `customer-app/src/services/firebaseConfig.js` | `CHANGE_ME_APP_SPECIFIC_ID` | Không | build-time |
| `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN` | Customer | Tùy tính năng | `customer-app/src/services/firebaseConfig.js` | `CHANGE_ME.firebaseapp.com` | Không | build-time |
| `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Customer | Tùy tính năng | `customer-app/src/services/firebaseConfig.js` | `CHANGE_ME` | Không | build-time |
| `EXPO_PUBLIC_FIREBASE_PROJECT_ID` | Customer | Tùy tính năng | `customer-app/src/services/firebaseConfig.js` | `CHANGE_ME` | Không | build-time |
| `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET` | Customer | Tùy tính năng | `customer-app/src/services/firebaseConfig.js` | `CHANGE_ME.firebasestorage.app` | Không | build-time |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Customer | Tùy tính năng | `customer-app/src/hooks/useGoogleAuth.js` | `Theo policy / default trong source` | Không | build-time |
| `EXPO_PUBLIC_MOTORCYCLE_ROUTING_URL` | Customer | Tùy tính năng | `customer-app/src/services/api/routingService.js` | `Theo policy / default trong source` | Không | build-time |
| `EXPO_PUBLIC_ROUTING_URL` | Customer | Tùy tính năng | `customer-app/src/services/api/routingService.js` | `Theo policy / default trong source` | Không | build-time |
| `EXPO_PUBLIC_SOCKET_URL` | Customer | Có | `customer-app/src/config/connection.js` | `https://api.example.com` | Không | build-time |
| `AI_ENV_FILE` | Deployment | Tùy tính năng | `deploy/demo/compose.env.example`, `deploy/production/compose.env.example` | `/opt/fixgo/deploy/private/ai.env` | Không | runtime |
| `AI_FACE_SERVICE_TOKEN` | Deployment | Có | `deploy/demo/ai.env.example`, `deploy/demo/backend.env.example`, `deploy/production/ai.env.example`, `deploy/production/backend.env.example` | `CHANGE_ME_SHARED_INTERNAL_TOKEN` | Có | runtime |
| `AI_IMAGE_ALLOWED_HOSTS` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `res.cloudinary.com` | Không | runtime |
| `AI_SERVICE_URL` | Deployment | Có | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `http://ai-service:8000` | Không | runtime |
| `API_SITE` | Deployment | Tùy tính năng | `deploy/demo/compose.env.example`, `deploy/production/compose.env.example` | `api.example.com` | Không | runtime |
| `APP_ENV` | Deployment | Tùy tính năng | `deploy/demo/ai.env.example`, `deploy/demo/backend.env.example`, `deploy/production/ai.env.example`, `deploy/production/backend.env.example` | `production` | Không | runtime |
| `BACKEND_API_URL` | Deployment | Có | `deploy/demo/ai.env.example`, `deploy/production/ai.env.example` | `http://backend:3000/api` | Không | runtime |
| `BACKEND_ENV_FILE` | Deployment | Tùy tính năng | `deploy/demo/compose.env.example`, `deploy/production/compose.env.example` | `/opt/fixgo/deploy/private/backend.env` | Không | runtime |
| `BANK_ACCOUNT_ENCRYPTION_KEY` | Deployment | Có | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `CHANGE_ME_BASE64_32_BYTES` | Có | runtime |
| `CADDY_BIND_IP` | Deployment | Tùy tính năng | `deploy/demo/compose.env.example`, `deploy/production/compose.env.example` | `127.0.0.1` | Không | runtime |
| `CLOUDINARY_API_KEY` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `CHANGE_ME` | Có | runtime |
| `CLOUDINARY_API_SECRET` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `CHANGE_ME` | Có | runtime |
| `CLOUDINARY_CLOUD_NAME` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `CHANGE_ME` | Không | runtime |
| `CORS_ORIGINS` | Deployment | Có | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `https://admin.example.com` | Không | runtime |
| `DATABASE_URL` | Deployment | Có | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `postgresql://fixgo:CHANGE_ME_HEX_PASSWORD@postgres:5432/fixgo?schema=public&connection_limit=12` | Có | runtime |
| `DEMO_ALLOWED_CIDRS` | Deployment | Tùy tính năng | `deploy/demo/compose.env.example` | `CHANGE_ME_APPROVED_CLIENT_CIDRS` | Không | runtime |
| `ESMS_API_KEY` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `CHANGE_ME` | Có | runtime |
| `ESMS_BRANDNAME` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `CHANGE_ME` | Không | runtime |
| `ESMS_SANDBOX` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `1` | Không | runtime |
| `ESMS_SECRET_KEY` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `CHANGE_ME` | Có | runtime |
| `ESMS_SMS_TYPE` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `2` | Không | runtime |
| `EXPO_EAS_PROJECT_ID` | Deployment | Tùy tính năng | `deploy/production/mobile.env.example` | `CHANGE_ME_APP_SPECIFIC_UUID` | Không | runtime |
| `EXPO_PUBLIC_API_URL` | Deployment | Có | `deploy/production/mobile.env.example` | `https://api.example.com/api` | Không | runtime |
| `EXPO_PUBLIC_FIREBASE_API_KEY` | Deployment | Tùy tính năng | `deploy/production/mobile.env.example` | `CHANGE_ME_PUBLIC_FIREBASE_CLIENT_KEY` | Không | runtime |
| `EXPO_PUBLIC_FIREBASE_APP_ID` | Deployment | Tùy tính năng | `deploy/production/mobile.env.example` | `CHANGE_ME_APP_SPECIFIC_ID` | Không | runtime |
| `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN` | Deployment | Tùy tính năng | `deploy/production/mobile.env.example` | `CHANGE_ME.firebaseapp.com` | Không | runtime |
| `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Deployment | Tùy tính năng | `deploy/production/mobile.env.example` | `CHANGE_ME` | Không | runtime |
| `EXPO_PUBLIC_FIREBASE_PROJECT_ID` | Deployment | Tùy tính năng | `deploy/production/mobile.env.example` | `CHANGE_ME` | Không | runtime |
| `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET` | Deployment | Tùy tính năng | `deploy/production/mobile.env.example` | `CHANGE_ME.firebasestorage.app` | Không | runtime |
| `EXPO_PUBLIC_SOCKET_URL` | Deployment | Có | `deploy/production/mobile.env.example` | `https://api.example.com` | Không | runtime |
| `FACE_BIOMETRIC_CAPTURE_APPROVED` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `false` | Không | runtime |
| `FACE_CONSENT_VERSION` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `CHANGE_ME_APPROVED_VERSION` | Không | runtime |
| `FACE_CORE_ENABLED` | Deployment | Có | `deploy/demo/ai.env.example`, `deploy/demo/backend.env.example`, `deploy/production/ai.env.example`, `deploy/production/backend.env.example` | `true` | Không | runtime |
| `FACE_IDENTITY_THRESHOLD` | Deployment | Tùy tính năng | `deploy/demo/ai.env.example`, `deploy/demo/backend.env.example` | `0.60` | Không | runtime |
| `FACE_MODEL_DIR` | Deployment | Có | `deploy/demo/ai.env.example`, `deploy/production/ai.env.example` | `/app/weights` | Không | runtime |
| `FACE_NONCE_KEY_BASE64` | Deployment | Có | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `CHANGE_ME_BASE64_32_BYTES` | Có | runtime |
| `FACE_PAD_MODE` | Deployment | Tùy tính năng | `deploy/demo/ai.env.example`, `deploy/demo/backend.env.example`, `deploy/production/ai.env.example`, `deploy/production/backend.env.example` | `evaluated` | Không | runtime |
| `FACE_PAD_MODEL_PATH` | Deployment | Có | `deploy/demo/ai.env.example`, `deploy/production/ai.env.example` | `/opt/models/pad/anti-spoof-mn3.onnx` | Không | runtime |
| `FACE_PAD_THRESHOLD` | Deployment | Tùy tính năng | `deploy/demo/ai.env.example`, `deploy/demo/backend.env.example` | `0.60` | Không | runtime |
| `FACE_TEMPLATE_KEYS_JSON` | Deployment | Có | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `{"v1":"CHANGE_ME_BASE64_32_BYTES"}` | Có | runtime |
| `FACE_TEMPLATE_KEY_ID` | Deployment | Có | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `v1` | Không | runtime |
| `FASTAPI_AI_URL` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `http://ai-service:8000` | Không | runtime |
| `FIREBASE_CREDENTIAL_FILE` | Deployment | Tùy tính năng | `deploy/demo/compose.env.example`, `deploy/production/compose.env.example` | `/opt/fixgo/deploy/private/firebase-service-account.json` | Có | runtime |
| `FIREBASE_PROJECT_ID` | Deployment | Có | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `CHANGE_ME_VERIFIED_PROJECT` | Không | runtime |
| `FIREBASE_SERVICE_ACCOUNT_PATH` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `/run/secrets/firebase_service_account` | Không | runtime |
| `FIXGO_BACKUP_DIR` | Deployment | Tùy tính năng | `scripts/production/backup.sh` | `Theo policy / default trong source` | Không | runtime |
| `FIXGO_COMPOSE_ENV` | Deployment | Tùy tính năng | `scripts/production/common.sh` | `Theo policy / default trong source` | Không | runtime |
| `FIXGO_DEPLOYMENT_SCOPE` | Deployment | Có | `deploy/demo/ai.env.example`, `deploy/demo/backend.env.example`, `deploy/demo/compose.env.example`, `deploy/production/ai.env.example`, `deploy/production/backend.env.example`, `deploy/production/compose.env.example` | `commercial` | Không | runtime |
| `FIXGO_PROJECT` | Deployment | Tùy tính năng | `scripts/production/common.sh` | `Theo policy / default trong source` | Không | runtime |
| `FIXGO_RETENTION_DAYS` | Deployment | Tùy tính năng | `scripts/production/backup.sh` | `Theo policy / default trong source` | Không | runtime |
| `FIXGO_SMOKE_ORIGIN` | Deployment | Tùy tính năng | `scripts/production/smoke.sh` | `Theo policy / default trong source` | Không | runtime |
| `GOOGLE_ANDROID_CLIENT_ID` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `CHANGE_ME_ANDROID_CLIENT_ID` | Không | runtime |
| `GOOGLE_CLIENT_ID` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `CHANGE_ME_WEB_CLIENT_ID` | Không | runtime |
| `GOOGLE_FIREBASE_WEB_CLIENT_ID` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `CHANGE_ME_FIREBASE_WEB_CLIENT_ID` | Không | runtime |
| `HF_HOME` | Deployment | Tùy tính năng | `deploy/demo/ai.env.example`, `deploy/production/ai.env.example` | `/opt/models/huggingface` | Không | runtime |
| `HF_HUB_OFFLINE` | Deployment | Tùy tính năng | `deploy/demo/ai.env.example`, `deploy/production/ai.env.example` | `1` | Không | runtime |
| `HTTPS_PORT` | Deployment | Tùy tính năng | `deploy/demo/compose.env.example`, `deploy/production/compose.env.example` | `443` | Không | runtime |
| `HTTP_PORT` | Deployment | Tùy tính năng | `deploy/demo/compose.env.example`, `deploy/production/compose.env.example` | `80` | Không | runtime |
| `JWT_ACCESS_EXPIRES_IN` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `15m` | Không | runtime |
| `JWT_REFRESH_EXPIRES_IN` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `30d` | Không | runtime |
| `JWT_REFRESH_SECRET` | Deployment | Có | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `CHANGE_ME_DIFFERENT_RANDOM_AT_LEAST_32_BYTES` | Có | runtime |
| `JWT_SECRET` | Deployment | Có | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `CHANGE_ME_RANDOM_AT_LEAST_32_BYTES` | Có | runtime |
| `MKL_NUM_THREADS` | Deployment | Tùy tính năng | `deploy/demo/ai.env.example`, `deploy/production/ai.env.example` | `2` | Không | runtime |
| `MODEL_CACHE_DIR` | Deployment | Tùy tính năng | `deploy/demo/compose.env.example`, `deploy/production/compose.env.example` | `/opt/fixgo/deploy/models/cache` | Không | runtime |
| `MODEL_WEIGHTS_DIR` | Deployment | Tùy tính năng | `deploy/demo/compose.env.example`, `deploy/production/compose.env.example` | `/opt/fixgo/deploy/models/weights` | Không | runtime |
| `MULTISERVICE_OBSERVER_ENABLED` | Deployment | Tùy tính năng | `deploy/demo/ai.env.example`, `deploy/production/ai.env.example` | `false` | Không | runtime |
| `MULTISERVICE_OBSERVER_MANIFEST` | Deployment | Tùy tính năng | `deploy/demo/ai.env.example`, `deploy/production/ai.env.example` | `/app/weights/multiservice-observer-v2-gated/release.json` | Không | runtime |
| `NODE_ENV` | Deployment | Tùy tính năng | `deploy/demo/ai.env.example`, `deploy/demo/backend.env.example`, `deploy/production/ai.env.example`, `deploy/production/backend.env.example` | `production` | Không | runtime |
| `NUMEXPR_NUM_THREADS` | Deployment | Tùy tính năng | `deploy/demo/ai.env.example`, `deploy/production/ai.env.example` | `2` | Không | runtime |
| `OBJECT_DETECTOR_ENABLED` | Deployment | Tùy tính năng | `deploy/demo/ai.env.example`, `deploy/production/ai.env.example` | `false` | Không | runtime |
| `OMP_NUM_THREADS` | Deployment | Tùy tính năng | `deploy/demo/ai.env.example`, `deploy/production/ai.env.example` | `2` | Không | runtime |
| `OPENBLAS_NUM_THREADS` | Deployment | Tùy tính năng | `deploy/demo/ai.env.example`, `deploy/production/ai.env.example` | `2` | Không | runtime |
| `OTP_HASH_SECRET` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `CHANGE_ME_RANDOM_AT_LEAST_32_BYTES` | Có | runtime |
| `PORT` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `3000` | Không | runtime |
| `POSTGRES_PASSWORD_FILE` | Deployment | Tùy tính năng | `deploy/demo/compose.env.example`, `deploy/production/compose.env.example` | `/opt/fixgo/deploy/private/postgres-password` | Có | runtime |
| `REDIS_HOST` | Deployment | Có | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `redis` | Không | runtime |
| `REDIS_PASSWORD` | Deployment | Có | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `CHANGE_ME_HEX_PASSWORD` | Có | runtime |
| `REDIS_PASSWORD_FILE` | Deployment | Tùy tính năng | `deploy/demo/compose.env.example`, `deploy/production/compose.env.example` | `/opt/fixgo/deploy/private/redis-password` | Có | runtime |
| `REDIS_PORT` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `6379` | Không | runtime |
| `REDIS_URL` | Deployment | Có | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `redis://:CHANGE_ME_HEX_PASSWORD@redis:6379` | Có | runtime |
| `RELEASE_ID` | Deployment | Tùy tính năng | `deploy/demo/compose.env.example`, `deploy/production/compose.env.example` | `REPLACE_ME_FULL_GIT_SHA` | Không | runtime |
| `SMTP_HOST` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `smtp.gmail.com` | Không | runtime |
| `SMTP_PASS` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `CHANGE_ME` | Có | runtime |
| `SMTP_PORT` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `587` | Không | runtime |
| `SMTP_USER` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `CHANGE_ME` | Không | runtime |
| `SYMPTOM_CATALOG_ENABLED` | Deployment | Tùy tính năng | `deploy/demo/backend.env.example`, `deploy/production/backend.env.example` | `false` | Không | runtime |
| `TRANSFORMERS_OFFLINE` | Deployment | Tùy tính năng | `deploy/demo/ai.env.example`, `deploy/production/ai.env.example` | `1` | Không | runtime |
| `VITE_API_BASE_URL` | Deployment | Có | `deploy/production/admin.env.example` | `https://api.example.com/api` | Không | runtime |
| `VITE_WS_URL` | Deployment | Có | `deploy/production/admin.env.example` | `https://api.example.com` | Không | runtime |
| `EAS_BUILD_PROFILE` | Worker | Tùy tính năng | `worker-app/plugins/withCleartextTraffic.js` | `Theo policy / default trong source` | Không | build-time |
| `EXPO_EAS_PROJECT_ID` | Worker | Tùy tính năng | `worker-app/app.config.js` | `CHANGE_ME_APP_SPECIFIC_UUID` | Không | build-time |
| `EXPO_EAS_SLUG` | Worker | Tùy tính năng | `worker-app/app.config.js` | `Theo policy / default trong source` | Không | build-time |
| `EXPO_PUBLIC_API_URL` | Worker | Có | `worker-app/src/config/connection.js` | `https://api.example.com/api` | Không | build-time |
| `EXPO_PUBLIC_FIREBASE_API_KEY` | Worker | Tùy tính năng | `worker-app/src/services/firebaseConfig.js` | `CHANGE_ME_PUBLIC_FIREBASE_CLIENT_KEY` | Không | build-time |
| `EXPO_PUBLIC_FIREBASE_APP_ID` | Worker | Tùy tính năng | `worker-app/src/services/firebaseConfig.js` | `CHANGE_ME_APP_SPECIFIC_ID` | Không | build-time |
| `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN` | Worker | Tùy tính năng | `worker-app/src/services/firebaseConfig.js` | `CHANGE_ME.firebaseapp.com` | Không | build-time |
| `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Worker | Tùy tính năng | `worker-app/src/services/firebaseConfig.js` | `CHANGE_ME` | Không | build-time |
| `EXPO_PUBLIC_FIREBASE_PROJECT_ID` | Worker | Tùy tính năng | `worker-app/src/services/firebaseConfig.js` | `CHANGE_ME` | Không | build-time |
| `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET` | Worker | Tùy tính năng | `worker-app/src/services/firebaseConfig.js` | `CHANGE_ME.firebasestorage.app` | Không | build-time |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Worker | Tùy tính năng | `worker-app/src/hooks/useGoogleAuth.js` | `Theo policy / default trong source` | Không | build-time |
| `EXPO_PUBLIC_MOTORCYCLE_ROUTING_URL` | Worker | Tùy tính năng | `worker-app/src/services/api/routingService.js` | `Theo policy / default trong source` | Không | build-time |
| `EXPO_PUBLIC_ROUTING_URL` | Worker | Tùy tính năng | `worker-app/src/services/api/routingService.js` | `Theo policy / default trong source` | Không | build-time |
| `EXPO_PUBLIC_SOCKET_URL` | Worker | Có | `worker-app/src/config/connection.js` | `https://api.example.com` | Không | build-time |
| `FACE_RESEARCH_APP` | Worker | Tùy tính năng | `worker-app/app.config.js` | `Theo policy / default trong source` | Không | build-time |

## Đối chiếu demo với local — 20/12/2026

- Local server/.env: NODE_ENV=development, FACE_PAD_MODE=experimental, FACE_PAD_THRESHOLD=0.60, FACE_CORE_ENABLED=true, FACE_BIOMETRIC_CAPTURE_APPROVED=true. AI .env cũng experimental/0.60. Đây là cấu hình file quan sát, không chứng minh process đang chạy dùng đúng mọi giá trị. Demo đã được owner duyệt: dùng FIXGO_DEPLOYMENT_SCOPE=thesis-demo, production NODE_ENV/APP_ENV, exact experimental/0.60 và deploy/demo templates. Commercial vẫn evaluated-only. Không chuyển NODE_ENV sang development hoặc sửa threshold.
- Local Backend và cả hai app .env khai báo Firebase project `fixgo-mobile-app`; fallback source `fixgo-a0c01` không chứng minh runtime local đang dùng project đó. Service-account runtime/Console cần kiểm riêng, giữ project đang hoạt động; không tạo/migrate Firebase.
- DEMO_ALLOWED_CIDRS bắt buộc chỉ cho demo, là peer IP/VPN CIDRs đã duyệt (IPv4 /24+, IPv6 /64+, ưu tiên /32 hoặc /128). common.sh chọn riêng demo override/project và bỏ shell overrides của scope/allowlist. Giá trị mẫu trong bảng ưu tiên commercial; không trộn hai bộ templates.
- EAS Customer/Worker đã link hai UUID độc lập; xem09. Không chạy lại init hoặc tạo project.
- Khóa mã hóa bank/template phải bảo toàn khi restore dữ liệu cũ; đổi khóa mà không có kế hoạch rotation sẽ mất khả năng đọc dữ liệu.
- REDIS_URL và REDIS_HOST/PORT/PASSWORD cùng cần thiết: RedisService và BullMQ dùng hai cách cấu hình khác nhau.
- SYMPTOM_CATALOG_ENABLED local unset nên source mặc định false; production template false để giữ hành vi đó. Observer research không phục vụ traffic, giữ disabled; object detector local unset nên false.
- Thanh toán trực tiếp/commission/wallet hiện có được giữ nguyên; không thêm provider credentials hoặc sandbox gate.
