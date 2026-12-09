"""Render measured evidence; never fabricates unavailable metrics or approval."""
import json, math, hashlib, datetime
from pathlib import Path
from collections import Counter
OUT=Path(__file__).resolve().parent
ROOT=OUT.parents[2]
def read(n):return json.loads((OUT/'evidence'/n).read_text())
def pct(x):return 'N/A' if x is None else f'{100*x:.2f}%'
def table(headers,rows):return '| '+' | '.join(headers)+' |\n| '+' | '.join(['---']*len(headers))+' |\n'+''.join('| '+' | '.join(str(x).replace('|','/') for x in row)+' |\n' for row in rows)
def ci(k,n):
 if not n:return None
 z=1.96;p=k/n;d=1+z*z/n;c=(p+z*z/(2*n))/d;h=z*math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d
 return [max(0,c-h),min(1,c+h)]

def main():
 catalog=read('catalog-audit.json');targets=catalog['targets'];by_slug={t['slug']:t for t in targets}
 manifest=read('poc-manifest.json');lock=read('dataset-lock.json');clip=read('clip-results.json');world=read('world-results.json')
 candidates=[(k,v) for k,v in clip.items() if isinstance(v,dict) and 'perTarget' in v]+[('YOLOWorld',world['YOLOWorld'])]
 shortlist=read('priority-shortlist.json');shared=clip['runtime']['referenceUniverseSlugs']
 eva=[r for r in manifest['records'] if r['role']=='evaluation'];pos=[r for r in eva if not r['negative']];neg=[r for r in eva if r['negative']]
 ntested=len({r['targetSlug'] for r in pos});refcount=len(shared)
 summary={}
 for name,data in candidates:
  rows=[r for r in data['records'] if r['role']=='evaluation'];m=data['evaluation']
  k=sum(r['accepted'][:1]==[r['expected']] for r in rows if not r['negative'])
  unk=sum(not r['accepted'] for r in rows if r['negative'])
  summary[name]={'top1Wilson95':ci(k,len(pos)),'unknownRejectionWilson95':ci(unk,len(neg))}
 (OUT/'evidence/uncertainty.json').write_text(json.dumps(summary,indent=2))
 methods=table(['Pipeline','Vocab','Raw Top-1 / Top-3','Gated Top-1 / Top-3','Unknown reject','FSR primary¹','Positive coverage','Mapping²','CPU mean / p95 ms'],[
  (name,66 if 'full66' in name else refcount,
   'N/A (detector @conf)' if name=='YOLOWorld' else f"{pct(d['evaluation']['rawTop1'])} / {pct(d['evaluation']['rawTop3'])}",
   f"{pct(d['evaluation']['top1'])} / {pct(d['evaluation']['top3'])}",pct(d['evaluation']['unknownRejection']),pct(d['evaluation']['falseSuggestionImageRate']),pct(d['evaluation']['positiveCoverage']),pct(d['evaluation']['mappingCorrectness']),f"{d['evaluation']['latencyMeanMs']:.1f} / {d['evaluation']['latencyP95Ms']:.1f}") for name,d in candidates])
 fair=table(['Pipeline','Positive / OOD','Top-1','Top-3','Unknown rejection','FSR primary','Coverage'],[
  (name,f"{d['sharedUniverseEvaluation']['positiveImages']} / {d['sharedUniverseEvaluation']['oodImages']}",*[pct(d['sharedUniverseEvaluation'][k]) for k in ['top1','top3','unknownRejection','falseSuggestionImageRate','positiveCoverage']]) for name,d in candidates])
 exp=f'''# Expansion Experiments — RESEARCH_ONLY

Thực nghiệm nhỏ đã chạy thật trên CPU ngày 07/12/2026. **Chưa có cơ sở phê duyệt mở rộng production hoặc kết luận mọi target đều cần train.** CLIP text hiện có là baseline tốt nhất trong các cấu hình khảo sát. Reference bank quá ít/khác góc nhìn chưa giúp cải thiện; hybrid quá bảo thủ không dùng được. YOLO-World với vocabulary đang khảo sát thất bại ở ngưỡng cố định; kết quả này không đủ để bác bỏ toàn bộ open-vocabulary detection.

Đã tiếp tục từ 19 tài liệu/JSON của [V2 final evaluation](../v2-final-evaluation/FINAL-EVALUATION-REPORT.md), có hash trong [prior-evidence-index.json](evidence/prior-evidence-index.json). V2 vẫn chưa đạt gate; không mở lại Holdout V3/V4 để tuning hoặc inference. Metadata cũ chỉ được đọc để loại trùng. Không train lại, không ghi đè V1/V2.

## Dữ liệu và tính độc lập

Nguồn: [Open Images V7](https://storage.googleapis.com/openimages/web/download_v7.html), metadata và human boxes đã có trên máy; tải giới hạn ảnh S3 tương ứng, không bulk dataset. License từng ảnh giữ nguyên CC BY 2.0 với author, landing URL, original URL và source URL trong [poc-manifest.json](evidence/poc-manifest.json). Quyền ảnh không suy từ license annotation. Tổng 95 candidate images, review crop loại 24 ảnh không khớp ngữ nghĩa catalog hoặc không đủ thông tin. Giữ {len(manifest['records'])} ảnh: {lock['splitCounts']['reference']} reference, {lock['splitCounts']['calibration']} calibration, {lock['splitCounts']['evaluation']} evaluation ({len(pos)} dương thuộc {ntested} target mới, {len(neg)} OOD).

Review là screening trực quan của agent dựa nhãn human nguồn, **chưa có người dùng/annotator độc lập adjudicate**. OOD có động vật, laptop và bàn phím; toaster chỉ còn calibration, không có test hợp lệ. Thiếu hard negatives sát catalog như nồi thường, tủ quần áo, bếp điện đối với bếp gas, chậu nhựa, đồ chơi thiết bị. Chưa có ảnh camera điện thoại Việt Nam đại diện.

Ba role tách ảnh, SHA-256, pixel hash và tác giả. Cross-role full-image dHash và crop dHash (Hamming≤4) không thấy cặp gần trùng. Metadata exclusion quét {manifest['exclusionAudit']['metadataFilesScanned']} file; không trùng ID/hash cũ được ghi nhận. Không đọc pixel Holdout V3/V4. **Chưa loại trùng perceptual toàn bộ dữ liệu cũ**, metadata cũ không đầy đủ; không thể xác minh ảnh có nằm trong pretraining web của CLIP/YOLO-World hay không. Vì vậy đây là independent reference/calibration/evaluation của PoC, không phải một fresh production holdout được chứng nhận.

Ảnh reference không xuất hiện trong evaluation. Dataset lock trước inference: [dataset-lock.json](evidence/dataset-lock.json). Calibration chạy trước evaluation, khóa ngưỡng retrieval/hybrid từ calibration trước khi model đọc ảnh evaluation: [selection-lock.json](evidence/selection-lock.json). Review pixel phục vụ kiểm tra nhãn diễn ra trước lock; không phải tuning model. Không chỉnh prompt, threshold hay vocabulary sau khi biết kết quả evaluation. Chẩn đoán adapter World sau chạy chỉ so embedding text với checkpoint, không rerun test.

## Protocol và metric

Tất cả method nhận cùng **crop ground-truth oracle** chứa vật thể chính. Đây mô phỏng ảnh cận/crop do người dùng chọn, không đo khả năng tự định vị. Không suy từ kết quả crop ra chất lượng ảnh toàn cảnh. Baseline text encode đủ 66 visual targets bằng chính `prompts_for()` hiện tại và snapshot DB, bỏ đúng 4 non-visual. Không import service main, không gọi backend để reload catalog.

Reference retrieval dùng CLIP image embeddings normalized, max cosine giữa query và các exemplar cùng target; {len(lock['splitCounts'])} role tách biệt. {refcount} target có reference; chỉ {len({r['targetSlug'] for r in pos if r['targetSlug'] in shared})} target trong số đó có evaluation. Dishwasher có 1 reference, **không có evaluation**, không được coi đã kiểm thử. Target không có reference vẫn nằm trong mẫu đánh giá bao phủ để không che thiếu coverage. Bảng fair bên dưới giới hạn lại cùng universe cho so sánh.

CLIP candidates giữ cosine≥.20 và negative-prompt gate như code hiện có; selected thêm margin≥.01 và chỉ trả 1. Shared CLIP dùng cùng prompt nhưng thu hẹp universe, không tự coi tương đương serving full66. Retrieval/hybrid chọn threshold từ [.3,.4,.5,.6,.7,.8,.9], margin từ [0,.02,.05,.1] bằng mục tiêu từ điển: giảm OOD FP, giảm sai top1, rồi tăng đúng top1; tie-break bảo thủ. Hybrid = 0.5 text cosine + 0.5 image-reference cosine. Mục tiêu này có thể chọn abstain-all; coverage công khai bên cạnh FSR.

YOLO-World dùng official small v2, `conf=.25`, `imgsz=640`, CPU, {refcount} noun có reference. Không tuning trên evaluation. Reuse HF CLIP text encoder đã cache và cung cấp normalized raw-noun embeddings vào `txt_feats`; đối chiếu trên 80 COCO nouns với embedding checkpoint: cosine đường chéo min 0.9999992, argmax đúng 80/80 ([adapter check](evidence/world-text-adapter-check.json)). Đây là adapter nghiên cứu đã kiểm tra tương thích text, chưa phải integration production.

Top-1/Top-3: hit target chính trong accepted candidates, mẫu số {len(pos)} positive, tính cả abstain là miss. Raw rank bỏ gate (World không lưu predictions dưới conf, raw N/A). Unknown rejection: số OOD không có accepted candidate / {len(neg)}. Coverage: positive có bất kỳ gợi ý / positive.

¹ **FSR primary** = số ảnh có ít nhất một accepted candidate khác target chính / {len(eva)} ảnh. Với OOD mọi candidate đều sai. Đây là proxy theo nhãn chính trong crop; crop có thể còn đối tượng khác hợp lệ. **False suggestion rate với nhãn exhaustive mọi vật thể chưa đo**, không được diễn giải proxy này là tỷ lệ bịa đối tượng trong toàn ảnh. Không so trực tiếp FSR này với metric V4 có nhiều ground-truth objects. Top-3 mở rộng thường làm FSR-primary tăng.

² Mapping correctness kiểm tra mọi candidate UUID tồn tại trong snapshot active và có dịch vụ active; không phải accuracy nhận diện. Giá/dịch vụ không được sinh bằng AI. Không thực hiện thao tác xác nhận hay đặt đơn; độ đúng toàn luồng app hiện tại chưa test lại.

## Kết quả trên toàn bộ evaluation mới

{methods}

Độ phủ catalog thực nghiệm: {ntested}/66 visual targets có positive; {refcount}/66 có reference. Đây không phải accuracy cho toàn bộ 66 target. Bộ dữ liệu nhỏ và mất cân bằng nên chỉ đọc như bằng chứng định hướng. [uncertainty.json](evidence/uncertainty.json) có Wilson 95% CI: ngay cả reject {len(neg)}/{len(neg)} OOD cũng có cận dưới {pct(ci(len(neg),len(neg))[0])}, không chứng minh OOD FPR≤5%.

## So sánh cùng reference universe

{fair}

Thu hẹp vocabulary giúp CLIP dễ hơn; không được gán mức cải thiện đó cho mô hình tốt hơn hoặc áp dụng sang 66 target. Reference-only và hybrid chưa cho thấy lợi ích đủ để thay baseline.

## Classification, latency và ảnh toàn cảnh

Checkpoint classifier hiện có chỉ có 6 nhãn: `{clip['classificationCategoryOnly']['names']}`; thực chất là 5 nhóm dịch vụ + `other_unclear`, thiếu `giup-viec`. Accuracy category trên {len(eva)} evaluation (kể cả other_unclear) là {pct(clip['classificationCategoryOnly']['evaluation']['accuracy'])}, latency mean {clip['classificationCategoryOnly']['evaluation']['latencyMeanMs']:.1f} ms. Target Top-1/Top-3 của classifier = N/A vì không có target head; không nhân category score thành target prediction. Không train classifier mới trong task này.

CPU wall latency có preprocessing và model forward, không tính load model hoặc mở file ảnh; CLIP query embedding dùng chung giữa variants, mỗi latency biểu diễn encode + ranking riêng. 2 torch threads, batch 1, không repeated benchmark/warmup formal; first call có trong run, evaluation chạy sau calibration. Shared workloads/laptop scheduling gây nhiễu; không phải end-to-end HTTP latency. Full-frame CLIP raw target-presence Top-1 = 9/16 (56,25%), Top-3 = 13/16 (81,25%); crop oracle Top-1 = 10/16, không đủ bằng chứng kết luận crop luôn tốt hơn. **Không có exhaustive false-suggestion/OOD metric toàn cảnh**, đặc biệt ảnh OOD crop có thể có đồ vật thật ở nền. Reference offline embedding cost không tính vào query latency.

CLIP process peak RSS {clip['runtime']['maxRssKiB']/1024:.1f} MiB (gồm classifier/torch); World process peak {world['runtime']['maxRssKiB']/1024:.1f} MiB. Không phải RAM chỉ riêng model hay steady-state service. Không có GPU train/VRAM benchmark. Chỉ tải thêm weights World {read('world-model-provenance.json')['bytes']/1e6:.2f} MB sau khi CLIP benchmark hoàn tất; không tải DINO/SigLIP/MobileNet.

## Kết luận và lỗi nguồn cần giữ lại

Không có target nào được chứng minh đã sẵn sàng hỗ trợ chính thức. Curtain subtype của nhóm sofa/nệm/thảm/rèm là ứng viên prompt-only khả quan trên 3 ảnh; công tắc/cây lớn chỉ 1 ảnh mỗi loại nên không đủ kết luận. Không chứng minh target nào chỉ thêm reference là đủ; không chứng minh target nào bắt buộc train detection. Kết quả retrieval thấp chủ yếu đặt câu hỏi về reference bank 1–2 ảnh/subtype, góc nhìn và domain, cần dữ liệu trước quyết định train.

Nhãn “gas stove/oven/window/tree” từ nguồn không được map mù sang DB. [screening-rejections.json](evidence/screening-rejections.json) giữ 24 quyết định loại; contact sheets là **trước screening**, số ảnh trên sheet không phải số ảnh tính metric. Log V2 cũ có ví dụ “Tivi” ngoài catalog và cây cảnh như OOD của 10-class: không dùng các ví dụ đó để xây catalog/negative full66 mới. Cây cảnh có target thật; chỉ là OOD tương đối với YOLO-10.

Một import kiểm tra `ultralytics.nn.text_model` đã tự cài clip/ftfy/wcwidth; đã gỡ lại đúng 3 package, không restart service, không sửa package đã có trước. Script hiện khóa `YOLO_AUTOINSTALL=false`. Health preview và model/app hashes được kiểm tra lại ở [safety-verification.json](evidence/safety-verification.json).

## Tái lập

Từ repo root dùng `ai-service/.venv-detector/bin/python`. Các bước acquisition/review đã hoàn tất; không chạy acquisition ghi đè manifest đã khóa. Chạy lại inference là **một lần evaluation bổ sung có disclosure**, không đổi threshold rồi gọi lại là fresh.

```bash
ai-service/.venv-detector/bin/python docs/ai-object-detection-implementation/catalog-expansion/build_audit.py
ai-service/.venv-detector/bin/python docs/ai-object-detection-implementation/catalog-expansion/run_poc.py clip
ai-service/.venv-detector/bin/python docs/ai-object-detection-implementation/catalog-expansion/run_poc.py world
ai-service/.venv-detector/bin/python docs/ai-object-detection-implementation/catalog-expansion/write_reports.py
```

Để kiểm tra artifacts hiện có mà không inference: dùng `validate_evidence.py`. Weights World và ảnh nằm `.detector-data/catalog-expansion/`, có hashes/attribution trong evidence; không commit hoặc push dữ liệu/model.
'''
 (OUT/'EXPANSION-EXPERIMENTS.md').write_text(exp)
 # Full per-target decisions are deliberately cautious; no unmeasured training claims.
 decisions=[]
 for t in targets:
  slug=t['slug'];count=sum(r['targetSlug']==slug for r in pos)
  nref=sum(r['targetSlug']==slug and r['role']=='reference' for r in manifest['records'])
  if t['classification']=='NON_VISUAL':decision='MANUAL_REQUIRED';note='Không thể xác định phạm vi hệ thống/công việc chỉ từ ảnh'
  elif t['classification']=='YOLO_TRAINED':decision='EXISTING_RESEARCH_ONLY';note='Đã train subtype; V2 gate vẫn fail; giữ opt-in preview'
  elif t['classification']=='CONTEXT':decision='SCENE_RETRIEVAL_THEN_CONFIRM';note='Cần dữ liệu cảnh độc lập; câu hỏi phạm vi; manual khi không rõ'
  elif count:
   rs=clip['CLIP_full66_candidates']['records'];sel=[r for r in rs if r['role']=='evaluation' and r['expected']==slug]
   hits=sum(r['accepted'][:1]==[slug] for r in sel)
   decision='PROMPT_ONLY_PILOT_CANDIDATE' if hits==count else 'REFERENCE_CURATION_FIRST'
   note=f'CLIP candidates top1 {hits}/{count}; chưa phê duyệt; không đủ mẫu để kết luận cần train'
  else:decision='NOT_EMPIRICALLY_TESTED';note='Thu reference/calibration/test hợp lệ trước; chưa kết luận loại training'
  if slug in {'may-bom-nuoc-phan-dien','o-cam-thong-minh-hen-gio','cong-tac-thong-minh-relay','thiet-bi-chong-ro-chong-giat'}:
   note+='; cần khách xác nhận chức năng/phạm vi, ảnh có thể không phân biệt'
  decisions.append({'targetId':t['targetId'],'slug':slug,'decision':decision,'referenceImages':nref,'evaluationImages':count,'note':note})
 (OUT/'evidence/expansion-decisions.json').write_text(json.dumps(decisions,ensure_ascii=False,indent=2))
 marker='\n## Quyết định theo bằng chứng PoC\n'
 path=OUT/'TARGET-COVERAGE-MATRIX.md';base=path.read_text().split(marker)[0]
 path.write_text(base+marker+'\nCác trạng thái là đề xuất nghiên cứu; không phải bật feature. “Candidate” không đồng nghĩa đủ chất lượng.\n\n'+table(['Target ID','Target','Reference / Eval','Decision','Căn cứ / giới hạn'],[(d['targetId'],by_slug[d['slug']]['nameVi'],f"{d['referenceImages']} / {d['evaluationImages']}",d['decision'],d['note']) for d in decisions]))
 shortlist_table=table(['Thứ tự','Target ID','Đối tượng','Dịch vụ','Score','Reference / Eval','Lý do / giới hạn'],[
  (i+1,t['targetId'],t['nameVi'],t['serviceCount'],t['priorityScore'],
   f"{sum(r['role']=='reference' and r['targetSlug']==t['slug'] for r in manifest['records'])} / {sum(r['targetSlug']==t['slug'] for r in pos)}",t['caveat']) for i,t in enumerate(shortlist)])
 roadmap=f'''# Implementation Roadmap — RESEARCH_ONLY

Quyết định hiện tại: **giữ pipeline/app đang kiểm thử; tiếp tục CLIP text như baseline và bổ sung reference có kiểm soát cho ảnh cận trước khi xét training**. Không thay serving bằng retrieval bank nhỏ, hybrid abstain-all hoặc YOLO-World đang thất bại trên PoC. Chưa target mới nào đạt release gate.

## 15 target ưu tiên tiếp theo

Shortlist thuộc catalog DB thật, tổng 145 dịch vụ (20,92% của 693). Nếu sau này chứng minh đạt chất lượng, cộng 119 dịch vụ của 10 target YOLO hiện có là 264/693 ≈38,10%; đây là **coverage tiềm năng**, không phải coverage đã đạt chất lượng. Không có order-frequency analytics; mức phổ biến là giả thuyết cần kiểm chứng. Điểm dịch vụ/khả năng thị giác/pretrained/dữ liệu nằm trong FULL-CATALOG-AUDIT.md và JSON; thứ tự không phải thứ tự kinh doanh cuối cùng. Nguồn có label trước screening không đảm bảo dữ liệu usable sau review.

{shortlist_table}

## Quyết định loại giải pháp

| Loại | Target / điều kiện | Trạng thái bằng chứng |
| --- | --- | --- |
| Không cần train ngay | Curtain subtype; thử prompt-only trên ảnh cận; công tắc và cây lớn là ứng viên sơ bộ | Curtain 3 ảnh dương; công tắc/cây lớn 1 ảnh; chưa phủ mọi subtype hay đạt gate |
| Có thể chỉ cần reference | Bulb, coffee/kettle, fan, vacuum, rice cooker và các vật thể còn lại là hướng thử trước | PoC chưa chứng minh reference-only tốt hơn text; cần bank đa dạng, không bật feature |
| Classification training | Chỉ nhóm vẫn nhầm sau reference pilot có ≥mẫu hiệu chỉnh/test độc lập; ưu tiên appliance dễ chụp cận | Chưa target nào được chứng minh bắt buộc train; 6-category classifier hiện tại không giải được 70-target head |
| Object detection training | Chỉ vật thể nhỏ/multiple instances cần định vị mà ảnh cận, user crop và pretrained proposals không giải được | 10 class V2 đã có evidence vật thể nhỏ yếu; target mới chưa có localization benchmark, chưa có căn cứ bắt train tất cả |
| Scene recognition + xác nhận | 12 context targets trong audit, như nhà/bếp/phòng tắm/vườn và hệ thống | Không gian nhìn thấy không xác định loại dịch vụ cần làm; chọn phạm vi và dịch vụ từ DB |
| Manual bắt buộc | 4 non-visual: hệ thống điện toàn nhà, điện phòng, nguồn cấp thiết bị cố định, khảo sát sự cố điện | 43 dịch vụ; không nhận diện công việc/phạm vi ẩn bằng ảnh |

Toàn bộ 70 quyết định, kể cả chưa đo, có trong [TARGET-COVERAGE-MATRIX.md](TARGET-COVERAGE-MATRIX.md) và [expansion-decisions.json](evidence/expansion-decisions.json). Hình dáng giống nhau nhưng chức năng khác (smart switch/socket, CB/RCD, phần điện máy bơm) phải hỏi người dùng; không giải bằng cách tăng độ tự tin của AI.

## Thứ tự thực hiện sau khảo sát

1. **Chuẩn hóa identity/subtype và dữ liệu, không đổi DB:** alias nghiên cứu UUID→subtypes→neutral prompts. Reference 5–10 ảnh/subtype đa góc/nhà sản xuất, license rõ, khác tác giả/instance giữa splits. Chỉ làm một batch 3–5 target/đợt; không tự bulk download. Ước lượng công việc 0,5–1 ngày review cho batch đầu là kế hoạch, chưa phải số đo. Bắt đầu các nhóm curtain, bulb, coffee/kettle; bổ sung đúng subtype còn thiếu.
2. **So sánh trên development mới:** text66, text trong shortlist người dùng đã chọn, reference max/centroid, rank fusion/consensus; calibration riêng cho unknown và margin. Luôn công bố accepted precision cùng coverage. Không tối ưu FSR bằng abstain-all. Thu hard negatives có quyền, ảnh trong catalog nhưng ngoài shortlist và ảnh mờ/tối. Giữ V3/V4 khóa; không tái dùng chúng làm dev.
3. **Đánh giá độc lập có đủ mẫu:** định trước ≥30 ảnh dương/target/subtype cần hỗ trợ và ≥100 OOD/hard negatives là ngân sách đề xuất, không tự tải ở task này. Tách tác giả/instance/source, SHA/pixel/pHash, kiểm tra nhãn multiobject. Người đánh giá độc lập review label. Với 0 FP cần ít nhất khoảng 73 OOD để cận trên Wilson 95%≤5%; 18 OOD hiện tại chưa đủ. Lock policy trước inference, không dùng evaluation để chỉnh ngưỡng. Full-image benchmark phải có mọi target hiện diện trước khi đo genuine false-suggestion rate.
4. **Chỉ thử classifier khi có failure evidence:** image-level labels cho appliance dễ nhầm; bắt đầu linear probe frozen CLIP hoặc MobileNetV3 small/nano-cls, không cần box. Tách train/dev/test theo instance; CPU tiny probe trước; không train trong đợt hiện tại. Không thể hứa VRAM/training time khi chưa benchmark. Cần ≥2–3 giờ headroom kiểm thử là kế hoạch, không phải kết quả.
5. **Pretrained detector chỉ cho định vị:** World benchmark mới cần nouns/subtypes đầy đủ và dữ liệu cảnh có box đầy đủ; không chỉnh .25 theo evaluation đã xem. World thất bại trên crop hiện tại và vocabulary thiếu gas/oven/window; không dùng làm main. DINO tiny để sau, chưa tải vì 689 MB + runtime so với headroom hạn chế. Chỉ annotate/train box cho target có localization failure rõ, giữ V1/V2 immutable.
6. **Tích hợp nghiên cứu sau khi có gate:** adapter riêng trả `targetId`, evidence, unknown reason và candidates, không trả chẩn đoán/giá; cache immutable catalogVersion, thêm target mới phải re-encode/revalidate. FastAPI thread/process worker giới hạn concurrency 1, timeout và manual fallback. Mọi candidate qua customer confirmation rồi đọc services bằng UUID từ backend. Loại/deactivate target thì bỏ vector tương ứng. Không dùng một confidence chung cho CLIP cosine và detector confidence.

Ngưỡng nghiên cứu đề xuất cho vòng tiếp: target Top-1≥85%, Top-3≥95%, accepted precision≥95%, positive coverage≥70%, OOD FPR≤5% với CI và ≥mẫu tối thiểu, mapping100%, p95 CPU≤300ms cho luồng ảnh cận. Đây là **đề xuất gate mới chưa thông qua**, không hạ/đổi acceptance gate detection V2 (P≥.85/R≥.80/AP50≥.85/AP50-95≥.60). Không tự bật preview/model mới trong Customer App ở task này.

## Tài nguyên và tính an toàn

Query vectors và reference metadata nhỏ, encoder CLIP dùng chung, không cần vector database/cloud trả phí. Giữ ≥6 GiB trống trước/sau mỗi acquisition, giới hạn batch download và kích thước file; không tạo virtualenv sao chép torch hay tải trùng model. Không auto-install dependency vào môi trường app; khóa `YOLO_AUTOINSTALL=false`. Chi phí thời gian lớn nhất hiện tại là semantic review và evaluation đa subtype, không phải nhân số lớp detector.

Serving hiện đã là EXPERIMENTAL_PREVIEW từ trước task, được giữ nguyên; không đổi mặc định detector trong code, không restart service. Không FaceID, DB write, schema/migration, commit/push/merge. Việc đủ chất lượng triển khai cần đợt thực hiện riêng sau khi có dữ liệu/gate phù hợp, không được suy từ báo cáo khảo sát này.
'''
 (OUT/'IMPLEMENTATION-ROADMAP.md').write_text(roadmap)
 checklist='''# Task Checklist — Catalog Expansion Research

- [x] Đọc kết quả V2, tiếp tục từ artifacts hiện có; V2 vẫn RESEARCH_ONLY và chưa đạt gate.
- [x] TASK 01: live catalog READ ONLY, đủ 70 UUID/tên/alias/danh mục/dịch vụ/nhóm/phương pháp/ưu tiên; 66 visual + 4 non-visual.
- [x] TASK 02: nguồn chính thức cho YOLO classification, CLIP retrieval, YOLO-World, Grounding DINO; xem MobileNet và SigLIP có căn cứ; RAM/latency chưa đo để N/A.
- [x] TASK 03: kiểm tra model/cache/head hiện có trước tải weights mới; 66 prompt identities; chạy text ranking, object crop embeddings, reference retrieval, candidate ranking và unknown rejection trên tập nhỏ.
- [x] TASK 04: shortlist 15 target DB thật, 145 dịch vụ, rubric kỹ thuật và hạn chế thống kê nhu cầu rõ ràng.
- [x] TASK 05: reference/calibration/evaluation khác ảnh/tác giả; review nhãn; hash/near-duplicate audit; CLIP chạy trước tải World; so sánh CPU và category-only classifier; shared-universe metrics và coverage công khai.
- [x] TASK 06: quyết định đầy đủ 70 target, phân biệt đo được/giả thuyết/chưa biết; chưa có target mới được phê duyệt và chưa chứng minh cần train mọi target.
- [x] Có Top-1, Top-3, unknown rejection, FSR-primary proxy, coverage, latency, mapping; true exhaustive full-frame FSR ghi rõ chưa đo.
- [x] Có 6 tài liệu Markdown bắt buộc, checkpoint, manifest/policies/results/provenance/checks và scripts tái lập.
- [x] Không model training, không model lớn, không sửa serving/app/FaceID/DB/migration, không commit/push/merge.
- [x] Auto-install phát sinh khi inspect đã rollback đúng 3 package; script khóa AutoUpdate; sự kiện được ghi rõ.

Giới hạn và phần để vòng tiếp (không đánh dấu giả là đã đạt):

- [ ] Thực nghiệm đại diện toàn bộ 66 visual targets và mọi subtype (hiện chỉ 9 target có positive).
- [ ] Reference-only được chứng minh ưu thế; hybrid có coverage hữu ích và đạt unknown gate.
- [ ] Đủ ảnh hợp lệ cho dishwasher và các target shortlist chưa có evaluation.
- [ ] Người đánh giá độc lập adjudicate toàn bộ nhãn; complete multiobject annotation.
- [ ] Genuine false suggestion rate trên ảnh toàn cảnh, device/camera validation và manual-confirmation measurement.
- [ ] GPU training/VRAM benchmarks; classification target head training; detector expansion training.
- [ ] Production/acceptance approval (không nằm trong kết luận PoC).

Evidence audit và kiểm tra bảo toàn chạy bằng `validate_evidence.py`; báo cáo safety-verification.json. Các giới hạn dữ liệu không được giải quyết bằng label tự suy ra, ảnh reference lặp làm test, hay tuning V3/V4.
'''
 (OUT/'TASK-CHECKLIST.md').write_text(checklist)
 checkpoint={'schema':'fixgo.catalog-expansion.checkpoint.v1','scope':'RESEARCH_ONLY',
  'updatedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'status':'RESEARCH_AND_BOUNDED_POC_COMPLETE_WITH_LIMITATIONS',
  'productionApproved':False,'newTargetsApproved':[],'trainedModels':False,'databaseWrites':False,'servingChanged':False,
  'tasks':{'01':'COMPLETE_70_TARGET_READONLY_AUDIT','02':'COMPLETE_PRIMARY_SOURCE_RESEARCH','03':'PROMPT_AUDIT_66_EMPIRICAL_9_TARGETS',
   '04':'COMPLETE_15_TARGET_SHORTLIST','05':'COMPLETE_BOUNDED_POC_PARTIAL_CATALOG_AND_FSR_PROXY','06':'COMPLETE_EVIDENCE_BASED_CONDITIONAL_DECISION'},
  'catalogVersion':catalog['catalogVersion'],'catalogCounts':{'categories':6,'targets':70,'visual':66,'nonVisual':4,'services':693},
  'groups':catalog['groups'],'shortlist':{'targets':15,'services':145},
  'dataset':{'manifestSha256':lock['manifestSha256'],'candidateImages':95,'rejected':24,'retained':len(manifest['records']),
   'splitCounts':lock['splitCounts'],'evaluatedPositiveTargets':ntested,'evaluationPositives':len(pos),'evaluationOod':len(neg),'referenceTargetCount':refcount},
  'metrics':{name:d['evaluation'] for name,d in candidates},'worldWeights':read('world-model-provenance.json'),
  'safety':{'minimumDiskFreeGiB':6,'v1v2Overwrite':False,'v3v4PixelsOrTuning':False,'commitPushMerge':False,
   'dependencyAutoInstallIncident':'clip/ftfy/wcwidth installed by inspection import, then fully removed; script now disables AutoUpdate'},
  'limitations':['Only 9/66 target identities evaluated; subtypes incomplete','Agent visual screening, no independent human adjudication',
   'Oracle GT crops; no end-to-end localization guarantee','Primary-target FSR proxy, no exhaustive full-frame false-suggestion metric',
   'Old perceptual duplicates not exhaustively ruled out; pretrained data overlap unknown','Reference-only not superior; hybrid abstains all',
   'World fixed vocabulary/policy failure is not universal open-vocabulary model verdict'],
  'nextAction':'Curate subtype references and representative dev/eval for first 3–5 targets; no bulk acquisition/training started',
  'documents':['FULL-CATALOG-AUDIT.md','TARGET-COVERAGE-MATRIX.md','ALTERNATIVE-MODEL-COMPARISON.md','EXPANSION-EXPERIMENTS.md','IMPLEMENTATION-ROADMAP.md','TASK-CHECKLIST.md']}
 (OUT/'checkpoint.json').write_text(json.dumps(checkpoint,ensure_ascii=False,indent=2))
 print(json.dumps({'documents':len(checkpoint['documents']),'status':checkpoint['status'],'evaluatedTargets':ntested,'referenceTargets':refcount}))

if __name__=='__main__':main()
