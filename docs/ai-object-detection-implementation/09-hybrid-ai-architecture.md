## Current research recovery note —06/12/2026

The user approved graduation/noncommercial scope; model/data usage must remain RESEARCH_ONLY where NC data is used. Quality gates remain unchanged. Current v2 is NOT EXPORTED/TRAINED:350 new structurally valid images,5 positive manual repairs/13 boxes,2 full-image verified negatives, and a separate1946-row review/rights/quarantine preview. Recomputed grouping found protected/split issues; v4 has24 reserved candidates and is NOT LOCKED. Failed GPU model stays DISABLED; CLIP/customer-confirmation/database-service flow unchanged. Validation-only crop hybrid and640/960 diagnostics executed with tradeoffs, not release qualification. See [current master report](MASTER-IMPLEMENTATION-REPORT.md) and `recovery/codex-evidence/v2-research-quality-audit.json` for authoritative current numbers. Older measurements below are scoped historical evidence.

# Hybrid architecture

Ngày 05/12/2026 — Asia/Ho_Chi_Minh. Nhánh `feat/object-detection-pipeline`.

```mermaid
flowchart LR
 A[Ảnh đã validate/crop] --> G{Feature flag + manifest hợp lệ?}
 G -->|yes| D[YOLO detector một lần load]
 D -->|supported detections| M[Instance boxes + mapped target candidates]
 D -->|empty/unavailable/timeout| C[CLIP object ranking]
 G -->|no| C
 C --> R[Object-first API]
 M --> R
 R --> B[Backend UUID/category active validation]
 B --> U[Khách xác nhận target rồi chọn dịch vụ]
```

Detector trả kết quả hợp lệ thì không gọi thêm CLIP/category classifier trên request đó. Khi detector disabled/unavailable/no supported detection dùng luồng CLIP cũ. Không fuse các score. Candidate identities và object instances có trường riêng; one-to-many target luôn cần xác nhận.

Load duy nhất trong FastAPI lifespan. Manifest hash/task/class/source/license/evaluation/release status được kiểm trước load. Feature flag mặc địnhfalse, không tự promote từ training. Một executor worker,không queue khi BUSY; timeout4s giới hạn chờ response. Timeout không kill native kernel; worker vẫn busy đến khi xong, request khác fallback, process restart nếu native inference treo. Không phải hard real-time guarantee. Flagoff+restart rollback.

Ảnh vẫn đi qua decode_scan_image/SSRF protections hiện có, không thêm unsafe fetch. Face/observer/category artifacts giữ nguyên. Live health hiện objectDetector.DISABLED,CLIP/yolo_cls true.
