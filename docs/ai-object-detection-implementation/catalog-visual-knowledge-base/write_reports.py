"""Generate documentation from frozen evidence; no inference and no changed thresholds."""
from common import *
from collections import Counter
import math

def pct(x):return 'N/A' if x is None else f'{100*x:.2f}%'
def table(headers,rows):
 return '| '+' | '.join(headers)+' |\n| '+' | '.join(['---']*len(headers))+' |\n'+''.join('| '+' | '.join(str(x).replace('|','/') for x in row)+' |\n' for row in rows)
def wilson(k,n):
 if not n:return None
 z=1.96;p=k/n;d=1+z*z/n;c=(p+z*z/(2*n))/d;h=z*math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d
 return [max(0,c-h),min(1,c+h)]
def doc(name,s):(OUT/name).write_text(s)

def main():
 ontology=read(OUT/'visual-ontology.json');ts=ontology['targets'];byid={t['targetId']:t for t in ts}
 manifest=read(OUT/'evidence/library-manifest.json');rs=manifest['records'];counts=read(OUT/'evidence/coverage-counts.json')
 result=read(OUT/'evidence/final-results.json');selection=read(OUT/'evidence/selection-lock.json');index=read(OUT/'evidence/index-current.json')
 pipes=result['pipelines'];cal=read(OUT/'evidence/calibration-results.json');old=read(OLD/'checkpoint.json')
 poses=[r for r in rs if r['role']=='test' and not r['negative']];oods=[r for r in rs if r['role']=='test' and r['negative']]
 refs=[r for r in rs if r['role']=='reference'];tested={r['targetId'] for r in poses};eligible={r['targetId'] for r in refs}
 high=[t for t in ts if t['priority15']]
 coverage_table=table(['Target UUID','Tên target','Ref / Cal / Test','Subtype ref / ontology','Gaps'],[
  (t['targetId'],t['nameVi'],' / '.join(str(counts[t['slug']][role]) for role in ['reference','calibration','test']),
   f"{len({r['subtypeId'] for r in refs if r['targetId']==t['targetId']})} / {len(t['visualSubtypes'])}",
   'Chưa đạt 20 reference' if counts[t['slug']]['reference']<20 else 'Đủ 20–30 ảnh target; chưa phủ mọi subtype') for t in high])
 # Re-render complete ontology after reviewed generic/subtype additions.
 lines=['# Catalog visual ontology — RESEARCH_ONLY','',
  f"70 UUID / 6 category IDs từ DB, 66 visual, 4 manual. {sum(len(t['visualSubtypes']) for t in ts)} visual subtypes là metadata nghiên cứu, không tạo target DB.",'',
  'Subtype và attribute là dấu hiệu thị giác, không khẳng định loại nhiên liệu, công nghệ bóng đèn, chức năng điện hoặc hư hỏng. Source label không thay thế review. Ưu tiên 15 target ở đầu. “Sofa” có thêm upholstered armchair vì DB có dịch vụ Vệ sinh ghế nệm; không bao gồm ghế nhựa/ghế gỗ không bọc nệm.','']
 for t in sorted(ts,key=lambda t:(not t['priority15'],t['slug'])):
  lines.extend([f"## {t['nameVi']}",'',f"UUID `{t['targetId']}`; Category ID `{t['categoryId']}` ({t['categorySlug']}); English: {t['nameEn']}.",'',
   'Synonyms: '+'; '.join(t['synonyms'])+'.','',
   'Visual subtypes: '+('; '.join(s['id']+' = '+s['nameEn'] for s in t['visualSubtypes']) or 'Không — tác vụ phi thị giác')+'.','',
   'Attributes: '+('; '.join(t['visualAttributes']) or 'Không đủ bằng ảnh')+'.',
   'Common confusing objects: '+'; '.join(t['commonConfusingObjects'])+'.','',
   'Positive text prompts: '+'; '.join(t['positiveTextPrompts'])+'.',
   'Contextual prompts: '+'; '.join(t['contextualPrompts'])+'.','',
   f"Strategy: `{t['recognitionStrategy']}`. {t['mappingCaveat']}",'',
   'Subtype-specific positive/context prompts có đủ trong visual-ontology.json. Đây là ontology, không phải tuyên bố accuracy hay coverage thực nghiệm.',''])
 doc('VISUAL-ONTOLOGY.md','\n'.join(lines))
 doc('REFERENCE-LIBRARY.md',f'''# Reference library — RESEARCH_ONLY

Đã thực hiện hai batch có checkpoint: tổng {manifest['candidateCount']} candidate, giữ {len(rs)} ảnh; quarantine {manifest['quarantinedCount']}. Reference {len(refs)}, calibration {sum(r['role']=='calibration' for r in rs)}, independent test {sum(r['role']=='test' for r in rs)}. Test có {len(poses)} positive thuộc {len(tested)} target và {len(oods)} OOD. Không dùng reference làm bằng chứng accuracy.

Nguồn human-label Open Images với author/original URL/landing URL và license từng ảnh; supplemental LVIS chỉ làm reference, kèm COCO per-image license. Tận dụng metadata, archives và ảnh sẵn có; {sum(r['sourceReuse'] for r in refs)} reference tái dùng physical files cũ. Kho ảnh không có ảnh AI sinh. Không tải thêm model hoặc archive dataset. Có retry giới hạn một lần cho batch đầu bị timeout; URL COCO chuyển sang official S3 HTTPS path-style để giải quyết hostname certificate mismatch, không tắt kiểm tra TLS.

Metadata trong [library-manifest.json](evidence/library-manifest.json): source, source URL, original URL, landing URL, license, author, attribution, SHA-256/pixel/crop hashes, target UUID, subtype, role và review status. Ảnh dùng crop có sẵn từ annotation khi cần tập trung đối tượng; không gán box mới, không train detector. Đây là oracle/user-focused crop; không chứng minh tự định vị trên ảnh khách hàng. License không suy từ license annotation. COCO metadata không cung cấp creator display name: giữ Flickr source + license, ghi attribution caveat; các ảnh này reference-only, không tuyên bố author independence giữa các tác giả COCO chưa biết.

Mục tiêu 20–30 reference chỉ đạt cho {sum(20<=counts[t['slug']]['reference']<=30 for t in high)}/15 target. Số ảnh theo target không đồng nghĩa phủ toàn bộ subtype. Không xác nhận được độ đa dạng thương hiệu: trường brand=`not_verified`. Nguồn photo có nhiều góc/bối cảnh nhưng viewpoint/environment chưa được annotate có hệ thống; không tự ghi “nhiều thương hiệu” như số liệu đã kiểm chứng.

{coverage_table}

Thiếu rõ nhất: dây/cáp điện và ống nước chưa có reference được chấp nhận; nhãn pipe có ống luồn điện, ống xả xe hoặc đường ống không rõ môi chất. Source Mechanical fan có nhiều quạt trần, không map sang target quạt đứng/quạt bàn. Nồi cơm chỉ 1 ảnh reference; source Pressure cooker phải review có điện. Coffee library không nhận ấm trà thường, bình nước hoặc French press thủ công như máy điện. Không trộn các subtype sai nghiệp vụ để đủ số lượng.

[quarantine-ledger.json](evidence/quarantine-ledger.json) lưu lỗi tải, sai identity, cần scope hoặc duplicate. Contact sheets là candidates trước screening, không phải toàn bộ ảnh được dùng. Review là agent visual screening, chưa có independent human adjudication. Primary crop labels chưa phải exhaustive annotation cho ảnh toàn cảnh.

Pool tách image IDs, author groups có sẵn, file/pixel/crop SHA và full/crop dHash (Hamming≤4), loại bảo thủ trước inference. [duplicate-audit.json](evidence/duplicate-audit.json) ghi exclusions. Đối chiếu stored dHash với calibration/test đã công bố của run cũ không có cặp gần trùng ([audit](evidence/prior-published-nearduplicate-audit.json)). V3/V4 và candidate metadata bị loại theo ID/hash; không mở pixel hoặc dùng kết quả model của chúng. Chưa thể bảo đảm loại trùng perceptual toàn bộ corpus cũ hoặc pretraining web của CLIP.

Nguồn: [Open Images description/licenses](https://storage.googleapis.com/openimages/web/factsfigures_v7.html), [Open Images downloads](https://storage.googleapis.com/openimages/web/download_v7.html), [LVIS](https://github.com/lvis-dataset/lvis-api), [COCO](https://cocodataset.org/#termsofuse). Attribution cụ thể và license từng file nằm trong manifest; scope luôn RESEARCH_ONLY.
''')
 doc('EMBEDDING-INDEX.md',f'''# Versioned CLIP reference embedding index

Version `{index['version']}`; location `{index['directory']}`. {index['references']} reference vectors, {index['targetCount']} target UUIDs, {index['subtypes']} observed subtype IDs. FP32 matrix {index['matrixBytes']} bytes (~{index['matrixBytes']/1024:.1f} KiB), 512 dimensions. NumPy đủ cho quy mô này; không thêm vector database.

Encoder `openai/clip-vit-base-patch32`, local revision `{index['model']['localRevision']}`; config SHA `{index['model']['configSha256']}`. RGB crop → CLIPProcessor center crop 224 → normalized CLIP image feature. Không fine-tune model. CPU 2 torch threads. Index chỉ chứa approved reference, không chứa calibration/test.

`reference_index.py` lưu immutable `vectors.npy` và `metadata.json` theo version hash của encoder identity, ontology hash, catalog version và reference provenance/target/subtype/cache keys. Row metadata giữ UUID, subtype, ảnh nguồn, license, attribution và crop. `evidence/index-current.json` chỉ là pointer **nghiên cứu**, không được service/app đọc.

Cache key = crop pixel SHA + encoder revision/config/preprocessing. Ảnh không đổi tái dùng vector. Hai lần build đã thực hiện: lần hai cache hits 129/129, misses 0; version và vectors SHA không đổi ([builds](evidence/index-builds.json)). Query inference chỉ encode ảnh mới; không encode lại reference.

So sánh các aggregation:

- Nearest reference: max cosine của các exemplar thuộc target.
- Class prototype: normalize mean reference vectors của target, rồi cosine.
- Top-k aggregation: mean của 3 reference similarities lớn nhất, hoặc toàn bộ nếu có ít hơn 3.
- Subtype prototype: normalize mean từng subtype, max similarity giữa các subtype của target.
- Text/image fusion: hai score families được chuẩn hóa bằng mean/std **fit trên calibration**, reference không có ở target nào thì image z-score=0; alpha chọn từ [0,.25,.5,.75,1] trên calibration, không lấy confidence từ test. Alpha được chọn = {selection['fusionAlpha']}. Đây không phải raw cosine cộng tùy tiện hay confidence xác suất.

Score C/D chỉ có {len(eligible)} target có reference; score A/B/E có 66 target. Không gán lợi ích do giảm vocabulary cho retrieval algorithm. Candidate target thiếu ref có `-inf` trong C/D, vẫn được tính miss nếu có positive. E có image evidence cho subset và text cho toàn bộ 66; phần chưa có reference cần control set riêng trước mở rộng.

Update: thêm approved reference có license và subtype đúng, tạo một manifest/ontology version mới, kiểm tra duplicate và rebuild; vectors cũ lấy cache, ảnh mới mới encode. Không sửa index cũ tại chỗ. Khi target bị deactivate, build lại từ snapshot active và bỏ UUID đó. `verify_index_update.py` đã kiểm tra 128→129 vectors và 12→13 target UUIDs, cùng version restored của index chính. Đây chỉ là structural round-trip dùng reference self-match, **không phải independent accuracy** và không xuất hiện trong metric test.

Ảnh mới đã tập trung vào đối tượng không cần vẽ box: `reference_records.prepare_focused_reference(..., box=None)` dùng toàn bộ kích thước ảnh từ header làm vùng encode. Hàm kiểm tra UUID/subtype/provenance và trả `PENDING_VISUAL_AND_RIGHTS_REVIEW`, không tự phê duyệt ảnh hay đổi index. Validator đã kiểm tra đường nhập full-image này bằng một reference hiện có, không thêm vào benchmark.

Lệnh kiểm tra index hiện hữu:

```bash
ai-service/.venv-detector/bin/python docs/ai-object-detection-implementation/catalog-visual-knowledge-base/verify_index_update.py
```

Build reference cache được phép lặp; frozen comparison không cho chạy test lại trong cùng run. Thêm target/ảnh cần run version khác và test chưa công bố.
''')
 prompt_table=table(['Family (calibration only)','Raw Top-1','Raw Top-3','Macro Top-1'],[(name,pct(d['rawTop1']),pct(d['rawTop3']),pct(d['macroRawTop1'])) for name,d in selection['promptCalibrations'].items()])
 doc('PROMPT-EXPERIMENTS.md',f'''# CLIP prompt engineering — calibration only selection

So sánh đủ: baseline shipping identity prompts; English concept names; Vietnamese names; visual attributes; subtype names; residential context; prompt ensembles. Text features normalize mỗi prompt rồi mean+normalize trong target. Parenthetical uncertainty labels như “technology unverified” chỉ là metadata review, không đưa vào prompt; không thêm từ mô tả lỗi/hư hỏng.

Ensemble candidates được khai báo trước khi test: name+subtype; name+subtype+attributes; name+subtype+attributes+home context. Chọn bằng macro raw Top-1 rồi raw Top-3 trên calibration; không dựa vào test. Ensemble được chọn: `{selection['selectedEnsemble']}`.

{prompt_table}

Tên Việt có kết quả thấp trên calibration; không lấy tên Việt làm prompt chính trong cấu hình này. Mô tả dài hay context gia đình không mặc định tốt hơn: ensemble thêm attributes/context không thắng ensemble ngắn trên macro Top-1. Các family riêng còn lại chỉ được đo ở calibration, không chạy thêm family mới để chọn từ test.

Policy A giữ .20 cosine/.01 margin + negative-prompt dominance gate hiện hữu. B–E dùng calibration tìm threshold và margin. Thêm A_calibrated giữ nguyên baseline embeddings nhưng được cùng cách chọn gate để tách lợi ích calibration khỏi prompt engineering. Ràng buộc nghiên cứu ưu tiên coverage≥.50, auto-selection precision≥.90 và OOD FPR≤.10 nếu có cấu hình khả thi; nếu không thì coverage-first utility `correct-2*wrong`. Đây chỉ là calibration objective, không phải hạ acceptance gate release. Không chọn abstain-all rồi gọi là thành công.

Fusion chọn z-score statistics/alpha bằng calibration. [selection-lock.json](evidence/selection-lock.json) có prompt metrics, policies, scales, alpha grid, encoder/index/ontology/dataset versions và critical runner hashes; `testInferencePerformedAtLock=false`. [test-disclosure.json](evidence/test-disclosure.json) được ghi trước khi encode test. Không tune V3/V4 hoặc test cũ đã công bố.
''')
 metrics_table=table(['Pipeline / vocabulary','Raw Top-1 / Top-3','Gated Top-1 / Top-3 = availability','Auto precision','Coverage','Unknown reject / OOD FPR','FSR-primary','Mean / p95 ms'],[
  (f"{name} / {d['candidateTargetCount']}",f"{pct(d['metrics']['rawTop1'])} / {pct(d['metrics']['rawTop3'])}",
   f"{pct(d['metrics']['top1'])} / {pct(d['metrics']['top3'])}",pct(d['metrics']['autoSelectionPrecision']),pct(d['metrics']['positiveCoverage']),
   f"{pct(d['metrics']['unknownRejection'])} / {pct(d['metrics']['oodFpr'])}",pct(d['metrics']['falseSuggestionPrimaryImageRate']),
   f"{d['metrics']['latencyMeanMs']:.2f} / {d['metrics']['latencyP95Ms']:.2f}") for name,d in pipes.items()])
 target_table=table(['Target','Test n','A raw Top-1','B raw Top-1','D raw Top-1','E raw / gated Top-1'],[
  (byid[t]['nameVi'],pipes['A_baseline']['perTarget'][t]['positiveImages'],
   pct(pipes['A_baseline']['perTarget'][t]['rawTop1']),pct(pipes['B_prompt_ensemble']['perTarget'][t]['rawTop1']),
   pct(pipes['D_subtype_prototype']['perTarget'][t]['rawTop1']),f"{pct(pipes['E_text_image_fusion']['perTarget'][t]['rawTop1'])} / {pct(pipes['E_text_image_fusion']['perTarget'][t]['top1'])}") for t in sorted(tested)])
 uncertainty={}
 for name,d in pipes.items():
  m=d['metrics'];pred=d['predictions'];positive=[p for p in pred if not p['negative']];ood=[p for p in pred if p['negative']]
  uncertainty[name]={'rawTop1Wilson95':wilson(sum(p['rawCandidates'][:1]==[p['expectedTargetId']] for p in positive),len(positive)),
   'gatedTop1Wilson95':wilson(sum(p['autoSelectedTargetId']==p['expectedTargetId'] for p in positive),len(positive)),
   'oodFprWilson95':wilson(sum(bool(p['candidates']) for p in ood),len(ood)),
   'autoPrecisionWilson95':wilson(sum(p['autoSelectedTargetId']==p['expectedTargetId'] for p in positive),m['autoSelectedImages'])}
 save(OUT/'evidence/uncertainty.json',uncertainty)
 doc('CONTROLLED-COMPARISON.md',f'''# Controlled comparison — single frozen new test

Prior evidence verified from immutable artifacts: 70 targets = 10 YOLO + 44 untrained physical + 12 context + 4 manual; shortlist 15/145 services. Old published PoC has 16 positive + 18 OOD, CLIP full66 raw Top-1 62.50%, Top-3 81.25%. That test was **not** used for new selection or new accuracy. New metrics below belong to a different dataset; no before/after improvement claim across those two datasets.

New frozen pools: {len(refs)} reference; 71 calibration (28 positive, 43 OOD); 66 test ({len(poses)} positive across {len(tested)}/15 priority targets; {len(oods)} OOD). Source author/instance groups and exact/perceptual checks are in the library report. Eight tested targets are only {len(tested)}/66 visual catalog targets. Some subtypes, entire targets, hard negatives and Vietnam phone-camera scenes are missing. Data sufficiency limits every conclusion.

Primary evidence A versus B uses the **same full66 vocabulary**, test images and encoder. A_calibrated controls threshold calibration with baseline text. C nearest/prototype/top-k and D use the **same 13-target reference universe** for comparing their aggregation. Their higher raw hit rates relative to full66 A cannot be credited wholly to image references: vocabulary size is a confounder. E restores all 66 candidate UUIDs using text + calibrated image z-scores with neutral zero image evidence outside reference coverage. No accuracy on those 53 non-reference target identities has been measured.

{metrics_table}

Mapping correctness = 100% for every nonempty pipeline candidate list: active target UUID and existing active services in snapshot. This is not recognition accuracy. Auto-selection means top suggestion passing score/margin gate, **customer confirmation is still mandatory** before services/booking. No actual customer confirmation or order/payment flow is measured.

Definitions: raw Top-k ranks before score rejection; gated Top-k counts rejected positives as misses. Correct target availability equals gated Top-3 here. Coverage = positive with nonempty accepted candidates / positives. Auto precision = correct top-1 / all accepted top-1, including false OOD suggestions. Unknown rejection = OOD with no candidates / 43; OOD FPR is its complement. FSR-primary = images with any candidate different from focused primary label / 66. It is a **primary-object proxy**; full-frame exhaustive false-suggestion rate is N/A. Crops may retain other valid objects; FSR-primary must not be presented as true full-scene hallucination rate.

{target_table}

Prompt ensemble increases raw Top-1 on this same test from 14/23 (60.87%) to 18/23 (78.26%) and raw Top-3 from 20/23 to 22/23. These are exploratory small-sample findings; raw improvements do not automatically improve accepted availability. B's conservative gate covers only 11/23 positives. E gets 16/23 correct gated Top-1 with 16/18 accepted top-1 correct, OOD FP 2/43. Both precision and useful coverage matter; no pipeline is approved from one favorable metric.

Nearest-reference has 0 OOD FP / 43 but only 10/23 positive coverage; Wilson 95% upper bound for its OOD FPR is {pct(uncertainty['C_nearest']['oodFprWilson95'][1])}, above 5%. E OOD FPR Wilson interval is [{pct(uncertainty['E_text_image_fusion']['oodFprWilson95'][0])}, {pct(uncertainty['E_text_image_fusion']['oodFprWilson95'][1])}]. [uncertainty.json](evidence/uncertainty.json) includes raw/gated Top-1, precision and OOD intervals. Not enough per-target samples to claim support or mandate training.

F YOLO hybrid: **not run, with reason**. The 15 priority UUIDs have zero overlap with YOLO's 10 trained target UUIDs. Mechanical-fan images of ceiling fans were rejected rather than wrongly mapped into the standing/table-fan target. No justified YOLO branch exists for this positive set; adding a blind YOLO→CLIP fallback would reuse a known risk from V2. V1/V2 weights untouched.

Query latency: shared CPU CLIP image embedding + per-method NumPy ranking; 2 torch threads, no GPU, excludes disk decode/model load/offline reference indexing and HTTP/app network. Same query feature is reused for all methods; near-equal times are expected, not independently measured complete model processes. Warm calibration precedes test. No repeated tests/timing sweeps. Process peak RSS {result['runtime']['peakRssKiB']/1024:.1f} MiB includes model/Transformers/Torch. Reference vector matrix ~258 KiB. No GPU training or paid cloud.

Test models were run once after the calibration lock. Every reported method/policy was locked before test; no test-ranked method was deployed. Prompt text and model weights did not change after disclosure. Final config/results and per-image candidates are in [final-results.json](evidence/final-results.json). Prior artifacts are hash-frozen, not rewritten.
''')
 decisions=[]
 for t in ts:
  tid=t['targetId'];n=sum(r['targetId']==tid for r in poses);nref=sum(r['targetId']==tid for r in refs)
  if t['recognitionStrategy']=='manual_only':decision='MANUAL_ONLY';basis='Non-visual work/scope; do not encode task as object'
  elif t['recognitionKind']=='CONTEXT':decision='SCENE_STRATEGY_PENDING_VALID_DATA';basis='Scene-level reference/prompt pilot + scope confirmation; no context test in this run'
  elif t['recognitionKind']=='YOLO_TRAINED':decision='KEEP_EXISTING_RESEARCH_PREVIEW';basis='Existing detector quality gate unchanged; subtype coverage not assumed'
  elif n:decision='PROMPT_AND_REFERENCE_PILOT_ONLY';basis=f'{n} independent positive test image(s); too small for support/training verdict'
  elif nref:decision='REFERENCE_AVAILABLE_NO_INDEPENDENT_TEST';basis=f'{nref} reviewed reference(s); no target accuracy claim'
  elif t['priority15']:decision='SOURCE_OR_SEMANTIC_MAPPING_GAP';basis='No suitable reviewed image in bounded sources; no forced near-object mapping'
  else:decision='ONTOLOGY_ONLY_NOT_EVALUATED';basis='Expand after representative reference/calibration/test; pretrained feasibility unproven'
  decisions.append({'targetId':tid,'categoryId':t['categoryId'],'slug':t['slug'],'decision':decision,'referenceCount':nref,'testPositiveCount':n,'reason':basis,
   'classificationTrainingRequired':None,'detectionTrainingRequired':None,'officialSupportApproved':False})
 save(OUT/'evidence/catalog-decisions.json',decisions)
 decisiontable=table(['Target UUID','Target','Strategy decision','Ref / Test','Basis'],[(d['targetId'],byid[d['targetId']]['nameVi'],d['decision'],f"{d['referenceCount']} / {d['testPositiveCount']}",d['reason']) for d in decisions])
 doc('EXPANSION-DECISION.md',f'''# Expansion decision — no production activation

Evidence supports continuing **short English + subtype prompt ensembles** and a larger reviewed image bank. On the current eight-target test, image/subtype retrieval and calibrated fusion are promising but not uniformly better across precision, coverage and unknowns. No method has demonstrated reliable support for all 15 priority targets or 66 visual targets. Do not train YOLO V3, auto-expand serving coverage, or call references independent test evidence.

Data/index delivered: 129 references, 13/15 target UUIDs, 27 observed subtype IDs. Three targets meet 20–30 references, seven priority targets have no new positive test. No known image rights → quarantine; no good semantic source → explicit gap. Additional subtype generic entries keep fuel/technology/installation unverified instead of inventing facts.

44 untrained physical targets: use subtype identity prompts and reference candidates with a manual picker. Start with the 8 tested targets; complete each target's missing subtype/reference/calibration/test before considering support. Remaining physical targets are ontology-only or reference-only; no blind transitive accuracy claim. Classification training is a **conditional next experiment** only after prompt/reference failure persists on sufficient valid focused images; detection training only if localization in multi-object scenes is needed and user-focused crops/pretrained proposals fail. Current run proves neither is mandatory for every target.

12 context targets: keep separate scene strategy (house, room, office/shop, garden and technical installations). Use whole-scene reference embeddings, scene-level calibration and scope questions; a visible kitchen does not determine a repair or cleaning service. User selects scope and existing DB target/services. Do not mix room scene prototypes with crop object prototypes and assume comparable thresholds.

4 non-visual targets: whole-house electrics, room electrics, fixed-equipment supply circuit, electrical survey stay manual. Their services remain available from DB; no image diagnosis. For visually ambiguous functional classes (smart vs ordinary switch, RCD vs MCB, plumbing pump vs electrical pump parts), require customer scope/type confirmation even if image identity is plausible.

Next bounded batch: first fill wire/pipe semantic gaps and untested appliance subtypes with original rights records; add minimum per-target test evidence and in-catalog non-reference challengers, plus visually close OOD (ordinary pots, gas/electric hob confusions, empty pots and synthetic plants). New camera/photo instances separated across pools; do not tune the now disclosed 66-image test or old V3/V4. Use a new versioned run and freeze ontology/index/calibration before testing. Avoid thousands of images or automatic box labeling.

Suggested future research gate remains the previous roadmap proposal: raw/gated metric meanings declared; Top-1≥85%, Top-3 availability≥95%, accepted precision≥95%, positive coverage≥70%, OOD FPR≤5% with CI, mapping100%, representative ≥30 positives/target and ≥100 OOD/hard negatives. This proposal is not a changed detection acceptance gate or an approval request. This run is insufficient: precision/coverage/sample size do not satisfy that combined evidence. Preview not integrated.

Full catalog decision matrix (no target silently dropped):

{decisiontable}
''')
 doc('CUSTOMER-APP-PREVIEW.md','''# Customer App preview readiness

**Status: NOT READY FOR APP INTEGRATION — default remains unchanged.** This run adds no route, feature flag, mobile component or service registration. Research artifacts are local and not read by the live app. Setting a guessed flag will not enable this index. The existing Customer App and its YOLO V2 Experimental Preview continue as they were before this task.

Reason: 23 new test positives across 8/15 target groups, subtype gaps, 43 OOD, and insufficient accepted precision/coverage. Raw ranking gains do not grant official support. Default-off preview implementation is conditional on sufficient evidence, as requested; condition not met here.

Use now: inspect ontology, reference provenance, calibration lock and offline comparison; run `validate_run.py` to verify existing artifacts without inference or DB mutation. The previous [Customer App guide](../v2-final-evaluation/CUSTOMER-APP-USER-TEST-GUIDE.md) describes the existing preview only, not this research index.

When a future run passes gates, prepare a separate development adapter/process, concurrency 1 and an explicit default-false flag; never replace active detector/CLIP modules. Request flow: image → candidate target UUIDs + unknown reason → customer confirms/selects a target → backend queries active services/prices from DB. Scores must be labeled cosine/calibrated score, not probability. No fault field, fabricated service/price or automatic order/payment. Unknown/low confidence must leave the full catalog manual picker available. Keep rollback by turning off only the new adapter.

Before app testing, verify catalogVersion, target UUID activity, index fingerprint, per-subtype support and immutable weights; then test camera/library/user crop, multiple objects, low-light/blur and unrelated photos. Confirmation is mandatory even for a gated top suggestion. No live order, payment, DB writes or customer uploads were generated during this research task.
''')
 doc('TASK-CHECKLIST.md','''# Execution checklist — RESEARCH_ONLY

- [x] Verify old counts/metrics from artifacts; freeze hashes, live catalog READ ONLY.
- [x] Task 01: ontology for all 70 real target UUIDs and category IDs; all required fields; prioritize 15.
- [x] Task 02: English, Vietnamese, attributes, subtype, home-context and ensemble comparisons on calibration only.
- [x] Task 03: two controlled acquisition/review batches; source/license/attribution/SHA/UUID/subtype/status metadata; explicit quarantine.
- [x] Task 04: immutable versioned reference index, NumPy aggregation, cache reuse 129/129 and target-update structural check.
- [x] Task 05: new reference/calibration/test pools, exact/perceptual and author-group isolation, prior published test and V3/V4 excluded.
- [x] Task 06: frozen A/B/C/D/E comparison and calibrated fusion; YOLO hybrid explicitly N/A due zero target overlap; metrics and limitations reported.
- [x] Task 07: decision matrix all 70, roadmap for 44 object / 12 context / 4 manual; no automatic serving expansion.
- [x] Task 08: preview readiness documented; no app integration because combined evidence insufficient; serving untouched.
- [x] Checkpoints after acquisition chunks, ontology, review, index, calibration lock and test disclosure.

Limits not claimed complete:

- [ ] 20–30 reference images for all 15 targets (only three reach target-level count; subtype gaps remain).
- [ ] Independent positives for all 15 targets and every subtype (currently eight target groups).
- [ ] Verified many-brand/viewpoint/environment diversity and independent human adjudication.
- [ ] Exhaustive full-frame false suggestion rate and automatic localization on natural phone-camera scenes.
- [ ] Official support/release approval or expanded Customer App preview.

No YOLO V3 training, new model downloads, DB/schema/migration changes, FaceID/PAD/payment/order changes, paid cloud or commit/push/merge. Validation proves artifact consistency and protected-file preservation, not accuracy outside the measured subset.
''')
 doc('README.md',f'''# FixGo Catalog Visual Knowledge Base — RESEARCH_ONLY

Continues [catalog-expansion](../catalog-expansion/IMPLEMENTATION-ROADMAP.md), preserving its frozen results. New artifacts never replace serving models, Customer App code, database catalog, FaceID/PAD or payment/order flows.

Delivered: **70-target ontology**, 15-target pilot library with **129 reviewed references across 13 targets / 27 subtype IDs**, versioned NumPy CLIP index, calibration-only prompt/fusion selection, and one frozen comparison on **23 positive + 43 OOD** new test images. Reference 129, calibration 71, test 66, total 266 retained from 487 bounded candidates. Goal 20–30 reference images achieved for 3/15 targets; no inflated full-catalog coverage claim.

On this same new test, full66 prompt-ensemble raw Top-1 is 78.26% vs baseline 60.87%; Top-3 95.65% vs 86.96%. Fusion gated Top-1 69.57%, accepted precision 88.89%, OOD FPR 2/43. Retrieval comparisons use a smaller 13-target vocabulary; do not credit that vocabulary advantage solely to image references. Evidence is promising for the next research batch, insufficient for app integration or official support.

- [Visual ontology, all 70](VISUAL-ONTOLOGY.md) · [machine-readable ontology](visual-ontology.json)
- [Reference library, rights and coverage gaps](REFERENCE-LIBRARY.md)
- [Versioned embedding index, cache/update checks](EMBEDDING-INDEX.md)
- [Prompt calibration experiments](PROMPT-EXPERIMENTS.md)
- [Controlled comparison, definitions and uncertainty](CONTROLLED-COMPARISON.md)
- [All-target expansion decisions](EXPANSION-DECISION.md)
- [Customer App preview readiness](CUSTOMER-APP-PREVIEW.md)
- [Checklist](TASK-CHECKLIST.md) · [checkpoint](checkpoint.json)

Inspect current evidence without model inference or writes to DB:

```bash
ai-service/.venv-detector/bin/python docs/ai-object-detection-implementation/catalog-visual-knowledge-base/validate_run.py
```

Research image/cache/index files: `.detector-data/catalog-visual-knowledge-base/`. Each file's provenance is linked from the manifest. No paid cloud, new model weights, extra dependency installs or training. Minimum 6 GiB disk reserve is checked during acquisition. Do not rerun acquisition/review/prompt selection over this disclosed test; scripts protect the frozen run. Future work belongs in a new versioned research run.
''')
 cp=read(OUT/'checkpoint.json');cp.update({'status':'RESEARCH_COMPLETE_WITH_DATA_AND_COVERAGE_LIMITATIONS','phase':'REPORTS_COMPLETE',
  'catalogCounts':{'categories':6,'targets':70,'visual':66,'manual':4,'services':693},'ontologySha256':sha(OUT/'visual-ontology.json'),
  'referenceIndex':index,'data':{'candidates':manifest['candidateCount'],'retained':len(rs),'reference':len(refs),'calibration':71,'test':66,
   'testPositive':len(poses),'testOod':len(oods),'testedPriorityTargets':len(tested),'referencePriorityTargets':len(eligible),'priorityTargetsMeeting20References':3},
  'selectionLockSha256':sha(OUT/'evidence/selection-lock.json'),'metrics':{n:d['metrics'] for n,d in pipes.items()},
  'tasks':{'01':'COMPLETE_70_TARGET_ONTOLOGY','02':'COMPLETE_CALIBRATION_ONLY_SELECTION','03':'PARTIAL_129_REFERENCES_13_OF_15_TARGETS',
   '04':'COMPLETE_VERSIONED_NUMPY_INDEX_AND_CACHE_UPDATE_CHECK','05':'COMPLETE_BOUNDED_NEW_TEST_8_OF_15_TARGETS',
   '06':'COMPLETE_FROZEN_COMPARISON_WITH_VOCABULARY_CAVEAT','07':'CONDITIONAL_EXPANSION_NOT_ACTIVATED','08':'READINESS_ONLY_APP_INTEGRATION_NOT_JUSTIFIED'},
  'productionApproved':False,'newTargetsApproved':[],'servingChanged':False,'databaseWrites':False,'modelTrainingPerformed':False,
  'remainingGaps':['20–30 reference coverage missing for 12 targets and many subtypes','Seven priority targets lack positive independent test',
   'Brand/viewpoint/environment diversity not verified','No exhaustive full-frame FSR or localization validation',
   'No in-catalog non-reference challenger set; no accuracy claim for 53 non-reference visual targets'],
  'documents':['README.md','VISUAL-ONTOLOGY.md','REFERENCE-LIBRARY.md','EMBEDDING-INDEX.md','PROMPT-EXPERIMENTS.md','CONTROLLED-COMPARISON.md','EXPANSION-DECISION.md','CUSTOMER-APP-PREVIEW.md','TASK-CHECKLIST.md']})
 save(OUT/'checkpoint.json',cp);checkpoint('DOCUMENTATION_COMPLETE',{'documents':9,'productionApproved':False,'previewActivated':False})
 print('Reports generated')

if __name__=='__main__':main()
