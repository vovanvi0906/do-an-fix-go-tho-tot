# Báo Cáo Đánh Giá Cuối Cùng — FixGo Object Detection V2 (`RESEARCH_ONLY`)

> [!CAUTION]
> **KẾT LUẬN NGHIỆM THU CUỐI CÙNG: KHÔNG ĐẠT (`acceptancePassed = false`) — GIỮ `OBJECT_DETECTOR_ENABLED=false` MẶC ĐỊNH.**
> Mô hình `YOLO V2` (`2dc3ea18...`) cải thiện mạnh độ sạch gợi ý và độ chính xác định vị so với `YOLO V1` và vượt xa `CLIP` hiện tại về nhận diện Top-1 trên 10 class đã học (`68.5%` vs `20.3%/33.1%` trên Fresh Holdout V4), nhưng chưa đạt đồng thời ngưỡng nghiệm thu từng class (`P>=0.85, R>=0.80, mAP50>=0.85, mAP50-95>=0.60`), chỉ phủ `10/66` visual targets của hệ thống (`119/693` dịch vụ), và mang ràng buộc bản quyền `RESEARCH_ONLY`.

## 1. Tóm tắt xác minh dữ liệu & trọng số GPU Export V2
- **Archive V2**: `/home/vanvi/Downloads/fixgo-mc10-gpu-export-20261206T203036228690Z.zip` (`1,767,217,690` bytes, `SHA-256: 8d7b1aea43555eee58c68965973bc2f8c41ae0c67dc739213426e9db96e46156`), `testzip() = None`, `104/104` files khớp `export-manifest.json` (`0` sai lệch).
- **Giải nén chọn lọc**: Bỏ qua `60` checkpoint trung gian `epoch0.pt`..`epoch59.pt` (`1,818.81 MB`), chỉ giải nén `23.77 MB` vào `.detector-data/gpu-imports-v2/8d7b1aea.../` để bảo toàn dung lượng trống (`7.8 GiB` > ngưỡng dự phòng `6.0 GiB`).
- **Đối chiếu Emergency Backup**: `best.pt` (`2dc3ea187ea1f0acdca7c362eb2e2c8c8f4954f3b5ec7d9776f9a85ec8506ead`), `last.pt` (`7b9be40b50af7bad396b54d9f3f0733076dd9f675954d8c00bee11a0f2fa06ba`), `results.csv` (`b9f96425...`), `args.yaml` (`9e1cb133...`) trùng khớp byte-for-byte với `/home/vanvi/Downloads/fixgo-v2-emergency-backup.zip` (`1b8242b9...`).
- **Bản quyền & Lineage**: Khởi tạo từ `yolov8n.pt` (`AGPL-3.0`) -> Stage-2 (`c5b84289...`), huấn luyện trên Dataset V2 (`1,643` ảnh gồm `116` ảnh `CC BY-NC` / `CC BY-NC-SA`, `40` `CC BY-SA`, `1,486` `CC BY 2.0`, `1` `CC0 1.0`). Phạm vi bắt buộc: **`RESEARCH_ONLY`**.

## 2. Phân tích huấn luyện 60 Epochs & Chẩn đoán điểm yếu (`V2 Val`)
- **Huấn luyện Tesla T4**: Hoàn tất `60/60` epochs trong `22.16` phút (`patience=20`). Fitness tốt nhất tại **Epoch 40** (`mAP50=0.6225, mAP50-95=0.4075`). Sau Epoch 40, train loss tiếp tục giảm sâu nhưng `val/box_loss` tăng (`1.306 -> 1.369`) — dấu hiệu overfitting nhẹ do dữ liệu một số class nhỏ còn ít.
- **Kích thước đối tượng quyết định Recall (`V2 Val @ 0.35`)**:
  - `large` (`>=10%` diện tích ảnh): **`81.34%`** (`109/134`)
  - `medium` (`2%-10%`): **`68.69%`** (`68/99`)
  - `small` (`<2%`): chỉ **`23.68%`** (`18/76`) — nguyên nhân trực tiếp khiến `power_outlet` (`0/13 small`), `faucet` (`7/36 small`), và `sink` (`3/16 small`) bị miss nhiều.
- **`air_conditioner`**: Chỉ có `72` ảnh train (`78` boxes) nên `AP50` giảm từ `0.5893` (V1) xuống `0.2717` (V2).

