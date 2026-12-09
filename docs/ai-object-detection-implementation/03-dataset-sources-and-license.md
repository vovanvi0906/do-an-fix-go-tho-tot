## Current research recovery note —06/12/2026

The user approved graduation/noncommercial scope; model/data usage must remain RESEARCH_ONLY where NC data is used. Quality gates remain unchanged. Current v2 is NOT EXPORTED/TRAINED:350 new structurally valid images,5 positive manual repairs/13 boxes,2 full-image verified negatives, and a separate1946-row review/rights/quarantine preview. Recomputed grouping found protected/split issues; v4 has24 reserved candidates and is NOT LOCKED. Failed GPU model stays DISABLED; CLIP/customer-confirmation/database-service flow unchanged. Validation-only crop hybrid and640/960 diagnostics executed with tradeoffs, not release qualification. See [current master report](MASTER-IMPLEMENTATION-REPORT.md) and `recovery/codex-evidence/v2-research-quality-audit.json` for authoritative current numbers. Older measurements below are scoped historical evidence.

> **Recovery update:** main Sink training và independent evaluation đã chạy, candidate FAILED và detector DISABLED. Xem [kết quả mới và artifacts](recovery/RECOVERY-REPORT.md). Nội dung dưới đây giữ bằng chứng giai đoạn trước; các null/pending/smoke-only statements là lịch sử.

# Nguồn, license và provenance

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

| Source | Version | Published license | Downloaded images | URL |
|---|---|---|---|---|
| air | 1 | CC BY 4.0 | 254 | https://universe.roboflow.com/sut-nzvsb/air-conditioner-q7pxp/dataset/1 |
| outlet | 1 | CC BY 4.0 | 11204 | https://universe.roboflow.com/outletv2/outlet-4xvv4 |

Cả2archive thực tế có README.dataset.txt ghi CC BY4.0 và data.yaml source metadata. Giữ raw archive, raw files và file-checksum inventory. SourceChecksum/archive SHA ở downloaded-source-manifest.json; bản raw report có checksum từng file. Không ghi signed download URL/token. Download Date là thời điểm retrieval, khác thời điểm export ghi README.

CC BY4.0 công bố không chứng minh đầy đủ quyền gốc cấp từng ảnh, watermark hoặc lineage. Mẫu AIR có nhiều quảng cáo/stock watermark; chưa phê duyệt toàn bộ cho production/training chính thức. Attribution đã ghi cho smoke experiment và model bundle; exporter tạo ATTRIBUTION.json cho dataset mới. Original/augmented counts chính xác UNKNOWN; filename families không được trình bày như số ảnh gốc.

Ultralytics artifact có metadata AGPL-3.0. [Trang license chính thức](https://www.ultralytics.com/license) mô tả lựa chọn AGPL/Enterprise; chưa có quyết định license cho triển khai sản phẩm đóng. Không mua license/cloud hoặc tuyên bố đã đáp ứng production legal review. Dẫn nguồn dataset cùng license khi chia sẻ dữ liệu/output theo điều khoản áp dụng.
