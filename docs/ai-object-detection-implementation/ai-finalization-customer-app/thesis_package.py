"""Synthesize existing evidence without reopening holdout pixels or changing research artifacts."""
import json
from pathlib import Path
OUT=Path(__file__).resolve().parent
ROOT=OUT.parents[2]
BASE=OUT.parent
def read(p):return json.loads(p.read_text())
def pct(v):return f'{100*v:.2f}%'
def main():
    v4=read(BASE/'v2-final-evaluation/v4-evaluation-results.json')
    v1=read(ROOT/'.detector-data/multiclass-v1/yolo/dataset-manifest.json')
    v2=read(ROOT/'.detector-data/multiclass-v2-research/yolo/dataset-manifest.json')
    full=read(BASE/'full-catalog-validation/evidence/final-results.json')['pipelines']['A_calibrated']['metrics']
    lines=['# Thesis evidence package — bounded claims','',
      'RESEARCH_ONLY. Tài liệu tổng hợp artifact đã công bố; không chạy lại V4/final test, không huấn luyện thêm. Model chưa đạt quality gate; không tuyên bố nhận diện chính xác70 target.','',
      '## Kiến trúc đang dùng','',
      '```mermaid','flowchart LR','  A[Customer camera / library] --> B[User focus crop]','  B --> C[Backend upload / validation]','  C --> D[AI decode and existing quality gate]','  D --> E{Configured pipeline}','  E --> F[CLIP baseline full66 prompts]','  E --> G[Opt-in YOLO V2 preview10]','  F --> H[Candidate or UNKNOWN]','  G --> H','  H --> I[Customer confirms or selects target]','  I --> J[Backend active DB target and services]','  J --> K[User selects service and DB price]','  K --> L[Existing booking screen]','```','',
      'Pipeline nhánh là cấu hình hiện hữu, không phải ensemble/hybrid tự động. Preview V2 không tự bật full-catalog khi UNKNOWN. CLIP prompt vocabulary66 không đồng nghĩa empirical support66. YOLO category chỉ telemetry. Hybrid crop verification và full-catalog calibration candidate là benchmark offline; không trở thành pipeline phục vụ trong phiên này.','',
      '## Dataset và methodology','',
      f"- Dataset V1 manifest version `{v1['version']}`; source-record counts tổng{sum(s['count'] for s in v1['sources'])}. Đây là count ở manifest nguồn, không tự đồng nhất với số ảnh độc lập hoặc split-quality pass.",
      f"- Dataset V2 version `{v2['version']}`; split counts {v2['splitCounts']}, tổng{sum(v2['splitCounts'].values())} ảnh. 10 class;150 approved negative images; dữ liệu có license NC nên chỉ nghiên cứu phi thương mại.",
      '- Huấn luyện đã có: local provenance YOLOv8n → Stage2 V1 → GPU V2; Tesla T4,60 epochs,22,16 phút, best epoch40; best fitness val mAP50=0,6225, mAP50-95=0,4075. Epoch selection/threshold0,35 dùng validation; không xem val như independent test.',
      '- V4:577 ảnh,508 positive,69 OOD,922 positive boxes. Selection lock trước disclosure; phiên này chỉ đọc JSON kết quả, không pixel hoặc feature V4. Archive GPU đã có integrity report, provenance phục hồi có caveat; xem nguồn gốc bên dưới.','',
      '## YOLO / CLIP / Hybrid — cùng V4, metrics nghiệp vụ','',
      '| Pipeline | Target Top-1 | Target Top-3 availability | OOD FPR | False suggestion image rate | CPU p95 ms |','|---|---:|---:|---:|---:|---:|']
    for name,m in v4['businessMetrics'].items():
        lines.append(f"| {name} | {pct(m['targetTop1Accuracy'])} | {pct(m['targetTop3Accuracy'])} | {pct(1-m['unknownRejection'])} | {pct(m['falseTargetSuggestionImageRate'])} | {m['offlineWallLatencyP95Ms']:.2f} |")
    lines += ['', 'Bảng lấy trực tiếp businessMetrics trong v4-evaluation-results.json. Ví dụ CLIP_full66_top3_prod có Target Top-1=33,07% và Top-3 availability=63,78%; không gọi33,07% là Top-3 hit rate. Các field này theo policy pipeline V4, không thay cho raw ranking trên dataset full-catalog khác. Hybrid giảm OOD với tradeoff availability; không tuyên bố thắng mọi metric và không kích hoạt vì gate thất bại.','',
      '## Full-catalog validation','',
      f"70 ontology targets:66 visual,4 manual. Final test217 positive +104 OOD,47/66 targets có test. Raw Top-1={pct(full['rawTop1'])}; raw Top-3={pct(full['rawTop3'])}; accepted Top-1 precision={pct(full['autoSelectionPrecision'])}; coverage={pct(full['positiveCoverage'])}; accepted Top-3 availability={pct(full['top3'])}; OOD FPR={pct(full['oodFpr'])}; warm CPU p95={full['latencyP95Ms']:.2f}ms.",
      'Sau audit targeted:55/66 có evidence bất kỳ,218 references/32 targets (thêm1 reference máy lạnh chưa index),19 target vẫn thiếu test. 0 target qua gate; tất cả visual thiếu30 test/target. Accepted Top-3 hit126/135=93,33% khác availability126/217=58,06% và raw Top-3=90,32%. Mẫu Commons/reference không đại diện đầy đủ ảnh điện thoại khách hàng Việt Nam.','',
      '## Mapping và Customer App software','',
      'Read-only DB phiên này:6 categories,70 active targets,693 active services. Resolver lấy danh sách dịch vụ/giá sau xác nhận UUID; service selection phải thuộc target/category active. Real AI HTTP output được replay qua resolver với transaction READ ONLY thật; không gọi API tạo đơn. Không coi mapping UUID hợp lệ là nhận diện đúng vật thể.','',
      'App đã có camera/library, focus crop, loading, một/nhiều candidate, sửa target, manual fallback, service/price từ DB và handoff sang booking hiện hữu. Phiên này sửa race khi đóng picker/scan, bỏ delay tối thiểu1,6 giây, tải danh mục cho fallback, truyền quality reason allowlist và chặn handoff nếu chưa xác nhận hoặc service khác target. Không tự tạo đơn.','',
      'Software verification và runtime facts tại evidence/results-summary.json sau final check. Real inference gồm ảnh calibration và fixture tối/mờ tổng hợp; mock tests và readonly integration ghi riêng. Điện thoại đã xác minh kết nối nhưng luồng camera→xác nhận→dịch vụ chưa được người dùng thực hiện.','',
      '## Limitations và future work hữu hạn','',
      'Gate detection chưa đạt; full-catalog chưa đủ mẫu và precision/coverage. Không có bằng chứng đủ để bắt buộc train class mới. Không thêm model, dataset collection hoặc vòng tuning. Việc tiếp theo là checklist điện thoại và feedback có consent; chỉ mở nghiên cứu tiếp nếu các lỗi thực tế được adjudicate chứng minh cần thiết. Không tái dùng feedback đã tuning làm independent final test. Không có SLA E2E/concurrency, production consent/retention hoặc benchmark domestic đại diện.','',
      '## Nguồn artifact gốc','',
      '- [GPU integrity/provenance](../v2-final-evaluation/GPU-V2-INTAKE-REPORT.md), [training analysis](../v2-final-evaluation/TRAINING-ANALYSIS.md).',
      '- [V4 result JSON](../v2-final-evaluation/v4-evaluation-results.json), [selection lock](../v2-final-evaluation/selection-lock-v2.json), [detector acceptance](../v2-final-evaluation/FINAL-EVALUATION-REPORT.md).',
      '- [Full-catalog protocol](../full-catalog-validation/protocol.json), [frozen results](../full-catalog-validation/evidence/final-results.json).',
      '- [Targeted70 decisions](../targeted-ai-readiness/evidence/target-decisions.json), [business denominators](../targeted-ai-readiness/evidence/business-metrics.json).',
      '- [Current registry](MODEL-REGISTRY.md), [UX review](CUSTOMER-FLOW-REVIEW.md), [device checklist](REAL-DEVICE-CHECKLIST.md).']
    (OUT/'THESIS-EVIDENCE-PACKAGE.md').write_text('\n'.join(lines)+'\n')
if __name__=='__main__':main()
