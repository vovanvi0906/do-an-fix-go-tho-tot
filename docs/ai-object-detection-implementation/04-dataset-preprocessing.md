> **Recovery update:** main Sink training và independent evaluation đã chạy, candidate FAILED và detector DISABLED. Xem [kết quả mới và artifacts](recovery/RECOVERY-REPORT.md). Nội dung dưới đây giữ bằng chứng giai đoạn trước; các null/pending/smoke-only statements là lịch sử.

# Preprocessing và quality gates

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

## Triển khai

Module `annotations.py` kiểm ảnh decode/dimensions/EXIF, missing labels, class ID mapping, finite normalized bbox; không biến label thiếu thành negative. `raw_integrity.py` đối chiếu inventory download trước normalize; class chưa được map bị quarantine, không tự bỏ annotation của target. Source completeness/negative review là explicit gate. Mapping không dùng fuzzy keyword để tự approve.

`grouping.py`: SHA256, decoded pixel hash, dHash Hamming<=4, source/original lineage và filename .rf grouping; hợp nhất connected components trước split. Source/session lineage không biết không được xem là đã xác minh. Near-dHash có thể over-group do nền tường tương tự, hoặc miss rotation/occlusion; không là chứng minh mọi near duplicate đã tìm đủ. Chưa có pHash rotation/source-device audit đầy đủ trong phiên này; toolkit AI01 có thể tái dùng thêm khi xử lý raw.

## Actual audit

| Metric | Value |
|---|---|
| downloadedImages | 11458 |
| uniqueEncodedSha256 | 11451 |
| structurallyValidPositiveImages | 11436 |
| uniquePixelsAfterStructuralExclusion | 11430 |
| duplicatePixelImagesExcluded | 6 |
| reviewQueueImages | 22 |
| validUniqueImageBoxes | 11449 |
| groupingObservedGroups | 324 |
| approvedNegativeImages | 0 |
| approvedMainTrainingClasses | 0 |

11.430 pixel-unique positives vẫn gồm augmented variants. 324 nhóm là kết quả heuristic grouping, không phải324thiết bị độc lập. Không xóa raw;6pixelduplicate bị loại khỏi candidate pool, không xóa file.22vấn đề ghi review-queue.json. AIR7label rỗng thực tế có AC trong ảnh — không negative. OUTLET15box lỗi. Contact sheets đã được agent xem:72 samples positive +7empty-label images; không ghi mọi ảnh HUMAN_VERIFIED.

Prepare chính thức hiện trả BLOCKED_DATA; dữ liệu2 nguồn chưa được approve completeness/session lineage. Chưa có negative/hard negative nào được duyệt. Không tải hàng loạt nguồn khác để che các lỗi quality này.

Raw cache định danh theo workspace/project/version; thay review hoặc class mapping không tải lại archive. Cache reuse trên cả2nguồn đã chạy thật và verify hash toàn bộrawfiles, evidence/cache-reuse-runtime.json.
