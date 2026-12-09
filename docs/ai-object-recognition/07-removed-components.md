# Thành phần đã loại khỏi AI Scan và phạm vi giữ lại

Ngày: 04/12/2026 (Asia/Ho_Chi_Minh).

## Đã loại/tách khỏi runtime

- main lifespan/health không load/report General/Crack/MultiServiceObserver/ObservableCandidate/VisualDetector.
- Router/schema chỉ object identity; V1 aliases không legacy subservice/damage fallback.
- CLIP không precompute service embeddings, không static service selection helpers hoặc keyword target helper.
- Backend resolver không import/đọc symptom/damage/evidence/ranking; database error/target validation chuyển sang generic Services module.
- Customer Scan bỏ overlay/bbox/damage cards/symptom questions/severity; services đầy đủ sau confirm. Legacy Web mock inference và confidence% cũng được bỏ; upload contract sửa field image→diagnose-upload.
- Removed normal launcher observer flags; runtime không đọc AI_CONFIDENCE_THRESHOLD/CLIP_MIN_* để gate target.

## Không xóa artifacts nghiên cứu

recommendation/{visual_detector,observable_candidate,multiservice_observer}.py còn dependencies từ scripts/ai-data-02 và research tests; giữ độc lập, Scan không import. Grounding DINO chỉ Studio labeling. service_catalog.py giữ vì eval/ai01/taxonomy.py và eval/classify_dataset.py còn dùng static research taxonomy; không runtime Scan import. Symptom/SymptomService/SymptomCatalogAudit và admin CRUD giữ vì nghiệp vụ review/user-reported độc lập; không Scan dependency.

Không xóa weights/multiservice-observer-v*/...,dataset/...,runs/...,Hugging Face cache,~/Work/datasetai/...,Grounding DINO artifact hay raw sources. Danh sách có thể dọn sau khi người dùng quyết định: observer bundles v1/v2/v2-tested/v2-gated/v3 trùng weights,sign specialists,source/label review packs và historical strict-detector paths. Không có hành động dọn dữ liệu tự động.

COCO không cần loader: AST của analyze_before_after_opencv có0lần đọc yolo_model;test cặp ảnh có model giả sẽ lỗi nếu predict bị gọi và kết quả bằng model=None. Giữ artifact COCO,không load trong main. FaceID models/code/worker workflow không đổi. Generic image decoder cũ của chức năng khác cũng giữ, security fix chỉ tách scan decoder.

## Files thay đổi cuối task (tracked)

| Status | File |
| --- | --- |
| M | ai-service/clip_classifier.py |
| M | ai-service/eval/test_diagnose_contract.py |
| M | ai-service/eval/test_live_inference.py |
| M | ai-service/eval/test_multiservice_observer.py |
| M | ai-service/eval/test_recommendation_debug.py |
| M | ai-service/eval/test_recommendation_pipeline.py |
| M | ai-service/eval/test_s03_routes.py |
| M | ai-service/eval/test_target_matcher.py |
| M | ai-service/eval/test_visual_detector.py |
| M | ai-service/main.py |
| M | ai-service/recommendation/catalog_manager.py |
| M | ai-service/recommendation/category_classifier.py |
| M | ai-service/recommendation/router.py |
| M | ai-service/recommendation/schemas.py |
| M | ai-service/recommendation/target_matcher.py |
| M | ai-service/target_catalog.py |
| D | ai-service/target_helper.py |
| M | ai-service/training/train.py |
| M | client/src/features/customer/components/AiDiagnosticCard.jsx |
| M | client/src/features/customer/components/mobile-home/AiScanModal.tsx |
| M | client/src/features/customer/hooks/useHomeData.ts |
| D | client/src/features/customer/services/mockOrderApi.js |
| M | client/src/features/customer/services/orderApi.js |
| M | client/src/features/customer/types/home.types.ts |
| M | client/src/features/customer/views/AiDiagnosisView.jsx |
| M | client/src/features/customer/views/HomeMobileView.tsx |
| M | client/src/features/services/pages/CategoryManagementPage.tsx |
| M | client/src/features/services/services/adminServices.service.js |
| M | client/src/pages/ai01-review/AiManagementPage.jsx |
| M | client/vitest.config.js |
| M | customer-app/src/components/diagnosis/DiagnosisChoices.jsx |
| M | customer-app/src/components/diagnosis/DiagnosisChoices.test.jsx |
| M | customer-app/src/components/diagnosis/DiagnosisChoicesTargetFlow.test.jsx |
| M | customer-app/src/components/diagnosis/ServiceRecommendationSection.jsx |
| M | customer-app/src/components/diagnosis/ServiceRecommendationSection.test.jsx |
| D | customer-app/src/components/diagnosis/SymptomQuestionSection.jsx |
| M | customer-app/src/components/diagnosis/SymptomQuestionSection.test.jsx |
| M | customer-app/src/components/diagnosis/TargetCandidateSection.jsx |
| D | customer-app/src/components/diagnosis/VisualAnalysisSummary.jsx |
| M | customer-app/src/components/diagnosis/VisualAnalysisSummary.test.jsx |
| M | customer-app/src/components/diagnosis/VisualServiceSuggestions.test.jsx |
| M | customer-app/src/features/booking/hooks/useBooking.js |
| M | customer-app/src/features/booking/services/bookingService.js |
| M | customer-app/src/features/home/components/AiBanner.tsx |
| M | customer-app/src/features/home/components/ai-scan/AiScanHeader.tsx |
| M | customer-app/src/features/home/components/ai-scan/AiScanIdleStep.tsx |
| M | customer-app/src/features/home/components/ai-scan/AiScanResultStep.tsx |
| M | customer-app/src/features/home/hooks/useAiScanFlow.ts |
| M | customer-app/src/features/home/screens/HomeScreen.tsx |
| M | customer-app/src/screens/order/DiagnoseScreen.jsx |
| M | customer-app/src/services/api/ai.types.ts |
| M | customer-app/src/services/api/aiService.test.js |
| M | customer-app/src/services/api/aiService.ts |
| M | scripts/start-usb-ai.cjs |
| M | server/src/infrastructure/external/ai/fastapi-ai.client.js |
| M | server/src/modules/admin/admin.controller.js |
| M | server/src/modules/admin/admin.service.js |
| M | server/src/modules/ai01-review/ai01-review.service.js |
| M | server/src/modules/orders/diagnosis/catalog-sync-validation.spec.js |
| M | server/src/modules/orders/diagnosis/create-order-validation.spec.js |
| M | server/src/modules/orders/diagnosis/crop-focus-image.js |
| D | server/src/modules/orders/diagnosis/diagnosis-constants.js |
| M | server/src/modules/orders/diagnosis/diagnosis-input-validator.js |
| D | server/src/modules/orders/diagnosis/diagnosis-payload-builder.js |
| M | server/src/modules/orders/diagnosis/diagnosis-resolver.js |
| M | server/src/modules/orders/diagnosis/diagnosis-resolver.spec.js |
| M | server/src/modules/orders/diagnosis/diagnosis-target-service.spec.js |
| D | server/src/modules/orders/diagnosis/observable-evidence.js |
| M | server/src/modules/orders/diagnosis/observable-evidence.spec.js |
| M | server/src/modules/orders/diagnosis/recommendation-debug.js |
| M | server/src/modules/orders/diagnosis/recommendation-debug.spec.js |
| D | server/src/modules/orders/diagnosis/service-ranker.js |
| D | server/src/modules/orders/diagnosis/symptom-taxonomy.js |
| D | server/src/modules/orders/diagnosis/visual-service-resolver.js |
| M | server/src/modules/orders/diagnosis/visual-service-resolver.spec.js |
| M | server/src/modules/orders/dto/create-order.dto.js |
| M | server/src/modules/orders/dto/diagnose-order.dto.js |
| M | server/src/modules/orders/orders.service.js |
| M | server/src/modules/services/services.service.js |

