# PAD datasets and consent-based collection fallback

> **Phạm vi mới của chủ dự án20/12/2026:** corpus60người/1.200trial và các phương án nghiên cứu dưới đây không là điều kiện bắt buộc triển khai demo. Giữ cash/direct settlement hiện có theo yêu cầu mới, không dùng mapping đề tài cũ để ép tích hợp provider. Không đổi acceptance evaluated/threshold; local hiện experimental0.60 khác productionpolicy, owner đã duyệt và scope demo đã implement, xem [AWS runbook07](../aws-production-deployment/07-aws-deployment-runbook.md). Những mục cần “owner chọn A/B/C” phía dưới là snapshot trước điều chỉnh, không yêu cầu chọn lại để chuẩn bị deployment.


## Final blocker review — nguồn gốc sample size và lựa chọn khóa luận

**60 người/30 calibration/30 test/1.200 trial là kế hoạch nội bộ được đề xuất, không phải yêu cầu đề tài hay chứng nhận ISO đã xác minh.** Các lượt trước đã dùng kế hoạch này như điều kiện chung cho staging; cách diễn đạt đó quá rộng. Nó chỉ mô tả phương án đánh giá đầy đủ A. Runtime evaluated gate hiện vẫn có hiệu lực và không được sửa trong lượt này.

