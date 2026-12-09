# Hướng dẫn huấn luyện Dataset V2 trên Google Colab GPU (RESEARCH_ONLY)

> [!IMPORTANT]
> **Phạm vi:** `RESEARCH_ONLY`. Giữ nguyên attribution từng ảnh trong `PER-IMAGE-RIGHTS.json` (`RESEARCH_ONLY` trên ảnh NC). Không kích hoạt `OBJECT_DETECTOR_ENABLED` và không đánh giá đè lên Sealed V3.

## 1. Bộ file cần dùng (đã kiểm tra checksum SHA-256)

1. **Notebook Colab V2 (tạo mới, không ghi đè V1):**
   `ai-service/training/detection/multiclass_v2_train_colab.ipynb`
2. **Dataset V2 ZIP (`352.99 MB`, 3,296 files):**
   `.detector-data/multiclass-v2-research/fixgo-multiclass-colab-v2-research.zip`
   - SHA-256: `f626f6ead0bc04bf796ea33f5d98fb62e5a3d5af57d7ae64cfe817ad0ce2a0a6`
   - Gồm `1,643` ảnh (`1,493` positive 10 class + `150` verified negatives; `train=1,179`, `val=227`, `test=237` group-disjoint), `data.yaml`, `class-mapping.json`, `PER-IMAGE-RIGHTS.json`, `LICENSE-SUMMARY.json`, `checksums.sha256`, `config/v2-gpu-train-config.json`.
   - Cell train trên Colab **chỉ truyền `train` và `val`** (`images/test` bị khóa, không tham gia train/val).
3. **GPU Kit ZIP (`6.50 MB`):**
   `.detector-data/multiclass-v2-research/fixgo-v2-gpu-kit-research.zip`
   - SHA-256: `8c881e95aff0e0bba137dd8ac88a7fbf9369f7d97df0f6784ed6997e91560b71`
   - Chứa checkpoint khởi tạo 10 class `stage2-best.pt` (`c5b84289...`) và cấu hình `v2-gpu-train-config.json` (`epochs=60, patience=20, imgsz=640, batch=16, freeze=0, optimizer=AdamW, lr0=0.0005, lrf=0.05, cos_lr=True, mosaic=0.3, scale=0.25`).

## 2. Các bước thực hiện trên Google Colab (GPU miễn phí)

1. Truy cập https://colab.research.google.com và chọn **File > Upload notebook** -> chọn `ai-service/training/detection/multiclass_v2_train_colab.ipynb`.
2. Trên thanh menu, chọn **Runtime > Change runtime type > Hardware accelerator: T4 GPU** -> **Save**.
3. Chọn **Runtime > Run all** (hoặc chạy tuần tự từng cell):
   - **Cell 1:** Kiểm tra `nvidia-smi` và cài đúng `ultralytics==8.4.188`, `pyyaml==6.0.3`.
   - **Cell 2:** Khi Colab hỏi upload, tải lên đồng thời cả 2 file:
     - `fixgo-multiclass-colab-v2-research.zip`
     - `fixgo-v2-gpu-kit-research.zip`
     *(Hoặc upload sẵn 2 file này vào `/content/` trước khi chạy; chấp nhận quyền Google Drive để tự lưu checkpoint mỗi epoch tại `/content/drive/MyDrive/FixGo/mc10-gpu-v2-research`).*
   - **Cell 4–5:** Tự động kiểm tra toàn bộ SHA-256 của cả 2 ZIP và 3,293 file trong `checksums.sha256`. Nếu runtime bị ngắt giữa chừng, chạy lại notebook với cùng thư mục Drive sẽ **resume đúng optimizer & epoch** từ `last.pt`.
   - **Cell 7–11:** Huấn luyện trên GPU T4 -> chọn operating threshold tối ưu trên `val` (`macro-F1`) -> đóng gói & tự động tải về `fixgo-mc10-gpu-export-*.zip`.

## 3. Bước tiếp theo sau khi Colab tải file export về máy

1. Giữ nguyên Sealed V3 (`không chạy lại`).
2. Nhờ agent nhập `fixgo-mc10-gpu-export-*.zip` (`test_gpu_intake` contract), khóa Fresh Holdout V4 hoàn chỉnh (`>=50/class + OOD` độc lập), đánh giá 1 lần trên V4 và đối chiếu release gates trước khi xem xét bật detector cho Customer App FixGo.
