# PAD datasets and consent-based collection fallback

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

Dùng `PAD-MANIFEST.template.json` sau khi có quyền/consent thật. `pad_reliability.py` chặn authorization=false, empty samples, missing rights, subject/clip/media leakage, traversal/remote URLs, hash mismatch và cross-split near duplicates. Không dùng script này làm endpoint cấp proof.

## Kiểm Worker thật sau khi protocol/môi trường được phép

Quay video QA đã consent hoặc operator log không mặt: enrollment pending→Admin supervised→trusted; ORDER chỉ ARRIVED→BEFORE→START một lần; offline/retry/background/kill/401/TTL/wrong account/revoke; print/screen/video phải bị xử lý theo PAD policy đã được đánh giá. Ghi build/device/model/config/request IDs, không token/embedding. Chưa chạy physical device trong task này.
