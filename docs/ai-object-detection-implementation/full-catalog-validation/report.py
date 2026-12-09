"""Describe frozen experimental evidence; never select/tune model parameters."""
from common import *
import sys,collections,math
import numpy as np
sys.path.append(str(PRIOR))
from compare_clip import metrics

def wilson(k,n):
 if not n:return None
 z=1.95996398454;p=k/n;d=1+z*z/n;c=(p+z*z/(2*n))/d;w=z*math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d
 return {'successes':k,'n':n,'estimate':p,'lower95':max(0,c-w),'upper95':min(1,c+w),'method':'Wilson'}

def uncertainty(pred):
 pos=[r for r in pred if not r['negative']];ood=[r for r in pred if r['negative']];auto=[r for r in pred if r['candidates']]
 hit=lambda r:r['autoSelectedTargetId']==r['expectedTargetId']
 vals={'rawTop1':wilson(sum(r['rawCandidates'][:1]==[r['expectedTargetId']] for r in pos),len(pos)),
  'rawTop3':wilson(sum(r['expectedTargetId'] in r['rawCandidates'] for r in pos),len(pos)),
  'acceptedTop1Precision':wilson(sum(hit(r) for r in pos),len(auto)),
  'acceptedTop3Precision':wilson(sum(r['expectedTargetId'] in r['candidates'] for r in pos),len(auto)),
  'acceptedTop1Availability':wilson(sum(hit(r) for r in pos),len(pos)),
  'acceptedTop3Availability':wilson(sum(r['expectedTargetId'] in r['candidates'] for r in pos),len(pos)),
  'coverage':wilson(sum(bool(r['candidates']) for r in pos),len(pos)),
  'oodFpr':wilson(sum(bool(r['candidates']) for r in ood),len(ood)),
  'unknownRejection':wilson(sum(not r['candidates'] for r in ood),len(ood)),
  'falseSuggestionPrimaryImageRate':wilson(sum(any(t!=r['expectedTargetId'] for t in r['candidates']) for r in pred),len(pred))}
 classes=sorted({r['expectedTargetId'] for r in pos})
 a=np.array([np.mean([r['rawCandidates'][:1]==[t] for r in pos if r['expectedTargetId']==t]) for t in classes])
 if len(a):
  rng=np.random.default_rng(20261207);sample=rng.choice(a,(2000,len(a)),replace=True).mean(1)
  vals['macroRawTop1']={'estimate':float(a.mean()),'lower95':float(np.percentile(sample,2.5)),
   'upper95':float(np.percentile(sample,97.5)),'targets':len(a),'method':'2000 target-cluster bootstrap, fixed seed; descriptive, sparse strata'}
 return vals

def pct(x):return 'N/A' if x is None else f'{100*x:.2f}%'
def ci(x):return 'N/A' if x is None else f"{pct(x['estimate'])} [{pct(x['lower95'])}, {pct(x['upper95'])}]"
def write(name,lines):(OUT/name).write_text('\n'.join(lines)+'\n')

