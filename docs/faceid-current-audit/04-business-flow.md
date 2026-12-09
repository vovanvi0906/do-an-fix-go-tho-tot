# Business flow

Nguồn: E03, E05–E08, E14; kết quả kiểm thử E09–E12, E15. Mọi bước DB dưới đây là **SOURCE_VERIFIED**, chưa chạy với DB thật trong audit.

**A. Enrollment hiện tại:**

1. Login qua auth thường; worker phải ACTIVE/WORKER và hồ sơ nghề nghiệp APPROVED. Phê duyệt hồ sơ nghề nghiệp khác với review sinh trắc học. `FaceLoginPrompt` nhắc enrollment; không bắt Daily để đi làm.
2. Worker mở màn FaceID, xem status và consent version. `useState(true)` tick consent sẵn; consent chỉ được gửi khi bấm chụp, qua `/workers/me/face/consent`. Backend ghi version/time/audit; không tự xem checkbox là consent đã lưu. Vấn đề UX consent ở E05 cần sửa.
3. Status kiểm approval, consent, keys, captureApproved, model ready, PAD ready, template model. `ready()` chặn create session/capture nếu thiếu gate. Reviewed PAD cần registry+allowlist; local experimental cần backend opt-in, exact MN3 hash, mode và threshold trùng AI.
4. Camera permission trước; backend session `purpose=ENROLLMENT`, requestKey UUID, nonce HMAC, TTL mặc định 120 giây. Có template hiện tại thì từ chối `TEMPLATE_ALREADY_ENROLLED`. **Không cần manual identity review**: các method review/request/reject đều fail `MANUAL_IDENTITY_REVIEW_REMOVED`; migration mới cho reviewId null.
5. Embedded camera native ML Kit / web BlazeFace hướng dẫn vị trí/ánh sáng/stability; chụp ảnh local. Backend `FaceReadyGuard.authorizeCapture()` kiểm ownership/session/readiness trước nhận multipart. Interceptor RAM ≤5 MiB; nonce + ảnh thành inline data URL gửi AI bằng service token.
6. AI YuNet đúng một mặt → quality → SFace feature 128D → PAD. Chỉ trả embedding nội bộ khi PAD PASS có modelVersion. AI không tự cấp authorization. Backend recheck evidence binding/quality/PAD/model/session/epoch/consent/approval sau inference.
7. `sealTemplate()` AES-256-GCM; lưu encrypted envelope, keyId, worker/version/model/epoch/consent, tăng lastVersion; session SUCCEEDED + audit trong transaction. Response chỉ metadata, `enrolled=true`, `verified=false`.
8. Verification về sau so với mẫu đầu, không tự thay template. Re-enrollment: worker DELETE template để withdraw, epoch++, ciphertext DB null, revoke proofs/sessions/reviews, offline; consent lại rồi ENROLLMENT version mới. Mode reset không có camera riêng; preflight trả `RESET_REQUIRES_WITHDRAWAL`. Không có admin reset mới hoạt động qua review API.

**Giới hạn quan trọng:** Enrollment chứng minh một ảnh có feature/PAD được gắn vào tài khoản đăng nhập; source không đối chiếu ảnh đó với CCCD/identity evidence đã được duyệt. Chưa đủ để kết luận người được enroll là chủ danh tính hồ sơ, nhất là khi account bị chiếm hoặc tự enroll người khác. Đây là thiếu assurance riêng với false match của SFace.

**B. Verification và proof:**

Daily API còn (`purpose=DAILY`, mặc định proof 8 giờ), nhưng source mới không gọi `requireDaily()` ở online/accept. Online kiểm trạng thái/hồ sơ, dịch vụ được duyệt/đang nhận và số dư; accept kiểm dịch vụ của đơn, online/approval, busy order và ví. Không dựa `faceVerifiedAt` cũ. Comments Swagger/OrdersService còn yêu cầu 24 giờ là tài liệu lệch source.

