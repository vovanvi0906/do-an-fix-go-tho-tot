# Controlled comparison — single frozen new test

Prior evidence verified from immutable artifacts: 70 targets = 10 YOLO + 44 untrained physical + 12 context + 4 manual; shortlist 15/145 services. Old published PoC has 16 positive + 18 OOD, CLIP full66 raw Top-1 62.50%, Top-3 81.25%. That test was **not** used for new selection or new accuracy. New metrics below belong to a different dataset; no before/after improvement claim across those two datasets.

New frozen pools: 129 reference; 71 calibration (28 positive, 43 OOD); 66 test (23 positive across 8/15 priority targets; 43 OOD). Source author/instance groups and exact/perceptual checks are in the library report. Eight tested targets are only 8/66 visual catalog targets. Some subtypes, entire targets, hard negatives and Vietnam phone-camera scenes are missing. Data sufficiency limits every conclusion.

Primary evidence A versus B uses the **same full66 vocabulary**, test images and encoder. A_calibrated controls threshold calibration with baseline text. C nearest/prototype/top-k and D use the **same 13-target reference universe** for comparing their aggregation. Their higher raw hit rates relative to full66 A cannot be credited wholly to image references: vocabulary size is a confounder. E restores all 66 candidate UUIDs using text + calibrated image z-scores with neutral zero image evidence outside reference coverage. No accuracy on those 53 non-reference target identities has been measured.

| Pipeline / vocabulary | Raw Top-1 / Top-3 | Gated Top-1 / Top-3 = availability | Auto precision | Coverage | Unknown reject / OOD FPR | FSR-primary | Mean / p95 ms |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A_baseline / 66 | 60.87% / 86.96% | 52.17% / 65.22% | 54.55% | 65.22% | 83.72% / 16.28% | 33.33% | 65.08 / 69.35 |
| B_prompt_ensemble / 66 | 78.26% / 95.65% | 47.83% / 47.83% | 91.67% | 47.83% | 97.67% / 2.33% | 13.64% | 65.08 / 69.35 |
| C_nearest / 13 | 82.61% / 95.65% | 43.48% / 43.48% | 100.00% | 43.48% | 100.00% / 0.00% | 0.00% | 65.10 / 69.38 |
| C_class_prototype / 13 | 78.26% / 91.30% | 56.52% / 56.52% | 86.67% | 56.52% | 95.35% / 4.65% | 10.61% | 65.09 / 69.37 |
| C_topk_aggregation / 13 | 86.96% / 91.30% | 60.87% / 60.87% | 82.35% | 60.87% | 93.02% / 6.98% | 10.61% | 65.14 / 69.42 |
| D_subtype_prototype / 13 | 86.96% / 95.65% | 43.48% / 43.48% | 76.92% | 43.48% | 93.02% / 6.98% | 7.58% | 65.10 / 69.38 |
| E_text_image_fusion / 66 | 82.61% / 95.65% | 69.57% / 69.57% | 88.89% | 69.57% | 95.35% / 4.65% | 9.09% | 65.11 / 69.38 |
| A_calibrated / 66 | 60.87% / 86.96% | 43.48% / 52.17% | 83.33% | 52.17% | 100.00% / 0.00% | 15.15% | 65.08 / 69.35 |


Mapping correctness = 100% for every nonempty pipeline candidate list: active target UUID and existing active services in snapshot. This is not recognition accuracy. Auto-selection means top suggestion passing score/margin gate, **customer confirmation is still mandatory** before services/booking. No actual customer confirmation or order/payment flow is measured.

Definitions: raw Top-k ranks before score rejection; gated Top-k counts rejected positives as misses. Correct target availability equals gated Top-3 here. Coverage = positive with nonempty accepted candidates / positives. Auto precision = correct top-1 / all accepted top-1, including false OOD suggestions. Unknown rejection = OOD with no candidates / 43; OOD FPR is its complement. FSR-primary = images with any candidate different from focused primary label / 66. It is a **primary-object proxy**; full-frame exhaustive false-suggestion rate is N/A. Crops may retain other valid objects; FSR-primary must not be presented as true full-scene hallucination rate.

| Target | Test n | A raw Top-1 | B raw Top-1 | D raw Top-1 | E raw / gated Top-1 |
| --- | --- | --- | --- | --- | --- |
| Sofa / Nệm / Thảm / Rèm | 4 | 25.00% | 100.00% | 100.00% | 100.00% / 75.00% |
| Bếp gas / Bếp gas âm | 3 | 33.33% | 33.33% | 66.67% | 33.33% / 33.33% |
| Cửa kính / Cửa sổ / Ban công | 3 | 100.00% | 100.00% | 100.00% | 100.00% / 100.00% |
| Lò nướng / Nồi chiên không dầu | 2 | 0.00% | 100.00% | 100.00% | 100.00% / 100.00% |
| Bóng đèn / Đèn LED | 4 | 75.00% | 75.00% | 100.00% | 100.00% / 75.00% |
| Cây bóng mát / Cây lớn | 1 | 0.00% | 0.00% | 100.00% | 0.00% / 0.00% |
| Máy pha cà phê / Ấm siêu tốc | 4 | 100.00% | 100.00% | 100.00% | 100.00% / 100.00% |
| Cây cảnh / Chậu cây | 2 | 100.00% | 50.00% | 0.00% | 50.00% / 0.00% |


Prompt ensemble increases raw Top-1 on this same test from 14/23 (60.87%) to 18/23 (78.26%) and raw Top-3 from 20/23 to 22/23. These are exploratory small-sample findings; raw improvements do not automatically improve accepted availability. B's conservative gate covers only 11/23 positives. E gets 16/23 correct gated Top-1 with 16/18 accepted top-1 correct, OOD FP 2/43. Both precision and useful coverage matter; no pipeline is approved from one favorable metric.

Nearest-reference has 0 OOD FP / 43 but only 10/23 positive coverage; Wilson 95% upper bound for its OOD FPR is 8.20%, above 5%. E OOD FPR Wilson interval is [1.28%, 15.46%]. [uncertainty.json](evidence/uncertainty.json) includes raw/gated Top-1, precision and OOD intervals. Not enough per-target samples to claim support or mandate training.

F YOLO hybrid: **not run, with reason**. The 15 priority UUIDs have zero overlap with YOLO's 10 trained target UUIDs. Mechanical-fan images of ceiling fans were rejected rather than wrongly mapped into the standing/table-fan target. No justified YOLO branch exists for this positive set; adding a blind YOLO→CLIP fallback would reuse a known risk from V2. V1/V2 weights untouched.

Query latency: shared CPU CLIP image embedding + per-method NumPy ranking; 2 torch threads, no GPU, excludes disk decode/model load/offline reference indexing and HTTP/app network. Same query feature is reused for all methods; near-equal times are expected, not independently measured complete model processes. Warm calibration precedes test. No repeated tests/timing sweeps. Process peak RSS 1370.2 MiB includes model/Transformers/Torch. Reference vector matrix ~258 KiB. No GPU training or paid cloud.

Test models were run once after the calibration lock. Every reported method/policy was locked before test; no test-ranked method was deployed. Prompt text and model weights did not change after disclosure. Final config/results and per-image candidates are in [final-results.json](evidence/final-results.json). Prior artifacts are hash-frozen, not rewritten.
