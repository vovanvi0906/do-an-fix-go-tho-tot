# GPU V2 Training & Per-Class Failure Analysis (`V2 Validation Only`)

> [!NOTE]
> Mọi phân tích trong tài liệu này chỉ dựa trên `results.csv` của quá trình huấn luyện GPU V2 và tập `val` của Dataset V2 (`227` ảnh, `309` ground-truth boxes, `23` ảnh OOD/negative). Không mở Fresh Holdout V4 ở bước này.

## 1. Tổng hợp đường học 60 epochs (`results.csv`)
- **Cấu hình**: Warm start từ Stage-2 (`c5b84289...`), `freeze=0`, `AdamW`, `lr0=0.0005`, `lrf=0.05`, `cos_lr=true`, `warmup_epochs=2.0`, `mosaic=0.3`, `close_mosaic=10`, `batch=16`, `imgsz=640`, `patience=20`.
- **Thời gian chạy**: `60/60` epochs trong `1,329.44s` (`22.16` phút) trên `Tesla T4` (`CUDA 13.0`).
- **Best Fitness Epoch**: **Epoch 40** (`fitness = 0.4290`, `P = 0.6618`, `R = 0.6149`, `mAP50 = 0.6225`, `mAP50-95 = 0.4075`).
- **Best mAP50 Epoch**: **Epoch 52** (`mAP50 = 0.6353`).
- **Lowest Total Val Loss Epoch**: **Epoch 39** (`val_box + val_cls + val_dfl = 4.0248`).

| Epoch | LR (`pg0`) | Train Box / Cls / DFL | Val Box / Cls / DFL | Val P | Val R | Val mAP50 | Val mAP50-95 |
|---:|---:|---|---|---:|---:|---:|---:|
| 1 | `0.000247` | `1.306 / 1.633 / 1.574` | `1.315 / 1.470 / 1.531` | `0.6685` | `0.5582` | `0.6035` | `0.3676` |
| 10 | `0.000474` | `1.112 / 1.228 / 1.368` | `1.347 / 1.469 / 1.531` | `0.6448` | `0.5062` | `0.5336` | `0.3330` |
| 20 | `0.000392` | `0.997 / 0.981 / 1.274` | `1.324 / 1.394 / 1.517` | `0.6862` | `0.5224` | `0.5736` | `0.3576` |
| 30 | `0.000275` | `0.847 / 0.794 / 1.170` | `1.363 / 1.248 / 1.592` | `0.7607` | `0.5489` | `0.6194` | `0.3976` |
| **40 (Best)** | `0.000155` | `0.751 / 0.644 / 1.087` | `1.306 / 1.206 / 1.540` | `0.6618` | `0.6149` | `0.6225` | **`0.4075`** |
| 50 | `0.000063` | `0.671 / 0.586 / 1.052` | `1.402 / 1.222 / 1.647` | `0.7422` | `0.6059` | `0.6340` | `0.3906` |
| 60 | `0.000025` | `0.584 / 0.428 / 0.984` | `1.369 / 1.196 / 1.629` | `0.6892` | `0.5968` | `0.6177` | `0.4004` |

### Chẩn đoán Overfitting & Giới hạn dữ liệu
- **Overfitting tăng sau Epoch 40**: Từ Epoch 1 đến Epoch 60, train loss giảm liên tục (`box 1.31 -> 0.58`, `cls 1.63 -> 0.43`, `dfl 1.57 -> 0.98`), nhưng `val/box_loss` tăng từ `1.306` (Ep 40) lên `1.369` (Ep 60) và `val/dfl_loss` tăng từ `1.540` lên `1.629` sau khi tắt mosaic ở 10 epoch cuối (`close_mosaic=10`).
- **Tái lập chuẩn xác phần cứng**: Chạy `YOLO(best.pt).val(...)` cục bộ trên CPU cho ra `macroAP50 = 0.6280`, `macroAP50-95 = 0.3979`, và tại `conf=0.35`: `micro Precision = 0.7588`, `micro Recall = 0.6311`, `micro F1 = 0.6890`, `macro F1 = 0.6279`, `fpImgs = 7/23` — khớp hoàn toàn `run/validation-policy.json` trên Colab Tesla T4.

## 2. Phân tích từng class trên V2 Validation (`conf=0.35`, `IoU >= 0.5`)