ORDER session chỉ khi current assignee và status **ARRIVED**, có consent/template đúng model. Same camera/quality/PAD; backend decrypt template bằng keyId, AI SFace cosine và PAD, backend kiểm method `yunet_sface_cosine`, identity MATCH và score≥threshold, binding chính xác. Proof DB có purpose/order/worker/template/version/model/epoch/session, issuedAt/expiry; default ORDER TTL 300000 ms. `policyVersion` ghi dấu experimental threshold khi dùng experimental PAD.

App refresh status sau POST rồi so proof.id/templateVersion/purpose/order/time; không tin `verified=true` đơn lẻ. Nếu proof hiện tại còn hiệu lực thì dùng lại, không mở camera lần hai. `requireOrderProof()` cho BEFORE chỉ đọc/kiểm, chưa consume. Khi start, `consumeOrder()` dùng conditional updateMany yêu cầu count=1; transition order, BEFORE, quote và update/history trong cùng outer transaction. Nếu thiếu BEFORE hoặc bước sau fail, source transaction có thể rollback consumption; DB rollback thật chưa kiểm lại.

**C. Luồng đơn thực tế:**

```text
LOGIN → ONLINE → ACCEPT/MATCHED → WORKER_EN_ROUTE → ARRIVED
      → ORDER FACE VERIFICATION → valid proof (5 phút)
      → BEFORE upload/server confirmation → IN_PROGRESS (consume proof)
```

Face enrollment có thể làm trước hoặc khi đến bước Face; không phải scan Daily bắt buộc sau LOGIN. Trạng thái canonical dùng `WORKER_EN_ROUTE`, một số alias `WORKER_ARRIVING` được normalize. `ArrivedStepSection` hiện có BeforePhotoCapture; báo cáo cũ nói thiếu BEFORE không còn đúng. E06.

| Sự cố | Cơ chế source hiện tại | Mức bằng chứng / giới hạn |
|---|---|---|
| Mất mạng trước/sau upload | Giữ requestKey/session/photo để retry cùng capture; API retry network một lần; backend captureDigest/idempotency | MOCK_TEST_PASS, chưa mạng thiết bị thật |
| Response mất sau khi server thành công | Duplicate SUCCEEDED chỉ trả kết quả nếu template/proof vẫn đúng, chưa hết hạn/consume/revoke; app có thể refresh status | Source + mock; không lặp tạo proof |
| Background / chuyển tài khoản | AbortController, generation counter bỏ stale results; AppState cancel/refetch, có ngoại lệ native camera suspension | Worker mocks pass; app kill khác background |
| Kill app | Session/capture refs ở RAM mất; proof đã lưu DB được đọc lại từ status; capture chưa commit cần lượt mới | SOURCE_VERIFIED; không hứa resume ảnh sau kill |
| Session hết hạn | App dùng serverNow + backend DB clock kiểm lại TTL; tạo session mới/chụp lại | Clock/unit + flow mock pass |
| Token hết hạn | API refresh 401 một lần; refresh thất bại clear tokens/callback logout; không dùng stale success | API mock pass; chưa real auth/device E2E |
| AI lỗi/timeout | Không proof; catch trả mã lỗi đã lọc, session PROCESSING có thể trở lại PENDING, giới hạn attempts | Backend mock pass |
| Process chết giữa claim và finish | Session có thể giữ PROCESSING đến hết TTL; không thấy lease sweeper tự reclaim | SOURCE_VERIFIED gap; tạo session mới vẫn chịu rate window |
| Proof hết 5 phút khi chụp BEFORE | Start bị từ chối, cần verify lại; không tự nới TTL; BEFORE draft còn ở màn job khi điều hướng phù hợp | Source/mocks, chưa device E2E |

Cache ảnh được cleanup trong lifecycle/best effort qua `deleteCaptureFile`; file ngoài cacheDirectory không được helper này bảo đảm xóa. Không có bằng chứng OS crash/backup purge hoàn chỉnh.
