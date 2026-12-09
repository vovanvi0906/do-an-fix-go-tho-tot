# Model Comparison & Hybrid Optimization (`V2 Validation Only`)

> [!IMPORTANT]
> So sánh có kiểm soát trên **cùng tập V2 Validation (`227` ảnh: `204` positive với `309` ground-truth boxes, `23` OOD negative)**. Không chạm V2 Test, V3 hoặc Fresh Holdout V4 trong bước tối ưu này.

## 1. Kiểm tra công bằng & Leakage (`Fairness Audit`)
- **YOLO V1 vs V2 trên V2 Val (`227` ảnh)**: `0` ảnh và `0` connected-group của V2 Val nằm trong `train` của V1 (`V1_TRAIN_VS_V2_VAL_GROUP_OVERLAP = 0`). `150` ảnh trùng `V1 val`, và **`77` ảnh (`61` pos + `16` neg)** hoàn toàn chưa từng xuất hiện trong toàn bộ Dataset V1 (`V1-unseen subset`).
- **Lưu ý sai số thiết kế (`Caveat`)**: `YOLO V2` đã dùng `V2 Val` cho early stopping và chọn threshold `0.35`. Vì vậy V2 Val dùng để chọn/so sánh ứng viên; khả năng tổng quát hóa độc lập được kiểm chứng một lần duy nhất trên Fresh Holdout V4 sau Selection Lock.
- **Khác biệt phạm vi target**: `CLIP Full-Catalog` phục vụ **66 visual targets** trong DB; nhóm `YOLO 10-class` chỉ bao phủ **10 classes / 10 targets** (`~15%` catalog visual).

## 2. Kết quả mức mô hình (`Box-level IoU >= 0.5`, V2 Val `227` ảnh)

| Pipeline | macroAP50 | macroAP50-95 | Micro P@0.35 | Micro R@0.35 | Micro F1 | Macro F1 | OOD FP Imgs (`/23`) | CPU Mean Lat (ms) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **CLIP_full66** + `YOLOv8n-cls` | N/A | N/A | N/A | N/A | N/A | N/A | N/A | `72.6` (`cls` ~45) |
| **YOLO_V1 @ 0.35** | `0.6442` | `0.3827` | `0.6341` | `0.6731` | `0.6531` | `0.6276` | `10 / 23` (`43.5%`) | `47.9` |
| **YOLO_V2 @ 0.35 (Primary)** | `0.6280` | **`0.3979`** | `0.7588` | `0.6311` | **`0.6890`** | **`0.6279`** | `7 / 23` (`30.4%`) | `48.0` (`12.6` T4) |
| **Hybrid_V2_0.35_10Strict** | N/A | N/A | **`0.8278`** | `0.4822` | `0.6094` | N/A | **`2 / 23` (`8.7%`)** | `120.6` |
| **Hybrid_V2_0.35_DualGate_0.75** | N/A | N/A | `0.8160` | `0.5599` | `0.6641` | N/A | `4 / 23` (`17.4%`) | `120.6` |

> [!NOTE]
> `YOLOv8n-cls` (`ai-service/weights/yolov8n-cls-fixgo.pt`) chỉ đạt category top-1 **`61/204 = 29.90%`** trên V2 Val positives, xác nhận việc giữ mô hình này ở vai trò telemetry tham khảo.

## 3. Kết quả mức nghiệp vụ (`Business & Catalog Retrieval`, `227` ảnh)

| Pipeline | Top-1 Hit (`204`) | Top-3 Hit (`204`) | All Exp Avail | False Sug Img Rate (`227`) | Unknown Rejection (`23`) | OOD FPR | DB Map Acc |
|---|---:|---:|---:|---:|---:|---:|---:|
| **CLIP_full66 (Auto-select only)** | `25.00%` | `25.00%` | `20.59%` | `44.49%` | `21.74%` | `78.26%` | `34.87%`* |
| **CLIP_full66 (Top-3 Prod Cands)** | `32.35%` | `62.25%` | `52.45%` | `96.92%` | `4.35%` | `95.65%` | `30.18%`* |
| **CLIP_10class (Auto-select)** | `64.22%` | `64.22%` | `50.49%` | `11.45%` | `52.17%` | `47.83%` | `100.0%` |
| **YOLO_V1 @ 0.35** | `88.24%` | `89.22%` | `77.94%` | `16.30%` | `56.52%` | `43.48%` | `100.0%` |
| **YOLO_V2 @ 0.35 (Locked Primary)** | `87.25%` | `87.25%` | `71.08%` | `7.49%` | `69.57%` | `30.43%` | `100.0%` |
| **Hybrid_V2_0.35_10Strict** | `75.00%` | `75.00%` | `57.35%` | **`2.64%`** | **`91.30%`** | **`8.70%`** | `100.0%` |
| **Hybrid_V2_0.35_DualGate_0.75** | `81.86%` | `81.86%` | `64.22%` | `3.96%` | `82.61%` | `17.39%` | `100.0%` |

*\*Ghi chú DB Map Acc trên CLIP full66: `business_metrics.py` tính `t in services_by_target` trên `target-services-readonly.json` hoặc target có dịch vụ active; cả 10 target của YOLO có 100% dịch vụ active.*

### Kiểm chứng trên tập con V1-Unseen (`77` ảnh: `61` pos, `16` OOD)
- **CLIP_full66 (Select / Top-3)**: Top-1 `42.62%` / `52.46%`, False Sug Img `35.06%` / `97.40%`, Unknown Rejection `25.00%` / `6.25%`.
- **YOLO_V1 @ 0.35**: Top-1 `81.97%`, False Sug Img `20.78%`, Unknown Rejection `62.50%`.
- **YOLO_V2 @ 0.35**: Top-1 **`81.97%`**, False Sug Img **`10.39%`** (giảm một nửa so với V1), Unknown Rejection **`75.00%`**.
- **Hybrid_V2_0.35_10Strict**: Top-1 `70.49%`, False Sug Img **`3.90%`**, Unknown Rejection **`93.75%`** (`15/16`).

## 4. Kết luận tối ưu Hybrid & Khóa lựa chọn (`Phase 05 Lock`)
1. **Không fallback tự động sang CLIP khi YOLO trả rỗng trên 10 class**: Thử nghiệm thực tế chứng minh `+clipRecFB` / `+clipCandsFB` làm `OOD FPR` vọt từ `8.70%` lên **`78.26% – 95.65%`** do CLIP nhận nhầm ảnh OOD.
2. **Đánh đổi tối ưu Hybrid**:
   - `YOLO_V2 @ 0.35` đạt `Top-1 = 87.25%` và `Micro-F1 = 0.6890` (vượt CLIP hiện tại +54.9 điểm Top-1), nên được khóa làm **Primary Candidate** để đánh giá cổng nghiệm thu trên V4.
   - `Hybrid_V2_0.35_10Strict` và `Hybrid_V2_0.35_DualGate_0.75` được khóa đồng thời trong [selection-lock-v2.json](file:///home/vanvi/Work/do-an-fix-go-tho-tot/docs/ai-object-detection-implementation/v2-final-evaluation/selection-lock-v2.json) để chạy đối chứng đúng một lần trên Fresh Holdout V4.
