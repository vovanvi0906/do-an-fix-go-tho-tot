# Biometric security operations findings

Đã sửa affirmative consent và thêm supervised identity assurance/DB binding. AES256-GCM/IV12bytes/tag16/AAD worker+version+model giữ nguyên; template keyId, nonce key riêng, metadata-only response/log, epoch/revoke và ciphertext-null deletion giữ nguyên. New review chỉ attach authority, không giải mã/xuất embedding/ảnh cho Admin.

## Key lifecycle

Env keyring vẫn là hiện trạng, không có KMS/Vault/HSM hay audited provisioning. Isolated PostgreSQL tests mới kiểm: template lưu keyId cũ vẫn verify khi current key đổi; mất old key fail closed, không cấp proof mới. Đây không chứng minh rotation operations hoàn chỉnh.

Runbook cần trước production: owner/least privilege + secret injection; tạo key32bytes bằng CSPRNG ngoài log; thêm key mới/currentKeyId cho template mới, giữ old key cho template còn dùng; kiểm backup restore/compromise drill; nghỉ key chỉ khi không còn envelope/backup cần nó theo retention policy. Không cập nhật encrypted/keyId trực tiếp vì template immutable. Nếu cần re-encrypt tại chỗ, phải thiết kế controlled migration riêng có audit/rollback; không làm trong task này. Không coi xóa ciphertext active DB là cryptographic erasure mọi backup khi key chung còn tồn tại.

## Retention/deletion

Core withdraw/reject xóa ciphertext, revoke proofs/sessions/reviews và increment epoch. Expiration session/proof hoặc supervision15 phút **không tự purge records/ciphertext**. Chưa có retention scheduler, backup/WAL/replica deletion hoặc legacy Cloudinary media deletion được chứng minh. Cần chốt thời hạn cho pending templates, trusted templates, score/audit/session metadata, encrypted backups và legacy faceProfile trước rollout; không tự thêm job xóa dữ liệu theo thời hạn phỏng đoán.

Worker cache cleanup best effort, chưa có device crash/OS backup purge test. Research/Sandbox giữ authority riêng và protocol riêng; production consent không tự cấp quyền nghiên cứu. Public benchmark media chỉ private cache, file không redistribute, embeddings RAM, docs chỉ pseudonyms/hashes/outcomes/scores. Không lưu secret thật vào evidence.

Còn thiếu: formal privacy notice/data controller/processors/retention, rights request/export/delete workflow cho backups/legacy, admin supervision training/abuse audit, immutable external audit sink, TLS/network/host custody verification. Không tuyên bố tuân thủ pháp luật đầy đủ từ tests.
