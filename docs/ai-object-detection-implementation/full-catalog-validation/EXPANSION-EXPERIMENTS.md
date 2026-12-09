# Expansion experiments

| Candidate | Raw Top-1 | Raw Top-3 | Accepted Top-1 precision | Accepted Top-3 availability | Coverage | OOD FPR | CPU p95 ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| A_baseline | 74.65% | 90.32% | 72.87% | 69.59% | 73.27% | 27.88% | 67.0 |
| B_prompt_ensemble | 69.59% | 88.02% | 86.32% | 50.69% | 53.46% | 0.96% | 67.0 |
| C_subtype_prompt | 71.43% | 91.71% | 80.29% | 54.84% | 58.99% | 8.65% | 67.2 |
| D_nearest | 50.69% | 66.36% | 62.50% | 38.71% | 52.07% | 14.42% | 67.0 |
| D_prototype | 53.46% | 69.12% | 75.81% | 45.62% | 53.92% | 6.73% | 67.0 |
| D_topk | 53.46% | 66.82% | 69.50% | 46.54% | 60.37% | 9.62% | 67.1 |
| D_subtype | 54.38% | 67.28% | 72.59% | 47.00% | 56.68% | 11.54% | 67.0 |
| D_text_same_vocabulary | 66.82% | 77.88% | 83.97% | 52.53% | 58.99% | 2.88% | 67.0 |
| E_text_image | 69.59% | 88.02% | 84.33% | 57.14% | 59.91% | 3.85% | 67.1 |
| A_calibrated | 74.65% | 90.32% | 87.41% | 58.06% | 60.83% | 2.88% | 67.0 |

## Confidence intervals và false suggestions

| Candidate | Raw Top-1 Wilson95 | Macro Top-1 bootstrap95 | Accepted precision Wilson95 | Coverage Wilson95 | OOD FPR Wilson95 | FSR primary proxy | Accepted Top-3 precision |
|---|---|---|---|---|---|---:|---:|
| A_baseline | 74.65% [68.47%, 79.98%] | 66.95% [56.83%, 77.03%] | 72.87% [66.11%, 78.72%] | 73.27% [67.02%, 78.72%] | 27.88% [20.17%, 37.17%] | 58.57% | 80.32% |
| B_prompt_ensemble | 69.59% [63.17%, 75.32%] | 62.84% [52.34%, 72.78%] | 86.32% [78.94%, 91.40%] | 53.46% [46.82%, 59.98%] | 0.96% [0.17%, 5.25%] | 24.61% | 94.02% |
| C_subtype_prompt | 71.43% [65.09%, 77.03%] | 63.71% [52.66%, 73.85%] | 80.29% [72.84%, 86.09%] | 58.99% [52.34%, 65.32%] | 8.65% [4.62%, 15.63%] | 30.22% | 86.86% |
| D_nearest | 50.69% [44.09%, 57.27%] | 25.05% [14.93%, 35.28%] | 62.50% [53.86%, 70.41%] | 52.07% [45.45%, 58.63%] | 14.42% [8.94%, 22.44%] | 25.86% | 65.62% |
| D_prototype | 53.46% [46.82%, 59.98%] | 29.12% [19.09%, 39.82%] | 75.81% [67.57%, 82.50%] | 53.92% [47.27%, 60.42%] | 6.73% [3.30%, 13.25%] | 24.30% | 79.84% |
| D_topk | 53.46% [46.82%, 59.98%] | 29.26% [18.88%, 40.80%] | 69.50% [61.47%, 76.50%] | 60.37% [53.73%, 66.64%] | 9.62% [5.31%, 16.80%] | 32.40% | 71.63% |
| D_subtype | 54.38% [47.73%, 60.87%] | 28.92% [18.50%, 39.40%] | 72.59% [64.52%, 79.41%] | 56.68% [50.03%, 63.10%] | 11.54% [6.72%, 19.09%] | 26.79% | 75.56% |
| D_text_same_vocabulary | 66.82% [60.31%, 72.74%] | 42.32% [30.66%, 54.04%] | 83.97% [76.73%, 89.27%] | 58.99% [52.34%, 65.32%] | 2.88% [0.99%, 8.14%] | 24.30% | 87.02% |
| E_text_image | 69.59% [63.17%, 75.32%] | 62.84% [52.34%, 72.78%] | 84.33% [77.23%, 89.52%] | 59.91% [53.27%, 66.20%] | 3.85% [1.51%, 9.47%] | 31.46% | 92.54% |
| A_calibrated | 74.65% [68.47%, 79.98%] | 66.95% [56.83%, 77.03%] | 87.41% [80.76%, 91.99%] | 60.83% [54.20%, 67.08%] | 2.88% [0.99%, 8.14%] | 27.10% | 93.33% |

