# Customer App flow và model integration

Khảo sát05/12/2026 Asia/Ho_Chi_Minh;working tree branch vanvi-update.

Trạng thái: VERIFIED_CODE=source;VERIFIED_DATABASE=DB;VERIFIED_RUNTIME=thực thi;VERIFIED_EXTERNAL=nguồn ngoài;INFERRED=suy luận;PROPOSED=đề xuất;UNKNOWN=chưa xác định;NOT_APPLICABLE. NOT VERIFIED=chưa kiểm.

## Current user flow — VERIFIED_CODE

HomeScreen.handleScanPress mở AiScanModal qua AiBanner. useAiScanFlow dùng local React useState/useRef; không model mobile. API shared apiClient/Axios; Zustand/React Query package có nhưng scan progress là state hook. Camera/library expo-image-picker permission+quality.85→focus screen→user crop→upload;crop backend,Cloudinary storage,Python URL inference. AiScanResultStep hiển thị object/category/labels/candidates/manual choices;không %confidence. DiagnosisChoices confirm target→diagnose answers.targetId→active services→select service→diagnose answers.serviceId→suggested.

HomeScreen.handleConfirmAiBooking checks phone/status/categoryId/serviceId→router.push `/(user)/booking/create-booking` với category/target/service ID/name,price,imageUrl,note. useBooking/bookingService tiếp tục POST orders,backend requires actor CUSTOMER. Không tạo đơn trong khảo sát.

```mermaid
sequenceDiagram
 participant U as Khách
 participant M as Expo Home/AiScanModal
 participant B as NestJS Orders
 participant S as Cloudinary
 participant P as FastAPI
 participant D as PostgreSQL
 U->>M: Mở AI, camera/library, chọn focus
 M->>B: POST diagnose-upload image+focusBox
 B->>S: Validate/crop/upload
 S-->>B: imageUrl
 B->>D: Active category/targets
 B->>P: POST /ai/v2/diagnose imageUrl
 P->>S: Fetch ảnh HTTPS
 P-->>B: Object candidates/status/cosine
 B-->>M: DB validated target candidates
 U->>M: Confirm target
 M->>B: POST diagnose answers.targetId
 B->>D: Query active services for target/category
 B-->>M: availableServices
 U->>M: Select service
 M->>B: POST diagnose targetId+serviceId
 B->>D: Validate service/get price
 B-->>M: status suggested + selected service
 U->>M: Confirm booking
 M->>M: Navigate create-booking
 Note over M,D: Actual order creation not executed in survey
```

## UI state

| Feature | Status | Evidence |
|---|---|---|
| Camera | IMPLEMENTED(code);device NOT VERIFIED | useAiScanFlow.handleLaunchCamera |
| Image Picker | IMPLEMENTED | handleLaunchLibrary |
| Preview/user crop | IMPLEMENTED | AiScanModal focus/selectedImageUri |
| Loading | IMPLEMENTED | scanning messages |
| Model Bounding Box | NOT IMPLEMENTED | contract no boxes;focus user crop |
| Detected Object | IMPLEMENTED | AiScanResultStep objectTitle/labels |
| Calibrated confidence score | NOT IMPLEMENTED | confidence=null |
| Multiple objects | PARTIAL | alternative candidates/manual focus,no instance detections |
| Service recommendation/selection | IMPLEMENTED | DiagnosisChoices/ServiceRecommendationSection |
| Low confidence | IMPLEMENTED as ambiguity/manual | AMBIGUOUS status |
| No detection | IMPLEMENTED | UNKNOWN/manual/retake |
| Invalid Image | IMPLEMENTED | INVALID_IMAGE |
| Network error | IMPLEMENTED | catch Alert+unavailable/manual |
| Timeout | PARTIAL | timeout config/shared alert,not distinct UI |
| Manual object selection | IMPLEMENTED | TargetCandidateSection/DiagnosisChoices |
| Booking navigation | IMPLEMENTED;live E2E NOT VERIFIED | handleConfirmAiBooking |

## Model integration — INFERRED/PROPOSED

Same-contract classifier category weights may preserve App but do not add70object detector classes. Detection weights cannot replace category classifier blindly: router reads probs. CLIP not interchangeable YOLO .pt. New detector needs AI loader+pre/postprocess+class-index→targetUUID adapter/manifest. Backend active relationship validation and service listing reusable. Keeping object-only candidate response may preserve API/App mostly;boxes/multi-instance require API/backend/UI extension. DB migration conditional on metadata registry decision,not inherently required for file manifest. Service inference remains manual catalog selection unless separately specified;do not infer diagnosis capability from detector.

## Mobile contract exact source


`customer-app/src/services/api/ai.types.ts` — VERIFIED_CODE

```typescript
export interface FocusBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CandidateItem {
  id: string;
  name: string;
  slug?: string;
  confidence: number;
  provenance?: string;
}

export interface TargetCandidateItem {
  targetId: string;
  targetName: string;
  targetCategory: string;
  similarity?: number;
  confidence?: number | null;
  rankingScore?: number;
  provenance?: string;
}

export interface SuggestedServiceItem {
  targetId?: string;
  id: string;
  name: string;
  slug?: string;
  basePrice: number;
  maxPrice?: number | null;
  unit?: string;
  confidence?: number | null;
  rankingScore?: number;
  matchScore?: number;
  reason?: string;
  provenance?: string;
}

export interface AiDiagnosisResponse {
  requestId: string;
  hasMore?: boolean;
  status: 'suggested' | 'needs_more_info' | 'manual_selection' | 'unavailable';
  source: 'model' | 'manual' | 'unavailable';
  suggestedCategoryId: string | null;
  categoryName: string;
  suggestedTargetId?: string | null;
  suggestedTargetName?: string | null;
  suggestedServiceId: string | null;
  suggestedServiceName: string | null;
  confidence: number | null;
  detectedLabels: string[];
  recognitionStatus?: 'RECOGNIZED' | 'AMBIGUOUS' | 'UNKNOWN' | 'INVALID_IMAGE' | 'MODEL_UNAVAILABLE';
  similarity?: number | null;
  requiresConfirmation?: boolean;
  issueDescription?: string;
  target?: { id: string; name: string; slug?: string; categoryId?: string } | null;
  services?: SuggestedServiceItem[];
  needsMoreInfo?: boolean;
  decisionSource?: string;
  modelVersion?: string;
  reasonCodes?: string[];
  estimatedPriceRange: { min: number; max: number | null; formatted?: string } | null;
  estimatedPrice: { min: number | null; max: number | null };
  notes: string;
  imageUrl: string;
  requiresManualSelection: boolean;
  categoryCandidates?: CandidateItem[];
  targetCandidates?: TargetCandidateItem[];
  availableCategories: Array<{ id: string; name: string; basePrice: number }>;
  aiTargetOptions?: Array<{ id: string; name: string; slug?: string }>;
  availableTargets?: Array<{ id: string; name: string; slug?: string; categoryId: string }>;
  availableServices: Array<{ id: string; name: string; basePrice: number; unit?: string }>;
  suggestedServices?: SuggestedServiceItem[];
}

```
