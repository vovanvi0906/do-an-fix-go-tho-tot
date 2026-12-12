# Supervised initial enrollment

**Thiết kế trước đây.** Luồng đăng ký mới đã chuyển sang [duyệt từ xa bằng hai ảnh](REMOTE-IDENTITY-REVIEW.md). Các giới hạn 15 phút/giám sát trực tiếp bên dưới mô tả policy cũ; không dùng làm runbook hiện tại.

Theo lựa chọn người dùng: Admin đối chiếu danh tính ban đầu trước khi mẫu được tin cậy, một lần cho mỗi mẫu/version; không duyệt từng đơn, không Daily gate; giữ ARRIVED One-Scan và worker/order-bound one-use proof.

```text
Worker APPROVED + affirmative consent
→ scoped ENROLLMENT capture → quality + PAD PASS → encrypted PENDING_IDENTITY_REVIEW
→ Admin giám sát đúng người/giấy tờ/lượt chụp trong 15 phút
→ attach supervised review một lần → ENROLLED/TRUSTED
→ ONLINE/ACCEPT không yêu cầu Daily → ARRIVED → Order scan → BEFORE → START consume
```

## Implementation

`SupervisedFaceCoreService` kế thừa Core, được bind vào DI token FaceCoreService trong FaceCoreModule. Inference, AES-GCM, nonce, version/epoch, rate limit và transactional consumption vẫn tái dùng base engine. `current()` chỉ trả trusted template có review cùng worker/epoch/kind, reference supervised, chưa revoke; pending candidate không thể tạo verification session, cấp proof hoặc dùng proof cũ. Status phản ánh pending/trusted, không offer camera mới cho candidate tồn tại. Enrollment transport retry vẫn trả đúng candidate/version, chưa verified.

Admin routes hiện có được nối policy mới: GET pending candidate; POST identity-reviews; POST reject. Review phải ACTIVE ADMIN, worker ACTIVE APPROVED, consent còn hợp lệ, exact sessionId/kind/captureDigest/current template-version/epoch, trong15 phút. Metadata chỉ session/template IDs, thời gian, digest, không ảnh/ciphertext/embedding. UI yêu cầu mã hồ sơ giám sát không có số CCCD, ghi chú và checkbox chứng kiến. Digest tự lấy từ candidate, không yêu cầu admin tính hash. Refresh thay candidate reset attestation.

Review tạo record rồi attach `reviewId` null→review một lần trong cùng worker-locked transaction; audit failure rollback cả hai. Migration SQL kiểm lại binding/digest/successful enrollment/admin/worker/consent/time, giữ bất biến ciphertext/model/key/version và không cho rebind/untrust bằng update reviewId. Trigger proof mới từ chối insert không có supervised template, kể cả ai gọi nhầm legacy base engine. User withdraw/rejection dùng revoke+delete/epoch như Core hiện hữu.

`expiresAt` của review là deadline cho **attachment**, không là hạn phải duyệt lại mỗi ngày/tuần; trust tiếp tục cho đến revoke/reset/template-model change. Candidate hết cửa sổ cần thu hồi/xóa và đăng ký lại có Admin sẵn sàng. Đăng ký lại sau withdraw tạo version mới và phải đối chiếu mẫu mới; các lần xác minh đơn thường không cần review mới.

Production/evaluated mode không nhận experimental proof carryover: consumption từ chối và status không hiển thị usable proof đó. Experimental readiness vẫn padEvaluated=false. Không chỉnh registry/allowlist/model/threshold.

## Giới hạn và rollout

Admin phải thực sự kiểm người thật/giấy tờ trong lượt có giám sát. Attestation API/digest ràng buộc record với lượt capture, không tự chứng minh physical presence hoặc eKYC liveness/camera origin; PAD thực nghiệm vẫn thiếu. Không phát tán ảnh giấy tờ/face qua panel này. Cần quy trình admin bên dưới trước pilot.

Migration `server/prisma/migrations/20261206000000_supervised_face_enrollment/migration.sql` chỉ thay/bổ sung functions/triggers, không thêm schema fields hoặc tự approve dữ liệu cũ. Đã apply/kiểm trong container mới; **chưa apply DB dự án**. Mẫu cũ reviewId null chuyển pending; review cũ không có supervised binding không được grandfather. Nếu quá15 phút cần supervised re-enrollment. Review migration drift của repo (feedbacks chưa có migration tương ứng trong runner lịch sử) trước rollout; không dùng db push để né drift/constraints. Không hạ migration/policy xuống unsupervised để rollback trên dữ liệu có proof; fail closed/disable capture có kiểm soát khi rollback.

## Runbook giám sát ngắn

1. Xác nhận admin đúng quyền; worker/giấy tờ qua quy trình được duyệt; giải thích consent và quyền xóa. Không ghi số giấy tờ vào free-text logs.
2. Worker tự chọn consent và chụp trong lúc admin chứng kiến; chỉ tiếp tục khi server báo mẫu chờ. Không xem PAD experimental là chứng minh đã chống spoof.
3. Admin tải lại mẫu chờ, đối chiếu worker/lượt/timestamp/version, ghi case reference và xác nhận đã chứng kiến. Nếu không chứng kiến đúng lượt, không approve.
4. Worker bấm kiểm tra kết quả; chỉ ENROLLED trusted mới dùng ORDER tại ARRIVED. Admin không cấp Order Proof bằng tay.
5. Sai người/lượt/hết cửa sổ: từ chối candidate hoặc worker withdraw, rồi đăng ký lại có giám sát. Không ghi đè mẫu cũ, không sửa DB trực tiếp.
