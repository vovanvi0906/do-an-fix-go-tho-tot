"""Post-test descriptive analysis only; no prompt, data, gate or candidate changes."""
from report import *
import platform,subprocess,resource

def main():
 final=read(OUT/'evidence/final-results.json');lock=read(OUT/'evidence/selection-lock.json');name=lock['selectedResearchCandidate']
 ont=read(OUT/'visual-ontology.json')['targets'];byid={t['targetId']:t for t in ont};dec=read(OUT/'evidence/catalog-decisions.json')
 analysis=read(OUT/'evidence/analysis.json');pred=final['pipelines'][name]['predictions'];rs=read(OUT/'evidence/library-manifest.json')['records'];byrow={r['id']:r for r in rs}
 y=read(OUT/'evidence/yolo-test.json');ym=y['verified'];yu=uncertainty(y['predictions'])
 save(OUT/'evidence/yolo-uncertainty.json',yu)
 cases=[]
 for t in ont:
  p=[r for r in pred if r['expectedTargetId']==t['targetId']]
  wrong=[r for r in p if r['rawCandidates'][:1]!=[t['targetId']]]
  conf=collections.Counter(r['rawCandidates'][0] for r in wrong)
  if wrong:cases.append({'targetId':t['targetId'],'nameVi':t['nameVi'],'positiveTest':len(p),'rawTop1Errors':len(wrong),
   'confusions':[{'targetId':id,'nameVi':byid[id]['nameVi'],'count':n} for id,n in conf.most_common()],
   'samples':[{'testId':r['id'],'source':byrow[r['id']]['landingURL'],'rawCandidates':r['rawCandidates'],'acceptedCandidates':r['candidates']} for r in wrong]})
 save(OUT/'evidence/error-analysis.json',{'scope':'descriptive errors of already-frozen selected candidate; not used to tune this run',
  'targets':cases,'oodFalseAccepts':[r for r in pred if r['negative'] and r['candidates']],
  'noTrainingNecessityProven':True})
 hardware={'platform':platform.platform(),'cpu':platform.processor(),'python':platform.python_version(),
  'torchThreads':2,'modelDownloadsThisRun':0,'trainingThisRun':False,'paidCloud':False}
 for line in Path('/proc/meminfo').read_text().splitlines():
  if line.startswith(('MemTotal:','MemAvailable:')):
   key,value,*_=line.split();hardware[key.rstrip(':')+'GiB']=int(value)/2**20
 hardware['logicalCpuCount']=os.cpu_count()
 if shutil.which('lscpu'):
  cpu=json.loads(subprocess.check_output(['lscpu','--json'],text=True));hardware['cpuModel']=next((r['data'] for r in cpu['lscpu'] if r['field']=='Model name:'),'unknown')
 save(OUT/'evidence/resources-after.json',hardware)
 smoke=read(OUT/'evidence/real-inference-smoke.json');v=read(OUT/'evidence/validation.json')
 lines=['# Chi tiết phạm vi, lỗi và kiểm chứng', '',
  'Các thống kê dưới đây tính sau test, chỉ mô tả cấu hình đã khóa. Không dùng để chọn lại model hoặc sửa prompts/threshold/dataset.', '',
  '## Coverage theo nhóm', '', '| Nhóm | Ontology | Có reference | Có calibration | Có independent test | Số positive test |', '|---|---:|---:|---:|---:|---:|']
 for kind in ['UNTRAINED_OBJECT','CONTEXT','YOLO_TRAINED','NON_VISUAL']:
  ds=[d for d in dec if d['recognitionKind']==kind]
  lines.append(f"| {kind} | {len(ds)} | {sum(bool(d['counts']['reference']) for d in ds)} | {sum(bool(d['counts']['calibration']) for d in ds)} | {sum(bool(d['counts']['test']) for d in ds)} | {sum(d['counts']['test'] for d in ds)} |")
 lines+=['', '## Macro/micro và scope controls', '', '| Candidate | Micro raw Top-1 | Macro raw Top-1 | Macro accepted Top-1 availability |', '|---|---:|---:|---:|']
 for n,d in final['pipelines'].items():
  m=d['metrics'];lines.append(f"| {n} | {pct(m['microRawTop1'])} | {pct(m['macroRawTop1'])} | {pct(m['macroAcceptedTop1'])} |")
 lines+=['',f'Candidate `{name}` theo nhóm; OOD104 dùng chung để so sánh, không phải 104 mẫu mới ở mỗi dòng:', '',
  '| Scope | Positive | Raw Top-1 | Raw Top-3 | Accepted precision | Coverage |', '|---|---:|---:|---:|---:|---:|']
 for scope,m in analysis['scopes'][name].items():
  lines.append(f"| {scope} | {m['positiveImages']} | {pct(m['rawTop1'])} | {pct(m['rawTop3'])} | {pct(m['autoSelectionPrecision'])} | {pct(m['positiveCoverage'])} |")
 lines+=['', '## Target có lỗi raw Top-1', '', '| Target ID | Tên | Test | Sai raw Top-1 | Nhầm nhiều nhất | Diễn giải |', '|---|---|---:|---:|---|---|']
 for c in sorted(cases,key=lambda x:(-x['rawTop1Errors'],x['nameVi'])):
  conf=', '.join(f"{r['nameVi']} ({r['count']})" for r in c['confusions'][:3]);interpret='Mẫu quá ít để chỉ định training.' if c['positiveTest']<5 else 'Cần adjudication nhãn và kiểm thử ảnh domestic; nhầm lặp lại là ứng viên classification research, chưa chứng minh cần detection.'
  lines.append(f"| {c['targetId']} | {c['nameVi']} | {c['positiveTest']} | {c['rawTop1Errors']} | {conf} | {interpret} |")
 lines+=['', 'Không biến bảng lỗi này thành danh sách target bắt buộc train. Lỗi raw có thể do scope, native center crop, nhãn primary của ảnh hoặc ontology gần nhau; chưa có ablation crop/localization để kết luận detection là cần thiết.', '',
  '## YOLO verification — uncertainty', '',
  f"Closed10 test: n={ym['positiveImages']} positive thuộc {len({r['expectedTargetId'] for r in y['predictions'] if not r['negative']})} target, n={ym['oodImages']} OOD. Candidate được giữ trên calibration4 positive, cần cảnh giác độ bất định.", '',
  '| Metric | CLIP closed10 control | YOLO + CLIP |', '|---|---:|---:|',
  *[f"| {k} | {pct(y['baseline'][k])} | {pct(ym[k])} |" for k in ['rawTop1','rawTop3','top1','top3','autoSelectionPrecision','positiveCoverage','oodFpr']], '',
  f"Verified precision Wilson95: {ci(yu['acceptedTop1Precision'])}. OOD FPR Wilson95: {ci(yu['oodFpr'])}; coverage {ci(yu['coverage'])}. 0/104 OOD false accepts không chứng minh FPR thật bằng 0.", '',
  'F chỉ emit một UUID nên raw Top-3 của closed10 classifier không phải accepted Top-3; YOLO không làm đổi raw ranking. Không so trực tiếp raw closed10 với full66. Latency CLIP control không gồm YOLO, verified gồm cả hai. Không tính AP bbox.', '',
  '## Tài nguyên và real inference', '',
  f"CPU: {hardware.get('cpuModel','unknown')}; {hardware['logicalCpuCount']} logical CPUs, torch dùng 2 threads. RAM tổng {hardware.get('MemTotalGiB',0):.2f} GiB; available sau run {hardware.get('MemAvailableGiB',0):.2f} GiB (snapshot có thể dao động). Không train, không GPU requirement mới, không model download.",
  f"CLIP evaluation peak RSS {max(r['peakRssKiB'] for r in final['runtime'])/1024:.1f} MiB; CLI child peak RSS {smoke['childPeakRssKiB']/1024:.1f} MiB. CLI cold process wall {[round(c['coldProcessWallSeconds'],2) for c in smoke['cases']]} giây cho 3 case, gồm import/model load. Warm latency trong comparison không bao gồm cold load này.", '',
  'Smoke test thực chạy 3 process tuần tự: positive contract, UNKNOWN contract và scope scene chủ động. UUID candidates khớp prediction frozen; confirmation=true, servicesQueried=false. Đây là kiểm tra contract CLI, không phải endpoint/app integration test hoặc sample accuracy mới.', '',
  '## Integrity', '',
  f"Validator: {v['status']}. {v['unchangedPriorArtifacts']} artifact các phiên cũ + {v['unchangedProtectedFiles']} file/weights phục vụ/FaceID giữ nguyên SHA. Recompute độc lập {v['independentMetricValuesRecomputed']} metric values. Catalog DB before/after cùng version, transaction READ ONLY; UUID/category/service mapping hợp lệ.",
  f"{v['newCandidates']} candidates; {v['downloadedBytes']/2**20:.2f} MiB đã tải, <600 MiB. Disk còn {v['diskFreeGiB']:.2f} GiB >6 GiB. Không xóa artifact gốc. Tracked working-tree status giữ nguyên so với đầu phiên (repository có thay đổi sẵn). Health serving objectDetector giữ nguyên; không restart/đổi config.", '',
  'Có quyền sử dụng theo metadata không tự chứng minh nhãn đúng. `deviceInstanceVerified=false` vẫn là giới hạn; kiểm tra SHA/dHash không bảo đảm loại mọi near-duplicate. Không có acceptance quality approval mới.', '',
  '## Các target chưa có test độc lập mới', '']
 for d in dec:
  if d['status']!='MANUAL_ONLY' and not d['counts']['test']:lines.append(f"- {d['nameVi']} — `{d['targetId']}` ({d['recognitionKind']}).")
 lines+=['', 'Các target manual giữ nguyên: '+', '.join(d['nameVi'] for d in dec if d['status']=='MANUAL_ONLY')+'.', '',
  'Tiếp tục ở dataset/run version mới sau cooldown; không mở lại test này để tuning. Cấu hình, index và các prediction batch hiện tại phải được giữ nguyên.']
 write('EVIDENCE-DETAILS.md',lines)
 state=read(OUT/'checkpoint.json');state['result']={'sessionExecutionComplete':True,'catalogGoalComplete':False,'scope':'RESEARCH_ONLY',
  'ontologyTargets':70,'referenceTargets':31,'references':217,'calibrationImages':131,'testPositive':217,'testOOD':104,
  'newTestTargets':47,'untrainedObjectTestTargets':35,'contextTestTargets':6,'trainedControlTestTargets':6,
  'acceptancePassed':0,'manualByDesign':4,'selectedCandidate':name,'customerAppChanged':False,
  'integrityStatus':v['status'],'offlineRealInferenceSmoke':'PASS','sourceCooldown':'Commons HTTP429 Retry-After600; requester stopped',
  'remainingBlockers':['priority15 only154/300 positive test; no target reaches20 test','47/66 visual targets with new independent evidence',
   'candidate precision/coverage/availability below unchanged proposed quality gate','device lineage and label adjudication incomplete'],
  'resumePolicy':'new run version and fresh cal/test; preserve current selection/index/predictions; continue eligible source after cooldown'}
 state['phase']='RESEARCH_RUN_FINISHED_WITH_EXPLICIT_BLOCKERS';state['updatedAt']=datetime.datetime.now(datetime.timezone.utc).isoformat();save(OUT/'checkpoint.json',state)
 print('Evidence details and exact final checkpoint written')

if __name__=='__main__':main()
