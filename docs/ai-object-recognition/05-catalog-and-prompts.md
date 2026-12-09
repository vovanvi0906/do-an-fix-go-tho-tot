# Catalog, taxonomy và prompt policy

Ngày: 04/12/2026 (Asia/Ho_Chi_Minh).

Runtime DB/read-only:6categories,70targets active,693services. Giữ mọi canonical ID/slug/category-target-service relationship. Không xóa/gộp dữ liệu. Static identity fallback cũng được chuyển sang prompt trung tính.

66eligible thay cho69trước đây: không tự match pixel với kiem-tra-khao-sat-su-co-dien,he-thong-dien-toan-nha,he-thong-dien-phong,nguon-cap-cho-thiet-bi-co-dinh. Những task/system này vẫn hiển thị trong chọn thủ công và giữ dịch vụ DB. Đây là eligibility policy source, không migration.

Các nhóm quá giống cần review: ổ cắm thường/smart plug; công tắc thường/smart relay; RCD/MCB; đường ống vs hệ thống tưới; máy bơm phần điện vs cụm bồn/bơm; bathroom space vs toilet/sink; khu vực bếp vs từng appliance; whole-room/household categories. `target_kind` chỉ phân loại sơ bộ cho review, không expert taxonomy và không nhãn nhận diện.

Taxonomy sơ bộ của70target:

| Kind | Count |
| --- | --- |
| physical_object_or_group | 55 |
| space_or_area | 7 |
| device_group | 2 |
| technical_system | 2 |
| non_visual_system_or_task | 4 |

## Prompt policy

Nguồn object_prompts.py: shape/structure/installation/view variants, explicit neutral overrides cho các target dễ bị nhiễm dấu hiệu. Category prompts không nói lỗi. Negative prompts mô tả ảnh ngoài phạm vi; không model mới.

`default-prompt-revisions.json` ghi hash của prompt DB lịch sử (không credentials). Prompt lịch sử dùng neutral source override; **neutral aiPrompts mới Admin sửa được ưu tiên**, giúp sửa DB rồi sync có hiệu lực. Prompt chứa fault words không được dùng như identity evidence; fallback trung tính. Ensemble photo/close-up/variants, không filename matching. Tên/slug chỉ lấy metadata, không đọc tên file để dự đoán.

Proposal70target ở [evidence/prompt-update-proposal.json](evidence/prompt-update-proposal.json), status REVIEW_REQUIRED_NOT_APPLIED. Script prepare-object-prompts.py chỉ GET catalog và ghi proposal; không có apply/SQL/Prisma write. Nếu muốn cập nhật aiPrompts DB cần review/phê duyệt riêng. Source override giúp pipeline mới chạy ngay mà không sửa ondemand_db.

## Sync

Backend public catalog chỉ active target; loader còn bỏ parent category inactive. reload_targets encode metadata+embeddings cùng revision rồi atomic publish; version SHA sorted content. Admin create/update/toggle/delete target await sync acknowledgement. AI_IMAGE_ALLOWED_HOSTS optional source config dùng cho remote image validation, default res.cloudinary.com; không sửa .env thực. No periodic retry registry: sync thất bại còn cần retry lần sửa sau hoặc internal sync; không claim durable distributed invalidation.

Runtime sync verified: source backend,targetCount70,visualTargetCount66,6categories; evidence/admin-runtime.json. Thêm target neutral prompts không đòi retrain CLIP nhưng không cam kết nhận diện đúng; OOD/near-duplicate taxonomy vẫn cần đánh giá.
