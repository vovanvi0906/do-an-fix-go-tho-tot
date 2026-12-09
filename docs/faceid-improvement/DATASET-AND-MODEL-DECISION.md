# Dataset and model decision

[AT&T original publisher](https://www.cl.cam.ac.uk/research/dtg/attarchive/facedatabase.html) cung cấp40 identities×10 ảnh92×112 grayscale và yêu cầu credit AT&T Laboratories Cambridge. Research benchmark ngoài miền FixGo, không inference commercial permission/individual consent forms từ citation. Archive gốc SHA509d763bd2276aa054d260d7f1000e8be212738134f2f83d8ff13bc2adf1c8ec.

[FEI publisher](https://fei.edu.br/~cet/facedatabase.html) cho phép research use, không redistribute/reproduce dataset; chỉ tải originalimages_part1, không synthetic/morphed. 700 ảnh gốc640×480/50 identities; part1 SHA1d0b0ebe94278a5677edc450251f91450dadb821d9774edc111ad1be0e7475ed. Trang official đọc bằng HTTPS trong environment; rights summary/hash trong evidence. Media chỉ cache riêng, không hình mặt trong artifacts.

## Kết quả baseline cuối — giữ nguyên runtime .60 / sharpness60

| Chỉ số | ORL original | FEI original part1 |
|---|---|---|
| Identity split calibration/test | 20/20 | 25/25 |
| Detection success toàn ảnh | 400/400 (100%) | 693/700 (99%) |
| Acquisition failure toàn ảnh | 389/400 (97,25%) | 559/700 (79,86%) |
| Lý do source runtime | 389 FACE_SIZE_OR_CROP | 532 BLUR,20 LIGHTING,7 NO_FACE |
| Test genuine attempted/scored | 900/3 | 2270/252 |
| Test impostor attempted/scored | 19000/42 | 5000/137 |
| Matcher FNMR tại.60 | 0/3; Wilson95% [0;56,15%] | 4/252=1,5873%; Wilson95% [0,619%;4,010%] |
| Matcher FMR tại.60 | 0/42; upper95%8,38% | 0/137; upper95%2,728% |
| Pair operational genuine rejection | 897/900=99,67% | 2022/2270=89,07% |
| TAR tại.60 (scored only) | 3/3 | 248/252=98,413% |
| EER descriptive scored subset | 0 empirical, cực thiếu data | 0 empirical, selection/coverage rất hạn chế |
| Calibration candidate | Không đủ scored impostors | .3786922820 cho target empirical FMR1%; không deployed |
| Near-duplicate screen | 0 candidates | 11 within-identity pairs bị loại,0 cross-split |

Không diễn giải các FMR/FNMR0 hoặc EER0 thành hoàn hảo. Quality-selected tiny scored subsets không đại diện toàn cohort; baseline không đạt adequacy300 genuine/3000 impostor scored. User/app transaction FRR còn PAD/enrollment/proof/retry nên không lấy pair rejection làm FRR vận hành FixGo.

FEI candidate chọn chỉ trên calibration205 scored impostors, freeze trước test; test FNMR0/252 và FMR0/137 nhưng upper FMR vẫn2,728%, operational rejection88,90%. **Không đủ basis rollout threshold candidate.** Target .1% không đủ calibration. ROC/TAR@FMR, score histograms, subject-bootstrap và latencies nằm trong JSON/PNG; metadata nêu definitions. Detection-feature latency không bao gồm decode/network/PAD/DB và bị ảnh hưởng reject-fast.

## Kết luận model

Giữ YuNet/SFace/MN3 và runtime thresholds. ORL ảnh rất nhỏ không phù hợp quality gate hiện tại; FEI cho evidence về acquisition rejection BLUR/lighting, không tự chứng minh quality gate sai trên camera FixGo. Không hạ gate để tăng acceptance; cần in-domain consented device cohort và diagnostics/capture protocol tiếp theo. Candidate cosine từ calibration chưa được triển khai. FNMR26,84% cũ không có protocol/raw denominator tương đương, **không tuyên bố đã cải thiện**.

Đối chứng quality30 trước clarification được lưu riêng lịch sử, không là quyết định chọn cấu hình và runner cuối không expose tùy chọn này. Không dùng nó như quality/PAD acceptance evidence. MN3 vẫn thiếu PAD ground-truth trial dataset; không train/approve chỉ vì có code/model smoke.
