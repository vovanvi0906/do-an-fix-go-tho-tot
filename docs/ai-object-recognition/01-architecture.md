# Kiến trúc trước và sau

Ngày: 04/12/2026 (Asia/Ho_Chi_Minh).

## Trước

```mermaid
flowchart LR
 I[Image] --> F[CLIP + YOLO category fusion]
 F --> C[Hard category gate]
 C --> T[CLIP targets in category]
 I --> O[General + crack observers]
 I -. disabled .-> V[Joint object sign detector]
 T --> R[Backend resolver]
 O --> R
 V -. approved visual mappings .-> R
 R --> S[Symptom/manual selection]
 S --> B[Booking]
```

## Sau

```mermaid
flowchart LR
 I[Camera/library + user focus crop] --> P[Bounded image validation]
 P --> C[CLIP image and identity text embeddings]
 P --> Y[YOLO category support]
 C --> R[Global cosine ranking + negative prompts]
 Y --> H[Category support information only]
 R --> A{Margin and validity decision}
 A --> K[Recognized / ambiguous / unknown]
 K --> U[User confirms or changes target]
 U --> D[Backend canonical active target/category]
 D --> DB[(PostgreSQL active services by target)]
 DB --> S[Full catalog service list]
 S --> US[User selects service]
 US --> B[Existing booking flow revalidates relations]
```

CLIP là thành phần quyết target. YOLO vẫn chạy phân loại category và trả support candidates; benchmark không chứng minh lợi ích cộng prior nên final ranking weight=0. Không claim YOLO tăng accuracy khi số liệu không cho thấy điều đó.

V1 `/ai/diagnose` và `/api/v1/ai/diagnose` delegate cùng V2 object-only. Không còn fallback tái kích hoạt damage hoặc static subservice prediction. Business `status` cũ được giữ ở backend để đồng bộ app; `recognitionStatus` biểu diễn kết quả model riêng.

Image URL công khai chỉ HTTPS host trong `AI_IMAGE_ALLOWED_HOSTS` (mặc định res.cloudinary.com); DNS/public IP và redirect được kiểm, socket pin IP và TLS hostname. Scan không dùng decoder local-path cũ của các chức năng AI khác. Cloud upload và booking live không được thực hiện trong verification này.

Các hàm before/after và các file FaceID có thay đổi sẵn trước task được bảo toàn; Kiểm tra AST cho thấy tham số COCO trong before/after không được đọc, nên đã bỏ loader không cần thiết; giữ artifact và nguyên thuật toán so sánh. Toàn microservice không chỉ có hai models, **phạm vi AI Scan** chỉ hai models. Không sửa payment/wallet/bank/FSM/dispatch.