| Nguồn | Điều thực sự được quy định | Phân loại |
|---|---|---|
| [Baseline đề tài được người dùng xác nhận16/12](../thesis-readiness-audit/18-user-provided-baseline.md) và [rubric được cung cấp](../thesis-readiness-audit/01-iuh-evaluation-rubric.md) | Face Verification trước ca, luồng end-to-end và kết quả kiểm thử; không nêu60/30–30/1.200. Chính tài liệu ghi chưa có signed SRS/rubric gốc để xác minh các điều kiện khác | Nguồn đề tài mới hơn mapping19/11, ưu tiên cho phạm vi hiện hành; không tự bỏ toàn bộ Face hoặc thay yêu cầu money-net-into-wallet bằng cash bookkeeping |
| [Mapping đề tài T](../ai-thesis-audit/01-thesis-requirement-mapping.md), nguồn người dùng cung cấp ngày19/11 | Face verification chính chủ, kiểm thử và tính chính xác; không có60 người/30–30/1.200 trial hoặc APCER/BPCER target cụ thể. Mapping cũng ghi chưa có bản đăng ký/DOCX gốc của trường để đối chiếu | Yêu cầu học thuật có bằng chứng trong repo; không đại diện quy định giảng viên chưa cung cấp |
| Commit `7ae16c7`,13/11/2026, [participant protocol](../implementation/face-id/participant-test-protocol.md) | **Proposal** pilot24 người:8 calibration/16 test, feasibility, không certification; đây là đề xuất sớm hơn60 người | Thiết kế nghiên cứu nội bộ, chưa approved |
| Commit `52fb0e7`,14/11/2026, `ai-service/pad_policy.py:24–34` | Comment “Proposed minimums/targets for review; not accepted policy until approved”;300 bona fide trials,30bona fide evaluation subjects,100 attacks/instrument, APCER≤.05/BPCER≤.10/FTA≤.05 | Gate release nội bộ được code enforce. Git author VanVi không tự chứng minh giảng viên đã duyệt hoặc ai đã viết bằng agent |
| Cùng commit, [Lab protocol](../ai-labs/faceid-pad-evaluation-protocol.md), `face_evaluation.py` | ≥8subjects/split trong công cụ; khác gate runtime30 test subjects. Không có yêu cầu30calibration trong `PadEvaluationRecord` | Hai cấu hình nội bộ khác mục đích, không lấy8thay30 khi approve runtime |
| Commit `c9f26d7`,09/12/2026, bản HEAD của tài liệu này | “Thiết kế đề xuất”60 người chia30/30, mỗi split300 bona fide+100 mỗi attack; cần power/CI review | Nguồn kế hoạch60/30/30 trong repo, không phải yêu cầu bên ngoài |
| Hướng dẫn Phase3 trong hội thoại/worktree20/12 | Tổng được diễn giải thành `2 × (300 + 3 × 100) = 1.200` independent presentations, chưa dự phòng failures | Phép tính/kế hoạch operator do agent cụ thể hóa; không thêm yêu cầu học thuật bắt buộc |
| [ISO/IEC30107-3:2023 abstract chính thức](https://www.iso.org/standard/79520.html) | Nguyên tắc/phương pháp đánh giá PAD và reporting/classification. Repo không dẫn clause nào buộc đúng60/30/30/1.200 | Cơ sở phương pháp; abstract không đủ chứng nhận conformity hoặc chứng minh toàn bộ tiêu chuẩn không có điều kiện khác |

`MIN_BONA_FIDE_SUBJECTS=30` đếm **bona fide subjects của evaluation**, không bắt buộc tổng60 người. Subject-disjoint là yêu cầu độc lập dữ liệu, không tự suy ra hai split có kích thước bằng nhau. Bản hiện có chưa có power analysis chứng minh60là sample size duy nhất. Số trial không đồng nghĩa số frame, và empirical zero errors không chứng minh zero risk.

| Phương án | Thời gian/khối lượng/chi phí dự kiến | Độ tin cậy và khả năng bảo vệ trước giảng viên | Tác động lên gate hiện tại |
|---|---|---|---|
| **A: đầy đủ kế hoạch hiện tại** |1.200 trial,60 người, nhiều phiên/2 thiết bị/vật liệu in/phát lại. Ước tính2–4 tuần nếu tuyển người thuận lợi; chi phí in, đi lại, lưu trữ và nhân lực, chưa báo giá | Tốt nhất trong ba phương án về in-domain coverage và CI nếu thiết kế tốt; vẫn không là certification/production guarantee. Có thể không đạt model targets | Có khả năng đáp gate hiện có nếu đủ data/scored denominators/metrics và approval thật; không tự PASS |
| **B: corpus licensed + device validation** | Chờ quyền/EULA chưa có ETA; sau grant/metadata phù hợp khoảng3–10 ngày kỹ thuật, dữ liệu có thể GB-scale. Cần storage ngoài laptop, không tải trước duyệt | Giảm tuyển người, có benchmark độc lập nhưng domain/camera/license/split khác FixGo. Cần provenance và in-domain validation thật | Không tự đáp30 test subjects/300 bona fide/100 mỗi attack. Replay-Attack officialtest20 người/80 real/80 print còn thiếu; OULU không đủ nhãn static-screen riêng. Không gộp tùy tiện hoặc nhân frame |
| **C: prototype khóa luận, công bố giới hạn** | Dùng lại **đề xuất pilot24 người8/16** làm ứng viên để owner/giảng viên chốt, hoặc protocol khác được duyệt. Ước tính3–7 ngày kỹ thuật sau consent/thiết bị sẵn; effort thấp hơnA. Không tự đặt sample count mới thành acceptance | Phù hợp deadline: minh bạch FMR/FNMR, APCER từng attack, BPCER/FTA, CI rộng, thiết bị/phạm vi hẹp. Dễ bảo vệ nếu giảng viên duyệt mục tiêu prototype; không bảo đảm hội đồng chấp nhận nếu yêu cầu đề tài khác | **Không đủ để mở gate evaluated hiện có**. Chỉ nghiên cứu/offline hoặc staging feature-independent với Face bị chặn; không giả approved registry/proof, không production claim |

Các mốc thời gian trên là **ước lượng lập kế hoạch**, không SLA nhà cung cấp hay cam kết tiến độ. **Khuyến nghị: C là phạm vi nghiệm thu học thuật chính, B là bổ sung khi có quyền/dung lượng**, A giữ làm mục tiêu release đầy đủ nếu chủ dự án thực sự cần phục vụ người dùng qua luồng Face protected. Chủ dự án và giảng viên quyết định; hiện chưa chọn thay hoặc thay policy. Chọn C không tự giải quyết positive order E2E có Face: muốn mở chức năng đó vẫn phải đáp gate hiện có hoặc có đề xuất policy mới được review riêng, không bypass.

VớiC, khối lượng trial phải được chốt theo pilot thật và đủ nhãn đã chọn, **không mặc định1.200**. Runner calibration hiện đòi100 scored attacks mỗi instrument; pilot nhỏ có thể trảINSUFFICIENT_CALIBRATION. Khi đó chỉ báo descriptive baseline/score distribution/CI trong đúng phạm vi, không lấy metric đó điền record calibrated. Tên role SECURITY_LEAD trong registry cũng là quy ước nội bộ, không là bằng chứng trường bắt buộc có một bộ phận security; người review học thuật/data và người có quyền release phải được owner xác định rõ, không do agent tự nhận vai trò.

Không dùng research route, experimental runtime cũ hoặc synthetic approval fixtures để hoàn tất đơn protected. Lịch sử [experimental flow](../faceid/EXPERIMENTAL-PAD-FLOW.md) có lần đổi ngưỡng theo một camera trial; đó không phải acceptance corpus, không tái áp dụng trong task này. Thực hiện collection/evaluation theo phần hướng dẫn sau **chỉ khi phương án/protocol tương ứng được duyệt**; các phần60 người/1.200 trial bên dưới thuộcA, không là điều kiện duy nhất để bắt đầu khóa luận hoặc core staging.

**Không hạ chuẩn đầu ra học thuật bằng cách đổi tên:** baseline16/12 coi Face Verification là yêu cầu gốc; chỉ “evaluated PAD nâng cao” được phân loại phát sinh/hỗ trợ. Nếu protected Face còn blocked, báo PARTIAL/NOT_ACCEPTED và xin chốt scope với giảng viên, không dùng lựa chọnC để tự đánh dấu toàn bộ B06/PAY-01/đề tàiPASS.

**BLOCKED_DATA:** chưa có bộ PAD được tải và xác minh đủ quyền/labels/splits/attack coverage để đo MN3. Không tạo APCER/BPCER/ACER giả hoặc dùng ảnh ORL/FEI làm bona fide presentation. Evaluator/tool tests không là PAD accuracy.

| Nguồn chính thức | Phù hợp | Quyền/truy cập quan sát | Quyết định |
|---|---|---|---|
| [Replay-Attack — Idiap](https://www.idiap.ch/en/dataset/replay-attack) | Real access, print, screen photo, video; subject-disjoint | Trang chính thức trỏ Zenodo4593128; metadata/download không truy cập được trong môi trường; user chưa có grant | Không dùng mirror hoặc vượt access; BLOCKED_ACCESS. Trang có đoạn mô tả speech không nhất quán nên dùng phần Face protocol, không lấy đoạn đó làm dataset facts |
| [OULU-NPU](https://sites.google.com/site/oulunpudatabase/) | Mobile bona fide/print/video, subject-disjoint | EULA phải do người có vị trí thường trực tại đơn vị ký và gửi bằng institutional email | Không ký/gửi thay user, không download trái grant |
| [MSU-MFSD](https://biometrics.cse.msu.edu/Publications/Databases/MSUMobileFaceSpoofing/index.htm) | Genuine/printed/video replay | Official yêu cầu fill/sign/send agreement và approval trước download | BLOCKED_EULA; không sử dụng link bên thứ ba |
| [NUAA](http://parnec.nuaa.edu.cn/xtan/data/nuaaimposterdb.html) / [CASIA-FASD](https://www.cbsr.ia.ac.cn/english/FaceAntiSpoofDatabases.asp) | Potential partial print/replay baseline | Official pages không truy cập được nên chưa xác minh quyền và package labels | Không lấy license do mirror/Kaggle tự gắn; không tải |
| [CelebA-Spoof](https://github.com/ZhangYuanhan-AI/CelebA-Spoof) | Noncommercial research release với labels | Official README đọc được qua raw; Google/Baidu drive package, chưa có subset verified đủ clip/instrument split | MN3 đã train trên CelebA-Spoof; không chọn như independent cross-domain evidence và không tự gán screen/video labels từ static frames. Không tải massive package chưa xác minh protocol/exposure |

User xác nhận chưa có EULA/grant cho các bộ gated. Không gửi email/form, không vượt CAPTCHA/login, không paid cloud. Source fetch status/provenance trong evidence; công cụ có sẵn để chạy khi có dataset hợp lệ.

## Protocol thu thập để người dùng thực hiện sau — chưa tuyển/thu người

Đây là proposal, chưa ethics/data-policy approval. Trước thu: chủ nhiệm/đơn vị duyệt protocol, người chịu trách nhiệm dữ liệu, consent notice và safeguards. Chỉ người trưởng thành tự nguyện; không dùng nhân viên/khách FixGo như điều kiện bắt buộc nhận việc, có phương án từ chối không bất lợi. Không dùng ảnh/người không consent làm attack target.

Consent phải tách: (a) ghi video/ảnh mặt cho nghiên cứu verification/PAD, (b) tạo ảnh in/screen/video replay của chính người đó, (c) lưu trữ/thời hạn/truy cập/xóa, (d) công bố chỉ aggregate deidentified metrics, không công bố mặt/embedding. Ghi quyền rút lại, đầu mối liên hệ và hạn rút trước aggregate anonymization; không hứa xóa mọi published aggregate. Không tự upload lên dịch vụ ngoài.

Thiết kế đề xuất: tối thiểu60 người chia30 calibration/30 held-out theo identity, 2 sessions/người ở ngày/điều kiện khác nhau, camera/mobile devices và lighting phù hợp FixGo. Mỗi split300 bona fide attempts và ≥100 attacks cho **mỗi** print, screen-static-photo, video_replay; phân bố theo người/instrument, tránh chỉ1 subject tạo hàng trăm frame. Đây là mục tiêu trước pilot, chưa phải sample size thống kê bảo đảm rare-event FMR; cần power/CI review trước chốt.

Capture bona fide là người thật trình diện trước camera; attacks là camera ghi lại ảnh in của người đó, ảnh tĩnh trên màn hình, hoặc video phát lại. Đa dạng printer matte/gloss, màn hình/device/độ sáng/góc/khoảng cách, background, ánh sáng, kính/occlusion theo protocol. Mỗi trial có ground truth do operator ghi độc lập trước model; không dùng model score để đặt nhãn. Không yêu cầu attack thủ thuật nguy hiểm hoặc tài liệu cá nhân thật.

Giữ subject pseudonym S###, clip/trial/group ID, device/instrument code, session/condition, consent reference và SHA. Identity mapping/consent records tách kho, mã hóa/least privilege; không đưa tên/số giấy tờ vào manifest. Raw media private encrypted storage, embeddings transient, chỉ outcomes/scores/latency deidentified xuất vào docs. Chốt retention cụ thể với người tham gia trước thu; hủy print/attack copies sau thời hạn; test việc rút lại/xóa.

Frame policy khóa trước inference: ví dụ1 frame giữa mỗi clip để phù hợp single-image Core, hoặc declared fixed offsets rồi aggregate thành1 trial theo rule định trước; không chọn frame theo score; không đếm frames cùng clip là independent. Giữ mọi acquisition/timeout/technical failure trong denominator/outcome phù hợp. Calibrate trên split riêng đúng crop version/quality/modelhash; khóa config trước held-out. Báo APCER từng instrument, BPCER, worst-APCER ACER, FTA/nonresponse/latency và subject/clip CIs; thiếu nhóm → không approval.

## Phase 3 — hướng dẫn thao tác cụ thể, 20/12/2026

**Chưa được phép thu dữ liệu hoặc phê duyệt acceptance.** Registry runtime `ai-service/pad_policy.py` yêu cầu **30 bona fide subjects** trong evaluation; mục ≥8 subjects trong protocol Lab cũ không đủ cho release. Các mức 300 bona fide /100 mỗi attack và APCER≤5%, BPCER≤10%, FTA≤5% vẫn là **đề xuất trong code, cần người có thẩm quyền duyệt**; không tự đổi chúng. Không có mẫu presentation nào đã được xác nhận đủ quyền/label/split để trừ khỏi số mẫu còn thiếu.

Kế hoạch thu tối thiểu để review: 60 người trưởng thành, 30 calibration và 30 test, không trùng người. Mỗi người thực hiện 10 lần bona fide độc lập (5 lần mỗi phiên, hai phiên khác ngày); 30×10=300 mỗi split. Trong **mỗi split**, chọn 20 người, mỗi người thực hiện 5 lần **cho từng** print/screen/video_replay: 100 trial/instrument. Tổng dự kiến 1.200 trial cho hai split, chưa tính dự phòng acquisition failure. Đây là sàn về số trial, không đảm bảo đủ scored trials hoặc đủ power/CI; reviewer chốt dự phòng trước thu. Không lấy 10 frames của một clip làm 10 trial.

| Yếu tố | Cách thực hiện và ghi nhận trước inference |
|---|---|
| Camera | Ít nhất 2 model Android mục tiêu, camera trước; ghi device/camera/OS/build, độ phân giải; chia đều thiết bị trong mỗi split |
| Ánh sáng | 3 lần sáng phòng đều, 3 lần sáng tự nhiên tán xạ, 2 lần thiếu sáng, 2 lần ngược sáng mỗi người; ghi condition. Không ép quality gate chấp nhận ảnh tối |
| Góc/khoảng cách | Chính diện và lệch trái/phải khoảng 15°, cách camera khoảng 30–60 cm theo framing của app; ghi góc/khoảng cách, không đổi preprocessing/crop |
| Print | Camera quay lại ảnh in của người đã consent; ít nhất 2 kiểu giấy/printer nếu có. Ảnh JPEG gốc chưa qua in **không** là print attack |
| Screen | Camera quay lại **ảnh tĩnh** của cùng người trên ít nhất 2 màn hình, độ sáng 50%/100%; không gửi screenshot trực tiếp |
| Video replay | Camera quay lại clip của người đó đang được phát trên điện thoại/tablet, gồm chuyển động/chớp mắt tự nhiên; không gửi file clip nguồn trực tiếp |
| Trial | Clip 3–5 giây nếu được duyệt, khóa trước frame giữa clip bằng `frame_index`, hoặc chụp ảnh một lần theo protocol. Chỉ một frame đại diện/trial; không chọn theo score |
| Nhãn | Operator ghi `bona_fide`, `print`, `screen`, `video_replay` trước chạy model; `subject_id` là người được trình diện, không phải người cầm ảnh |

Chủ dự án lưu media vào kho riêng **ngoài repo**, ví dụ `/PRIVATE/pad/media/S001/session-01/trial-001.jpg`; manifest đường dẫn tương đối `S001/session-01/trial-001.jpg`. Ghi `sample_id`, `subject_id`, `group_id` (clip/session có nguồn chung), `path`, `attack_type`, `split=calibration|test`, `consent_or_dataset_rights_reference`, `media_sha256` đúng [template hiện có](PAD-MANIFEST.template.json). Giữ device/light/angle metadata trong sidecar riêng nối theo sample_id. Consent và bảng tên↔S### lưu tách, quyền hạn tối thiểu; phê duyệt thời hạn lưu/xóa và quyền rút trước thu. Không commit media, embeddings, manifest gắn danh tính, consent forms hay raw score rows theo người.

Lệnh chạy **sau khi protocol, quyền dữ liệu và máy chạy được duyệt**, WD repo trên laptop/workstation riêng:

```bash
df -h . /PRIVATE/pad
free -h
sha256sum /PRIVATE/models/cache/pad/anti-spoof-mn3.onnx
# Phải khớp c4c99af04603b62d7e44f6f4daeb33e0daeccc696008c0b1d62f6f5cebbb3262.
# Dùng Python environment đã có đúng OpenCV/numpy/OpenVINO; không tự install/download.
python ai-service/eval/pad_reliability.py \
  --manifest /PRIVATE/pad/manifest.json --media-root /PRIVATE/pad/media \
  --model-dir /PRIVATE/models/weights \
  --pad-model /PRIVATE/models/cache/pad/anti-spoof-mn3.onnx \
  --crop-mode evaluated --out /PRIVATE/pad/results/UNIQUE_RUN_ID
sha256sum /PRIVATE/pad/manifest.json /PRIVATE/pad/results/UNIQUE_RUN_ID/report.json
```

Các `/PRIVATE/...` là placeholder phải thay bằng đường dẫn thật; output phải chưa tồn tại. Chỉ đặt `authorized_for_offline_research=true` với rights/protocol reference thật sau cấp quyền; không sửa manifest để vượt guard. Runner nạp tất cả ảnh đã decode vào RAM và kiểm near-duplicates; không chạy 1.200 ảnh lớn trên laptop đang swap cao, cần máy đủ RAM hoặc thiết kế evaluator streaming qua review riêng. Không chia nhỏ test để chọn kết quả tốt. Runner **không tự duyệt** và không cập nhật registry.

### Checklist để chủ dự án trực tiếp thực hiện

1. Chốt người chịu trách nhiệm dữ liệu, người duyệt acceptance, protocol reference thật và consent cho cả ảnh thật lẫn vật liệu print/screen/video. Việc đã duyệt EAS **không** phê duyệt thu mặt hoặc PAD acceptance. Giữ nguyên các minima/targets phía trên.
2. Chọn ổ ngoài/kho riêng đủ chỗ, ngoài Git. Tạo `media/`, lưu consent/mapping riêng; gán S001–S030 calibration và S031–S060 test trước khi chụp. Thực hiện đúng số trial/ánh sáng/góc/thiết bị ở bảng, ghi cả lần acquisition thất bại; không chỉ giữ ảnh có score tốt.
3. Tạo `labels.csv` ngoài repo, một dòng/trial, các cột bên dưới. `group_id` phải giữ mọi clip/session/vật liệu chung cùng split; không biến nhiều frames của một clip thành trial độc lập. `frame_index` để trống khi dùng JPEG/PNG; với clip, chọn chỉ số frame từ protocol trước khi chạy model.

```csv
sample_id,subject_id,group_id,path,attack_type,split,consent_or_dataset_rights_reference,frame_index
```

Ví dụ cách điền: `CAL_S001_BF_01,S001,S001_SESSION01,S001/session01/bf01.jpg,bona_fide,calibration,CONSENT_REFERENCE_THAT,` và `TEST_S031_PRINT_01,S031,S031_SESSION01,S031/session01/print01.jpg,print,test,CONSENT_REFERENCE_THAT,`. Đây là ví dụ trường dữ liệu, không phải corpus đủ điều kiện; thay reference bằng hồ sơ consent thật. CSV đầy đủ phải có ≥300 bona fide và ≥100 cho **từng** print/screen/video_replay mỗi split theo kế hoạch, ≥30 bona fide subjects ở test. Thiếu scored samples sau quality/acquisition phải báo thiếu, không hạ minima.

4. Tạo manifest từ CSV bằng snippet sau, chạy tại root repo. Trước chạy, đặt `FIXGO_PAD_ROOT` bằng đường dẫn kho riêng thật và `FIXGO_PAD_APPROVAL_REFERENCE` bằng reference protocol/rights **đã được duyệt**; không dùng placeholder. Snippet chỉ băm media hiện có, không tải, sửa ảnh hoặc cập nhật registry. Đừng ghi đè manifest của một evaluation đã freeze.

```bash
# Thay hai giá trị bằng kho dữ liệu và reference thật đã duyệt:
export FIXGO_PAD_ROOT='/PATH/TO/APPROVED_EXTERNAL_STORAGE/fixgo-pad'
export FIXGO_PAD_APPROVAL_REFERENCE='APPROVED_PROTOCOL_REFERENCE'
export FIXGO_PAD_RUN="$FIXGO_PAD_ROOT/results/RUN_001"
```

```bash
PYTHONDONTWRITEBYTECODE=1 ai-service/.venv/bin/python - <<'PY'
import csv, hashlib, json, os
from pathlib import Path
root = Path(os.environ['FIXGO_PAD_ROOT']).resolve()
approval = os.environ['FIXGO_PAD_APPROVAL_REFERENCE'].strip()
assert approval and (root / 'media').is_dir()
target = root / 'manifest.json'
assert not target.exists(), 'Keep frozen manifest; choose a new corpus revision'
samples = []
with (root / 'labels.csv').open(newline='') as stream:
    for row in csv.DictReader(stream):
        sample = {k: row[k].strip() for k in (
            'sample_id', 'subject_id', 'group_id', 'path', 'attack_type', 'split',
            'consent_or_dataset_rights_reference')}
        media = (root / 'media' / sample['path']).resolve()
        assert media.is_relative_to(root / 'media') and media.is_file()
        digest = hashlib.sha256()
        with media.open('rb') as data:
            for chunk in iter(lambda: data.read(1024 * 1024), b''):
                digest.update(chunk)
        sample['media_sha256'] = digest.hexdigest()
        if row.get('frame_index', '').strip():
            sample['frame_index'] = int(row['frame_index'])
        samples.append(sample)
manifest = dict(authorized_for_offline_research=True, rights_reference=approval,
                source_url='local-consented://fixgo-pad', synthetic=False, samples=samples)
target.write_text(json.dumps(manifest, indent=2) + '\n')
print('Manifest prepared; evaluator still checks rights fields/splits/hashes/duplicates.')
PY
```

5. Kiểm disk/RAM trước evaluation; media/results đều nằm ở kho riêng. Python environment hiện có đã chạy `pad_reliability.py --help` thành công, không cần cài package hay rebuild image trong lượt EAS này. Dùng các model đã có, giữ checksum pin:

```bash
df -h . "$FIXGO_PAD_ROOT"
free -h
sha256sum ai-service/weights/face_detection_yunet_2023mar.onnx
sha256sum ai-service/weights/face_recognition_sface_2021dec.onnx
sha256sum /home/vanvi/.cache/fixgo-pad-mn3/anti-spoof-mn3.onnx
# Kiểm ba SHA trong ai-service/face_models.py và pad_mn3.py; dừng nếu mismatch.
PYTHONDONTWRITEBYTECODE=1 ai-service/.venv/bin/python ai-service/eval/pad_reliability.py \
  --manifest "$FIXGO_PAD_ROOT/manifest.json" --media-root "$FIXGO_PAD_ROOT/media" \
  --model-dir "$PWD/ai-service/weights" \
  --pad-model /home/vanvi/.cache/fixgo-pad-mn3/anti-spoof-mn3.onnx \
  --crop-mode evaluated --out "$FIXGO_PAD_ROOT/results/RUN_001"
```

Đường dẫn model trên là laptop hiện tại; nếu chuyển workstation thì chuyển chỉ các model được phép, verify cùng SHA và sửa paths. Chưa chạy evaluation thật. Runner giữ decoded images và chạy kiểm near-duplicate nên RAM tăng theo corpus; không coi disk còn1.52 GiB hoặc `--help` PASS là đủ tài nguyên. Không chạy toàn corpus trên laptop nếu không đủ RAM; dùng workstation đủ tài nguyên, không chia test để chọn kết quả.

6. Đọc `calibrated_test`, không lấy baseline .60 làm ngưỡng được duyệt. Bổ sung calibrated subject CI bằng chính hàm có sẵn, không chọn threshold lần nữa. Đặt `FIXGO_PAD_RUN` trỏ output RUN_001 đã hoàn tất:

```bash
PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=ai-service/eval:ai-service ai-service/.venv/bin/python - <<'PY'
import json, os
from pathlib import Path
from pad_reliability import subject_ci
run = Path(os.environ['FIXGO_PAD_RUN'])
policy = json.loads((run / 'frozen-policy.json').read_text())
threshold = policy['calibrated_threshold']
assert threshold is not None, 'INSUFFICIENT_CALIBRATION; no acceptance metrics'
rows = [r for r in json.loads((run / 'measurements.json').read_text()) if r['split'] == 'test']
target = run / 'calibrated-subject-ci.json'
with target.open('x') as output:
    json.dump(subject_ci(rows, threshold), output, indent=2)
print('Calibrated CI saved; no model/registry/threshold change.')
PY
```

Các reason `NO_FACE`, `MULTIPLE_FACES`, `FACE_SIZE_OR_CROP`, `LIGHTING`, `BLUR` là acquisition/quality failures; `INVALID_DETECTION` cần ghi rõ là invalid detector output, không âm thầm đếm thành PAD rejection. `PAD_MEASUREMENT_ERROR` là technical failure. Giữ mọi reason và denominator để reviewer chốt mapping theo protocol; exception khiến run dừng không được bỏ rồi báo PASS. Runner không cung cấp sẵn đủ mọi device/condition/technical breakdown hoặc certification result.

7. Gửi cho reviewer protocol/rights reference, manifest SHA, frozen policy, aggregate report/CI/latency/FTA breakdown và limitations. Không đưa ảnh, tên, consent forms hoặc measurements theo subject vào Git/chat công khai. Chỉ sau metrics đạt, đủ counts và approval thật mới đề xuất record Python+Backend qua code review. `EVALUATED_NOT_APPROVED` vẫn chưa PASS release; nếu không đạt, báo FAIL/INSUFFICIENT_DATA và thiết kế vòng dữ liệu mới, không tuning trên held-out.

Đọc `frozen-policy.json`: đúng hash model/preprocess/crop **evaluated tight bbox**, chọn threshold chỉ trên calibration. `report.json.baseline_test` ở .60 là **đối chứng**, không phải accepted threshold. `calibrated_test` là kết quả threshold đã chọn; `INSUFFICIENT_CALIBRATION`/missing label/null không phải 0% lỗi. Đọc `by_label.attempts/scored/error`, acquisition failures và reason counts; APCER mỗi attack, BPCER, ACER=(worst APCER+BPCER)/2. Rate k/n kèm Wilson CI; `subject_bootstrap_baseline` chỉ là CI baseline .60: còn cần cluster CI của **calibrated threshold** trước review final. Runner acquisition_failure gộp mọi trường hợp không có score; phải tách quality/FTA và technical failure từ reasons/measurements trong báo cáo reviewer, không gọi tất cả là model rejection. Hash/limits/counts được người review đối chiếu trực tiếp, không copy metric baseline vào record calibrated.

Acceptance package phải có đủ ≥300 bona fide trials, ≥30 subjects, ≥100 trial/instrument trên held-out theo policy được duyệt, scored denominators đủ protocol, threshold procedure, artifact/preprocess/crop hashes, manifest/report hashes, limitations, consent/license và CI. Người có role `SECURITY_LEAD` hoặc `PRODUCT_OWNER_AND_SECURITY_LEAD` với approval_reference thật xem xét. Sau duyệt, cập nhật `APPROVED_EVALUATIONS` Python **và** `APPROVED_FACE_PAD` Backend cùng version/reference qua code review; chạy focused PAD/Face tests và readiness. Chủ dự án cung cấp người giữ vai trò đó; repo chưa xác định danh tính. Agent không tự ký hoặc thêm record.

### Nguồn dữ liệu kiểm tra lại trong Phase 3

- [Replay-Attack / Zenodo](https://zenodo.org/records/4593128): metadata hiện truy cập được, **Restricted**, khác giới hạn truy cập metadata ở audit trước. Có real/print/screen-photo/video và split theo người; cần xin grant/EULA thật. Official test chỉ 20 người, 80 real clips/80 print nên **không tự đáp ứng** minima release 30 subjects/300 bona fide/100 print. Không đổi protocol chính thức hoặc đếm frames để lấp thiếu. Trang Idiap có đoạn mở đầu speech không khớp; dùng mô tả face/protocol và record Zenodo.
- [OULU-NPU](https://sites.google.com/site/oulunpudatabase/) / [thủ tục EULA](https://sites.google.com/site/oulunpudatabase/download): mobile, 55 subjects, print/video; EULA do người có vị trí thường trực tại đơn vị ký, institutional email. Không có nhãn static-screen riêng đủ code `screen`; không tự đổi video thành screen. Có thể dùng nghiên cứu bổ sung sau grant, không thay corpus miền FixGo.
- [Replay-Mobile](https://www.idiap.ch/en/dataset/replay-mobile): camera trước điện thoại/tablet, bona fide/print/matte-screen photo/video; link data Zenodo4593248 chưa truy cập được để kiểm điều khoản đầy đủ. **LICENSE/ACCESS_NOT_VERIFIED**, không download. Official test 110 real clips nên chưa đủ số trial yêu cầu.
- [CelebA-Spoof agreement](https://github.com/ZhangYuanhan-AI/CelebA-Spoof/blob/master/README.md): chỉ non-commercial research/education, hạn chế phân phối lại. MN3 đã train trên bộ này nên không là independent cross-dataset evidence. Không tải toàn bộ hoặc dùng mirror gắn giấy phép khác.

Ưu tiên thực tế: thu consent-based corpus miền FixGo theo protocol được duyệt; xin Replay-Attack làm cross-dataset bổ sung, OULU khi đơn vị hỗ trợ EULA. Không có dataset nào trong khảo sát được coi là đã có quyền dùng chỉ vì public metadata. Chưa tải dataset hoặc thu mặt trong Phase 3.

Dùng `PAD-MANIFEST.template.json` sau khi có quyền/consent thật. `pad_reliability.py` chặn authorization=false, empty samples, missing rights, subject/clip/media leakage, traversal/remote URLs, hash mismatch và cross-split near duplicates. Không dùng script này làm endpoint cấp proof.

## Kiểm Worker thật sau khi protocol/môi trường được phép

Quay video QA đã consent hoặc operator log không mặt: enrollment pending→Admin supervised→trusted; ORDER chỉ ARRIVED→BEFORE→START một lần; offline/retry/background/kill/401/TTL/wrong account/revoke; print/screen/video phải bị xử lý theo PAD policy đã được đánh giá. Ghi build/device/model/config/request IDs, không token/embedding. Chưa chạy physical device trong task này.
