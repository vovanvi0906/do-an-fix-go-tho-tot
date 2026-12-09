# Kết quả evaluation sơ bộ và benchmark thật

Ngày:04/12/2026 (Asia/Ho_Chi_Minh). **EXPOSED_PRELIMINARY_AI_SOURCE_LABELS_NOT_PRODUCTION**.

## Protocol và input

Baseline historical: docs/ai-data-02/evidence/device-recognition-preliminary-v2.json ngày27/11/2026. Baseline live mới được ghi **trước khi sửa main/CLIP/router**, lưu catalog snapshot + từng image SHA/result/HTTP ms trong evidence/baseline-http.json. Final HTTP dùng cùng75real inputs;raw images đọc byte,không filename/description inference;không cloud upload/DB write.

80synthetic entries không tồn tại ở old paths:giữ80FileNotFoundError trong manifest,các quality metrics N/A;không biến missing data thành nhận diện sai0% hoặc bỏ âm thầm.75ảnh thực có AI/source labels,một ảnh có thể nhiều acceptable targets,many watermarks;không expert independent benchmark. Cả75 đã được dùng chọn prompt/algorithm,cần independent set khác trước final production claims.

Các variant isolated chạy thật CLIP+YOLO CPU2threads,normalized prototypes và embeddings thật;không replay mock predictions. Source old prompts được snapshot trước sửa,evidence/original-prompts.json. Final HTTP qua decoder/route mới;timings HTTP khác timings shared image-feature computation trong isolated comparisons.

## Before/after

| Pipeline | Top1 candidates/all75 | Top3/all75 | Auto correct/count | Auto accuracy | Coverage | Auto wrong/count | Unknown | HTTP p50/p95 ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Historical 27/11 artifact | N/A | 34.67% | 14/23 | 60.87% | 30.67% | 9/23 | 28/75 | N/A |
| Live before refactor | 30.67% | 44.00% | 16/30 | 53.33% | 40.00% | 14/30 | 30.67% | 133.04/214.08 |
| Final live object-only | 58.67% | 81.33% | 32/44 | 72.73% | 58.67% | 12/44 | 0.00% | 87.01/172.77 |

Historical và baseline live khác nhau vì catalog/prompts/environment đã khác ở thời điểm27/11;không ghi đè số cũ để khớp run mới. Live-before có30auto=16đúng14sai,so với historical23auto=14đúng9sai. Candidate Top1 là top-ranked trong output,cả ambiguous vẫn có TopK;khác “tỷ lệ auto đúng trên tất cả75”. Historical artifact không đủ rawTop1 để trình bày cùng một definition.

Final:44auto=32đúng12sai;31ambiguous;0unknown trên75in-domain source cases. Auto-correct/all75=42.67%,auto-wrong/all75=16.00%,wrong/auto=27.27%. Tăng auto accuracy phải đọc cùngcoverage58.67%;không đạt95%. Top1≈58.67% vàTop3≈81.33% cũng chưa đạt90/95.

## So các thuật toán

Mọi global variant cùng eligibility policy66targets và gates.20/.01;soft priors chỉ thử với weight.01 (cùng thang cosine margin),không sweep theo benchmark. Category softmax/fusion có thể hỗ trợ xếp hạng,nhưng không được hard-filter.

| Variant | Top1 | Top3 | Auto correct/count | Auto accuracy | Coverage |
| --- | --- | --- | --- | --- | --- |
| global_original_prompts | 50.67% | 77.33% | 24/40 | 60.00% | 53.33% |
| global_identity_prompts | 58.67% | 81.33% | 32/44 | 72.73% | 58.67% |
| soft_clip_category | 58.67% | 80.00% | 33/47 | 70.21% | 62.67% |
| soft_clip_yolo_fusion | 57.33% | 78.67% | 33/47 | 70.21% | 62.67% |

Chọn global_identity_prompts (production prior_weight=0). Soft prior tăng số auto nhưng thêm sai/giảmTop3 hoặcTop1;không có bằng chứng để mặc định ưu tiênYOLO. YOLO giữ category support telemetry. Raw metrics/rows/confusion/per-target diagnostics ở evidence/comparison.json và http-summary.json.

## OOD và ảnh khó

Trong lượt thử ban đầu,global-only nhận nhầm hình mặt vẽ;đã bổ sung CLIP negative prototypes portrait/cartoon/document/screenshot/illustration. Reject khi negative cosine≥best visual target cosine,không đặt “probability confidence”. Đã chạy lại75ảnh:không đổi các chỉ số trên bộ này. Đây là development dựa trên case đã thấy,không independent OOD validation.

