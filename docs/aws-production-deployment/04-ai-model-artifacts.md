# AI model artifacts

Nguồn sự thật: `evidence/model-artifacts.json` chứa SHA256, byte size, đường dẫn và trạng thái bắt buộc cho từng file. Inventory được tính từ file local; không tải/commit weights mới.

## Mô hình và vai trò

| Model | Phiên bản / chức năng | Trạng thái baseline | Nguồn / giấy phép cần lưu | Startup / thiếu artifact |
|---|---|---|---|---|
| CLIP | ViT-B/32; nhận diện đối tượng | Main lifespan gọi load_clip; chỉ local cache | openai/clip-vit-base-patch32; xem model card, MIT từ upstream CLIP; cần lưu notice | Thiếu cache thì clip=false; readiness 503 |
| YOLO classifier | yolov8n-cls-fixgo.pt, 6 nhóm dịch vụ | Main lifespan load, hỗ trợ CLIP | Artifact đang track; nguồn training FixGo; Ultralytics AGPL/Enterprise cần review | Thiếu thì classifier=false; readiness 503 |
| YuNet | face_detection_yunet_2023mar | load_face_models hash-pinned | OpenCV Zoo; license từng model chưa chốt trong phiên này | Thiếu/sai hash thì MODEL_FILES_UNAVAILABLE/MODEL_HASH_MISMATCH |
| SFace | face_recognition_sface_2021dec | load_face_models hash-pinned | OpenCV Zoo; cần giữ license/nguồn cụ thể | Không được fallback sinh trắc; readiness 503 |
| MN3 PAD | anti-spoof-mn3, OpenVINO 2026.4.1 | Local experimental; production evaluated bị PAD_BLOCKED_DATA | Open Model Zoo 2022.1; local descriptor-license.txt/upstream-MIT.txt; không suy diễn model được phê duyệt từ license | File tồn tại và infer được vẫn không có PAD approval |
| Multiservice observer | v2-gated; general + crack experts | Bundle load/infer được bằng probe riêng; không được serving pipeline gọi | Local ATTRIBUTION và crack source README; release PILOT_AI_UNVERIFIED, crack research/education-only | Nghiên cứu giữ nguyên; production disabled theo owner approval, không yêu cầu transfer/serving |
| Object detector | yolov8n.pt / detector release | OBJECT_DETECTOR_ENABLED không được set ở local; default disabled | Ultralytics; không dùng thay classifier/observer | Optional; không tự bật experimental preview |
| Observer v1/v2/v2-tested/v3 | Các release khác | Có trên disk, không phải default main | Same weights hashes giữa nhiều release; metadata khác | Không chuyển để thay v2-gated |

## Chuyển artifacts sau khi được phê duyệt AWS

Đích tương đối trong inventory: `weights/*` → MODEL_WEIGHTS_DIR; `cache/*` → MODEL_CACHE_DIR. Inventory Phase1 giữ required=true của bundle lịch sử; production Phase2 chọn required=true và loại weights/multiservice-observer-* (13 files), xem phase2-production-artifacts.json. CLIP refs/main trỏ revision cụ thể; khi copy snapshot symlink cần dereference hoặc giữ đầy đủ blob tương ứng. Không copy toàn bộ ~/.cache, venv, ảnh khuôn mặt, datasets hoặc training outputs.

Không có chuyển cloud nào đã được thực hiện. Cần phê duyệt đường truyền SSH và phạm vi artifacts trước chuyển. Dùng kênh SSH sau phê duyệt; verify từng SHA256 tại AWS bằng validate-inputs.py trước startup. Hash đúng không chứng minh quyền sử dụng hoặc chất lượng AI.

## Kích thước và SHA256

