# API contracts

Ngày: 04/12/2026 (Asia/Ho_Chi_Minh).

## Recognition

`POST /api/orders/diagnose-upload`: multipart image,description,answers JSON,focusBox JSON. Local camera/library upload đi qua Cloudinary hiện có.

`POST /api/orders/diagnose`: JSON `{imageUrl,description?,answers?}`. imageUrl HTTPS allowlisted; local paths/private input bị400. App follow-up dùng URL đã upload, không upload lại.

FastAPI `POST /ai/v2/diagnose` và V1 aliases nhận file multipart hoặc URL an toàn. Trả recognitionStatus RECOGNIZED/AMBIGUOUS/UNKNOWN/INVALID_IMAGE/MODEL_UNAVAILABLE, targetCandidates gồm targetId/name/category,similarity,rankingScore,margin,comparisons; suggestedTarget chỉ có khi recognized; confidence=null,requiresConfirmation=true;modelInfo hai model. Không có services/fault/bbox/symptom/severity.

Backend giữ status suggested/needs_more_info/manual_selection/unavailable để tương thích các client đang dùng; recognitionStatus song song. Engine=model không đủ để tự tạo service selection. Target candidates/slugs được map sang UUID active database; category lấy theo target, không tin category ID model.

## Confirm target (không inference)

```json
{"imageUrl":"https://res.cloudinary.com/...","answers":{"targetId":"canonical-uuid"}}
```

Backend derives category, validates active target+active parent. Trả target/category và **services/availableServices/suggestedServices đầy đủ** từ DB cùng price fields; không cap3. Nhánh này không cần symptom tables hoặc AI online. Manual categoryId có thể lọc picker; targetId+categoryId trái nhau bị400. Empty services có message rõ ràng.

## Select service

```json
{"imageUrl":"https://res.cloudinary.com/...","description":"Ghi chú cho thợ","answers":{"targetId":"canonical-uuid","serviceId":"canonical-service-uuid"}}
```

Service active phải đúng target và category. Response status=suggested,source=manual,suggestedServiceId/name,estimatedPriceMin/Max/Range lấy DB. Không parse description để chọn repair action. Obsolete symptom/symptomIds/damage answers bị400.

## Booking

POST /api/orders thêm targetId optional. App truyền selectedService.targetId; backend revalidates service active,parent category active,target active và same category, supplied categoryId/targetId phù hợp. Giá do server DB quyết định. Không có targetId ghi thêm vào schema Order; dùng để kiểm quan hệ hiện có. Category-only legacy booking vẫn giữ, nhưng target-only không có service bị từ chối.

## Catalog/Admin

GET /health,GET /ai/v2/catalog/status (thêm visualTargetCount); POST /ai/v2/catalog/sync và /ai/sync-targets chỉ loopback/internal. Admin notify sync await result và trả aiSync acknowledgement trong category/target CRUD; thất bại sync báo unavailable, không giả thành synced và không rollback catalog đã lưu. `POST /api/admin/services/targets/sync-ai` (`@Roles('ADMIN')`) cho phép Admin kích hoạt đồng bộ catalog thủ công sang AI Service.

Existing GET /api/admin/ai01/data/management_status thêm recognition health/catalog, chỉ ADMIN; model-status không yêu cầu pilot dataset paths. Labeling độc lập vẫn giữ config/permissions cũ. Không thay đổi database schema.

Ví dụ responses **thật** đầy đủ: evidence/backend-integration.json,evidence/backend-http.json,evidence/backend-ai-http.json. HTTP Nest201 là convention existing của POST, không phải tạo order trong diagnosis. Không dùng JSON minh họa ở đây làm model output thật.