## 3. So sánh V2 Validation (`227` ảnh) & Đánh giá độc lập Fresh Holdout V4 (`577` ảnh)
Trước khi mở V4, ứng viên và ngưỡng được khóa cố định tại [selection-lock-v2.json](file:///home/vanvi/Work/do-an-fix-go-tho-tot/docs/ai-object-detection-implementation/v2-final-evaluation/selection-lock-v2.json) (`version: 80aeab51...`). Sau đó chạy **một lần duy nhất** trên `577` ảnh Fresh Holdout V4 (`508` positive / `922` boxes + `69` OOD negative, `0` trùng lặp với V1/V2/V3).

| Pipeline | Split | macroAP50 | Micro P | Micro R | Top-1 Biz | False Sug Img Rate | OOD FPR | Unknown Rejection | Latency CPU |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **CLIP_full66 (Select)** | V4 (577) | N/A | N/A | N/A | `20.28%` | `38.13%` | `46.38%` | `53.62%` | `76.1 ms` |
| **CLIP_full66 (Top-3 Prod)** | V4 (577) | N/A | N/A | N/A | `33.07%` | `97.57%` | `95.65%` | `4.35%` | `76.1 ms` |
| **YOLO_V1 @ 0.35** | V4 (577) | `0.4775` | `0.5049` | `0.4501` | **`75.39%`** | `17.85%` | `33.33%` | `66.67%` | `52.2 ms` |
| **YOLO_V2 @ 0.35** | V4 (577) | **`0.4810`** | `0.5984` | `0.3959` | `68.50%` | `8.32%` | `18.84%` | `81.16%` | `50.6 ms` |
| **Hybrid DualGate 0.75** | V4 (577) | N/A | **`0.6913`** | `0.3547` | `64.17%` | `2.95%` | `5.80%` | `94.20%` | `128.4 ms` |
| **Hybrid 10Strict** | V4 (577) | N/A | `0.6909` | `0.2885` | `58.07%` | **`1.39%`** | **`2.90%` (`2/69`)** | **`97.10%`** | `128.4 ms` |

- **Ý nghĩa kết quả**:
  1. Trên ảnh có chứa 10 thiết bị mục tiêu, `YOLO_V2` đạt Top-1 gấp **3.4x** `CLIP select` (`68.50%` vs `20.28%`), đồng thời giảm tỷ lệ ảnh gợi ý sai xuống **11.7x** so với `CLIP Top-3` (`8.32%` vs `97.57%`).
  2. `Hybrid_V2_0.35_10Strict` đạt **`OOD FPR = 2.90% <= 5%`** (duy nhất đạt cổng OOD) và kéo tỷ lệ gợi ý sai xuống **`1.39%`**, nâng Precision `refrigerator` lên `100%` (`27/27`).
  3. **Vì sao chưa đạt release production**: V4 có `922` boxes dày đặc với gần một nửa là vật thể nhỏ (`faucet: 173`, `sink: 157`, `power_outlet: 98`, `air_conditioner: 88`). `YOLO_V2` đạt AP50 tốt trên `toilet (0.776)`, `blender (0.737)`, `ceiling_fan (0.673)`, `refrigerator (0.661)` nhưng quá thấp ở `faucet (0.152)`, `air_conditioner (0.177)`, `power_outlet (0.179)`.
  4. **Cảnh báo Fallback Hybrid**: Thử nghiệm thực nghiệm chứng minh tuyệt đối **không** tự động fallback sang CLIP 66 target khi YOLO từ chối ảnh — hành động đó đẩy `OOD FPR` từ `8.7%` lên `78.3% - 95.7%` trên V2 Val.

## 4. Xác minh Catalog DB & Tích hợp An toàn Customer App
- **Read-only DB Verified**: PostgreSQL hiện có `6` danh mục active, `70` đối tượng (`66` visual + `4` phi thị giác), và `693` dịch vụ active. `10` class YOLO ánh xạ chính xác `1:1` sang `10` target active và `119` dịch vụ thật (`100%` từ DB, không tự tạo giá hay chẩn đoán hư hỏng).
- **Trạng thái tích hợp (`CASE B — Safe Experimental Preview`)**:
  - `OBJECT_DETECTOR_ENABLED=false` giữ nguyên mặc định. Production/Default tiếp tục dùng `CLIP ViT-B/32 (66 targets) + manual picker`, **FaceID hoàn toàn không bị đụng chạm**.
  - Đã đóng gói bản preview thử nghiệm cô lập tại `.detector-data/models/fixgo-mc10-v2-experimental/` chỉ mở khi đặt đồng thời `NODE_ENV=development` + `OBJECT_DETECTOR_ENABLED=true` + `OBJECT_DETECTOR_EXPERIMENTAL_PREVIEW=true`, gắn nhãn `EXPERIMENTAL_PREVIEW (RESEARCH_ONLY, 10 thiết bị)` ở AI Service -> Backend -> Customer App `DetectionPreview`.

## 5. Sửa triệt để lỗi đóng gói Colab & Khuyến nghị tiếp theo
1. **Đã sửa triệt để Colab Pipeline**: `v2_colab_package.py` đóng gói đủ `operating_metrics.py` và kiểm tra AST closure; `colab_training.py` đồng bộ `provenance.json`/`runtime.json` sang cả `run_dir` lẫn `persistent_dir`; `colab_export.py` loại `epoch*.pt` và `*.partial` khỏi ZIP export để tránh phình `1.8 GB` và tự phục hồi `provenance.json` từ `package` khi hợp lệ; đã tái tạo `fixgo-v2-gpu-kit-research.zip` (`02d10b08...`) và cập nhật hash vào [multiclass_v2_train_colab.ipynb](file:///home/vanvi/Work/do-an-fix-go-tho-tot/ai-service/training/detection/multiclass_v2_train_colab.ipynb).
2. **Lộ trình đạt Gate V3 Training tiếp theo (nếu huấn luyện lại trong tương lai)**:
   - Tăng kích thước input / tiling (`imgsz=960` hoặc P2 head `yolov8n-p2` / crop zoom) cho các class nhỏ `faucet`, `power_outlet`, `air_conditioner`.
   - Bổ sung ít nhất `150-200` ảnh đa góc cho `air_conditioner` (`hiện chỉ có 72 train`) và thu thập thêm hard negative trong nhà bếp/nhà tắm.
   - Áp dụng **Hybrid 10Strict / Dual-Gate** ở tầng xác nhận OOD để duy trì `OOD FPR <= 5%`.
   - Nếu định thương mại hóa sau này, thay toàn bộ ảnh `CC BY-NC` (`116` ảnh V2) và xem xét kiến trúc license thương mại thay cho `yolov8n` (`AGPL-3.0`).
