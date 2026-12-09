# Current architecture

Audit source ngày 06/12/2026, branch `feat/object-detection-pipeline`, HEAD `bb32c0e2788735a64ed616cedffc966a76a1bd98`. Working tree đang dirty với nhiều thay đổi Object Detection và app/backend có trước. [Git snapshot ban đầu](evidence/git-start.txt) giữ danh sách đầy đủ; [291 hashes ban đầu](evidence/source-sha256-start.json) định danh các file Face/PAD liên quan và một số call site. File inventory là danh sách ứng viên đã search, không có nghĩa mọi dòng trong mọi file đã đọc.

Các thay đổi FaceID chưa commit có trước audit gồm `face-core.service.js` thêm `serverTime`, hook chuyển kiểm expiry sang `serverNow`, `proof.js` dùng clock offset; cùng các test/app/API files được liệt kê trong git-start. Audit dùng source trên đĩa, không quy các thay đổi đó cho audit. Không có `AGENTS.md` được tìm thấy ở repo/chuỗi thư mục cha đã kiểm tra.

```mermaid
flowchart LR
  W[Worker App: ML Kit native / BlazeFace web] -->|JWT + consent + sessions + capture| C[Nest Face Core]
  C -->|capabilities / enroll / verify + service token| G[FaceEvidenceGateway / FastApiAiClient]
  G --> A[FastAPI face_router]
  A --> I[YuNet + quality + SFace]
  A --> P[MN3 evaluated hoặc experimental]
  C --> D[(Prisma PostgreSQL: encrypted template/session/proof/audit)]
  W --> O[Workers / Orders workflow / BEFORE]
  O -->|requireOrderProof / consumeOrder| C
  M[Admin FaceReviewPanel] -->|API removed: lỗi contract| C
  R[Research UI] --> RN[Standalone Nest Research + DB cô lập]
  RN --> RP[face_research_app: số đo, không proof]
  S[Admin AI Studio dev] --> V[Vite loopback bridge]
  V --> SP[face_test_app: template RAM, testOnly]
```

Nguồn E02–E08, E16. `main.py` và `face_app.py` đều load loader YuNet/SFace, `configured_pad()` và router chung. Không có yêu cầu dùng YOLO/CLIP cho nhận diện danh tính trong pipeline FaceID này. `face_app` là entrypoint Face-only, không phải model mới.

Face CoreModule được WorkersModule và OrdersModule import. Controller có JWT + role WORKER; FaceIdentityController `/workers/me/face/status` chuyển sang core khi enabled, nếu tắt trả NOT_ENROLLED/LEGACY_UNTRUSTED và blocker. `/capabilities` của Core cũng trả trạng thái nghiệp vụ. Captures mới qua `FaceReadyGuard` trước multipart memory interceptor; endpoint JSON `/submit` tự kiểm readiness. Không gọi AI bằng ảnh URL trong đường template mới.

**Ba phạm vi quyền:** Core có thể tạo template/proof; Research chỉ số đo whitelist, `verified=false`, `proof=null`; Sandbox chỉ RAM workspace và `TEST_*`, không có quyền Worker/Order. Pure helper `face-proof-policy.js` còn comment “proposed”; issuer thật ở FaceCoreService, nên không dùng comment cũ kết luận issuer chưa tồn tại.

Research thật còn kiểm participant consentReference/reviewId và review hiện hành (`ResearchService.participant()`), trong khi Core đã bỏ tạo manual review mới. Vì vậy synthetic research pass không chứng minh participant mới theo self-enrollment đi được research real-capture; cần đồng bộ quy trình nghiên cứu riêng, không bỏ kiểm consent/review. E16.

**Cấu hình quan sát, không thay đổi:** server `.env` đặt core enabled, capture approved, NODE_ENV development, PAD experimental 0,60. AI `.env` cũng experimental 0,60 và trỏ MN3 cache. Identity threshold nếu không được override dùng 0,60; sandbox PAD dùng hằng 0,85 riêng. Key active giải mã đủ 32 bytes, nonce key ít nhất 32 bytes, token server/AI bằng nhau được kiểm chỉ qua boolean. `.env` là cấu hình trên đĩa; shell overrides, process launch environment và deployment có thể khác. Existing loopback AI GET không kết nối được tại thời điểm kiểm; không khởi động dịch vụ thật. E14.

**DB:** Prisma có legacy FaceProfile/FaceVerification và 6 model BiometricState, Review, Template, Session, Proof, Audit. Review hiện là lịch sử; template/session reviewId nullable. Template giữ keyId/ciphertext, modelVersion, version, epoch, consentVersion. Proof ràng buộc session/worker/template/purpose/order, thời gian, policy/PAD/model, identityScore. Session có idempotency requestKey, nonceHash, captureDigest, claimId. E08.

Migration `20261113190000_face_core_v2` tạo bảng, constraints/triggers; `20261113200000_face_binding_hardening` bổ sung composite lineage, order FK RESTRICT và envelope/immutability; `20261115000000_face_self_enrollment` bỏ bắt buộc review và thay insert-authority kiểm worker/consent/epoch/order ARRIVED. Migration registration_proof 12/11 thuộc signup proof, không phải Order Proof sinh trắc học. **Chỉ đọc SQL/schema**, không kết luận DB triển khai đã có migration/trigger. Runner isolated hiện hữu có migrate diff/DDL/rollback, đã không chạy theo giới hạn người dùng.