## Files mới trong task

| Path |
| --- |
| ai-service/eval/test_object_recognition.py |
| ai-service/recommendation/default-prompt-revisions.json |
| ai-service/recommendation/object_prompts.py |
| ai-service/recommendation/scan_images.py |
| client/src/pages/ai01-review/components/ObjectRecognitionPanel.jsx |
| client/src/pages/ai01-review/components/ObjectRecognitionPanel.test.jsx |
| customer-app/__tests__/objectRecognitionFlow.test.jsx |
| docs/ai-object-recognition/01-architecture.md |
| docs/ai-object-recognition/02-model-inventory.md |
| docs/ai-object-recognition/03-recognition-pipeline.md |
| docs/ai-object-recognition/04-api-contracts.md |
| docs/ai-object-recognition/05-catalog-and-prompts.md |
| docs/ai-object-recognition/README.md |
| docs/ai-object-recognition/evidence/admin-runtime.json |
| docs/ai-object-recognition/evidence/backend-ai-http.json |
| docs/ai-object-recognition/evidence/backend-http.json |
| docs/ai-object-recognition/evidence/backend-integration.json |
| docs/ai-object-recognition/evidence/baseline-http.json |
| docs/ai-object-recognition/evidence/category-dataset-audit.json |
| docs/ai-object-recognition/evidence/comparison.json |
| docs/ai-object-recognition/evidence/edge-http.json |
| docs/ai-object-recognition/evidence/final-http.json |
| docs/ai-object-recognition/evidence/http-summary.json |
| docs/ai-object-recognition/evidence/original-prompts.json |
| docs/ai-object-recognition/evidence/preexisting-changes.json |
| docs/ai-object-recognition/evidence/preservation.json |
| docs/ai-object-recognition/evidence/prompt-update-proposal.json |
| docs/ai-object-recognition/evidence/runtime-memory.json |
| scripts/audit-object-category-data.py |
| scripts/benchmark-object-http.py |
| scripts/benchmark-object-recognition.py |
| scripts/measure-object-runtime.py |
| scripts/prepare-object-prompts.py |
| scripts/summarize-object-benchmarks.py |
| server/src/modules/services/catalog-read.js |
| server/src/modules/services/catalog-validation.js |

Danh sách evidence được sinh thêm trong quá trình kiểm thử và được kiểm kê cuối README. `server/src/modules/orders/orders.service.js` có edits sẵn: chỉ thêm target validation và generic catalogRead import, giữ phần dispatch thay đổi trước đó. OrdersController, worker files và face-core có dirty edits trước task được giữ nguyên byte (preservation.json). Không đổi branch/commit/stash/reset.

Thêm `service-pricing.js` làm helper thuần giá DB;đã xóa ranker rule cũ không còn caller. Bổ sung `client/vitest.config.js` để panel mới thực sự được chạy test. Historical `training/train.py` bị chặn khi data leakage hoặc nguy cơ overwrite deployed weights. Các test research runtime cũ được đổi sang assertion không thể bật detector lại trong Scan;standalone detector tests vẫn giữ.
