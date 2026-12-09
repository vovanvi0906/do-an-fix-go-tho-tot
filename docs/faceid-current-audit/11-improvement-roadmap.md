# Improvement roadmap

Roadmap dựa trên source/test evidence của audit, không mặc định huấn luyện lại. Không có thay đổi nào dưới đây đã được triển khai trong nhiệm vụ audit.

| Ưu tiên / bước | Công việc cụ thể | Đầu ra có thể review | Điều kiện hoàn tất / dependency |
|---|---|---|---|
| P0 — Chốt phạm vi claim | Ghi rõ evaluated vs experimental, proof issuance vs consumption; quyết định enrollment assurance và tách môi trường/DB | Decision record + threat model + trạng thái UI chính xác | Không tuyên bố PAD production/identity verified chỉ từ synthetic smoke; B01/B03/B08 |
| P1 — Sửa regression/contract | Bổ sung provider mock capture-gate test; cập nhật/xóa panel manual review theo API mới; sửa comment Daily/BEFORE | PR implementation riêng, logs 6 cases pass, API/UI tests nối contract | Không chỉ mock API thành công khi endpoint thực tế removed; B04/B05/B13 |
| P1 — Consent/data/key plan | Checkbox explicit mặc định false; notice/version; khóa có custody/rotation/retirement/backup; retention và deletion legacy/cache/replica | UX + runbook + data inventory, deletion/rotation drill cô lập | Không ghi key thật; kế hoạch phù hợp trigger immutable; B06/B07 |
| P1 — Khôi phục metric cũ | Tìm paper version, model/crop/quality/threshold, raw scores/outcomes/pairs và định nghĩa 26,84% | Reproduction bundle hoặc tuyên bố provenance unavailable có giới hạn | Tái tính numerator/denominator; không đoán lỗi; B02 |
| P1 — Protocol/dataset | Tuyển cohort có consent/quyền; bona fide và print/screen/video; identity genuine/impostor theo subject/device/session | Manifest pseudonym/hash, ground truth độc lập, subject-disjoint calibration/held-out | Đáp evaluator và registry minimums; định nghĩa CI phù hợp dữ liệu tương quan; không dùng score làm ground truth |
| P1 — Đánh giá baseline nguyên trạng | Freeze SFace .60 và MN3/crop/quality hiện tại; báo acquisition tách riêng, FMR/FNMR/TAR, PAD từng instrument, latency | Raw deidentified scores + report/ROC/DET/CI + config/hash | Không tuning trên test; ghi FTA và operational FRR/FAR riêng; B01/B02/B12 |
| P2 — Calibration/ablation | Dùng calibration chọn threshold theo FMR/APCER target, so capture/quality/crop/enrollment variants có kiểm soát | Kết quả ablation và threshold selection artifact | Đánh giá cuối một held-out chưa dùng; không hạ threshold chỉ để FNMR đẹp |
| P2 — DB/security integration | Chạy runner disposable được review trong task cho phép DB cô lập; concurrency/rollback/revoke/idempotency/proof-policy changes | DB schema/trigger evidence + passing race/atomic rollback suite | Không project DB; current audit chưa cho phép migrations; B08/B09/B11 |
| P2 — Device pilot | Native/web camera thật, background/kill/offline/401, BEFORE countdown/start, genuine/impostor/attacks | REAL_DEVICE_VERIFIED có device/build/model/config và outcomes | Protocol/data được duyệt, isolated participants/DB; không đồng nhất research APK với Worker production |
| P2 — PAD approval/release | Review đúng artifact/preprocess/crop/report, điền registry Python và allowlist Nest cùng reference qua code review | Approved record, deployment config, rollback/monitoring | Held-out metrics/CI và privacy/key ops đáp mục tiêu; không approval từ smoke |
| P3 — Model decision nếu cần | So candidate licensed model trên cùng held-out; fine-tune chỉ khi có dữ liệu/rights và baseline không đạt | Model comparison, chi phí/latency/rights/security review | Chọn giải pháp từ evidence; thay embedding model cần plan re-enrollment/version và không trộn vector cũ |

**Khi nào giữ model?** Nếu baseline/calibration với capture tốt đáp FMR/FNMR/PAD/latency và CI ở miền FixGo thì giữ YuNet/SFace/MN3, củng cố vận hành. Không có nhu cầu train chỉ vì hiện có một FNMR cũ chưa rõ provenance.

**Khi nào thay/fine-tune?** Nếu held-out đủ dữ liệu cho thấy genuine scores vẫn thấp ở điều kiện chấp nhận được khi duy trì target FMR, hoặc MN3 thất bại theo attack/device ở ngưỡng BPCER chấp nhận được, mới so model/capture strategy khác. Train identity từ đầu không là bước mặc định; PAD single-image yếu với loại attack mới có thể đòi capture/temporal hoặc SDK khác chứ không chỉ train lại. Đây là hướng đánh giá, không khẳng định lỗi model hiện tại.

Tiêu chí hội nghị/release nên được chốt trước thu test data: target security/usability, acquisition/technical failure policy, sample size và uncertainty, phân nhóm điều kiện, licensing/privacy, device E2E và key/deletion operations. Số test pass không thay các tiêu chí này.