Raw Top-k tính trên mọi positive trước rejection. Accepted precision = positive đúng / mọi ảnh đã accepted, bao gồm false accept OOD trong mẫu số. Coverage = positive có candidate / mọi positive. Accepted Top-3 availability = positive có UUID đúng trong danh sách sau gate / mọi positive. `autoSelectedTargetId` chỉ là tên field nghiên cứu, không có hành động tự chọn cho khách hàng.

Tất cả operating points nằm trong `evidence/calibration-results.json`; selected threshold/margin, prompt hash, fusion scale/alpha, code hashes và timestamps nằm trong `selection-lock.json`. Không sửa các file inference sau lock. `analysis.json` chỉ tính thống kê, không tuning.

Reference index: 31 UUID, 217 vectors ×512 float32; 129 vector cũ giữ nguyên và 88 embedding mới có cache. Cache rebuild 217/217 không cần image inference. Fusion alpha=1; selected D=prototype.

## Batch tracker

| Batch | Kind | Target IDs | Ref | Cal | Test | Trạng thái |
|---|---|---:|---:|---:|---:|---|
| priority15-01 | priority15 | 5 | 34 | 25 | 61 | EVALUATED; thiếu bằng chứng target-level |
| priority15-02 | priority15 | 5 | 15 | 18 | 45 | EVALUATED; thiếu bằng chứng target-level |
| priority15-03 | priority15 | 5 | 23 | 17 | 48 | EVALUATED; thiếu bằng chứng target-level |
| remaining-01 | remaining | 5 | 2 | 0 | 3 | EVALUATED; thiếu bằng chứng target-level |
| remaining-02 | remaining | 5 | 2 | 2 | 9 | EVALUATED; thiếu bằng chứng target-level |
| remaining-03 | remaining | 5 | 1 | 3 | 7 | EVALUATED; thiếu bằng chứng target-level |
| remaining-04 | remaining | 5 | 1 | 3 | 9 | EVALUATED; thiếu bằng chứng target-level |
| remaining-05 | remaining | 5 | 3 | 3 | 6 | EVALUATED; thiếu bằng chứng target-level |
| remaining-06 | remaining | 4 | 1 | 2 | 5 | EVALUATED; thiếu bằng chứng target-level |
| scene-01 | scene | 6 | 3 | 5 | 6 | EVALUATED; thiếu bằng chứng target-level |
| scene-02 | scene | 6 | 3 | 2 | 9 | EVALUATED; thiếu bằng chứng target-level |
| trained-control-01 | trained-control | 5 | 0 | 2 | 4 | EVALUATED; thiếu bằng chứng target-level |
| trained-control-02 | trained-control | 5 | 0 | 2 | 5 | EVALUATED; thiếu bằng chứng target-level |

OOD supplement: Counter({'test': 41, 'calibration': 22})

Mỗi batch có checkpoint review/counts và immutable prediction file nếu có test. Global calibration lock áp dụng trước batch test đầu tiên; không dùng kết quả batch trước để sửa batch sau.

Scene/context được đánh giá cả full66 và mode 12-context riêng; mode riêng đòi hỏi người dùng xác nhận scope, chưa có bộ hard-negative lẫn 54 object đầy đủ. Không tự suy ra cần vệ sinh/sửa chữa từ bối cảnh.

Scene mode metrics:

```json
{
  "positiveImages": 15,
  "oodImages": 104,
  "rawTop1": 0.7333333333333333,
  "rawTop3": 1.0,
  "top1": 0.4,
  "top3": 0.4,
  "correctTargetAvailability": 0.4,
  "autoSelectionPrecision": 0.375,
  "autoSelectedImages": 16,
  "positiveCoverage": 0.5333333333333333,
  "unknownRejection": 0.9230769230769231,
  "oodFpr": 0.07692307692307693,
  "falseSuggestionPrimaryImageRate": 0.09243697478991597,
  "falseAutoSelectionRate": 0.625,
  "fullFrameExhaustiveFalseSuggestionRate": null,
  "mappingCorrectness": 1.0,
  "latencyMeanMs": 58.72248727099445,
  "latencyP95Ms": 65.57738408368229,
  "acceptedTop3Precision": 0.375,
  "falseSuggestionCandidateRate": 0.6470588235294118,
  "macroRawTop1": 0.7777777777777778,
  "macroAcceptedTop1": 0.3333333333333333,
  "microRawTop1": 0.7333333333333333,
  "evaluatedTargets": 6
}
```
