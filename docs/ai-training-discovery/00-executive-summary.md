# Tóm tắt khảo sát AI FixGo

Khảo sát 05/12/2026, Asia/Ho_Chi_Minh; working tree branch `vanvi-update`.

Trạng thái: VERIFIED_CODE (source), VERIFIED_DATABASE (DB thật), VERIFIED_RUNTIME (thực thi), VERIFIED_EXTERNAL (nguồn ngoài), INFERRED (suy luận), PROPOSED (đề xuất), UNKNOWN (chưa xác định), NOT_APPLICABLE. NOT VERIFIED: chưa kiểm tra.

## Kết quả chính

- **VERIFIED_DATABASE:** PostgreSQL16.4, database `ondemand_db`, schema `public`;6danh mục,70đối tượng (70active),693dịch vụ (693active). Transaction đặt READ ONLY và kiểm `transaction_read_only=on`. Evidence: object-catalog.json / database-evidence.json.
- **VERIFIED_RUNTIME/CODE:** FastAPI service online8000, NestJS3000; CLIP ViT-B/32 global cosine nhận diện candidate; YOLOv8n-cls FixGo chỉ phân loại category hỗ trợ. Catalog runtime source=backend,70target/66visual-eligible. Không bbox/object detection trong scan hiện tại. Evidence: runtime-evidence.json, main.lifespan, recommendation.router.recognize.
- **VERIFIED_CODE:** CLIP open-vocabulary, không70learned object classes.66candidate cấu hình/4excluded; số đối tượng đạt accuracy độc lập UNKNOWN. YOLO classifier6classes: dien_lanh,lam_vuon,other_unclear,sua_dien,sua_nuoc,thiet_bi; thiếu giup_viec.
- **VERIFIED_CODE:** dịch vụ lấy từ DB sau khi khách xác nhận target, chỉ active/đúng target-category, khách chọn service. Không tự chẩn đoán nguyên nhân hoặc rank service từ symptom/description. Evidence: diagnosis-resolver.js.
- **PROPOSED:** 59/70target có thể xem xét detection sau khi định nghĩa/tách class;7nhóm không gian nên scene/region hoặc tách vật thể;4nhóm hệ thống/tác vụ không phù hợp detection một vật thể. Chưa xác nhận target nào đủ dữ liệu để train.
- **VERIFIED_RUNTIME:** Ubuntu26.04.1, Intel i5-13420H,12logicalCPU,~14.67GiB RAM/~4.24GiB available,4GiBswap; IntelUHD, torch CUDA/XPU unavailable; project disk còn~16GiB. **INFERRED:** training model nhỏ CPU có thể xem xét; chưa benchmark, không cam kết thời gian/quy mô.
- **VERIFIED_RUNTIME:** local classification dataset1200ảnh/654unique SHA256/210hashgroups trùng xuyên split. **VERIFIED_CODE:** train.py chặn dữ liệu leak và bảo vệ deployed weights.
- **VERIFIED_EXTERNAL:** official Roboflow CLI hiện có Universe search và version download. SDK local absent, không thấy key trong process và2env đã kiểm. Shell Universe403/API base200; web tool đọc được metadata. Download/auth/quota UNKNOWN.
- **VERIFIED_RUNTIME:**15/15selected unit tests PASS, không training, không chạy full suite/device E2E.

## Giới hạn và ưu tiên

Chỉ tạo tài liệu; không sửa logic/DB, không migration/dependency install/download/train/commit/push. Workspace có nhiều thay đổi sẵn được giữ nguyên; workspace-status.txt ghi snapshot. Model .pt chỉ inspect ZIP/pickle opcodes, không unpickle/load weights. Audit cũ chỉ dẫn đường, không thay bằng chứng hiện tại.

**PROPOSED:** chốt detector ontology và many-to-one class→business target; clean/review dữ liệu và nguồn/quyền; dedup trước split theo group; independent test; train output/version riêng; detector adapter giữ object-first contract; kiểm trên Customer App thiết bị thật. Tái dùng catalog, active relationship validation, manual service selection, UI và toolkit AI01. Chưa kết luận cần migration.