def main():
 ont=read(OUT/'visual-ontology.json');targets=ont['targets'];byid={t['targetId']:t for t in targets}
 manifest=read(OUT/'evidence/library-manifest.json');rows=manifest['records'];counts=read(OUT/'evidence/coverage-counts.json')
 final=read(OUT/'evidence/final-results.json');lock=read(OUT/'evidence/selection-lock.json');selected=lock['selectedResearchCandidate']
 pipelines=final['pipelines'];pred=pipelines[selected]['predictions'];m=pipelines[selected]['metrics'];valid=set(byid)
 gate=read(OUT/'protocol.json')['acceptanceEvidenceRequired'];primary15={t['targetId'] for t in targets if t['priority15']}
 references={r['targetId'] for r in rows if r['role']=='reference'}
 scopes={'priority15':primary15,'objects44':{t['targetId'] for t in targets if t['recognitionKind']=='UNTRAINED_OBJECT'},
  'context12':{t['targetId'] for t in targets if t['recognitionKind']=='CONTEXT'},
  'referenceSharedVocabulary':references}
 # Use actual kind labels rather than infer trained/untrained from images.
 kinds=collections.Counter(t['recognitionKind'] for t in targets)
 if len(scopes['objects44'])!=44:
  scopes['objects44']={t['targetId'] for t in targets if t['recognitionKind'] not in ['CONTEXT','MANUAL','YOLO_TRAINED']}
  # Canonical catalog classification is stored in the source ontology.
  if len(scopes['objects44'])!=44:
   inv=read(OUT/'evidence/candidate-inventory.json');scopes['objects44']={i for b in inv['batches'] if b['kind'] in ['priority15','remaining'] for i in b['targetIds']}
 scopes['trained10']=valid-scopes['objects44']-scopes['context12']-{t['targetId'] for t in targets if t['recognitionStrategy']=='manual_only'}
 analysis={'uncertainty':{},'scopes':{},'perTarget':{},'selectedOnCalibration':selected,'kindCounts':dict(kinds)}
 for name,d in pipelines.items():
  analysis['uncertainty'][name]=uncertainty(d['predictions'])
  analysis['scopes'][name]={s:metrics([p for p in d['predictions'] if p['negative'] or p['expectedTargetId'] in ids],valid) for s,ids in scopes.items()}
 decisions=[]
 for t in targets:
  id=t['targetId'];c=counts[id];tp=[p for p in pred if p['expectedTargetId']==id];tm=metrics(tp,valid);manual=t['recognitionStrategy']=='manual_only'
  milestones=['ONTOLOGY_READY']
  if c['reference']:milestones+=['REFERENCES_READY']
  if c['calibration']:milestones+=['CALIBRATION_READY']
  if c['test']:milestones+=['EVALUATED']
  blockers=[]
  if manual:status='MANUAL_ONLY';blockers=['Target phi thị giác theo audit DB; giữ chọn thủ công.']
  else:
   if c['test']<gate['positiveImagesPerTarget']:blockers.append(f"Chỉ {c['test']}/{gate['positiveImagesPerTarget']} positive test theo gate đã đề xuất.")
   if not c['calibration']:blockers.append('Chưa có calibration riêng cho target; global gate chưa chứng minh được cho target này.')
   if not c['reference']:blockers.append('Chưa có reference hợp lệ; text-only vẫn được thử nếu có test.')
   for key,threshold in [('top1',gate['top1']),('top3',gate['acceptedTop3Availability']),('autoSelectionPrecision',gate['acceptedTop1Precision']),('positiveCoverage',gate['positiveCoverage'])]:
    if tm[key] is None or tm[key]<threshold:blockers.append(f'{key}={pct(tm[key])}, yêu cầu {pct(threshold)}.')
   if m['oodFpr']>gate['oodFprPoint']:blockers.append('Global OOD FPR chưa đạt.')
   if m['latencyP95Ms']>gate['p95CpuMs']:blockers.append('Global CPU p95 chưa đạt.')
   status='ACCEPTANCE_PASSED' if not blockers else 'INSUFFICIENT_EVIDENCE'
  if status=='ACCEPTANCE_PASSED':milestones+=['EXPERIMENTAL_READY','ACCEPTANCE_PASSED']
  if manual:next_step='Manual picker.'
  elif not c['test'] or c['test']<5:next_step='Thu thập ảnh độc lập có quyền sử dụng; chưa có căn cứ chỉ định training.'
  elif (tm['rawTop1'] or 0)>=.85:next_step='Text pretrained có tín hiệu khả thi; bổ sung test/subtype và OOD địa phương trước tích hợp.'
  else:next_step='Rà soát lỗi identity/subtype và ảnh khách hàng; thử reference hợp lệ hoặc classification pilot ở run mới sau khi đủ dữ liệu. Chưa chứng minh cần bounding box.'
  d={'targetId':id,'nameVi':t['nameVi'],'recognitionKind':t['recognitionKind'],'serviceCount':t['serviceCount'],
   'counts':c,'milestones':milestones,'status':status,'selectedCandidateMetrics':tm,'blockers':blockers,'nextStep':next_step}
  decisions.append(d);analysis['perTarget'][id]={'metrics':tm,'uncertainty':uncertainty(tp)}
 save(OUT/'evidence/catalog-decisions.json',decisions);save(OUT/'evidence/analysis.json',analysis)
 evaluated=[d for d in decisions if d['counts']['test']];passed=[d for d in decisions if d['status']=='ACCEPTANCE_PASSED'];manual=[d for d in decisions if d['status']=='MANUAL_ONLY']
 services=sum(d['serviceCount'] for d in evaluated)
 table=['| Candidate | Raw Top-1 | Raw Top-3 | Accepted Top-1 precision | Accepted Top-3 availability | Coverage | OOD FPR | CPU p95 ms |',
  '|---|---:|---:|---:|---:|---:|---:|---:|']
 for name,d in pipelines.items():
  z=d['metrics'];table.append(f"| {name} | {pct(z['rawTop1'])} | {pct(z['rawTop3'])} | {pct(z['autoSelectionPrecision'])} | {pct(z['top3'])} | {pct(z['positiveCoverage'])} | {pct(z['oodFpr'])} | {z['latencyP95Ms']:.1f} |")
 b=pipelines['B_prompt_ensemble']['metrics'];a=pipelines['A_baseline']['metrics'];ds='D_'+lock['selectedReferenceAggregation'];dm=analysis['scopes'][ds]['referenceSharedVocabulary'];dc=analysis['scopes']['D_text_same_vocabulary']['referenceSharedVocabulary']
 y=read(OUT/'evidence/yolo-selection.json');ym=read(OUT/'evidence/yolo-test.json') if (OUT/'evidence/yolo-test.json').exists() else None
 report=['# Full catalog recognition — frozen validation', '', 'RESEARCH_ONLY. Không thay pipeline đang phục vụ; chưa bật preview mới. Không chẩn đoán hư hỏng.', '',
  '## Kết quả cho 13 câu hỏi', '',
  f"1. **Ontology:** {len(targets)}/70, bao gồm 66 visual và 4 manual; DB read-only 6 danh mục, 693 dịch vụ.",
  f"2. **Reference:** {len(references)} target, {sum(r['role']=='reference' for r in rows)} ảnh; giữ 129 ảnh cũ, thêm 88. Priority15 nay có 15/15; hai khoảng trống cũ là dây/cáp điện và đường ống nước.",
  f"3. **Independent evaluation:** {len(evaluated)}/66 visual target có test mới, {m['positiveImages']} positive + {m['oodImages']} OOD; {sum(counts[t]['test'] for t in primary15)} positive priority15. Các target có 1–vài ảnh chỉ được ghi EVALUATED, chưa được chứng minh hỗ trợ tốt.",
  f"4. **Acceptance:** {len(passed)} target. Không hạ gate; mỗi target cần ≥30 test theo gate đã đề xuất trước phiên, trong khi mục tiêu thu thập lần này là 20.",
  f"5. **Manual:** {len(manual)} target phi thị giác bắt buộc manual; toàn bộ 66 visual vẫn cần manual fallback và xác nhận, chưa có model mới được duyệt cho ứng dụng.",
  f"6. **Prompt Ensemble:** full66 candidate, {len(evaluated)} lớp được kiểm thử: Top-1 {pct(a['rawTop1'])} → {pct(b['rawTop1'])}, delta {(b['rawTop1']-a['rawTop1'])*100:+.2f} điểm phần trăm; Top-3 {pct(a['rawTop3'])} → {pct(b['rawTop3'])}. Kết quả cũ 23 positive không được dùng chọn cấu hình phiên này.",
  f"7. **Retrieval:** aggregation chọn bằng calibration = {lock['selectedReferenceAggregation']}; trên tập positive cùng vocabulary reference, D Top-1 {pct(dm['rawTop1'])} so với text control {pct(dc['rawTop1'])}. Fusion alpha text={lock['fusionAlpha']}; alpha=1 nghĩa calibration không chọn đóng góp image. Chưa có căn cứ bật retrieval mặc định.",
  f"8. **OOD FPR:** candidate khóa bằng calibration `{selected}` = {ci(analysis['uncertainty'][selected]['oodFpr'])}; UNKNOWN rejection {pct(m['unknownRejection'])}.",
  f"9. **Coverage:** {ci(analysis['uncertainty'][selected]['coverage'])}; accepted Top-1 precision {ci(analysis['uncertainty'][selected]['acceptedTop1Precision'])}; accepted Top-3 availability {pct(m['top3'])}. Không nhầm raw ranking với accepted accuracy.",
  f"10. **Dịch vụ:** {services} dịch vụ thuộc {len(evaluated)} target có test, mapping dùng UUID DB thật. Đây là coverage theo liên kết, không phải {services} dịch vụ đã đạt quality gate; số dịch vụ thuộc target mới acceptance-passed = {sum(d['serviceCount'] for d in passed)}.",
  '11. **Customer App:** giữ nguyên phiên preview có trước; không thêm flag/route mới vì chưa đủ quality/evidence. Có CLI nghiên cứu `recognize.py` xuất Top-3 UUID/tên Việt, UNKNOWN và yêu cầu xác nhận. CLI không query dịch vụ hay tạo đơn; luồng app sau xác nhận chưa được tích hợp trong phiên này.',
  '12. **Training:** không train trong phiên này, không tải model mới. Text CLIP chạy được toàn bộ vocabulary visual; chất lượng độc lập chưa đủ cho mở rộng production. Chưa có bằng chứng rằng phải gán bounding box cho toàn bộ catalog.',
  '13. **Target cần train chính xác:** chưa thể kết luận target nào bắt buộc training. Ma trận có lỗi/số mẫu từng target; dữ liệu ít hoặc thiếu reference không chứng minh cần detection. Chỉ thử classification cho nhầm identity/subtype lặp lại sau khi đủ dữ liệu khách hàng; chỉ xét detection khi lỗi do nhiều vật thể/crop và có bộ test vị trí riêng.', '',
  '## Controlled comparison', '', *table, '',
  f"Candidate CLI `{selected}` được chọn trên calibration trước test; không đổi sang candidate tốt nhất sau khi xem test. Retrieval vocabulary chỉ {len(references)} target; A/B/C/E có 66. Xem `evidence/analysis.json` cho priority15, 44 object, 12 context và same-vocabulary control.", '',
  '## Giới hạn cần đọc cùng số liệu', '',
  '- Screening do research agent thực hiện trước inference, chưa có adjudication độc lập bởi chủ catalog. Nhận dạng ảnh historical/museum và ảnh Commons không đại diện đầy đủ ảnh điện thoại của khách hàng Việt Nam.',
  '- Chỉ gán primary identity/scene, không exhaustive full-frame labels. False suggestion rate dùng proxy primary-label; gợi ý thứ hai có thể là vật thật trong nền. Không công bố proxy này là tỷ lệ hallucination toàn khung hình.',
  '- Wilson 95% cho tỷ lệ nhị thức; macro có target-cluster bootstrap 2.000 lần. Khoảng tin cậy mô tả dataset; ảnh cùng tác giả còn tương quan trong một pool, chưa phải bảo đảm ngoài thực địa.',
  '- Group tác giả tách pool, SHA/pixel/dHash và filename series được lọc. Không xác minh được thiết bị cụ thể trong mọi ảnh; `deviceInstanceVerified=false` được lưu rõ. Không dùng ảnh reference làm test và không mở V3/V4.',
  '- Commons phát HTTP 429 và Retry-After=600; đã dừng requester của phiên, giữ metadata ảnh thiếu cho run mới. Không đổi host/IP/proxy để vượt giới hạn. Mục tiêu 300 priority positive không đạt; báo số thật.',
  '- Latency là warm CPU preprocessing+encoding+ranking, 2 torch threads; không bao gồm upload/network, model cold start hay SLA đồng thời với service. Peak RSS theo process, không phải increment RAM thuần của model.', '',
  '## YOLO + CLIP riêng', '', f"Trạng thái calibration: `{y['status']}`. Scope chỉ trained10 + OOD, không dùng làm fallback full66 và không có box AP do không gán box mới.",
  (f"Test riêng: {ym['verified']['positiveImages']} positive, {ym['verified']['oodImages']} OOD; coverage {pct(ym['verified']['positiveCoverage'])}, precision {pct(ym['verified']['autoSelectionPrecision'])}, OOD FPR {pct(ym['verified']['oodFpr'])}, p95 {ym['verified']['latencyP95Ms']:.1f} ms. Calibration chỉ có 4 positive controls: không dùng kết quả này duyệt model." if ym else 'Không có independent YOLO test vì nhánh không được giữ hoặc đang bị chặn; xem selection evidence.'), '',
  'Chi tiết: [DATASET-REPORT.md](DATASET-REPORT.md), [EXPANSION-EXPERIMENTS.md](EXPANSION-EXPERIMENTS.md), [TARGET-COVERAGE-MATRIX.md](TARGET-COVERAGE-MATRIX.md), [FINAL-PIPELINE.md](FINAL-PIPELINE.md), [TASK-CHECKLIST.md](TASK-CHECKLIST.md).']
 write('FINAL-REPORT.md',report)
 matrix=['# Target coverage matrix — 70 UUID thật', '', 'R/C/T là reference/calibration/test độc lập; trạng thái EVALUATED chỉ là milestone có test. Candidate khóa: `'+selected+'`. Không đồng nhất ontology/reference với chất lượng đã duyệt.', '',
  '| Target ID | Tên Việt | Kind | Dịch vụ | R/C/T | Milestones | Status | Raw Top-1 | Accepted precision | Coverage | Blocker / bước tiếp |',
  '|---|---|---|---:|---|---|---|---:|---:|---:|---|']
 for d in decisions:
  z=d['selectedCandidateMetrics'];c=d['counts'];matrix.append(f"| {d['targetId']} | {d['nameVi']} | {d['recognitionKind']} | {d['serviceCount']} | {c['reference']}/{c['calibration']}/{c['test']} | {', '.join(d['milestones'])} | {d['status']} | {pct(z['rawTop1'])} | {pct(z['autoSelectionPrecision'])} | {pct(z['positiveCoverage'])} | {' '.join(d['blockers'])} {d['nextStep']} |")
 write('TARGET-COVERAGE-MATRIX.md',matrix)
 dataset=['# Dữ liệu và provenance', '',f"{manifest['newCandidates']} candidate mới được xét, {manifest['quarantined']} bị quarantine (bao gồm download lỗi); cộng 129 reference cũ, giữ {len(rows)} records. Roles: {dict(collections.Counter(r['role'] for r in rows))}.", '',
  'License/artist/credit/original URL/landing URL lưu từng ảnh trong manifest và source metadata. Commons chỉ dùng CC BY, CC BY-SA, CC0 hoặc public domain; Open Images chỉ metadata CC BY 2.0 có tác giả. Không dùng ND. License metadata không thay cho kiểm chứng độc lập mọi quyền trong khung hình.', '',
  'Ảnh mới giữ full frame, không vẽ bounding box. Open Images box có sẵn chỉ lọc OOD dominant area ≥65%, không crop để tạo reference/test mới. CLIP vẫn áp dụng native center crop 224; có thể làm mất đối tượng sát mép.', '',
  '129 reference cũ được giữ crop và vector gốc. Các ảnh calibration/test từng công bố được loại theo identifier, SHA/pixel và stored dHash; không infer lại chúng. V3/V4 pixels không được mở.', '',
  'Tác giả quyết định pool trước inference; giới hạn tối đa 3 ảnh/tác giả/target, OI tối đa 2/tác giả. Toàn bộ source-family và phiên bản recovered phải có reviewed SHA tương ứng; ảnh tải sau contact sheet cũ được review trên sheet recovered riêng.', '',
  '## Priority15', '', '| Target | Reference | Calibration | Test | Subtype chưa có reference |', '|---|---:|---:|---:|---|']
 for t in targets:
  if t['targetId'] not in primary15:continue
  c=counts[t['targetId']];refsub={r['subtypeId'] for r in rows if r['targetId']==t['targetId'] and r['role']=='reference'}
  missing=[s['nameEn'] for s in t['visualSubtypes'] if not s.get('genericUnspecified') and s['id'] not in refsub]
  dataset.append(f"| {t['nameVi']} | {c['reference']} | {c['calibration']} | {c['test']} | {', '.join(missing) or 'Không thiếu theo ontology hiện tại; chưa bảo đảm đa dạng thực địa'} |")
 dataset+=['', 'Dây/cáp và ống nước nay có reference nhưng thiếu subtype/ảnh domestic đúng phạm vi. Không suy ra điện áp, chức năng cấp/thoát, vật liệu ẩn hoặc nhiên liệu bếp chỉ từ ảnh. Generic subtype được lưu khi không xác minh được.', '',
  'Nguồn hỗ trợ vận hành Commons: [Common thumbnail sizes](https://www.mediawiki.org/wiki/Common_thumbnail_sizes). Dùng URL từ Imageinfo ở size chuẩn 500 và tôn trọng Retry-After; acquisition đóng trước lock. Tổng ảnh thử nhỏ hơn giới hạn 1.000 và dung lượng thấp hơn 600 MiB; số byte thực ở validation evidence.', '',
  'Không target priority nào đạt 20 test; chỉ một phần target đạt 20–30 reference. Tiếp tục dữ liệu ở run mới sau cooldown, giữ nguyên test đã công bố. Snapshot library/data-lock/selection-lock đóng băng để tái lập.']
 write('DATASET-REPORT.md',dataset)
 ex=['# Expansion experiments', '', *table, '', '## Confidence intervals và false suggestions', '',
  '| Candidate | Raw Top-1 Wilson95 | Macro Top-1 bootstrap95 | Accepted precision Wilson95 | Coverage Wilson95 | OOD FPR Wilson95 | FSR primary proxy | Accepted Top-3 precision |',
  '|---|---|---|---|---|---|---:|---:|']
 for name,d in pipelines.items():
  u=analysis['uncertainty'][name];z=d['metrics'];ex.append(f"| {name} | {ci(u['rawTop1'])} | {ci(u.get('macroRawTop1'))} | {ci(u['acceptedTop1Precision'])} | {ci(u['coverage'])} | {ci(u['oodFpr'])} | {pct(z['falseSuggestionPrimaryImageRate'])} | {pct(u['acceptedTop3Precision']['estimate']) if u['acceptedTop3Precision'] else 'N/A'} |")
 ex+=['', 'Raw Top-k tính trên mọi positive trước rejection. Accepted precision = positive đúng / mọi ảnh đã accepted, bao gồm false accept OOD trong mẫu số. Coverage = positive có candidate / mọi positive. Accepted Top-3 availability = positive có UUID đúng trong danh sách sau gate / mọi positive. `autoSelectedTargetId` chỉ là tên field nghiên cứu, không có hành động tự chọn cho khách hàng.', '',
  'Tất cả operating points nằm trong `evidence/calibration-results.json`; selected threshold/margin, prompt hash, fusion scale/alpha, code hashes và timestamps nằm trong `selection-lock.json`. Không sửa các file inference sau lock. `analysis.json` chỉ tính thống kê, không tuning.', '',
  f"Reference index: {len(references)} UUID, 217 vectors ×512 float32; 129 vector cũ giữ nguyên và 88 embedding mới có cache. Cache rebuild 217/217 không cần image inference. Fusion alpha={lock['fusionAlpha']}; selected D={lock['selectedReferenceAggregation']}.", '',
  '## Batch tracker', '', '| Batch | Kind | Target IDs | Ref | Cal | Test | Trạng thái |', '|---|---|---:|---:|---:|---:|---|']
 for batch in read(OUT/'evidence/candidate-inventory.json')['batches']:
  rs=[r for r in rows if r['batchId']==batch['id']];n=collections.Counter(r['role'] for r in rs)
  ex.append(f"| {batch['id']} | {batch['kind']} | {len(batch['targetIds'])} | {n['reference']} | {n['calibration']} | {n['test']} | {'EVALUATED; thiếu bằng chứng target-level' if n['test'] else 'INSUFFICIENT_EVIDENCE'} |")
 ex+=['', 'OOD supplement: '+str(collections.Counter(r['role'] for r in rows if r['batchId']=='ood-supplement')),
  '', 'Mỗi batch có checkpoint review/counts và immutable prediction file nếu có test. Global calibration lock áp dụng trước batch test đầu tiên; không dùng kết quả batch trước để sửa batch sau.', '',
  'Scene/context được đánh giá cả full66 và mode 12-context riêng; mode riêng đòi hỏi người dùng xác nhận scope, chưa có bộ hard-negative lẫn 54 object đầy đủ. Không tự suy ra cần vệ sinh/sửa chữa từ bối cảnh.']
 if final['scene']:
  ex+=['', 'Scene mode metrics:', '', '```json',json.dumps(final['scene']['metrics'],ensure_ascii=False,indent=2),'```']
 write('EXPANSION-EXPERIMENTS.md',ex)
 pipeline=['# Pipeline nghiên cứu đã khóa', '', f"Candidate `{selected}` được chọn trên calibration. Dùng CLIP ViT-B/32 local hiện có, CPU 2 threads; vocabulary 66 UUID visual. Không tải model mới, không train. Index version `{lock['indexVersion']}`.", '',
  'Ảnh → CLIP native preprocess/embedding → score identity prompts → threshold/margin/negative-prompt gate → tối đa 3 UUID hoặc UNKNOWN → khách hàng xác nhận / manual picker → ứng dụng truy vấn dịch vụ hiện hành bằng UUID. Không suy ra lỗi, loại sửa chữa hoặc giá từ ảnh.', '',
  'CLI riêng, không có endpoint hay import vào service đang chạy:', '', '```bash',
  'ai-service/.venv-detector/bin/python docs/ai-object-detection-implementation/full-catalog-validation/recognize.py /absolute/path/photo.jpg',
  '# Chỉ khi khách hàng chủ động chọn scope không gian:',
  'ai-service/.venv-detector/bin/python docs/ai-object-detection-implementation/full-catalog-validation/recognize.py /absolute/path/photo.jpg --scene','```', '',
  'CLI luôn ghi RESEARCH_ONLY, confirmationRequired và servicesQueried=false. UNKNOWN phải hiển thị manual picker. Mode scene chỉ hỗ trợ 12 context, không xác định nhu cầu dịch vụ. Manual picker phải liệt kê cả 70 target từ DB trong app hiện hữu.', '',
  f"Warm inference candidate: mean {m['latencyMeanMs']:.1f} ms; p95 {m['latencyP95Ms']:.1f} ms. CLIP evaluation process peak RSS {max(r['peakRssKiB'] for r in final['runtime'])/1024:.1f} MiB; xem real-inference-smoke cho thời gian cold process/RSS CLI. Không nhân model thêm cho retrieval; D/E dùng cùng CLIP embedding nhưng chưa có gain được chọn trên calibration.", '',
  'YOLO V1/V2 giữ nguyên weights và serving. F là thí nghiệm identity verification scope trained10; chỉ chạy sau khi process CLIP đã thoát, không bật đồng thời trong app. Không thêm open-vocabulary detector vì phiên hiện tại cấm model mới và dữ liệu còn thiếu.', '',
  '## Blocker tích hợp', '',
  '- Không target mới đạt số mẫu/gate quality đã đề xuất. Rights metadata và screening đã lưu, nhưng nhãn còn cần catalog-owner adjudication, dữ liệu domestic và device-lineage checks đầy đủ hơn.',
  '- Candidate API/app contract mới chưa được cài đặt; không có unit/integration app mới để báo pass. Có kiểm chứng UUID→target→service DB read-only và chạy inference thật offline; hai việc này không thay thế end-to-end app test.',
  '- Khi đủ điều kiện ở phiên sau: version riêng, flag mặc định false, return candidates+UNKNOWN, xác nhận UUID trước live service query, có rollback về pipeline cũ. Phiên này không thay flag hiện hữu, không restart service.', '',
  '## Tiếp tục thực thi', '',
  '1. Sau source cooldown, thu thập các target/subtype thiếu theo ma trận ở version dữ liệu mới; tối thiểu 20 test theo mục tiêu thu thập và ≥30 theo gate hiện tại. Không thêm ảnh vào test đã công bố để tuning.',
  '2. Ưu tiên ảnh khách hàng đồng ý sử dụng, bố trí author/device/site groups trước split; đủ 15 target trước, tiếp tục 44 object theo batch đã tạo, đánh giá context riêng với hard negatives object/scene gần nhau.',
  '3. Đánh giá error clusters đủ mẫu rồi mới quyết định reference-only/classification/detection. Chưa có target nào được chứng minh bắt buộc detection training.',
  '4. Không cần sửa DB/schema. 4 manual luôn giữ nguyên.']
 write('FINAL-PIPELINE.md',pipeline)
 checklist=['# Task checklist', '', '- [x] Xác minh artifact cũ, ontology70 và snapshot DB read-only.',
  '- [x] Bổ sung dữ liệu có provenance theo batch; wire/pipe nay có reference.',
  '- [x] Visual review + recovered-hash review, SHA/pixel/dHash/author/filename-series split.',
  '- [x] Reference/calibration/test mới, 104 OOD test; không dùng reference làm test hoặc V3/V4.',
  '- [x] Index mới, tái sử dụng 129 vector cũ và kiểm tra cache rebuild 217/217.',
  '- [x] A/B/C/D/E, same-vocabulary control, calibration operating points, khóa trước test.',
  '- [x] Test batch cho mọi target có ảnh hợp lệ; đủ tracker cho 44 object và 12 context.',
  '- [x] F YOLO+CLIP scope trained10, chọn trên calibration trước test.',
  '- [x] Raw/gated metrics, CI, macro/micro, FSR proxy, latency/RAM, UUID/service checks.',
  '- [x] CLI inference riêng với candidates/UNKNOWN/confirmation; không sửa serving.',
  '- [x] Báo cáo 13 câu hỏi và matrix70.',
  '- [ ] Đủ 20–30 reference cho mọi priority15: chưa đạt; xem DATASET-REPORT.',
  '- [ ] Đủ 300 priority positive test: hiện '+str(sum(counts[t]['test'] for t in primary15))+'.',
  '- [ ] Đánh giá đủ 66 visual: hiện '+str(len(evaluated))+'.',
  '- [ ] Đạt acceptance / tích hợp Customer App mới: chưa đủ điều kiện; giữ nguyên app.',
  '', 'Integrity/safety pass chỉ khi `evidence/validation.json` ghi PASS. Đây không phải quality approval. Không commit/push/merge. Checkpoint giữ chính xác các blocker thay vì đánh dấu toàn bộ objective hoàn tất.']
 write('TASK-CHECKLIST.md',checklist)
 checkpoint('REPORTS_GENERATED',{'ontology':70,'referenceTargets':len(references),'evaluatedTargets':len(evaluated),'acceptancePassed':len(passed),
  'testPositive':m['positiveImages'],'testOOD':m['oodImages'],'selectedCandidate':selected,'newAppIntegration':False})
 print(json.dumps({'selected':selected,'evaluated':len(evaluated),'services':services,'passed':len(passed),'metrics':m},indent=2))

if __name__=='__main__':main()
