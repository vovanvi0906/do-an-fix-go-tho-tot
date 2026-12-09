# PAD current status

**Phân loại chính xác: PAD đã có implementation và inference model thật; evaluated mode đang bị khóa vì thiếu dữ liệu/approval; local dùng experimental mode có thể PASS và tham gia nghiệp vụ. Chưa đủ điều kiện tuyên bố chống giả mạo thực tế.** E03, E04, E13, E14.

| Thành phần | Hiện trạng source/config | Bằng chứng |
|---|---|---|
| Model | MN3 ONNX SHA `c4c99af04603b62d7e44f6f4daeb33e0daeccc696008c0b1d62f6f5cebbb3262`, OpenVINO CPU | Hash + load + synthetic measure mới E13 |
| Python PAD registry | `APPROVED_EVALUATIONS = {}` | `pad_policy.py`, smoke count 0 |
| Nest allowlist | `APPROVED_FACE_PAD = Object.freeze({})` | `face-evidence.gateway.js` |
| Evaluated approval | Không record/reference hợp lệ; `PAD_BLOCKED_DATA` | Evaluated provider capabilities thật E13 |
| Experimental runtime | FACE_PAD_MODE=experimental, threshold .60 ở server/AI `.env` | E14; process đang chạy không xác nhận |
| Capture policy flag | Local true, chỉ là cấu hình gate | Không là bằng chứng văn bản consent/protocol được duyệt |
| Production gate | Python từ chối experimental nếu NODE_ENV hoặc APP_ENV production; backend experimentalPad=false trong production | Source + synthetic unit tests |
| Bona fide FixGo / attack FixGo dataset | Không thấy manifest/trials thật được kiểm chứng | E17–E19 |
| APCER print / screen / video replay | NOT_MEASURED | Không lấy synthetic mock score làm attack evidence |
| BPCER / ACER | NOT_MEASURED | Có công thức/validator, không có held-out thật |

`ExperimentalMn3Pad.measure()` chỉ trả Measurement/evaluated=false; `.assess()` của lớp này không bao giờ tự trả PASS. **Nhưng** `ThresholdMn3Pad` là adapter khác: nếu model ready và real_score≥threshold thì PadEvidence PASS. `FaceCore.padReady()` chấp nhận `padExperimentalReady` khi opt-in; gateway kiểm exact MN3 version/hash, mode và threshold cùng AI. Do đó “registry rỗng nên mọi enrollment/proof luôn bị chặn” là kết luận sai với cấu hình local hiện tại.

Evaluated path yêu cầu exact artifact/model/preprocessing/**crop** version, dataset/protocol/report hashes, subject-disjoint split, threshold selection, ≥300 bona fide trials, ≥30 subjects, ≥100 attacks mỗi print/screen/video_replay, APCER≤.05 từng loại, BPCER≤.10, FTA≤.05, limitations và approver role/reference. Gate phân biệt BLOCKED_DATA/BLOCKED_APPROVAL. Các target trong source không phải chất lượng đã đạt. Approval Python còn cần Nest allowlist cùng evaluation reference.

Hai crop khác nhau: evaluated/research tight+linear, experimental expanded+cubic. Một evaluation trên crop cũ không tự duyệt experimental crop mới. Sandbox lại threshold .85; tuyệt đối không chuyển kết quả sandbox sang acceptance ngưỡng .60. `test_pad_threshold` có tên test “indoor real/reject spoof” nhưng **model bị Mock**, score .65/.20 được nhập bằng tay; chỉ test số học, không phải trial người thật.

Failure policy có sẵn: thiếu/hash sai model, invalid crop/output, multi/no face, exception → NOT_EVALUATED/INCONCLUSIVE/FAIL; không tạo template/proof mới nếu PAD không PASS. Timeout poison provider; busy không trả evidence. Model hash khớp không chứng minh anti-spoof efficacy. CPU smoke hiện tại chỉ chứng minh input/output, không PAD trước ảnh in/màn hình.

Research luôn padDecision NOT_EVALUATED, verified=false/proof=null kể cả real score cao. Sandbox phát TEST_PASS/testAccepted với padDecision NOT_EVALUATED, proof=null. Không dùng các đường đó hoặc synthetic approved-record fixtures để ghi registry approval.

Một điểm cần quyết định trước release: `requireOrderProof()`/`consumeOrder()` kiểm lineage/time/epoch nhưng không lọc `policyVersion` hoặc `padModelVersion` theo allowlist mới khi **dùng proof đã cấp**. Điều này được comment trong status thừa nhận nhằm tái dùng proof còn hạn. Nếu cùng DB/config chuyển từ experimental sang production trong TTL, chưa có rule loại proof experimental tại consumption. Đây là rủi ro suy ra từ source; chưa chạy exploit hoặc tạo proof thử. Cần policy rõ và test cô lập, không tự sửa trong audit.

Không bật PAD mới, không thay threshold/registry/allowlist, không chạy attack người thật hoặc thu dữ liệu. Tiêu chí tiếp theo: protocol/dataset có quyền, held-out theo người/device/session, measurement acquisition và attacks riêng, CI và acceptance review trước khi đề nghị enable evaluated mode.
