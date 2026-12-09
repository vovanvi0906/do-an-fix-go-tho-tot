> **Recovery update:** main Sink training và independent evaluation đã chạy, candidate FAILED và detector DISABLED. Xem [kết quả mới và artifacts](recovery/RECOVERY-REPORT.md). Nội dung dưới đây giữ bằng chứng giai đoạn trước; các null/pending/smoke-only statements là lịch sử.

# Versioning và rollback

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

Registry filesystem, không DB migration. smoke model bundle `.detector-data/models/ac-smoke-v1` pin best.pt SHA,datasetVersion,ontologyVersion,classes→targets,pretrainedsource,config và trạng thái EXPERIMENTAL. Bản docs/model-manifest.json bổ sung toàn70unsupportedtargets/metricsnull để handover; không phải serving candidate. Source registry manifest là .detector-data/models/.../model-manifest.json; không nhầm đường dẫn artifactPath tương đối ở bản docs copy.

register() chỉ tạo version mới,không overwrite/promotion. promotion.candidate() yêu cầu independent acceptance report và validation-selected perclass thresholds,copy immutable bundle mới. Loader chỉ CANDIDATE trong dev/test hoặc APPROVED/ACTIVE;check file hash/eval model+dataset/task/names/mapping/license/provenance. Không chuyển CANDIDATE→APPROVED tự động. Supported targets hiện0,unsupported70; cấu hình smoke map1 target không là measured support.

Rollback: OBJECT_DETECTOR_ENABLED=false rồi restart AI; CLIP/manual hoạt động như trước. Hoặc trỏ manifest về evaluated version cũ đã duyệt và restart. Giữ tất cảweights/history,không xóa/rewrite classification .pt. Loader invalid artifact → UNAVAILABLE→CLIP fallback,không tải model ngoài mạng trong request.