| Class | Train Imgs / Boxes | Val Imgs / Boxes | P@0.35 | R@0.35 | F1@0.35 | AP50 | AP50-95 | TP / FP / FN | Nguyên nhân lỗi chính |
|---|---:|---:|---:|---:|---:|---:|---:|---|---|
| `ceiling_fan` | `305 / 344` | `57 / 57` | `0.9000` | `0.9474` | `0.9231` | `0.9778` | `0.6868` | `54 / 6 / 3` | 5 duplicate/low-IoU FP, 1 OOD FP |
| `blender` | `86 / 95` | `15 / 15` | `0.9231` | `0.8000` | `0.8571` | `0.9138` | `0.6854` | `12 / 1 / 3` | Openverse recall thấp (`1/4`), 1 OOD FP |
| `microwave` | `128 / 130` | `23 / 23` | `0.8636` | `0.8261` | `0.8444` | `0.8742` | `0.5105` | `19 / 3 / 4` | 2 completely missed, 2 duplicate/poor-IoU FP |
| `refrigerator` | `135 / 144` | `30 / 30` | `0.9167` | `0.7333` | `0.8148` | `0.8449` | `0.5783` | `22 / 2 / 8` | 6 completely missed (COCO small/med `1/5`) |
| `washing_machine` | `154 / 289` | `44 / 49` | `0.7451` | `0.7755` | `0.7600` | `0.7670` | `0.5243` | `38 / 13 / 11` | 7 missed, 7 background FP, 3 OOD FP |
| `toilet` | `100 / 100` | `24 / 24` | `0.6296` | `0.7083` | `0.6667` | `0.7160` | `0.3846` | `17 / 10 / 7` | 5 duplicate FP, 3 bg FP, 1 OOD FP |
| `sink` | `166 / 186` | `33 / 38` | `0.7826` | `0.4737` | `0.5902` | `0.4831` | `0.2465` | `18 / 5 / 20` | 18 missed (`small` `3/16 = 18.8%`) |
| `power_outlet` | `140 / 169` | `18 / 19` | `0.5714` | `0.2105` | `0.3077` | `0.2884` | `0.1657` | `4 / 3 / 15` | **`small 0/13 = 0%`**, COCO `0/8`, 12 missed |
| `air_conditioner` | `72 / 78` | `11 / 11` | `0.4000` | `0.1818` | `0.2500` | `0.2717` | `0.1179` | `2 / 3 / 9` | Thiếu mẫu train (`72`), `openverse 0/5`, 6 missed, 2 IoU<0.5 |
| `faucet` | `176 / 214` | `36 / 43` | `0.3600` | `0.2093` | `0.2647` | `0.1425` | `0.0785` | `9 / 16 / 34` | `small 7/36`, 24 missed, 7 IoU<0.5, 8 dup FP, 3 OOD FP |

## 3. Phân tích kích thước đối tượng (`Overall Scale Recall @ 0.35`)
- **Small (`area < 2%` khung hình)**: `18 / 76 = 23.68%` recall — nút thắt cổ chai lớn nhất khiến `power_outlet` (`0/13`), `faucet` (`7/36`), và `sink` (`3/16`) tụt mạnh.
- **Medium (`2% <= area < 10%`)**: `68 / 99 = 68.69%` recall.
- **Large (`area >= 10%`)**: `109 / 134 = 81.34%` recall.

## 4. Nhầm lẫn giữa các class & Báo động OOD
- Hai cặp nhầm lẫn trực tiếp (`IoU >= 0.3`): `faucet <-> sink` (`2` ca `truth=faucet, pred=sink` + `1` FP ngược lại — vì vòi gắn liền bồn rửa) và `ceiling_fan -> toilet` (`2` ca).
- **OOD Negative Leakage**: Trên `23` ảnh negative trong V2 Val, `YOLO V2 @ 0.35` vẫn phát sinh False Positive ở `7/23` ảnh (`30.43%`), vượt rất xa ngưỡng mục tiêu `<= 5%` (`washing_machine: 3`, `faucet: 3`, `blender: 1`, `ceiling_fan: 1`, `toilet: 1`), chứng minh không thể dùng ngưỡng cố định thuần YOLO để kiểm soát OOD.

## 5. Biểu đồ huấn luyện & ma trận nhầm lẫn đính kèm
- Đường cong huấn luyện 60 epochs: [results.png](file:///home/vanvi/Work/do-an-fix-go-tho-tot/docs/ai-object-detection-implementation/v2-final-evaluation/charts/results.png)
- Precision-Recall Curve: [BoxPR_curve.png](file:///home/vanvi/Work/do-an-fix-go-tho-tot/docs/ai-object-detection-implementation/v2-final-evaluation/charts/BoxPR_curve.png)
- F1 Confidence Curve: [BoxF1_curve.png](file:///home/vanvi/Work/do-an-fix-go-tho-tot/docs/ai-object-detection-implementation/v2-final-evaluation/charts/BoxF1_curve.png)
- Normalized Confusion Matrix: [confusion_matrix_normalized.png](file:///home/vanvi/Work/do-an-fix-go-tho-tot/docs/ai-object-detection-implementation/v2-final-evaluation/charts/confusion_matrix_normalized.png)
- Dữ liệu chi tiết: [per-class-analysis.json](file:///home/vanvi/Work/do-an-fix-go-tho-tot/docs/ai-object-detection-implementation/v2-final-evaluation/per-class-analysis.json)
