# Backend integration

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

Không thêm endpoint. Existing /api/orders/diagnose và diagnose-upload giữ object-first flow. detector-result.js parse optional boxes/confidence/targets, kiểm finite normalizedxyxy/max20instances/max10 targetchoices,UUID/category active từ DB, bỏ forged/inactive targets và canonicalize tên. similarity=null cho detector, detectionConfidence riêng, không đổi semantics CLIP.

Chưa có answers.targetId thì không query dịch vụ để tự chọn. Khách xác nhận target→service query active đúng target/category→khách chọn service; giá từ DB. resolveDiagnosis chỉ thêm branch adapter, không sửa order lifecycle/payment/FaceID. target/service active filters vẫn được66regression tests kiểm. No real order creation; tests fixtures/mocks.

Thay đổi: schema Python optional fields; lifespan loader; recognize detector-first conditional; backend detector-result + resolver; Customer optional types/UI. FastApiAiClient giữ cơ chế transport/timeout cũ. Guard/upload/SSRF checks không vô hiệu hóa. Metadata mới backward-compatible, contract cũ vẫn chạy khi flagfalse.
