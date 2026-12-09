# Face verification evaluation

**Không thể tái tính hoặc xác nhận cải thiện FNMR 26,84% từ evidence tìm được.** Con số được người dùng cung cấp như phản hồi bài báo cũ; search literal `26.84`, `26,84` trong Face source/docs/eval không tìm được report gốc, raw pairs, threshold/model/protocol/split hoặc denominator. Không đổi threshold, không tạo metric mới từ fixtures. [Search evidence](evidence/evaluation-search.txt), E17–E19.

Phạm vi tìm: Face files trong worker/server/client/AI, docs/faceid, face-security, implementation/face-id, ai-labs, các audit Face trước, doc; danh sách repo paths ở [inventory](evidence/face-file-inventory.txt). Đã xem các JSON research/Android/PAD benchmark liên quan và eval scripts. Không quét private DB hay toàn bộ dataset nằm ngoài repo; không suy “không tìm thấy” thành dữ liệu không tồn tại ở nơi khác. Không lấy dữ liệu Object Detection làm Face dataset.

| Dataset / artifact | Nguồn / thực hay tổng hợp | Người / ảnh | Genuine / impostor / FTA | Giá trị sử dụng |
|---|---|---|---|---|
| Raw dataset của FNMR 26,84% | Chưa xác định trong repo | UNKNOWN / UNKNOWN | UNKNOWN | BLOCKED provenance; chưa tái lập |
| FixGo held-out identity/PAD dataset có manifest/trials thật | Không tìm thấy bộ có thể kiểm chứng | UNKNOWN, không ghi 0 như số người thực tế | UNKNOWN | NOT_VERIFIED |
| `eval/test_face_evaluation.py`, `test_face_metrics.py` | Fixture Python tạo score/manifest synthetic | Không đại diện người/ảnh thực; pseudonym chỉ fixture | Cặp/số lỗi do test tạo | UNIT_TEST_PASS cho công thức, không accuracy |
| `test_face_models.py`, `test_face_live_bridge.py` | Blank/noise được tạo tại runtime | 0 người được audit thu nhận; không lưu ảnh | Không genuine/impostor | Model/transport smoke negative |
| `docs/implementation/face-id/research-e2e-results.json` | Historical, `syntheticOnly=true`, `realPositiveFaceTest=false` | Không có cohort người thật trong report | Sample NO_FACE, không đủ denominator | Historical transport; không metric identity |
| `pad-mn3-benchmark.json`, cache benchmark | Historical, 6 synthetic input patterns | Không người thật | Không bona fide/attack trials thật | Latency/parity plumbing, không PAD accuracy |
| Android research result/export | Historical build/module test, `physicalDeviceTest=false` | Không cohort | Không genuine/impostor | Build không là device/identity evaluation |
| `eval/images/sample_face.jpg` | File minh họa có sẵn, không manifest consent/identity label/split kiểm chứng | Không suy số người từ tên file | Không pair protocol | Không dùng làm dataset hoặc mở ảnh cá nhân |
| `eval/dataset_manifest.json`, `benchmark_report.json` | Pipeline category/target/service, không FaceID | Không áp dụng | Không áp dụng | Không dùng để đáp feedback Face |

| Chỉ số cần báo | Hiện trạng mới | Phương pháp/source hiện có |
|---|---|---|
| FMR | NOT_MEASURED trên dữ liệu người thật được kiểm chứng | `face_evaluation.identity_metrics`, `face_metrics.summarize`: false matches/scored impostor |
| FNMR | NOT_MEASURED; 26,84% cũ chưa tái lập | false nonmatches/scored genuine; không trộn acquisition failures |
| FAR / FRR | NOT_MEASURED | Cần định nghĩa whole authentication transaction, gồm PAD/acquisition/retry; không tự đồng nhất FMR/FNMR |
| TAR | NOT_MEASURED | `face_metrics` có TAR ở threshold khai báo; cần achieved FMR và dataset thật |
| EER | NOT_MEASURED | Chưa thấy pipeline Face xuất EER/score sweep đã chạy |
| ROC / DET | Không tìm được curve Face thật | Chưa thấy report/curve đã sinh từ genuine/impostor raw scores |
| Confidence intervals | Chỉ có implementation Wilson/test | `face_evaluation.wilson`, `rate` có ci95; chưa CI thực nghiệm |
| Acquisition failures / quality rejection | Có mã lỗi và bộ đếm trong evaluator | Chưa observed counts người thật theo device/condition |

`face_evaluation.py` kiểm manifest fields/pseudonym/consent/hash, subject-disjoint calibration/evaluation, genuine cùng subject, impostor khác subject và không cross-split. Chọn threshold từ calibration rồi đo evaluation; default tối thiểu 300 genuine/3000 impostor, 8 subjects/split, 30 samples/condition. Đây là **mức tối thiểu trong công cụ**, không có nghĩa đã thu đủ hoặc đã phê duyệt protocol. PAD registry còn đòi ≥30 bona fide subjects; đáp mức evaluator không tự đáp approval registry.

Hạn chế evaluator cần review trước dùng chính thức: chưa thể hiện kiểm duplicate/reversed identity pair đầy đủ hoặc đảm bảo subject/session-independent CI; Wilson trên correlated pairs có thể quá lạc quan. `calibrate_and_evaluate` có thể trả EVALUATED_NOT_APPROVED sau kiểm số lượng và calibration; không là acceptance tất cả targets trên held-out. Cần báo cụ thể held-out FMR/FNMR, worst attack, missing groups và tiêu chí approval độc lập.

**Nguyên nhân FNMR cao:** chưa có evidence để gán cho threshold 0,60, blur, góc mặt, detector, demographics hay model. Source cho biết các gate có thể gây acquisition rejection, nhưng đó không giải thích denominator và failure breakdown của bài báo cũ. Cần lấy score/outcome/pair provenance của phép đo cũ, tái lập đúng version/crop/threshold, rồi so sánh pipeline mới trên held-out cùng định nghĩa. Không hạ threshold theo ví dụ LFW hoặc theo một selfie thành công.

**Chưa cần quyết định train lại.** Có thể điểm nghẽn là acquisition/quality, threshold calibration, enrollment hoặc PAD; chỉ raw evidence mới tách được. Thứ tự đề xuất ở [roadmap](11-improvement-roadmap.md).
