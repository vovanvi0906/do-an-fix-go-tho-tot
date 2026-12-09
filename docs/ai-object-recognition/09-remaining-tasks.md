# Giới hạn, dữ liệu thiếu và việc cần review

Ngày: 04/12/2026 (Asia/Ho_Chi_Minh).

## Chưa đạt chất lượng đề xuất

Top1/Top3/auto accuracy chưa đạt90%/95%/95%. Không cam kết global66target nhận diện chắc chắn. 75real cases đã dùng chọn prompts/algorithm, nhãn AI/nguồn và nhiều watermark; phải có tập expert-reviewed độc lập khác trước công bố đánh giá cuối.80synthetic ảnh trong artifact không có ở old paths; không âm thầm bỏ khỏi manifest, quality metrics của suite thiếu ảnh là N/A.

OOD gate negative prompts sửa ca cartoon-face đã thấy; ca này đã exposed. Không có independent FAR/spec specificity hoặc multi-object instance recall. Threshold similarity.20/margin.01 giữ từ trước, chưa calibration. Không mở rộng claim bounding box/instance detection bằng hai classifier/embedding model.

## YOLO dữ liệu

Audit1200 synthetic category images:654unique SHA,244duplicate groups,210cross-split groups; từng class140train/40val/20test;6classes nhưng thiếugiup_viec. Existing real source/sign packs có AI/source labels, không đủ reviewed group-disjoint category dataset;75regression cases không dùng train. Không training/overwrite weights/download hàng loạt. Historical train.py nay từ chối dataset leak và bảo vệ deployed weights trước khi tạo/training model. Training readiness **BLOCKED_DATA**.

Cần ảnh thực cho6business categories +other_unclear,labels category/target có người review,quyền nguồn,group/session/device identifiers;train/val/test tách group và exact/near-duplicate;bao phủ cảnh bình thường,góc sáng/tối/blur,lookalikes,OOD. Chưa tạo config train runnable từ dữ liệu bẩn. Dataset/train proposal cần review riêng sau khi đủ dữ liệu.

## Runtime/UX còn giới hạn

- Có read-only integration/HTTP,component booking callback và export web;chưa physical Android/iOS camera→Cloudinary→authenticated order creation E2E. Không tạo đơn test vào ondemand_db.
- Independent data-labeling Admin tabs giữ riêng;model status/object test panel mới chưa được thao tác qua session ADMIN live,bộ test panel/build đã kiểm.
- Legacy /mobile web chuyển sang real object selection;không giả tạo đơn nữa,nhưng callback cũ chưa là booking form đầy đủ. Luồng chính Expo giữ booking hiện có.
- Crop child failure còn fallback ảnh gốc. Blur/dark validation heuristic chưa được kiểm độc lập.
- Services trả đầy đủ,UI có thể dài với target nhiều dịch vụ;catalog modal vẫn hỗ trợ pagination/search.
- Catalog sync acknowledged nhưng chưa durable background retry/multiworker invalidation.
- Phép đo cold startup/RSS không chứng minh giảm RAM;không thêm cleanup native allocator để làm đẹp số liệu.

## Test harness ngoài phạm vi

Full backend suite: face-capture-blocked test module thiếu provider OrderAfterMediaService;OrdersController byte hash không đổi so task-start. Full customer suite:roleGuard.mock tokenStorage thiếu onClear trong dependency storage/settings/theme,không phải Scan assertion fail. Không sửa code identity/account hoặc vô hiệu hóa test để che hai lỗi này. Worker/FaceID focused checks và protected function AST/hashes có bằng chứng riêng.

## Thay đổi cần phê duyệt nếu làm sau

Không cần migration cho implementation hiện tại. Không drop table/column hoặc seed/reset. Proposal cập nhật70aiPrompts DB ở evidence/prompt-update-proposal.json chưa apply;người dùng review trước khi ghi DB. Retraining cần clean data/compute review,không được tự dùng benchmark này để train hoặc tối ưu threshold. Xóa model/dataset/cache/research artifacts là quyết định dọn riêng,không thực hiện trong task.
