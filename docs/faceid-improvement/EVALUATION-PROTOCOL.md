# Evaluation protocol — runtime policy unchanged

## Quyền và ranh giới

Offline public academic research. Original ORL và FEI được lấy từ nhà phát hành, media trong private cache 0700/archive0600, không redistribute, không lưu embedding ra disk/docs. Không thu người mới hoặc dùng dữ liệu Face thật FixGo. FEI không dùng morphed/synthetic hoặc aligned subset. PAD portrait photo không tự được gán bona fide presentation. Public benchmark và FixGo in-domain/device được báo riêng.

## Identity protocol đã khóa trước inference

Seed 20261206. ORL: 40 identities chia 20 calibration/20 test; 10 ảnh/người; mọi unordered genuine và impostor pair trong split, không self/reversed/cross-split. FEI part1: 50 identities/14 ảnh, chia 25/25; mọi genuine không near duplicate, sample tối đa 5000 impostor/split bằng RNG seed trước inference. Manifests explicit từng sample/pair, archive/pixel SHA; pHash≤4 AND dHash≤4 là near-duplicate candidate. Duplicate-connected identities không tách split, direct duplicate pairs bị loại trước scoring. Hash screening không thay semantic adjudication hoàn chỉnh; training exposure chưa xác định.

Dùng loader hash-pin và `decode_capture`/`extract_embedding`/SFace cosine đúng source runtime. ORL PGM chuyển PNG lossless trong RAM, không upsample hoặc nới crop/quality. Baseline min_face_pixels80, brightness40..220, sharpness60, cosine.60. Runner cuối không cho giảm quality gate. Mỗi cặp thiếu một feature → acquisition failure, không score giả. Cả reference và probe cần qua gate: operational rejection ở đây là **pair protocol**, không phải whole transaction FRR của app đã có trusted enrollment/PAD/retry.

Threshold candidates chỉ từ calibration: target empirical FMR .01; secondary .001 nếu ≥ceil(1/target) scored negatives. Freeze config/hash và calibration score hash trước tính test pair score. Nominal sample floor này chỉ cho phép tính candidate, không đủ release; report adequacy ≥300 scored genuine và ≥3000 scored impostor riêng. Candidate không ghi vào env/runtime. Test ROC/EER/TAR@FMR chỉ descriptive, không chọn deployed threshold từ test.

Báo matcher FNMR/FMR có denominator scored, TAR, pair acquisition, operational genuine rejection; distributions, ROC, EER (nearest empirical operating-point average, không interpolation), latency detection+feature và matching riêng (không network/PAD/DB/end-to-end). Wilson95% có giả định độc lập; bootstrap identity1000 lần, impostor dùng trọng số cả hai endpoints, seed cố định; zero-error bootstrap có thể suy biến và không chứng minh rủi ro bằng0.

## PAD protocol sẵn sàng nhưng chưa chạy accuracy

Manifest phải xác nhận research rights/reference/source, real presentations, consent hoặc dataset grant; subject_id/group_id/clip/media không cross split, SHA chính xác, chỉ local files trong media root, frame_index cố định cho video. Template hiện để authorization=false và samples=[]; không thể sinh metric. Cross-split exact/dual-hash near duplicate → block để adjudicate.

Dùng đúng MN3 ONNX/hash/normalization runtime; `--crop-mode experimental` tái dùng expanded1.10×1.05+cubic, evaluated tái dùng tight+linear; không gọi assess/decide/Core proof. `.measure` chỉ measurement. Baseline .60; calibration threshold target max APCER≤.05 từng print/screen/video, tối thiểu100 scored attacks mỗi loại; freeze trước test measurement. BPCER/APCER riêng từng instrument và acquisition; ACER=(worst APCER+BPCER)/2 chỉ khi đủ các lớp. CI Wilson + subject bootstrap; frame samples trong clip không độc lập. Không APPROVED; chuẩn registry thực tế còn cần300 bona fide trials/30 subjects và acceptance review.

## Ghi chú exploratory history

Sau FEI baseline đầu, một sensitivity run min_sharpness30 đã được định trước rồi chạy offline trước phản hồi tiếp theo của người dùng. Lưu tại `evidence/fei-quality-ablation`, tách khỏi baseline cuối; không rollout, không dùng làm claim đáp ứng quality/PAD, option đã gỡ khỏi evaluator cuối. Chỉ baseline `*-baseline-final` với sharpness60 được dùng cho kết luận chính. Không so bất kỳ kết quả nào trực tiếp FNMR26,84% khi thiếu protocol cũ.