| Đường dẫn đích | Bytes | SHA256 | Cần chuyển |
|---|---:|---|---|
| `weights/blaze_face_short_range.tflite` | 229746 | `b4578f35940bf5a1a655214a1cce5cab13eba73c1297cd78e1a04c2380b0152f` | Không theo cấu hình hiện tại |
| `weights/face_detection_yunet_2023mar.onnx` | 232589 | `8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4` | Có |
| `weights/face_recognition_sface_2021dec.onnx` | 38696353 | `0ba9fbfa01b5270c96627c4ef784da859931e02f04419c829e83484087c34e79` | Có |
| `weights/multiservice-observer-v1/crack/SOURCE-REPOSITORY-README.md` | 1760 | `0023ae4330ea7f5380b37c20a156fbdde3d6fee7c72c7f6e029b572802d1eaa0` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v1/crack/evaluation.json` | 30368 | `079c28646224a9b1d09f1f56ebae8fe563b5890467387c8067b1cf974e95e4c9` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v1/crack/model-manifest.json` | 864 | `d95712ebc6c962d451f33f81925a8da0eeabc7b73b128be77c7f6f8fade66cb3` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v1/crack/ontology.json` | 4108 | `abbafe923b85a5496ee6e270524559b2dee59c3877c7e2593fa584bd87d826f9` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v1/crack/taxonomy.json` | 1946 | `2a8a70ec2b7a240bb12f82e78b04de9b08df727d455ba804f29ea018255b3d91` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v1/crack/weights/best.pt` | 6470954 | `09752b4af514bc59a6c365ca3c63a546ac9e18f182dd6c4349453c298137e86e` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v1/general/ATTRIBUTION.txt` | 6958 | `94b08064723e5c76b32b1f4f0fc65a708fec66da7bed29967a1208be34a1681f` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v1/general/evaluation.json` | 41812 | `ef7acf92ddce5f4e0c720592dd9c97770eb82241c5b7fdaca773c6ae33ae016c` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v1/general/external-test-reference.json` | 688 | `c53ac8fab35a8115b3552981f6233fd8defcf6eb84282a2cecc67ad514e17b2c` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v1/general/model-manifest.json` | 1683 | `d753f23673081813abcb6c9765c8a6942e0f19e8773271cf3cd26948a186a1ca` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v1/general/ontology.json` | 4108 | `abbafe923b85a5496ee6e270524559b2dee59c3877c7e2593fa584bd87d826f9` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v1/general/taxonomy.json` | 7006 | `d000249a95ddffff213cf7bb9ade5dc8e5dc2e89d6165ae9b0c95f42646f523b` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v1/general/weights/best.pt` | 6466730 | `69494714549dd0511415798106ce738054c0e0e656c9c637f9d2ffb922ca5d5c` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v1/release.json` | 8656 | `36e895a1dc92eace0328a372839857fe29eda82c315f325066f77775f80779f7` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2/crack/SOURCE-REPOSITORY-README.md` | 1760 | `0023ae4330ea7f5380b37c20a156fbdde3d6fee7c72c7f6e029b572802d1eaa0` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2/crack/evaluation.json` | 30368 | `079c28646224a9b1d09f1f56ebae8fe563b5890467387c8067b1cf974e95e4c9` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2/crack/model-manifest.json` | 864 | `d95712ebc6c962d451f33f81925a8da0eeabc7b73b128be77c7f6f8fade66cb3` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2/crack/ontology.json` | 4108 | `abbafe923b85a5496ee6e270524559b2dee59c3877c7e2593fa584bd87d826f9` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2/crack/taxonomy.json` | 1946 | `2a8a70ec2b7a240bb12f82e78b04de9b08df727d455ba804f29ea018255b3d91` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2/crack/weights/best.pt` | 6470954 | `09752b4af514bc59a6c365ca3c63a546ac9e18f182dd6c4349453c298137e86e` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2/general/ATTRIBUTION.txt` | 6958 | `94b08064723e5c76b32b1f4f0fc65a708fec66da7bed29967a1208be34a1681f` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2/general/evaluation.json` | 41812 | `ef7acf92ddce5f4e0c720592dd9c97770eb82241c5b7fdaca773c6ae33ae016c` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2/general/external-test-reference.json` | 688 | `c53ac8fab35a8115b3552981f6233fd8defcf6eb84282a2cecc67ad514e17b2c` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2/general/model-manifest.json` | 1683 | `d753f23673081813abcb6c9765c8a6942e0f19e8773271cf3cd26948a186a1ca` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2/general/ontology.json` | 4108 | `abbafe923b85a5496ee6e270524559b2dee59c3877c7e2593fa584bd87d826f9` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2/general/taxonomy.json` | 7006 | `d000249a95ddffff213cf7bb9ade5dc8e5dc2e89d6165ae9b0c95f42646f523b` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2/general/weights/best.pt` | 6466730 | `69494714549dd0511415798106ce738054c0e0e656c9c637f9d2ffb922ca5d5c` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2/release.json` | 34101 | `d373e0b23fcc907626ad86af675fe4d2b05dae6da185fb0287b62ad1f0756df8` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2-gated/crack/SOURCE-REPOSITORY-README.md` | 1760 | `0023ae4330ea7f5380b37c20a156fbdde3d6fee7c72c7f6e029b572802d1eaa0` | Có |
| `weights/multiservice-observer-v2-gated/crack/evaluation.json` | 30368 | `079c28646224a9b1d09f1f56ebae8fe563b5890467387c8067b1cf974e95e4c9` | Có |
| `weights/multiservice-observer-v2-gated/crack/model-manifest.json` | 864 | `d95712ebc6c962d451f33f81925a8da0eeabc7b73b128be77c7f6f8fade66cb3` | Có |
| `weights/multiservice-observer-v2-gated/crack/ontology.json` | 4108 | `abbafe923b85a5496ee6e270524559b2dee59c3877c7e2593fa584bd87d826f9` | Có |
| `weights/multiservice-observer-v2-gated/crack/taxonomy.json` | 1946 | `2a8a70ec2b7a240bb12f82e78b04de9b08df727d455ba804f29ea018255b3d91` | Có |
| `weights/multiservice-observer-v2-gated/crack/weights/best.pt` | 6470954 | `09752b4af514bc59a6c365ca3c63a546ac9e18f182dd6c4349453c298137e86e` | Có |
| `weights/multiservice-observer-v2-gated/evaluation/per-sign-results.csv` | 1857 | `268f468534935031f3e4beb34029d98c75fa3b3c0f0db0a037efb140ea8281c0` | Có |
| `weights/multiservice-observer-v2-gated/evaluation/protocol.json` | 1878 | `8fe677500f97863f74209ecb2ea843e68693edb71dd23b7df70871eb1b36337a` | Có |
| `weights/multiservice-observer-v2-gated/evaluation/report.json` | 20179 | `b8ac2c5062cdd454f5561c29a3b66376d0d6d9565e30cee8b6b1334a37a7174a` | Có |
| `weights/multiservice-observer-v2-gated/general/ATTRIBUTION.txt` | 6958 | `94b08064723e5c76b32b1f4f0fc65a708fec66da7bed29967a1208be34a1681f` | Có |
| `weights/multiservice-observer-v2-gated/general/evaluation.json` | 41812 | `ef7acf92ddce5f4e0c720592dd9c97770eb82241c5b7fdaca773c6ae33ae016c` | Có |
| `weights/multiservice-observer-v2-gated/general/external-test-reference.json` | 688 | `c53ac8fab35a8115b3552981f6233fd8defcf6eb84282a2cecc67ad514e17b2c` | Có |
| `weights/multiservice-observer-v2-gated/general/model-manifest.json` | 1683 | `d753f23673081813abcb6c9765c8a6942e0f19e8773271cf3cd26948a186a1ca` | Có |
| `weights/multiservice-observer-v2-gated/general/ontology.json` | 4108 | `abbafe923b85a5496ee6e270524559b2dee59c3877c7e2593fa584bd87d826f9` | Có |
| `weights/multiservice-observer-v2-gated/general/taxonomy.json` | 7006 | `d000249a95ddffff213cf7bb9ade5dc8e5dc2e89d6165ae9b0c95f42646f523b` | Có |
| `weights/multiservice-observer-v2-gated/general/weights/best.pt` | 6466730 | `69494714549dd0511415798106ce738054c0e0e656c9c637f9d2ffb922ca5d5c` | Có |
| `weights/multiservice-observer-v2-gated/release.json` | 35641 | `2bbe78ba3306d0ff8222d08a118dac50d1a24757706c66a7f8ad23858e747734` | Có |
| `weights/multiservice-observer-v2-tested/crack/SOURCE-REPOSITORY-README.md` | 1760 | `0023ae4330ea7f5380b37c20a156fbdde3d6fee7c72c7f6e029b572802d1eaa0` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2-tested/crack/evaluation.json` | 30368 | `079c28646224a9b1d09f1f56ebae8fe563b5890467387c8067b1cf974e95e4c9` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2-tested/crack/model-manifest.json` | 864 | `d95712ebc6c962d451f33f81925a8da0eeabc7b73b128be77c7f6f8fade66cb3` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2-tested/crack/ontology.json` | 4108 | `abbafe923b85a5496ee6e270524559b2dee59c3877c7e2593fa584bd87d826f9` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2-tested/crack/taxonomy.json` | 1946 | `2a8a70ec2b7a240bb12f82e78b04de9b08df727d455ba804f29ea018255b3d91` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2-tested/crack/weights/best.pt` | 6470954 | `09752b4af514bc59a6c365ca3c63a546ac9e18f182dd6c4349453c298137e86e` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2-tested/evaluation/protocol.json` | 1878 | `8fe677500f97863f74209ecb2ea843e68693edb71dd23b7df70871eb1b36337a` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2-tested/evaluation/report.json` | 20179 | `b8ac2c5062cdd454f5561c29a3b66376d0d6d9565e30cee8b6b1334a37a7174a` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2-tested/general/ATTRIBUTION.txt` | 6958 | `94b08064723e5c76b32b1f4f0fc65a708fec66da7bed29967a1208be34a1681f` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2-tested/general/evaluation.json` | 41812 | `ef7acf92ddce5f4e0c720592dd9c97770eb82241c5b7fdaca773c6ae33ae016c` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2-tested/general/external-test-reference.json` | 688 | `c53ac8fab35a8115b3552981f6233fd8defcf6eb84282a2cecc67ad514e17b2c` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2-tested/general/model-manifest.json` | 1683 | `d753f23673081813abcb6c9765c8a6942e0f19e8773271cf3cd26948a186a1ca` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2-tested/general/ontology.json` | 4108 | `abbafe923b85a5496ee6e270524559b2dee59c3877c7e2593fa584bd87d826f9` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2-tested/general/taxonomy.json` | 7006 | `d000249a95ddffff213cf7bb9ade5dc8e5dc2e89d6165ae9b0c95f42646f523b` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2-tested/general/weights/best.pt` | 6466730 | `69494714549dd0511415798106ce738054c0e0e656c9c637f9d2ffb922ca5d5c` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v2-tested/release.json` | 34730 | `3720bb9532cb3d9ad3d4b623b76eb7ca398720a3ef6701c4446cb4a99bfaa4c7` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v3/crack/SOURCE-REPOSITORY-README.md` | 1760 | `0023ae4330ea7f5380b37c20a156fbdde3d6fee7c72c7f6e029b572802d1eaa0` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v3/crack/evaluation.json` | 30368 | `079c28646224a9b1d09f1f56ebae8fe563b5890467387c8067b1cf974e95e4c9` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v3/crack/model-manifest.json` | 864 | `d95712ebc6c962d451f33f81925a8da0eeabc7b73b128be77c7f6f8fade66cb3` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v3/crack/ontology.json` | 4108 | `abbafe923b85a5496ee6e270524559b2dee59c3877c7e2593fa584bd87d826f9` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v3/crack/taxonomy.json` | 1946 | `2a8a70ec2b7a240bb12f82e78b04de9b08df727d455ba804f29ea018255b3d91` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v3/crack/weights/best.pt` | 6470954 | `09752b4af514bc59a6c365ca3c63a546ac9e18f182dd6c4349453c298137e86e` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v3/general/ATTRIBUTION.txt` | 6958 | `94b08064723e5c76b32b1f4f0fc65a708fec66da7bed29967a1208be34a1681f` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v3/general/evaluation.json` | 41812 | `ef7acf92ddce5f4e0c720592dd9c97770eb82241c5b7fdaca773c6ae33ae016c` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v3/general/external-test-reference.json` | 688 | `c53ac8fab35a8115b3552981f6233fd8defcf6eb84282a2cecc67ad514e17b2c` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v3/general/model-manifest.json` | 1683 | `d753f23673081813abcb6c9765c8a6942e0f19e8773271cf3cd26948a186a1ca` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v3/general/ontology.json` | 4108 | `abbafe923b85a5496ee6e270524559b2dee59c3877c7e2593fa584bd87d826f9` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v3/general/taxonomy.json` | 7006 | `d000249a95ddffff213cf7bb9ade5dc8e5dc2e89d6165ae9b0c95f42646f523b` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v3/general/weights/best.pt` | 6466730 | `69494714549dd0511415798106ce738054c0e0e656c9c637f9d2ffb922ca5d5c` | Không theo cấu hình hiện tại |
| `weights/multiservice-observer-v3/release.json` | 33947 | `ee9ee3fbb4ea21390a237fefcc4c8ae5bc10c0eae23789e712c1945bfc0e8ebf` | Không theo cấu hình hiện tại |
| `weights/yolov8n-cls-fixgo.pt` | 2974408 | `959d3e9823c55ae0948ce08d75261dca630678d22228404ae03dd4ee7dc7532d` | Có |
| `weights/yolov8n.pt` | 6549796 | `f59b3d833e2ff32e194b5bb8e08d211dc7c5bdf144b90d2c8412c47ccfc83b36` | Không theo cấu hình hiện tại |
| `cache/pad/anti-spoof-mn3.onnx` | 12270179 | `c4c99af04603b62d7e44f6f4daeb33e0daeccc696008c0b1d62f6f5cebbb3262` | Có |
| `cache/pad/mn3-bgr-fp32.xml` | 370874 | `cfe4e5b5125715d2fe837af41453f96049747793bc9c6af44ca23cba1666847e` | Không theo cấu hình hiện tại |
| `cache/pad/mn3-bgr-fp32.bin` | 12226172 | `d777cee4902145e984b17875b2b383df10ce5a6bf72d55d5c00b829514fdedfc` | Không theo cấu hình hiện tại |
| `cache/pad/mn3-fp32.xml` | 450318 | `74c534aa95d1b0256aee6108fe252d101ca547f0ace2818d5e0dc981e0da7a4d` | Không theo cấu hình hiện tại |
| `cache/pad/mn3-fp32.bin` | 12226212 | `8be627ebf2cd218a29c282edeab52cfd2262c3d6a7d53ffdb2dfae69e8fa74f4` | Không theo cấu hình hiện tại |
| `cache/pad/manifest.json` | 403 | `1da875d3e39dea4fc2e6977972421cc7df14ccd0e00de0046ad2d284fd347adf` | Không theo cấu hình hiện tại |
| `cache/pad/descriptor-license.txt` | 10255 | `4d10fe5f3aa176b05b229a248866bad70b834c173f1252a814ff4748d8a13837` | Không theo cấu hình hiện tại |
| `cache/pad/upstream-MIT.txt` | 1072 | `36bbbe52e0602c3ce36f4ecfd6f8cd7d1ae334217e436ed4692a8de27e3de6a8` | Không theo cấu hình hiện tại |
| `cache/huggingface/hub/models--openai--clip-vit-base-patch32/refs/main` | 40 | `8fc3c24cb66a342cff181840732deef7ecfe19c388c08b980ec47fef6bfaacf0` | Có |
| `cache/huggingface/hub/models--openai--clip-vit-base-patch32/snapshots/3d74acf9a28c67741b2f4f2ea7635f0aaf6f0268/config.json` | 4186 | `b575ef3c36f2a057fa19e221650105052d61cc9c1a972ec15019c6261ec98770` | Có |
| `cache/huggingface/hub/models--openai--clip-vit-base-patch32/snapshots/3d74acf9a28c67741b2f4f2ea7635f0aaf6f0268/merges.txt` | 524657 | `f526393189112391ce6f9795d4695f704121ce452c3aad1f5335cc41337eba85` | Có |
| `cache/huggingface/hub/models--openai--clip-vit-base-patch32/snapshots/3d74acf9a28c67741b2f4f2ea7635f0aaf6f0268/preprocessor_config.json` | 316 | `910e70b3956ac9879ebc90b22fb3bc8a75b6a0677814500101a4c072bd7857bd` | Có |
| `cache/huggingface/hub/models--openai--clip-vit-base-patch32/snapshots/3d74acf9a28c67741b2f4f2ea7635f0aaf6f0268/pytorch_model.bin` | 605247071 | `a63082132ba4f97a80bea76823f544493bffa8082296d62d71581a4feff1576f` | Có |
| `cache/huggingface/hub/models--openai--clip-vit-base-patch32/snapshots/3d74acf9a28c67741b2f4f2ea7635f0aaf6f0268/special_tokens_map.json` | 389 | `f8c0d6c39aee3f8431078ef6646567b0aba7f2246e9c54b8b99d55c22b707cbf` | Có |
| `cache/huggingface/hub/models--openai--clip-vit-base-patch32/snapshots/3d74acf9a28c67741b2f4f2ea7635f0aaf6f0268/tokenizer.json` | 2224041 | `b556ac8c99757ffb677208af34bc8c6721572114111a6e0aaf5fa69ff0b8d842` | Có |
| `cache/huggingface/hub/models--openai--clip-vit-base-patch32/snapshots/3d74acf9a28c67741b2f4f2ea7635f0aaf6f0268/tokenizer_config.json` | 592 | `34b7336e4bee12e0a9730eaf5189f582ef3c3eea5027f65730e5717256755aad` | Có |
| `cache/huggingface/hub/models--openai--clip-vit-base-patch32/snapshots/3d74acf9a28c67741b2f4f2ea7635f0aaf6f0268/vocab.json` | 862328 | `5047b556ce86ccaf6aa22b3ffccfc52d391ea4accdab9c2f2407da5b742d4363` | Có |

