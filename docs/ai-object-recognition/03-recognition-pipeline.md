# Recognition pipeline và decision logic

Ngày: 04/12/2026 (Asia/Ho_Chi_Minh).

## Image boundary

- Upload JPG/PNG/WebP≤10MiB; MIME/magic ở backend, MIME so với PIL format ở Python.
- Decode bằng Pillow/OpenCV, EXIF transpose, max16M pixels, minimum32pixels/side, thumbnail≤1600×1600 trước CLIP preprocessing.
- CLIP resize/center crop/normalize RGB224; YOLO preprocessing riêng. Không bounding box/instance detection.
- Mean grayscale<12 hoặc Laplacian variance<2 trả INVALID_IMAGE. Đây là validation heuristics chưa calibrated trên bộ blur/tối độc lập; có thể từ chối bề mặt trơn. Cần đánh giá thêm.
- Remote inputs: HTTPS allowlist, public DNS addresses, pin IP/TLS, redirects kiểm lại, bounded stream size/deadline/socket timeout. Không public base64/local path. Decoder cũ của before-after được giữ.
- Focus crop chạy trên upload backend, có giới hạn header pixels và child timeout5s. **Limitation:** lỗi crop vẫn fallback ảnh gốc theo cơ chế tương thích cũ; không claim focus luôn áp dụng. Không có multi-object detector, người dùng chọn vùng hoặc chụp lại.

## Embeddings/ranking

Normalize mỗi CLIP text vector → mean các prompt cùng target → normalize; image features normalize L2. Cosine = image_norm @ target_text_norm.T. Match toàn catalog visual-eligible, không lọc category. Canonical category lấy từ metadata target rồi backend xác thực.

Tối đa3 ứng viên có cosine≥0.20, không padding runner-up thấp. Final rankingScore=similarity; không dùng `(similarity+1)/2` như probability. So top object với từng negative prototype (portrait/cartoon face/document/screenshot/illustration); nếu negative cao hơn hoặc bằng best target thì UNKNOWN. Đây là open-set contrastive heuristic dùng cùng CLIP, không đảm bảo OOD FAR.

RECOGNIZED khi có ≥2 visual catalog comparisons, top cosine≥.20 và gap top1-top2≥.01 trong pool trước truncation. Catalog chỉ một entry luôn ambiguous dù cosine cao; không chọn chỉ vì còn một ứng viên. Nếu runner-up bị output-filter, margin vẫn so với pool ban đầu. AMBIGUOUS trả Top-K; UNKNOWN khi không đủ evidence; MODEL_UNAVAILABLE khi CLIP/catalog không usable; INVALID_IMAGE khi đầu vào không hợp lệ.

Không có calibrated probability nên confidence=null. Không hiển thị phần trăm chính xác. Description chỉ lưu làm ghi chú; không boost category hoặc suy symptom/service. Category helper fusion được giữ cho so sánh benchmark, không phải gate production.

## CLIP + YOLO

Đã so global old prompts/global neutral prompts/soft CLIP prior/soft CLIP-YOLO fusion. Prior .01 được chọn trước lượt so sánh từ thang margin cosine hiện có, không sweep/tuning; không đưa vào runtime khi không cải thiện. Target đúng ở category khác không bị loại. YOLO category scores chỉ telemetry/support.

Core files: clip_classifier.py; recommendation/{object_prompts,target_matcher,scan_images,router,schemas,catalog_manager}.py. API V1/V2 dùng cùng handler. Authenticated debug telemetry chỉ object/gates/catalog; không có symptom/damage.

## Source entrypoints

| File:line | Symbol |
| --- | --- |
| `ai-service/clip_classifier.py:49` | `def load_clip` |
| `ai-service/recommendation/target_matcher.py:22` | `def match_targets` |
| `ai-service/recommendation/object_prompts.py:48` | `def prompts_for` |
| `ai-service/recommendation/scan_images.py:61` | `def decode_scan_image` |
| `ai-service/recommendation/router.py:14` | `def recognize` |
| `server/src/modules/orders/diagnosis/diagnosis-resolver.js:7` | `export async function resolveDiagnosis` |
| `server/src/modules/orders/diagnosis/service-pricing.js:1` | `export function formatPriceRange` |
