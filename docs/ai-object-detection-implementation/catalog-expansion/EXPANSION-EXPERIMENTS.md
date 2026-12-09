# Expansion Experiments — RESEARCH_ONLY

Thực nghiệm nhỏ đã chạy thật trên CPU ngày 07/12/2026. **Chưa có cơ sở phê duyệt mở rộng production hoặc kết luận mọi target đều cần train.** CLIP text hiện có là baseline tốt nhất trong các cấu hình khảo sát. Reference bank quá ít/khác góc nhìn chưa giúp cải thiện; hybrid quá bảo thủ không dùng được. YOLO-World với vocabulary đang khảo sát thất bại ở ngưỡng cố định; kết quả này không đủ để bác bỏ toàn bộ open-vocabulary detection.

Đã tiếp tục từ 19 tài liệu/JSON của [V2 final evaluation](../v2-final-evaluation/FINAL-EVALUATION-REPORT.md), có hash trong [prior-evidence-index.json](evidence/prior-evidence-index.json). V2 vẫn chưa đạt gate; không mở lại Holdout V3/V4 để tuning hoặc inference. Metadata cũ chỉ được đọc để loại trùng. Không train lại, không ghi đè V1/V2.

## Dữ liệu và tính độc lập

Nguồn: [Open Images V7](https://storage.googleapis.com/openimages/web/download_v7.html), metadata và human boxes đã có trên máy; tải giới hạn ảnh S3 tương ứng, không bulk dataset. License từng ảnh giữ nguyên CC BY 2.0 với author, landing URL, original URL và source URL trong [poc-manifest.json](evidence/poc-manifest.json). Quyền ảnh không suy từ license annotation. Tổng 95 candidate images, review crop loại 24 ảnh không khớp ngữ nghĩa catalog hoặc không đủ thông tin. Giữ 71 ảnh: 11 reference, 26 calibration, 34 evaluation (16 dương thuộc 9 target mới, 18 OOD).

Review là screening trực quan của agent dựa nhãn human nguồn, **chưa có người dùng/annotator độc lập adjudicate**. OOD có động vật, laptop và bàn phím; toaster chỉ còn calibration, không có test hợp lệ. Thiếu hard negatives sát catalog như nồi thường, tủ quần áo, bếp điện đối với bếp gas, chậu nhựa, đồ chơi thiết bị. Chưa có ảnh camera điện thoại Việt Nam đại diện.

Ba role tách ảnh, SHA-256, pixel hash và tác giả. Cross-role full-image dHash và crop dHash (Hamming≤4) không thấy cặp gần trùng. Metadata exclusion quét 910 file; không trùng ID/hash cũ được ghi nhận. Không đọc pixel Holdout V3/V4. **Chưa loại trùng perceptual toàn bộ dữ liệu cũ**, metadata cũ không đầy đủ; không thể xác minh ảnh có nằm trong pretraining web của CLIP/YOLO-World hay không. Vì vậy đây là independent reference/calibration/evaluation của PoC, không phải một fresh production holdout được chứng nhận.

Ảnh reference không xuất hiện trong evaluation. Dataset lock trước inference: [dataset-lock.json](evidence/dataset-lock.json). Calibration chạy trước evaluation, khóa ngưỡng retrieval/hybrid từ calibration trước khi model đọc ảnh evaluation: [selection-lock.json](evidence/selection-lock.json). Review pixel phục vụ kiểm tra nhãn diễn ra trước lock; không phải tuning model. Không chỉnh prompt, threshold hay vocabulary sau khi biết kết quả evaluation. Chẩn đoán adapter World sau chạy chỉ so embedding text với checkpoint, không rerun test.

## Protocol và metric

Tất cả method nhận cùng **crop ground-truth oracle** chứa vật thể chính. Đây mô phỏng ảnh cận/crop do người dùng chọn, không đo khả năng tự định vị. Không suy từ kết quả crop ra chất lượng ảnh toàn cảnh. Baseline text encode đủ 66 visual targets bằng chính `prompts_for()` hiện tại và snapshot DB, bỏ đúng 4 non-visual. Không import service main, không gọi backend để reload catalog.

Reference retrieval dùng CLIP image embeddings normalized, max cosine giữa query và các exemplar cùng target; 3 role tách biệt. 7 target có reference; chỉ 6 target trong số đó có evaluation. Dishwasher có 1 reference, **không có evaluation**, không được coi đã kiểm thử. Target không có reference vẫn nằm trong mẫu đánh giá bao phủ để không che thiếu coverage. Bảng fair bên dưới giới hạn lại cùng universe cho so sánh.

CLIP candidates giữ cosine≥.20 và negative-prompt gate như code hiện có; selected thêm margin≥.01 và chỉ trả 1. Shared CLIP dùng cùng prompt nhưng thu hẹp universe, không tự coi tương đương serving full66. Retrieval/hybrid chọn threshold từ [.3,.4,.5,.6,.7,.8,.9], margin từ [0,.02,.05,.1] bằng mục tiêu từ điển: giảm OOD FP, giảm sai top1, rồi tăng đúng top1; tie-break bảo thủ. Hybrid = 0.5 text cosine + 0.5 image-reference cosine. Mục tiêu này có thể chọn abstain-all; coverage công khai bên cạnh FSR.

YOLO-World dùng official small v2, `conf=.25`, `imgsz=640`, CPU, 7 noun có reference. Không tuning trên evaluation. Reuse HF CLIP text encoder đã cache và cung cấp normalized raw-noun embeddings vào `txt_feats`; đối chiếu trên 80 COCO nouns với embedding checkpoint: cosine đường chéo min 0.9999992, argmax đúng 80/80 ([adapter check](evidence/world-text-adapter-check.json)). Đây là adapter nghiên cứu đã kiểm tra tương thích text, chưa phải integration production.

Top-1/Top-3: hit target chính trong accepted candidates, mẫu số 16 positive, tính cả abstain là miss. Raw rank bỏ gate (World không lưu predictions dưới conf, raw N/A). Unknown rejection: số OOD không có accepted candidate / 18. Coverage: positive có bất kỳ gợi ý / positive.

¹ **FSR primary** = số ảnh có ít nhất một accepted candidate khác target chính / 34 ảnh. Với OOD mọi candidate đều sai. Đây là proxy theo nhãn chính trong crop; crop có thể còn đối tượng khác hợp lệ. **False suggestion rate với nhãn exhaustive mọi vật thể chưa đo**, không được diễn giải proxy này là tỷ lệ bịa đối tượng trong toàn ảnh. Không so trực tiếp FSR này với metric V4 có nhiều ground-truth objects. Top-3 mở rộng thường làm FSR-primary tăng.

² Mapping correctness kiểm tra mọi candidate UUID tồn tại trong snapshot active và có dịch vụ active; không phải accuracy nhận diện. Giá/dịch vụ không được sinh bằng AI. Không thực hiện thao tác xác nhận hay đặt đơn; độ đúng toàn luồng app hiện tại chưa test lại.

## Kết quả trên toàn bộ evaluation mới

| Pipeline | Vocab | Raw Top-1 / Top-3 | Gated Top-1 / Top-3 | Unknown reject | FSR primary¹ | Positive coverage | Mapping² | CPU mean / p95 ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CLIP_full66_candidates | 66 | 62.50% / 81.25% | 62.50% / 81.25% | 44.44% | 76.47% | 100.00% | 100.00% | 61.5 / 76.1 |
| CLIP_full66_selected | 66 | 62.50% / 81.25% | 56.25% / 56.25% | 88.89% | 8.82% | 62.50% | 100.00% | 61.5 / 76.1 |
| CLIP_shared_reference_universe | 7 | 75.00% / 75.00% | 75.00% / 75.00% | 94.44% | 47.06% | 100.00% | 100.00% | 61.5 / 76.1 |
| Hybrid | 7 | 62.50% / 75.00% | 0.00% / 0.00% | 100.00% | 0.00% | 0.00% | N/A | 61.6 / 76.2 |
| Visual_retrieval | 7 | 37.50% / 62.50% | 12.50% / 12.50% | 100.00% | 5.88% | 25.00% | 100.00% | 61.5 / 76.2 |
| YOLOWorld | 7 | N/A (detector @conf) | 0.00% / 0.00% | 100.00% | 2.94% | 6.25% | 100.00% | 112.7 / 178.0 |


Độ phủ catalog thực nghiệm: 9/66 visual targets có positive; 7/66 có reference. Đây không phải accuracy cho toàn bộ 66 target. Bộ dữ liệu nhỏ và mất cân bằng nên chỉ đọc như bằng chứng định hướng. [uncertainty.json](evidence/uncertainty.json) có Wilson 95% CI: ngay cả reject 18/18 OOD cũng có cận dưới 82.41%, không chứng minh OOD FPR≤5%.

## So sánh cùng reference universe

| Pipeline | Positive / OOD | Top-1 | Top-3 | Unknown rejection | FSR primary | Coverage |
| --- | --- | --- | --- | --- | --- | --- |
| CLIP_full66_candidates | 12 / 18 | 75.00% | 91.67% | 44.44% | 73.33% | 100.00% |
| CLIP_full66_selected | 12 / 18 | 66.67% | 66.67% | 88.89% | 6.67% | 66.67% |
| CLIP_shared_reference_universe | 12 / 18 | 100.00% | 100.00% | 94.44% | 40.00% | 100.00% |
| Hybrid | 12 / 18 | 0.00% | 0.00% | 100.00% | 0.00% | 0.00% |
| Visual_retrieval | 12 / 18 | 16.67% | 16.67% | 100.00% | 3.33% | 25.00% |
| YOLOWorld | 12 / 18 | 0.00% | 0.00% | 100.00% | 3.33% | 8.33% |


Thu hẹp vocabulary giúp CLIP dễ hơn; không được gán mức cải thiện đó cho mô hình tốt hơn hoặc áp dụng sang 66 target. Reference-only và hybrid chưa cho thấy lợi ích đủ để thay baseline.

## Classification, latency và ảnh toàn cảnh

Checkpoint classifier hiện có chỉ có 6 nhãn: `{'0': 'dien_lanh', '1': 'lam_vuon', '2': 'other_unclear', '3': 'sua_dien', '4': 'sua_nuoc', '5': 'thiet_bi'}`; thực chất là 5 nhóm dịch vụ + `other_unclear`, thiếu `giup-viec`. Accuracy category trên 34 evaluation (kể cả other_unclear) là 41.18%, latency mean 11.4 ms. Target Top-1/Top-3 của classifier = N/A vì không có target head; không nhân category score thành target prediction. Không train classifier mới trong task này.

CPU wall latency có preprocessing và model forward, không tính load model hoặc mở file ảnh; CLIP query embedding dùng chung giữa variants, mỗi latency biểu diễn encode + ranking riêng. 2 torch threads, batch 1, không repeated benchmark/warmup formal; first call có trong run, evaluation chạy sau calibration. Shared workloads/laptop scheduling gây nhiễu; không phải end-to-end HTTP latency. Full-frame CLIP raw target-presence Top-1 = 9/16 (56,25%), Top-3 = 13/16 (81,25%); crop oracle Top-1 = 10/16, không đủ bằng chứng kết luận crop luôn tốt hơn. **Không có exhaustive false-suggestion/OOD metric toàn cảnh**, đặc biệt ảnh OOD crop có thể có đồ vật thật ở nền. Reference offline embedding cost không tính vào query latency.

CLIP process peak RSS 1385.7 MiB (gồm classifier/torch); World process peak 1014.0 MiB. Không phải RAM chỉ riêng model hay steady-state service. Không có GPU train/VRAM benchmark. Chỉ tải thêm weights World 25.92 MB sau khi CLIP benchmark hoàn tất; không tải DINO/SigLIP/MobileNet.

## Kết luận và lỗi nguồn cần giữ lại

Không có target nào được chứng minh đã sẵn sàng hỗ trợ chính thức. Curtain subtype của nhóm sofa/nệm/thảm/rèm là ứng viên prompt-only khả quan trên 3 ảnh; công tắc/cây lớn chỉ 1 ảnh mỗi loại nên không đủ kết luận. Không chứng minh target nào chỉ thêm reference là đủ; không chứng minh target nào bắt buộc train detection. Kết quả retrieval thấp chủ yếu đặt câu hỏi về reference bank 1–2 ảnh/subtype, góc nhìn và domain, cần dữ liệu trước quyết định train.

Nhãn “gas stove/oven/window/tree” từ nguồn không được map mù sang DB. [screening-rejections.json](evidence/screening-rejections.json) giữ 24 quyết định loại; contact sheets là **trước screening**, số ảnh trên sheet không phải số ảnh tính metric. Log V2 cũ có ví dụ “Tivi” ngoài catalog và cây cảnh như OOD của 10-class: không dùng các ví dụ đó để xây catalog/negative full66 mới. Cây cảnh có target thật; chỉ là OOD tương đối với YOLO-10.

Một import kiểm tra `ultralytics.nn.text_model` đã tự cài clip/ftfy/wcwidth; đã gỡ lại đúng 3 package, không restart service, không sửa package đã có trước. Script hiện khóa `YOLO_AUTOINSTALL=false`. Health preview và model/app hashes được kiểm tra lại ở [safety-verification.json](evidence/safety-verification.json).

## Tái lập

Từ repo root dùng `ai-service/.venv-detector/bin/python`. Các bước acquisition/review đã hoàn tất; không chạy acquisition ghi đè manifest đã khóa. Chạy lại inference là **một lần evaluation bổ sung có disclosure**, không đổi threshold rồi gọi lại là fresh.

```bash
ai-service/.venv-detector/bin/python docs/ai-object-detection-implementation/catalog-expansion/build_audit.py
ai-service/.venv-detector/bin/python docs/ai-object-detection-implementation/catalog-expansion/run_poc.py clip
ai-service/.venv-detector/bin/python docs/ai-object-detection-implementation/catalog-expansion/run_poc.py world
ai-service/.venv-detector/bin/python docs/ai-object-detection-implementation/catalog-expansion/write_reports.py
```

Để kiểm tra artifacts hiện có mà không inference: dùng `validate_evidence.py`. Weights World và ảnh nằm `.detector-data/catalog-expansion/`, có hashes/attribution trong evidence; không commit hoặc push dữ liệu/model.
