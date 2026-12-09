# Biometric security

Đánh giá này kiểm implementation và test; **không là chứng nhận tuân thủ pháp luật** hoặc kiểm vận hành secret store/DB. Không xuất khóa, token thật, embedding hay ảnh cá nhân. E03, E08, E10, E13, E14.

| Hạng mục | Evidence hiện tại | Kết luận / phần còn thiếu |
|---|---|---|
| AES-GCM | `template-crypto.js`: aes-256-gcm, key 32 bytes, IV randomBytes(12), tag 16 bytes | SOURCE_VERIFIED + crypto unit pass; đúng primitive authenticated encryption |
| Context binding | AAD JSON `[workerId,templateVersion,modelVersion]` | Chặn đổi worker/version/model hoặc sửa ciphertext/tag trong unit; epoch gắn qua DB lineage, không nằm trong AAD |
| Key storage | Env FACE_TEMPLATE_KEYS_JSON + current key id; nonce HMAC key riêng | Env keyring có; local kiểm active key size/nonce minimum bằng boolean; không thấy integration KMS/Vault/HSM |
| Key rotation | Template.keyId chọn key cũ khi decrypt; currentKeyId cho encrypt mới | Hỗ trợ nhiều key không đồng nghĩa có rotation workflow; chưa thấy re-encrypt job, retirement, compromise drill; trigger immutable cản cập nhật keyId/ciphertext thông thường |
| Nonce/replay | HMAC session id/worker/user; DB nonceHash, timingSafeEqual; captureDigest + requestKey | Challenge authorization có; nonce không chứng minh thời điểm/nguồn camera. Có thể submit ảnh được chuẩn bị trước bằng session mới nếu PAD không phát hiện |
| Embedding storage | Ciphertext envelope ở BiometricTemplate; raw chỉ transient trong AI/backend | Không gửi embedding ra mobile response; score/model metadata vẫn là dữ liệu liên kết người dùng |
| Access control | JWT + RolesGuard, ACTIVE checks, worker-row locks, session/order ownership | Source/mocks pass; account/device compromise và independent identity binding chưa giải quyết đầy đủ |
| Service auth/transport | x-face-service-token, hmac.compare_digest Python; inline-only, no URL/path fetch | Token match local chỉ boolean; HTTP localhost default, chưa chứng minh TLS/mTLS/network isolation ở triển khai |
| Consent | Version/time/audit, captureApproved gate, withdrawal | UI checkbox tick sẵn và mặc định consentVersion experimental-v1; flag true không là hồ sơ approval đầy đủ |
| Retention | Session/proof TTL có, sandbox sweep RAM workspace 30 phút; không thấy Core retention purge job | Expiration là mất hiệu lực, **không tự xóa records**; chưa lịch retention cho template/score/session/audit/backup |
| Deletion | Withdraw epoch++, revokedAt, deletedAt, encrypted=DB null, revoke proof/pending sessions, worker offline | Xóa ciphertext hiện tại có; không bảo đảm backups/WAL/replicas/legacy URLs/OS cache bị xóa; key chung vẫn tồn tại nên không tuyên bố cryptographic erasure mọi bản sao |
| Audit logs | BiometricAudit metadata whitelist; requestLogging chỉ path/method/status/requestId/time; catch không log payload | Unit/mocks kiểm log không chứa media/base64; không thấy append-only/WORM/signing/export/retention enforcement |
| Proof binding | Worker, user/session, template id/version/model/epoch, purpose, order; TTL DB clock, one-use updateMany | Source + mocks; DB FK/triggers chỉ source, chưa verified deployment |
| Transaction safety | workerTx lock worker, orderAccess lock order; claim/finish 2 phases; recheck revoked/expiry/epoch; start consume cùng transaction | Không chỉ find-then-unconditional update; isolation không cấu hình Serializable rõ trong Core; row locks/constraints là cơ chế chính; race/deadlock PostgreSQL cần integration |
| Debug inspector | Development/test/staging opt-in, own worker JWT, metadata select | Không trả encrypted/nonce/key; có identityScore/policy metadata nên vẫn cần bảo vệ quyền/retention |

**Các rủi ro cụ thể:**

- **Enrollment identity assurance:** approval nghề nghiệp/CCCD metadata không tự ràng buộc face đầu với danh tính hồ sơ. Sau khi manual review bị bỏ, source mới chỉ kiểm tài khoản active/approved + consent + quality/PAD. Face match sau đó là match với mẫu đã enroll, không độc lập xác nhận căn cước. E03, E07.
- **Consent tick sẵn:** user vẫn phải bấm capture để lưu consent, nhưng không phải affirmative checkbox ban đầu. Cần quyết định UX và notice nêu mục đích, lưu trữ, bên xử lý, thời hạn, rút lại/xóa và phương án thay thế. Đây là đánh giá implementation, không kết luận pháp lý. E05.
- **Experimental boundary:** local experimental được phép đi qua issuer khi opt-in; production chặn issuance experimental theo env nhưng consume existing proof không re-evaluate policy allowlist. Tách môi trường/DB và định nghĩa downgrade/revocation trước release. E03, E04.
- **Ảnh và dữ liệu cũ:** legacy FaceProfile.facePhotoUrl và FaceVerification còn schema; withdraw Core không có code xóa tài nguyên Cloudinary/legacy face profile. Endpoints capture legacy bị guard chặn, nhưng dữ liệu cũ cần retention inventory riêng. E08, E03.
- **Kho khóa/backup:** có encryption implementation tốt nhưng chưa secret manager, rotation/recovery/retirement và kiểm quyền truy cập thực. Không biết ai có quyền đọc `.env`, DB backup hoặc host; không in các giá trị để audit. E14 chỉ xác nhận cấu hình tối thiểu.

Kết luận phản hồi về khóa/dữ liệu: **giải quyết một phần ở mã hóa, quyền ứng dụng, consent/revoke và data minimization; chưa đóng phần quản lý vận hành, retention, backup deletion, enrollment assurance và notice**. Không cần thay model để xử lý các thiếu sót này.