## Nguồn đối chiếu

- [CLIP model card](https://huggingface.co/openai/clip-vit-base-patch32): cần đánh giá riêng cho bối cảnh sử dụng; benchmark smoke không chứng minh chất lượng.
- [Ultralytics licensing](https://www.ultralytics.com/license): chủ dự án cần xác định điều kiện áp dụng cho cách công bố/phân phối FixGo; chưa kết luận license deployment đã được đáp ứng.
- [OpenVINO 2026.4.1 package metadata](https://pypi.org/pypi/openvino/2026.4.1/json): có Python 3.10/Linux x86_64 wheels; runtime local được đo trên Python 3.14.4, target production Python3.12 CPU đã build và technical smoke PASS ởPhase2; quality chưa được đánh giá.
- Model PAD nguồn được ghi trong ~/.cache/fixgo-pad-mn3/manifest.json; source URL: https://storage.openvinotoolkit.org/repositories/open_model_zoo/public/2022.1/anti-spoof-mn3/anti-spoof-mn3.onnx .

## Bundle local đã chuẩn bị

Đã thực thi stage-artifacts.py:30 file required,676135689 bytes, verify source/copy SHA256 khớp inventory. Thư mục tạm `/tmp/fixgo-production-model-bundle-verified-dce7336` có weights/,cache/,checksums.sha256, không có dataset/biometrics/venv. Đây là staging local, không phải backup bền vững hoặc cloud transfer. Các Hugging Face symlinks đã dereference.

Laptop WD repository root, tạo bundle mới ngoài Git (không overwrite):

```bash
python3 scripts/production/stage-artifacts.py --output /tmp/fixgo-model-bundle-NEW_RELEASE
```

Kỳ vọng mọi hash đúng; thiếu source/artifact đổi hash/thiếu dung lượng → dừng, không thay model hoặc tải latest. Không cần cloud approval để staging local. Sau khi có phê duyệt SSH/đường truyền/host key, dùng host alias đã xác minh và thay đúng release directory:

```bash
rsync -a --checksum /tmp/fixgo-model-bundle-NEW_RELEASE/ APPROVED_SSH_HOST:/opt/fixgo/deploy/models/
# Trên AWS, WD /opt/fixgo/deploy/models:
sha256sum -c checksums.sha256
```

Chưa chạy rsync/SSH. Chỉ trỏ MODEL_WEIGHTS_DIR/MODEL_CACHE_DIR đến bundle đã verify; sai hash hoặc quyền đọc → dừng. Lưu model licenses/attribution kèm release; PAD license notices ở local cache cần được đưa vào gói bàn giao license riêng, không suy diễn approval sinh trắc từ việc có model.

Đã kiểm thử CLIP load offline từ cache trong bundle đã stage, độc lập với symlink/blob cache gốc: PASS (`evidence/staged-clip-cache.log`). Chưa chứng minh runtime image Python3.12/CPU tương đương.

## Phase2 production scope

Theo model registry NOT_IN_OBJECT_FLOW/RESEARCH_ONLY và ownerapproval, production MULTISERVICE_OBSERVER_ENABLED=false. Giữ toàn bộ nghiên cứu/source/weights/results. stage-artifacts.py và validate-inputs.py yêu cầu active subset trong phase2-production-artifacts.json, không còn bắt chuyển research observer. Inventory Phase1 và bundle30files giữ nguyên; Phase2 đã kiểm tra SHA256 đủ30files. Không dùng flags để tựapprove PAD hoặc tắt CLIP/FaceCore.

Actual CPU image load CLIP/category/YuNet/SFace PASS,3synthetic fixtures và local/image semantic parity PASS; `/health`200, `/ready`503 với PAD_BLOCKED_DATA và catalog standalone offline. MN3OpenVINO inferfinite kỹ thuật không chứng minh APCER/BPCER hoặc acceptance. Approval registry rỗng; chưa có subject-disjoint licensed/consented corpus và reviewer-approved results. Protocol docs/implementation/face-id/pad-evaluation.md; required min300bonafide/30subjects và100mỗi print/screen/video trong policy phải được đáp ứng; không tựhạthreshold/approve. Source license receipts không thay thế model release license/biometric consent review; các khoản upstream chưa xác minh vẫn cần ownerreview.