Final edge-http.json:synthetic face→UNKNOWN;blurred synthetic noise→INVALID_IMAGE;D107 nhiều dây/phích/tua vít→một recognized target (không instance boxes);legacy V1 D011→object-only recognized. Một ví dụ từ chối không đủ đo FAR hoặc specificity. Không có real OOD/blur/dark ground truth đủ để báo tỷ lệ tin cậy.

## Per-target diagnostic metrics

Bảng TP/FP/FN theo membership của accepted target set. Nếu truth có nhiều alternative,một prediction không chọn mọi alternative sẽ tạoFN cho các alternative;do đó **không gọi recall này là standard expert single-label recall**. Không công bố F1 chung hoặc production confusion matrix khi protocol/GT chưa đủ. Sparse confusion accepted-set→auto prediction được giữ đầy đủ trong JSON.

| Target | TP auto | FP auto | FN membership | Precision diagnostic | Recall diagnostic |
| --- | --- | --- | --- | --- | --- |
| cua-kinh-cua-so-ban-cong | 2 | 0 | 0 | 100.00% | 100.00% |
| day-dien-cap-dien | 7 | 2 | 1 | 77.78% | 87.50% |
| san-nha-tuong-tran-noi-that | 13 | 0 | 16 | 100.00% | 44.83% |
| o-cam-dien | 2 | 1 | 18 | 66.67% | 10.00% |
| pheu-thoat-san-khu-vuc-phong-tam | 0 | 0 | 1 | N/A | 0.00% |
| o-cam-thong-minh-hen-gio | 1 | 1 | 4 | 50.00% | 20.00% |
| duong-ong-cap-thoat-nuoc | 1 | 0 | 1 | 100.00% | 50.00% |
| tu-dien-bang-dien | 0 | 1 | 4 | 0.00% | 0.00% |
| thiet-bi-chong-ro-chong-giat | 0 | 3 | 0 | 0.00% | N/A |
| bon-cau-ket-nuoc | 2 | 0 | 6 | 100.00% | 25.00% |
| nha-ve-sinh-phong-tam | 3 | 0 | 5 | 100.00% | 37.50% |
| hop-noi-dien-hop-ky-thuat | 1 | 0 | 2 | 100.00% | 33.33% |
| quat-thong-gio-quat-hut | 0 | 1 | 0 | 0.00% | N/A |
| nha-o-can-ho | 0 | 0 | 2 | N/A | 0.00% |
| voi-nuoc-voi-sen | 0 | 1 | 0 | 0.00% | N/A |
| bep-tu-bep-hong-ngoai | 0 | 1 | 0 | 0.00% | N/A |
| cong-tac-dien | 0 | 0 | 2 | N/A | 0.00% |
| tiep-dia-chong-set | 0 | 1 | 0 | 0.00% | N/A |
| aptomat-cb-mcb | 0 | 0 | 1 | N/A | 0.00% |

## RAM và startup thật

Hai isolated cold processes tuần tự, trước từ git HEAD `main/clip/recommendation` (lúc task bắt đầu còn FaceID, COCO và observer loaders), sau từ working tree (giữ FaceID, bỏ observer loaders và unused COCO loader); CPU threads=2, shared local model cache, real model load. Không restart server dùng chung. Chỉ một sample mỗi revision (raw JSON ở `evidence/runtime-memory.json`), nên không SLA hoặc significance claim.

| Metric | Before | After |
| --- | --- | --- |
| Startup ms | 6151.66 | 5046.10 |
| Resident RSS MiB | 1134.30 (1161528 KiB) | 1170.25 (1198340 KiB) |
| Observer models loaded | True | False |
| Unused COCO loader (`yolo_detect`) | True | False (removed) |

**Không chứng minh giảm RAM**: sample sau cao hơn khoảng 35.95 MiB dù startup trong sample đơn giảm ~1.11s (~6.15s → ~5.05s). Prompt embedding workload/CPU native allocator/cache và các loader dùng chung vẫn chiếm bộ nhớ; chưa profile attribution nên không tự khẳng định nguyên nhân. Giảm số detector load là verified, giảm resident RSS là chưa đạt. Không chỉnh số hoặc gỡ loader chức năng khác đang dùng để đạt chỉ tiêu.

HTTP latency trước/sau chỉ warm local per-request trong điều kiện tải không được kiểm soát;không so ngang với startup hoặc image-only compute. Không chạy load/capacity test.

## Reproducibility và giới hạn

Scripts benchmark-object-recognition.py,benchmark-object-http.py,summarize-object-benchmarks.py,measure-object-runtime.py ghi raw evidence. Final HTTP ghi source hashes/catalog version/image SHA/health. Classifier SHA giữ959d...;CLIP cache model có sẵn,không download/fine-tune. Không dùng unit PASS/load success như accuracy. Model revision fingerprint của run lịch sử chưa đầy đủ;không tuyên bố equal-byte resident CLIP giữa mọi run.
