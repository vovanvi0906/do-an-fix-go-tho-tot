# Model inventory sau refactor

Ngày: 04/12/2026 (Asia/Ho_Chi_Minh).

| Model | Vai trò | Tình trạng |
| --- | --- | --- |
| openai/clip-vit-base-patch32 | Global object matching + negative prompt comparison,512-dim | Local cache only, CPU, runtime verified |
| yolov8n-cls-fixgo.pt | 6-class category support, không hard filter | CPU inference, SHA giữ nguyên |
| yolov8n.pt COCO | Historical object artifact, before-after parameter thực tế không được đọc | Bỏ unused main loader; giữ nguyên artifact cho research |
| YuNet/SFace/PAD | FaceID/identity ngoài AI Scan | Giữ loader/verification; không sửa source bảo vệ |
| General/Crack/MultiService/Observable/Visual detectors | Không còn AI Scan load/inference | Research modules/weights giữ vì tooling/test dependencies |
| Grounding DINO Tiny | Standalone data-labeling Studio | Không import/load trong Scan; không bổ sung model mới |
| Historical strict-v2 object detectors | Experiments không được chọn | Không tích hợp; old artifact paths có thể đã thiếu |

Classifier SHA-256: `959d3e9823c55ae0948ce08d75261dca630678d22228404ae03dd4ee7dc7532d`.
COCO SHA-256: `f59b3d833e2ff32e194b5bb8e08d211dc7c5bdf144b90d2c8412c47ccfc83b36`.
Không ghi đè weights; không thêm/download model. Negative text prompts không phải model mới.

YOLO classes thực: dien_lanh,lam_vuon,other_unclear,sua_dien,sua_nuoc,thiet_bi; thiếu giup_viec. Không gọi validation100% cũ là chất lượng ảnh thật. CLIP embedding pretrained chưa fine-tune FixGo. Root cause/severity/repair action không thuộc contract mới.

## Dependency/flags

Không gỡ package PyTorch/Ultralytics/Transformers/OpenCV/Pillow vì hai model, FaceID/before-after và tooling vẫn dùng. Không có dependency mới. Loại observer loading và flags của normal launcher `scripts/start-usb-ai.cjs`; normal runtime không đọc MULTISERVICE_OBSERVER_*,OBSERVABLE_CANDIDATE_*,VISUAL_SERVICE_* nữa. Research tooling còn giữ flags riêng; SYMPTOM_CATALOG_ENABLED chỉ còn danh mục triệu chứng độc lập, không Scan. AI_CONFIDENCE_THRESHOLD/CLIP_MIN_* không còn gate Scan.

`/health.recommendationModels` phân biệt hai model scan với `/health.models_loaded` của toàn microservice. Admin panel chỉ hiển thị hai model recommendation. Evidence health nằm trong final-http.json/admin-runtime.json.
