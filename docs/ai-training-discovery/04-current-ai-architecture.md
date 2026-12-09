# AI architecture và pipeline

Khảo sát 05/12/2026, Asia/Ho_Chi_Minh; working tree branch `vanvi-update`.

Trạng thái: VERIFIED_CODE (source), VERIFIED_DATABASE (DB thật), VERIFIED_RUNTIME (thực thi), VERIFIED_EXTERNAL (nguồn ngoài), INFERRED (suy luận), PROPOSED (đề xuất), UNKNOWN (chưa xác định), NOT_APPLICABLE. NOT VERIFIED: chưa kiểm tra.

## Kiến trúc thực tế — VERIFIED_CODE/RUNTIME

```mermaid
flowchart LR
 A[Expo Customer] -->|image multipart hoặc imageUrl| B[NestJS Orders]
 B -->|local upload| S[Cloudinary]
 B --> D[(PostgreSQL Prisma)]
 B -->|JSON imageUrl| P[FastAPI Python]
 P --> V[Pillow OpenCV validation]
 V --> C[CLIP ViT-B/32 CPU]
 V --> Y[YOLOv8n-cls CPU telemetry]
 T[Backend service-targets] --> E[English identity prompt embeddings]
 E --> C
 C --> M[global cosine negative prototypes top3 margin]
 M --> R[Object-only response]
 Y --> R
 R --> B
 B --> U[Confirm target then list active services]
 U --> A
```

CLIP local cache local_files_only=True; không OpenAI API/LLM sinh kết quả. CLIP là vision-text embedding, không technical diagnosis. Cloudinary external storage, không external AI. AI là độc lập process8000; backend3000; actual health loaded clip,yolo_cls,face_detector,face_recognizer,opencv_cv=true. Face stack khác luồng.

## Pipeline thực thi

| Step | Actual behavior | Owner |
|---|---|---|
| Upload | MIME+magic JPG/PNG/WebP,10MiB,focus crop rồi Cloudinary | diagnosis-upload.interceptor.js:validateDiagnosisImage/DiagnosisImageStorage |
| Fetch | HTTPS default allowlist res.cloudinary.com/public IP/DNS pin/redirect validation/socket+stream8s | scan_images.py:validate_url/fetch_image |
| Decode | Pillow format/MIME,16Mpixel limit,min32side,EXIFtranspose,RGB,thumbnail1600 | scan_images.py:decode_scan_image |
| Image checks | gray mean<12 dark; Laplacian variance<2 blur; uncalibrated heuristics | decode_scan_image |
| CLIP preprocess | CLIPProcessor RGB224 resize/crop/normalize from local config | clip_classifier.py:_encode_image |
| Model | normalized image/text vectors,mean normalized target prompts,CPU eval inference_mode;YOLO.probs | clip_classifier._embed_prompts/predict_clip_full;router.recognize |
| Postprocess | cosine>=.20,negative prototype reject,top<=3,auto margin>=.01 and>=2comparisons | target_matcher.match_targets/select_target |
| Bounding box/NMS | NOT_APPLICABLE in current scan;focusBox is user crop | schemas/router |
| Mapping | slug-keyed prompt embeds → DB UUID; backend active revalidation | reload_targets;resolveDiagnosis |
| Defect diagnosis | NOT IMPLEMENTED in active scan | router/schema/resolver |
| Services | explicit target confirm→active service query→customer service selection | resolveDiagnosis |
| Response | status/candidates,confidence=null,similarity not probability | schemas.py;aiService.ts |

Image classification/embedding/similarity IMPLEMENTED. Object detection,instance segmentation,OCR,technical fault diagnosis,generative multimodal analysis NOT IMPLEMENTED in scan. Optional observer/visual detector modules and weights exist but main.lifespan không load,router không call. Before/after riêng dùng ORB/RANSAC/SSIM; không chứng minh model chẩn đoán.
