# Fresh Holdout V4 — One-Shot Independent Evaluation Report (`RESEARCH_ONLY`)

> [!CAUTION]
> **KẾT QUẢ NGHIỆM THU: KHÔNG ĐẠT (`acceptancePassed = false`)**. Toàn bộ `10/10` class chưa đạt đồng thời ngưỡng tối thiểu (`Precision >= 0.85, Recall >= 0.80, mAP50 >= 0.85, mAP50-95 >= 0.60`), `YOLO V2` standalone có `OOD FPR = 18.84% > 5%`, phạm vi detector mới phủ `10/66` visual targets (`119/693` services), và dữ liệu mang ràng buộc `RESEARCH_ONLY`. Mô hình **KHÔNG** được kích hoạt cho production.

## 1. Xác minh tính độc lập & Sổ cái đánh giá một lần
- **Holdout Manifest**: `.detector-data/fresh-independent-v4-locked.json` (`version: e42ce76458dd9cba00869a4dcbc055c55baa6db7138da6f6432d0cd59c41fc4b`, `SHA-256: ccc596bde174e82bdd54c438b134beb2731e419ac840041132bd610bfda793b7`).
- **Selection Lock trước đánh giá**: [selection-lock-v2.json](file:///home/vanvi/Work/do-an-fix-go-tho-tot/docs/ai-object-detection-implementation/v2-final-evaluation/selection-lock-v2.json) (`version: 80aeab519b69efc81e1cf7a5927adfb1bd79ec9b311fd348d1de55cc1fd3044d`), khóa trước khi mở bất kỳ ảnh V4 nào (`v4ModelInferencePerformedAtLock = false`).
- **Quy mô tập V4**: `577` ảnh (`508` ảnh positive chứa `922` boxes + `69` ảnh OOD negative), `0` giao cắt với V1 + V2 + Sealed V3, kiểm tra trực tiếp không trùng `sha256`/`leakageGroup` giữa `test` và `ood`.
- **Disclosure Ledger**: Đã ghi nhận một lần duy nhất trong `.detector-data/fresh-disclosure-ledger/disclosed-images.json` tại `2026-12-06T22:07:50.151956+00:00` cho `best.pt` (`2dc3ea18...`). *Ghi chú kỹ thuật*: lần chạy đầu dừng tại bước `export_dataset` (`CROSS_SPLIT_LEAKAGE:lineage` vì hai ảnh Wikimedia Commons ở `test` và `ood` chia sẻ base URL `commons.wikimedia.org/w/index.php`) trước khi đọc pixel/nạp model; đánh giá thực thi một lần hoàn tất sau đó với `test` và `ood` đã kiểm tra zero `leakageGroup` overlap.

## 2. Kết quả mức mô hình trên Fresh Holdout V4 (`577` ảnh, `conf=0.35`)

### 2.1 Bảng tổng quan các ứng viên đã khóa

| Pipeline | macroAP50 | macroAP50-95 | Micro P (`95% CI`) | Micro R (`95% CI`) | Micro F1 | OOD FP Imgs (`/69`) | OOD FPR (`95% CI`) | Mean CPU (ms) |
|---|---:|---:|---|---|---|---|---|---:|
| **YOLO_V1 @ 0.35** | `0.4775` | **`0.2500`** | `0.5049` `[0.471, 0.539]` | `0.4501` `[0.418, 0.482]` | `0.4759` | `23 / 69` | `33.33%` `[23.4, 45.1]` | `52.2` |
| **YOLO_V2 @ 0.35 (Primary)** | **`0.4810`** | `0.2281` | `0.5984` `[0.559, 0.637]` | `0.3959` `[0.365, 0.428]` | `0.4765` | `13 / 69` | `18.84%` `[11.4, 29.6]` | `50.6` |
| **Hybrid_V2_0.35_DualGate_0.75** | N/A | N/A | **`0.6913`** `[0.648, 0.731]` | `0.3547` `[0.324, 0.386]` | `0.4688` | `4 / 69` | `5.80%` `[2.3, 14.0]` | `128.4` |
| **Hybrid_V2_0.35_10Strict** | N/A | N/A | `0.6909` `[0.643, 0.735]` | `0.2885` `[0.260, 0.319]` | `0.4070` | **`2 / 69`** | **`2.90%` `[0.8, 10.0]` PASS** | `128.4` |

### 2.2 Kết quả từng class của Primary Candidate (`YOLO_V2 @ 0.35`, `922` boxes)

| Class | GT Boxes | TP | FP | FN | Precision (`95% CI`) | Recall (`95% CI`) | AP50 | AP50-95 | Gate |
|---|---:|---:|---:|---:|---|---|---:|---:|---|
| `toilet` | `60` | `47` | `30` | `13` | `0.6104` `[0.499, 0.712]` | **`0.7833`** `[0.664, 0.869]` | **`0.7762`** | **`0.4260`** | FAIL |
| `blender` | `52` | `33` | `12` | `19` | `0.7333` `[0.590, 0.840]` | `0.6346` `[0.499, 0.752]` | `0.7369` | `0.3795` | FAIL |
| `ceiling_fan` | `68` | `48` | `22` | `20` | `0.6857` `[0.570, 0.782]` | `0.7059` `[0.589, 0.801]` | `0.6732` | `0.2786` | FAIL |
| `refrigerator` | `68` | `40` | `12` | `28` | **`0.7692`** `[0.639, 0.863]` | `0.5882` `[0.470, 0.697]` | `0.6609` | `0.3798` | FAIL |
| `microwave` | `83` | `47` | `15` | `36` | `0.7581` `[0.639, 0.848]` | `0.5663` `[0.459, 0.668]` | `0.6159` | `0.3059` | FAIL |
| `washing_machine` | `75` | `28` | `13` | `47` | `0.6829` `[0.530, 0.804]` | `0.3733` `[0.273, 0.487]` | `0.4433` | `0.1822` | FAIL |
| `sink` | `157` | `56` | `51` | `101` | `0.5234` `[0.430, 0.616]` | `0.3567` `[0.286, 0.434]` | `0.3964` | `0.1344` | FAIL |
| `power_outlet` | `98` | `20` | `22` | `78` | `0.4762` `[0.334, 0.623]` | `0.2041` `[0.136, 0.294]` | `0.1785` | `0.0627` | FAIL |
| `air_conditioner` | `88` | `11` | `13` | `77` | `0.4583` `[0.279, 0.649]` | `0.1250` `[0.071, 0.210]` | `0.1767` | `0.0735` | FAIL |
| `faucet` | `173` | `35` | `55` | `138` | `0.3889` `[0.295, 0.492]` | `0.2023` `[0.149, 0.268]` | `0.1522` | `0.0584` | FAIL |

*(So sánh trên Hybrid: `Hybrid_V2_0.35_10Strict` nâng Precision lên `1.0000 (27/27)` với `refrigerator`, `0.8824 (30/34)` với `blender`, và giảm tổng OOD FP từ `13/69` xuống **`2/69 (2.90%)`**).*

## 3. So sánh mức nghiệp vụ trên Fresh Holdout V4 (`577` ảnh)

| Pipeline | Top-1 Hit (`508`) | Top-3 Hit (`508`) | All Exp Avail | False Sug Img Rate (`577`) | Unknown Rejection (`69`) | OOD FPR | Mean Lat (ms) |
|---|---:|---:|---:|---:|---:|---:|---:|
| **CLIP_full66 (Select Only)** | `20.28%` | `20.28%` | `16.14%` | `38.13%` | `53.62%` | `46.38%` | `76.1` |
| **CLIP_full66 (Top-3 Prod)** | `33.07%` | `63.78%` | `47.83%` | **`97.57%`** | `4.35%` | `95.65%` | `76.1` |
| **YOLO_V1 @ 0.35** | **`75.39%`** | **`76.57%`** | **`56.30%`** | `17.85%` | `66.67%` | `33.33%` | `52.2` |
| **YOLO_V2 @ 0.35 (Primary)** | `68.50%` | `68.90%` | `50.00%` | `8.32%` | `81.16%` | `18.84%` | `50.6` |
| **Hybrid_V2_0.35_DualGate_0.75** | `64.17%` | `64.37%` | `43.90%` | `2.95%` | `94.20%` | `5.80%` | `128.4` |
| **Hybrid_V2_0.35_10Strict** | `58.07%` | `58.07%` | `36.02%` | **`1.39%`** | **`97.10%`** | **`2.90%`** | `128.4` |

- `YOLOv8n-cls` category top-1 trên `508` ảnh positive V4: `177/508 = 34.84%`.

## 4. Giải thích chênh lệch V2 Val (`0.6280` AP50) vs V4 Holdout (`0.4810` AP50)
1. **Dịch chuyển tỷ trọng class khó & mật độ vật thể**: V4 có trung bình `1.81` box/ảnh (`922/508`) so với `1.51` box/ảnh ở V2 Val (`309/204`), với gần một nửa ground-truth boxes thuộc về các chi tiết nhỏ khó bắt (`faucet: 173`, `sink: 157`, `power_outlet: 98`, `air_conditioner: 88`).
2. **Đánh đổi Precision–Recall V2 vs V1**: `YOLO_V2` cải thiện mạnh độ sạch dự đoán (`Micro P: 0.505 -> 0.598`, `False Sug Img Rate: 17.85% -> 8.32%`, `OOD FPR: 33.3% -> 18.8%`) nhưng mất recall trên các class nhỏ/thiếu mẫu (`washing_machine`, `microwave`, `refrigerator`). `Hybrid_V2_0.35_10Strict` giải quyết triệt để an toàn OOD (`2.90% <= 5%`) bằng kiểm chứng crop CLIP, đổi lại giảm recall thêm `~10.7` điểm.
3. **Artifacts & Biểu đồ V4**: [v4-evaluation-results.json](file:///home/vanvi/Work/do-an-fix-go-tho-tot/docs/ai-object-detection-implementation/v2-final-evaluation/v4-evaluation-results.json), [confusion_matrix_normalized.png](file:///home/vanvi/Work/do-an-fix-go-tho-tot/docs/ai-object-detection-implementation/v2-final-evaluation/v4-plots/confusion_matrix_normalized.png), [BoxPR_curve.png](file:///home/vanvi/Work/do-an-fix-go-tho-tot/docs/ai-object-detection-implementation/v2-final-evaluation/v4-plots/BoxPR_curve.png), [BoxF1_curve.png](file:///home/vanvi/Work/do-an-fix-go-tho-tot/docs/ai-object-detection-implementation/v2-final-evaluation/v4-plots/BoxF1_curve.png).
