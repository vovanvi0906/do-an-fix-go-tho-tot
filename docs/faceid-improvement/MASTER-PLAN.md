# FaceID reliability improvement — 06/12/2026

Tiếp tục audit 06/12, branch `feat/object-detection-pipeline`; giữ kiến trúc YuNet/SFace/MN3 và Core hiện hữu. Đã thực thi software corrections, public-benchmark inference, tooling, supervised policy và DB integration cô lập. PAD thực nghiệm và physical device còn blocker, không đánh dấu hoàn tất giả.

| Phase | Kết quả |
|---|---|
| 1 Software | Capture DI sửa; consent mặc định false; Admin/Worker supervised workflow; authority boundaries; security runbook |
| 2 Dataset | ORL gốc 400 ảnh/40 người; FEI gốc part1 700 ảnh/50 người, research rights; manifests/splits/duplicates |
| 3 Baseline | Model thật, quality nguyên trạng, cosine .60; calibration độc lập, distributions/ROC/CI/latency; không rollout threshold candidate |
| 4 PAD | Nguồn chính thức đã khảo sát; evaluator + authorization/leakage tests + consent collection protocol; accuracy BLOCKED_DATA |
| 5 Model decision | Giữ models và runtime thresholds. Chưa đủ evidence thay/train, không so trực tiếp FNMR 26,84% |
| 6 Integration | Supervised Nest/PostgreSQL/proof/rollback có test; Worker/Admin mocks pass; physical device NOT_VERIFIED |

## Quyết định nghiệp vụ đã được người dùng xác nhận

Sau đề xuất A account-bound/B supervised/C external eKYC, người dùng chọn **supervised initial enrollment**. Admin đối chiếu chủ giấy tờ trong đúng lượt đăng ký trước khi mẫu được tin cậy; không duyệt lại mỗi đơn, không phục hồi Daily gate. Tận dụng Core: một lớp policy kế thừa và DI binding mới, các bảng/relation hiện có, migration chỉ ràng buộc SQL, không xây lại inference/crypto/proof.

Mẫu qua quality/PAD được lưu encrypted ở trạng thái PENDING_IDENTITY_REVIEW; Admin xác nhận một lần trong 15 phút, gắn đúng enrollment session/capture digest/version/epoch. Từ chối hoặc withdraw xóa ciphertext và revoke; mẫu đã tin cậy dùng Order One-Scan như cũ tại ARRIVED. Người giám sát phải có mặt/trực tiếp chứng kiến qua quy trình được duyệt; một checkbox/API không tự chứng minh việc chứng kiến thật. [Thiết kế và giới hạn](SUPERVISED-ENROLLMENT.md).

Experimental PAD vẫn không là evaluated/production approval. Registry Python và allowlist Nest không thay. Proof experimental không được tiêu thụ hoặc hiển thị usable khi policy hiện tại không cho experimental. Research/Sandbox không được cấp Core proof.

## Ranh giới công việc

Không sửa Object Detection weights/data/scripts/manifests/docs, DB dự án, paid cloud; không commit/push/merge. Có chỉnh hẹp Face-only files đã dirty từ trước để giữ tương thích policy/consent; giữ nguyên các thay đổi server clock/title có trước. `face-core.service.js`, FastApiAiClient và `main.py` dùng chung được giữ nguyên. Các thay đổi protected docs quan sát giữa hai snapshot là cập nhật đồng thời ngoài tập file audit sửa; không reset hoặc ghi đè chúng.

Skill áp dụng: `.agents/skills/db-migration/SKILL.md`. Không đổi Prisma model fields nên không format/generate lại client hoặc db push. Chỉ validate schema và apply SQL vào container riêng; migration dự án chưa chạy.

Người dùng yêu cầu giữ quality gate: runner cuối chỉ dùng `FacePolicy()` nguyên trạng (sharpness 60). Đối chứng offline sharpness 30 đã chạy trước clarification, được lưu riêng như exploratory history; không dùng làm quyết định rollout và option này đã bỏ khỏi runner cuối.
