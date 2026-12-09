# Conference feedback mapping

“Hiện trạng cũ” lấy từ feedback người dùng cung cấp; audit không có raw paper dataset/report để xác thực số liệu cũ. “Hiện trạng mới” dựa source hiện tại, cấu hình đã che secret và tests mới, không mặc định tài liệu cũ là hiện trạng.

| Feedback | Hiện trạng cũ | Hiện trạng mới | Đã giải quyết chưa | Evidence | Giải pháp |
|---|---|---|---|---|---|
| 1. FNMR 26,84% | Người dùng cho biết reviewer nêu 26,84% | YuNet/SFace cosine .60; có evaluator/split/CI code; không raw pairs/report nguồn hoặc kết quả mới kiểm chứng | **Chưa chứng minh**; không được ghi đã cải thiện | E02, E17, E18; 05-evaluation | Khôi phục provenance phép đo cũ, thu calibration/held-out, đo FNMR/FMR/FTA đúng định nghĩa |
| 2. PAD chưa đánh giá thực nghiệm | Không PAD evaluation | MN3 thật load/infer; registry/allowlist rỗng; local experimental .60 | **Chưa** | E04, E13, E14 | Bona fide + print/screen/video replay cùng pipeline/crop; APCER/BPCER + CI |
| 3. Thiếu bằng chứng chống giả mạo | Chưa đủ evidence | Có fail-closed, model hash, experimental decisions; synthetic/mocks không chứng minh spoof resistance | **Chưa** | E04, E09, E13 | Protocol attacks độc lập, thiết bị/instrument đa dạng, injection/capture threat test |
| 4. Chưa chứng minh sẵn sàng thực tế | Chưa production evidence | Order Proof/BEFORE/start/recovery có; capture HTTP suite fail setup; chưa DB/device/positive E2E; existing local AI chưa reachable | **Một phần engineering, chưa readiness** | E03, E06, E10, E11, E14, E15 | Sửa regression, DB concurrency/rollback, device E2E, operations/release criteria |
| 5. Chưa kiểm chứng dữ liệu bài toán | Thiếu in-domain validation | Không tìm thấy cohort FixGo có manifest/trials thật đủ kiểm chứng | **Chưa** | E17–E19 | Dataset có consent, subjects/devices/sessions, splits độc lập, acquisition breakdown |
| 6. Làm rõ quản lý khóa | AES-GCM được ghi nhận nhưng custody chưa rõ | Env keyring, keyId, nonce key riêng, size check; chưa KMS/rotation/retirement drill | **Một phần** | E03, E08, E14 | Threat model/key custody/runbook, secret manager, rotation thiết kế phù hợp immutable template, backup recovery |
| 7. Bảo vệ dữ liệu cá nhân nhạy cảm | Reviewer yêu cầu rõ | Versioned consent/withdraw, ciphertext deletion/revoke, metadata-only response/log có; checkbox tick sẵn, retention/backup/legacy media purge chưa thấy | **Một phần** | E03, E05, E08, E10 | Notice/affirmative consent, retention/purge/backup policy, access audit, độc lập enrollment assurance |

Các điểm tích cực được bảo toàn ở source: AES-GCM/AAD; hash-pin YuNet/SFace/MN3; session/epoch/order/template proof binding; one-use consumption cùng transaction start; inference failure không auto-authorize. Unit/mocks và negative real-model transport tăng bằng chứng kỹ thuật cho các điểm này. Tuy vậy, **fail-closed có ngoại lệ experimental opt-in** và consumption existing proof chưa lọc policy approval mới; cần mô tả đúng giới hạn, không khẳng định “mọi PAD chưa đánh giá đều không thể cấp proof”. E03, E04, E06.

Thay đổi so với báo cáo FaceID 15/11 trong `doc/bao-cao-face-id-hien-tai.md`: manual review đã bị bỏ; Daily không còn bắt buộc online/accept; BEFORE capture/upload hiện có; local experimental có đường cấp template/proof. Những thay đổi này cải thiện hoặc thay đổi nghiệp vụ, **không tự giải quyết feedback FMR/FNMR/PAD**, và bỏ review tạo yêu cầu làm rõ assurance danh tính ban đầu.

Để trả lời hội nghị nên đính kèm artifact version/hash, protocol approval, dataset provenance/split, raw deidentified outcomes/scores, evaluation report + CI, attack breakdown, device E2E, key/retention runbook. Không thay paper metric bằng số lượng unit tests hoặc model card upstream.
