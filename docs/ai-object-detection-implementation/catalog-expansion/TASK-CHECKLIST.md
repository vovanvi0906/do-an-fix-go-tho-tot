# Task Checklist — Catalog Expansion Research

- [x] Đọc kết quả V2, tiếp tục từ artifacts hiện có; V2 vẫn RESEARCH_ONLY và chưa đạt gate.
- [x] TASK 01: live catalog READ ONLY, đủ 70 UUID/tên/alias/danh mục/dịch vụ/nhóm/phương pháp/ưu tiên; 66 visual + 4 non-visual.
- [x] TASK 02: nguồn chính thức cho YOLO classification, CLIP retrieval, YOLO-World, Grounding DINO; xem MobileNet và SigLIP có căn cứ; RAM/latency chưa đo để N/A.
- [x] TASK 03: kiểm tra model/cache/head hiện có trước tải weights mới; 66 prompt identities; chạy text ranking, object crop embeddings, reference retrieval, candidate ranking và unknown rejection trên tập nhỏ.
- [x] TASK 04: shortlist 15 target DB thật, 145 dịch vụ, rubric kỹ thuật và hạn chế thống kê nhu cầu rõ ràng.
- [x] TASK 05: reference/calibration/evaluation khác ảnh/tác giả; review nhãn; hash/near-duplicate audit; CLIP chạy trước tải World; so sánh CPU và category-only classifier; shared-universe metrics và coverage công khai.
- [x] TASK 06: quyết định đầy đủ 70 target, phân biệt đo được/giả thuyết/chưa biết; chưa có target mới được phê duyệt và chưa chứng minh cần train mọi target.
- [x] Có Top-1, Top-3, unknown rejection, FSR-primary proxy, coverage, latency, mapping; true exhaustive full-frame FSR ghi rõ chưa đo.
- [x] Có 6 tài liệu Markdown bắt buộc, checkpoint, manifest/policies/results/provenance/checks và scripts tái lập.
- [x] Không model training, không model lớn, không sửa serving/app/FaceID/DB/migration, không commit/push/merge.
- [x] Auto-install phát sinh khi inspect đã rollback đúng 3 package; script khóa AutoUpdate; sự kiện được ghi rõ.

Giới hạn và phần để vòng tiếp (không đánh dấu giả là đã đạt):

- [ ] Thực nghiệm đại diện toàn bộ 66 visual targets và mọi subtype (hiện chỉ 9 target có positive).
- [ ] Reference-only được chứng minh ưu thế; hybrid có coverage hữu ích và đạt unknown gate.
- [ ] Đủ ảnh hợp lệ cho dishwasher và các target shortlist chưa có evaluation.
- [ ] Người đánh giá độc lập adjudicate toàn bộ nhãn; complete multiobject annotation.
- [ ] Genuine false suggestion rate trên ảnh toàn cảnh, device/camera validation và manual-confirmation measurement.
- [ ] GPU training/VRAM benchmarks; classification target head training; detector expansion training.
- [ ] Production/acceptance approval (không nằm trong kết luận PoC).

Evidence audit và kiểm tra bảo toàn chạy bằng `validate_evidence.py`; báo cáo safety-verification.json. Các giới hạn dữ liệu không được giải quyết bằng label tự suy ra, ảnh reference lặp làm test, hay tuning V3/V4.
