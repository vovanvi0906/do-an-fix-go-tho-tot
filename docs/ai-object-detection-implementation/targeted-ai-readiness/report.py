"""Generate handover from measured artifacts; never evaluates images."""
from common import *
from collections import Counter

def write(name,lines):(OUT/name).write_text('\n'.join(lines)+'\n')
def pct(x):return 'n/a' if x is None else f'{x*100:.2f}%'
def main():
    ds=read(OUT/'evidence/target-decisions.json');missing=read(OUT/'evidence/missing-19.json')
    exp=read(OUT/'evidence/development-experiment.json');failure=read(OUT/'evidence/failure-analysis.json');bm=read(OUT/'evidence/business-metrics.json')
    count=Counter(t['decision'] for t in ds);visual=[t for t in ds if t['kind']!='NON_VISUAL'];no=[t for t in visual if not any(t['counts'].values())]
    a=bm['A_single_accepted_confirmation'];b=bm['B_up_to_three_accepted_confirmation']
    write('FAILURE-ANALYSIS.md',['# Failure analysis — disclosed evidence only','',
      'Nguồn: full-catalog-validation/evidence/final-results.json, manifest, quarantine và selection lock. Không inference lại final test, không dùng test features để chọn cấu hình. Evidence chi tiết theo UUID/sample nằm ở evidence/failure-analysis.json.','',
      '## Các target có raw Top-1 tốt trong mẫu nhỏ','',
      *[f"- {t['nameVi']}: {pct(t['metrics']['rawTop1'])}, n={t['counts']['test']}; vẫn chưa đủ 30 test và chưa qua gate." for t in ds if t['counts']['test']>=5 and (t['metrics']['rawTop1'] or 0)>=.85],'',
      '## Lỗi lặp lại','',
      *[f"- {t['nameVi']} (n={t['counts']['test']}): "+'; '.join(f"{c['nameVi']} ×{c['count']}" for c in t['rawConfusions'][:3])+'.' for t in sorted(ds,key=lambda t:sum(c['count'] for c in t['rawConfusions']),reverse=True)[:10]],'',
      f"Positive bị rejection: {failure['positiveRejections']}; trong đó {failure['correctRawTop1Rejected']} có raw Top-1 đúng nhưng bị gate từ chối. Rejection reasons: {failure['rejectionReasons']}. Đây là opportunity cost, không phải chứng minh gate sai về độ an toàn.",'',
      '## OOD false accepts (3/104)','',
      *[f"- {r['id']}: {r['source']}; accepted UUIDs {r['candidates']}." for r in failure['oodFalseAccepts']],'',
      '## Chất lượng ảnh: điều đã biết và giả thuyết','',
      'Quarantine lưu rõ ảnh vẽ, bộ phận rời, ảnh không đủ ngữ cảnh, sai scope điện/gia dụng và near-duplicate. Đây là evidence screening, không có nhãn blur/low-light đã adjudicate trên final test. Không quy lỗi nhận diện cho blur chỉ từ tên file. Brightness/contrast/size được đo trên calibration; không tự đặt quality threshold.','',
      'Center crop làm mất vật ở mép là giả thuyết. Đã thử letterbox giữ toàn khung trên development/calibration: utility 28 → 14, precision 88,37% → 77,27%; loại phương án. Không có ablation chứng minh cần detection. Scene/object hoặc thiết bị có hình dáng giống nhau nhưng khác chức năng vẫn cần scope/khách hàng xác nhận.'])
    write('DATA-SUFFICIENCY.md',['# Data sufficiency và 19 target thiếu independent test','',
      'Counts sau supplement: 218 references /32 target; calibration giữ 131 ảnh (84 positive +47 OOD); final test giữ 217 positive +104 OOD thuộc 47/66 visual targets. Reference mới chưa đưa vào index đã khóa.','',
      f"Có evidence bất kỳ: {len(visual)-len(no)}/66; chưa có evidence: {len(no)}/66. Tất cả 66 visual là INSUFFICIENT_EVIDENCE; 4 nonvisual MANUAL_ONLY. Không có target mới PASSED. Không biến các metric quan sát dưới gate thành kết luận FAILED đủ thống kê.",'',
      'Gate giữ nguyên: ≥30 positive test/target, ≥100 OOD, accepted Top-1 availability≥85%, accepted Top-3 availability≥95%, accepted precision≥95%, coverage≥70%, OOD FPR≤5%, mapping=100%, p95 CPU≤300ms. OOD104 là panel dùng chung, chưa có đầy đủ hard negatives cho từng target. Precision theo target trong JSON tính trên mọi ảnh emit UUID đó; conditionalPositivePrecision được đặt tên riêng.','',
      '0 target vượt gate trước hết do mọi target đều thiếu positive samples. Đồng thời aggregate precision87,41%, coverage60,83% và availability58,06% chưa đạt; có license/provenance metadata không thay thế owner adjudication/device lineage. Không đủ dữ liệu để kết luận chất lượng thấp là nguyên nhân duy nhất.','',
      '| Ưu tiên (dịch vụ) | Target | Loại và khoảng trống | Ref/Cal/Test | Source blocker quan sát |','|---:|---|---|---|---|',
      *[f"| {t['serviceCount']} | {t['nameVi']} (`{t['targetId']}`) | {', '.join(t['categories'])} | {t['counts']['reference']}/{t['counts']['calibration']}/0 | "+('Không có candidate từ query cũ' if not t['candidateSourceCount'] else 'Candidate cũ bị loại: '+', '.join(t['quarantineReasons']))+' |' for t in missing],'',
      'Phân loại function-difficult là giả thuyết cần xác nhận, không phải bằng chứng rằng target không thể nhận diện. Danh sách subtype thiếu của toàn bộ70 target lưu tại evidence/target-decisions.json. Test deficit ghi chính xác 30−n, không dùng để suy ra số ảnh training cần thiết.','',
      '## Thu thập có trọng điểm đã thực hiện','',
      'Ba query mới, tối đa5 metadata results/query: máy lạnh (17 dịch vụ), bồn nước (12), tủ đông (12). Máy lạnh: hai candidate trùng tác giả/source cũ bị loại; một ảnh wall split được tải16.744 bytes, xem trực tiếp, giữ reference theo CC BY-SA3.0. Không thay role thành test. Evidence bất kỳ trước54/66, nay55/66; reference targets31→32.','',
      'Bồn nước: query trả một trang sách kỹ thuật1918, không chấp nhận làm ảnh thiết bị gia dụng. Tủ đông: query trả hai tài liệu Crosley lịch sử, chưa có ảnh gia dụng hiện đại có scope/lineage được xác minh; không tự chấp nhận theo từ khóa. Đây là giới hạn query có kiểm soát, không khẳng định toàn Internet không có dữ liệu. Không tái sử dụng quarantine và không chạy thu thập hàng loạt.','',
      'Không có pool test mới đủ review, author/device/site split và hard negatives. Dừng vòng thu thập tại đây; giữ manual fallback. Metadata mới chỉ là source leads, không tính vào evidence ảnh.'])
    train=['# Training necessity — quyết định cho 70 targets','',
      'Quyết định dứt khoát hiện tại: chưa train. Không target nào có evidence buộc classification hoặc detection training. Không dùng thiếu mẫu làm bằng chứng cần train. Existing model chưa được chứng minh sufficient cho từng target dưới gate giữ nguyên.','',
      f"Phân bố: {dict(count)}. Danh sách70 UUID, lý do, subtype, số mẫu và deficit trong TARGET-COVERAGE-MATRIX.md và evidence/target-decisions.json.",'',
      'NEED_REFERENCE_DATA ưu tiên bổ sung reference được review, nhưng không giả định reference retrieval chắc chắn tốt hơn: thí nghiệm trước chọn fusion alpha text=1. NEED_MORE_EVIDENCE cần test mới đủ mẫu và adjudication. SCENE_RECOGNITION là bài toán12 context cần scope chủ động, không suy ra dịch vụ sửa chữa. MANUAL_ONLY giữ4 đối tượng phi thị giác.','',
      'NEED_CLASSIFICATION_TRAINING: không có class được chỉ định; trainingDataDeficit=null vì chưa có learning curve hoặc dataset thiết kế cho training. NEED_DETECTION_TRAINING: không có class được chỉ định; chưa chứng minh mất identity do localization. Không bịa số lượng training cần thiếu.','',
      'Nếu mở thực nghiệm training sau này, điều kiện là lỗi identity/subtype lặp lại trên dữ liệu mới đã adjudicate sau khi kiểm soát framing, hoặc lỗi localization được chứng minh bằng annotation vị trí. Phiên này không bắt đầu training và không chốt danh sách class dựa trên test nhỏ.']
    write('TRAINING-DECISION.md',train)
    write('CUSTOMER-APP-READINESS.md',['# Customer App readiness','',
      '**PREPARATION_ONLY — full-catalog activation BLOCKED; mặc định tắt.** Serving health vẫn YOLO V2 EXPERIMENTAL_PREVIEW như đầu phiên. CLIP baseline và V2 không bị thay đổi.','',
      'Đã thêm adapter thuần và config tại customer-app/src/experiments/recognition-comparison/. Adapter chuyển observation CLIP baseline, YOLO V2 preview và CLI full-catalog thành candidate rows, tối đa3 UUID. Không import vào app runtime/router, không endpoint mới, không network/upload, không tự query dịch vụ hoặc đặt đơn.','',
      'Adapter yêu cầu version do caller cung cấp từ manifest đã kiểm chứng, kiểm tra UUID với catalog, dùng tên/category trong catalog thay vì nhãn từ model; từ chối duplicate, unknown UUID, envelope mâu thuẫn và payload đã xác nhận/service. UNKNOWN giữ manual picker. Version string check trong app không thay thế cryptographic integrity: phía runner phải verify SHA bằng verify.py.','',
      'Policy research-usage-policy.json chỉ cho development/demo sau quality/data gates, không commercial. V2 có manifest/preview exception hiện hữu; không chuyển exception đó cho full66. Candidate full-catalog chưa đạt quality/sample gate và thiếu independent owner/device-lineage review nên fullCatalogInternalActivationAllowed=false, enabled=false; không thêm env switch bypass.','',
      'Đã kiểm tra real frozen CLI output trên một ảnh calibration → JSON fixture → adapter test đối chiếu70 UUID snapshot. Đây là integration của artifact contract, không phải HTTP/mobile end-to-end. Backend resolver/API tests dùng mock Prisma/AI, xác minh xác nhận target trước truy vấn dịch vụ active và giữ UUID/category/price từ DB. Snapshot693 dịch vụ chưa được đọc lại từ DB trong phiên này; không tuyên bố live mapping freshness.','',
      '## Những gì người phát triển trực tiếp kiểm thử','',
      'Có thể dùng CLIP/V2 preview hiện hữu theo ../v2-final-evaluation/CUSTOMER-APP-USER-TEST-GUIDE.md. Candidate full66 hiện chỉ dùng offline recognize.py theo ../full-catalog-validation/FINAL-PIPELINE.md; không có thao tác bật candidate mới trong Customer App.','',
      'Trên điện thoại thật: camera và thư viện; xoay EXIF; crop chủ động; ảnh có nhiều vật; vật ở mép; tối/mờ/phản sáng; ảnh ngoài catalog; đổi target thủ công; danh mục dịch vụ/giá hiện hành sau xác nhận; timeout/offline và quay lại chọn ảnh. Không tạo đơn hoặc thanh toán để kiểm tra recognition.','',
      'Một gợi ý vẫn yêu cầu xác nhận. Tối đa ba gợi ý yêu cầu khách hàng chọn đúng UUID. UNKNOWN luôn có danh mục70 target. Không suy đoán lỗi, tạo dịch vụ hoặc giá. Chưa đo phone latency, HTTP E2E, load/concurrency hoặc usability; các phần này còn BLOCKED/NOT_RUN.'])
    hand=['# Final handover — targeted AI readiness','',
      'RESEARCH_ONLY. Không thay serving; không mở full-catalog trong app. Tiếp tục trực tiếp từ artifact full-catalog, giữ nguyên V3/V4/final test và weights.','',
      f"1. Evidence: {len(visual)-len(no)}/66 visual có ref/cal/test; 47/66 có independent test đã công bố. Reference218 ảnh/32 target (thêm1 ảnh máy lạnh, chưa index). Không có independent metric mới.",'',
      '2. Chưa có evidence: '+', '.join(t['nameVi'] for t in no)+'. Query cũ không có nguồn hoặc candidate bị screening loại; lý do từng target và19 target thiếu test ở DATA-SUFFICIENCY.md.','',
      '3–4. Gate: 0 PASSED; 66 INSUFFICIENT_EVIDENCE (n<30), 4 MANUAL_ONLY. Metric quan sát dưới gate ghi riêng; không báo tất cả là FAILED và không hạ gate.','',
      '5. Pipeline: giữ pipeline đang phục vụ. Cho full66 offline research, giữ A_calibrated đã khóa; letterbox không thắng trên calibration. Không chọn lại model từ final test. Chưa có căn cứ thêm model hoặc train.','',
      '6. Business metrics dưới đây là recomputation từ321 frozen observations, không phải fresh independent evaluation. A là một accepted suggestion theo policy cũ, chưa được chứng minh high-confidence95%. B giữ tối đa3 accepted suggestions.','',
      '| Metric | A: một ứng viên | B: tối đa3 |','|---|---:|---:|',
      *[f'| {name} | {pct(a[key])} | {pct(b[key])} |' for name,key in [('Accepted Top-1 precision (118/135)','acceptedTop1Precision'),('Accepted hit rate, denominator mọi accepted ảnh','acceptedTop3HitRate'),('Coverage (132/217)','coverage'),('Correct target availability /217','correctTargetAvailability'),('OOD FPR (3/104)','oodFpr'),('False suggestion primary-image proxy /321','falseSuggestionPrimaryImageRate'),('Mapping snapshot correctness','mappingCorrectness')]],'',
      'Accepted Top-3 B=126/135=93,33%; nếu chỉ xét positive accepted:126/132=95,45%; availability=126/217=58,06%. Raw Top-3=90,32% là ranking chưa rejection, không phải ba chỉ số này. False suggestion proxy không phải exhaustive full-frame hallucination rate. A false suggestion17/321; B87/321 (một ảnh có bất kỳ gợi ý khác primary label).','',
      'C: manual toàn bộ70 target, không gợi ý AI, người dùng phải chọn; chưa đo độ đúng hoặc latency của người dùng. CPU p95 lịch sử67,03ms; CLI cold contract mới xem real-cli-contract.json. Chưa có E2E/phone latency.','',
      '7–8. Không train. Toàn bộ70 quyết định có evidence: '+', '.join(f'{k}={v}' for k,v in count.items())+'. Chưa chỉ định class classification/detection nào vì không đủ chứng cứ cần training; xem TRAINING-DECISION.md.','',
      '9. Customer App: adapter/config và contract tests đã chuẩn bị; full-catalog bị khóa. CLIP baseline/V2 preview hiện hữu giữ nguyên. Experimental readiness không phải production acceptance.','',
      '10. Cần trực tiếp kiểm thử điện thoại theo CUSTOMER-APP-READINESS.md; chưa có phone test, load test hoặc live HTTP comparison. Thiếu pool test mới và owner/device adjudication là blocker chất lượng, không được bypass bằng flag.','',
      'Verification: xem evidence/results-summary.json và EVIDENCE-INDEX.md. Software/mock tests, inference thật calibration và thao tác điện thoại được ghi riêng. Không DB/migration, FaceID/PAD, Payment/Order Lifecycle, paid cloud, commit/push/merge; không xóa artifact gốc.']
    write('HANDOVER.md',hand)
    write('README.md',['# Targeted AI improvement và Customer App readiness','',
      '**RESEARCH_ONLY / PREPARATION_ONLY.** Đã hoàn thành audit70 target, phân tích lỗi, bổ sung1 reference máy lạnh, thực nghiệm framing trên calibration và adapter so sánh cô lập. Chưa có candidate full-catalog được phép bật.','',
      '- [Kết luận và10 câu trả lời](HANDOVER.md).','- [Failure analysis](FAILURE-ANALYSIS.md), [data audit và19 target thiếu test](DATA-SUFFICIENCY.md).','- [Coverage70 target](TARGET-COVERAGE-MATRIX.md), [quyết định training](TRAINING-DECISION.md).','- [Customer App readiness và kiểm thử trực tiếp](CUSTOMER-APP-READINESS.md).','- [Tracker](EXECUTION-TRACKER.md), [checkpoint](checkpoint.json), [evidence](EVIDENCE-INDEX.md).','',
      '55/66 visual có evidence bất kỳ; test vẫn47/66. 0 target qua gate; 66 thiếu mẫu. Letterbox giảm calibration precision nên bị loại. Không có fresh independent test và không tuyên bố cải thiện accuracy.'])
if __name__=='__main__':main()
