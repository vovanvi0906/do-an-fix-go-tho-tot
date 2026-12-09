"""Apply explicit pre-inference visual decisions, deduplicate, and freeze this run's pools."""
from common import *
import collections,re,itertools,urllib.parse

def infer_subtype(r,t):
 text=(r.get('title','')+' '+r.get('description','')).lower().replace('_',' ')
 slug=t['slug']
 rules={
 'sofa-nem-tham-rem':[('mattress','mattress'),('carpet','carpet'),('rug','carpet'),('curtain','curtain'),('armchair','upholstered armchair'),('sofa','sofa')],
 'may-pha-ca-phe-am-sieu-toc':[('kettle','electric kettle'),('coffee','coffee machine'),('espresso','coffee machine')],
 'bong-den-den-led':[('compact fluorescent','CFL tube bulb'),('cfl','CFL tube bulb'),('led','LED bulb'),('incandescent','incandescent bulb'),('tube','LED tube')],
 'noi-com-dien-noi-ap-suat-dien':[('rice','electric rice cooker'),('pressure','electric pressure cooker')],
 'duong-ong-cap-thoat-nuoc':[('pvc','PVC drain pipe'),('drain','PVC drain pipe'),('water supply','metal water supply pipe')],
 'day-dien-cap-dien':[('multi','multicore cable'),('bundle','exposed cable bundle'),('wire','insulated single-core wire')],
 'quat-dien-quat-dung-quat-ban':[('pedestal','pedestal fan'),('tower','tower fan'),('box fan','box fan'),('table','table fan'),('desk','table fan')],
 'may-hut-bui-robot-hut-bui':[('robot','robot vacuum'),('roomba','robot vacuum'),('stick','stick vacuum'),('upright','upright vacuum'),('canister','canister vacuum')],
 'lo-nuong-noi-chien-khong-dau':[('air fryer','basket air fryer'),('toaster oven','toaster oven'),('oven','domestic oven (fuel unverified)')],
 'cua-kinh-cua-so-ban-cong':[('balcony','balcony glazing'),('door','glass door'),('window','house window')],
 'cay-canh-chau-cay':[('bonsai','potted bonsai'),('flower','potted flowering plant'),('plant','potted foliage plant')],
 'cay-bong-mat-cay-lon':[('palm','palm tree'),('pine','conifer tree'),('conifer','conifer tree'),('tree','broadleaf shade tree')],
 'cong-tac-dien':[('rocker','rocker light switch'),('toggle','toggle light switch')],
 }
 for needle,label in rules.get(slug,[]):
  if needle in text and any(s['nameEn']==label for s in t['visualSubtypes']):return next(s for s in t['visualSubtypes'] if s['nameEn']==label)
 # Unknown subtype is explicit, never invented electrical function or manufacturer.
 generic=next((s for s in t['visualSubtypes'] if s.get('genericUnspecified')),None)
 if generic:return generic
 s={'id':slug+'::generic','nameEn':t['conceptEn'],'positivePrompts':t['positiveTextPrompts'],
  'contextualPrompts':t['contextualPrompts'],'visualAttributes':t['visualAttributes'],
  'mapping':'same existing UUID; detailed subtype not verified','genericUnspecified':True}
 t['visualSubtypes'].append(s);return s

def main():
 if (OUT/'evidence/test-disclosure.json').exists():raise RuntimeError('TEST_DISCLOSED_NO_DATA_MUTATION')
 candidates=read(OUT/'evidence/downloaded-candidates.json')
 if (OUT/'evidence/ood-supplement.json').exists():candidates+=read(OUT/'evidence/ood-supplement.json')
 decisions=read(OUT/'evidence/visual-review.json')
 reviewed=set(decisions['reviewedIndices']);reject={int(k):v for k,v in decisions['rejections'].items()}
 overrides=decisions.get('subtypeOverrides',{})
 ont=read(OUT/'visual-ontology.json');byid={t['targetId']:t for t in ont['targets']}
 approved=[];quarantine=[]
 # Preserve and reuse the entire previous approved reference pool, never previous cal/test.
 for r in read(PRIOR/'evidence/library-manifest.json')['records']:
  if r['role']!='reference':continue
  approved.append(dict(r,id='carried-'+r['id'],reusePriorReferenceId=r['id'],batchId='carried-reference',batchKind='reference',
   reviewStatus='APPROVED_CARRIED_REFERENCE',reviewOrigin='prior reviewed reference pool; previous crop/embedding retained'))
 for r in candidates:
  i=r['reviewIndex']
  if r['downloadStatus']!='READY':quarantine.append(dict(r,reviewStatus='DOWNLOAD_OR_PROTECTED_DUPLICATE_FAILURE'));continue
  assert i in reviewed and decisions.get('reviewedHashes',{}).get(str(i))==r['sha256'],('IMAGE_OR_RECOVERED_VERSION_NOT_VISUALLY_REVIEWED',i)
  if i in reject:quarantine.append(dict(r,reviewStatus='REJECTED',reviewReason=reject[i]));continue
  if re.search(r'(?:^|[-\s])nd(?:$|[-\s])',r['licenseName'].lower()):quarantine.append(dict(r,reviewStatus='REJECTED_RIGHTS_ND'));continue
  if r['negative']:r=dict(r,subtypeId=None,subtypeName='OUT_OF_CATALOG',semanticPrimaryLabel='OOD')
  else:
   t=byid[r['targetId']]
   if str(i) in overrides:
    s=next(s for s in t['visualSubtypes'] if s['nameEn']==overrides[str(i)])
   else:s=infer_subtype(r,t)
   r=dict(r,subtypeId=s['id'],subtypeName=s['nameEn'],semanticPrimaryLabel=t['nameVi'])
  # A semantic filename ending in a sequence number is a conservative same-device/series lineage hint.
  stem=re.sub(r'\.[^.]+$','',r.get('title','').lower().replace('_',' '))
  family=re.sub(r'[\s-]*\d{1,6}\s*$','',stem).strip()
  series=family if family!=stem and len(re.findall(r'[a-z]{3,}',family))>=3 and not re.match(r'^file:(?:img|dsc|dscn)',family) else None
  approved.append(dict(r,filenameSeries=series,reviewStatus='APPROVED',reviewer='research agent visual screening before model inference',
   reviewOrigin='Commons photograph + source metadata checked against catalog primary identity; not independent human adjudication',
   cropPixelSha256=r['pixelSha256'],cropDhash=r['dhash'],deviceInstanceVerified=False,brandVerified=False,
   scopeConfirmationRequired=True))
 # Existing references win, then new references, calibration, test; never relabel a duplicate into test.
 kept=[];duplicates=[]
 for r in sorted(approved,key=lambda r:(0 if r.get('reusePriorReferenceId') else {'reference':1,'calibration':2,'test':3}[r['role']],r.get('reviewIndex',-1))):
  match=next((p for p in kept if (r.get('filenameSeries') and p.get('filenameSeries')==r['filenameSeries']) or p['sha256']==r['sha256'] or p['cropPixelSha256']==r['cropPixelSha256'] or
   p['pixelSha256']==r['pixelSha256'] or (p['dhash']^r['dhash']).bit_count()<=4 or (p['cropDhash']^r['cropDhash']).bit_count()<=4),None)
  if match:
   duplicates.append({'excluded':r['id'],'kept':match['id'],'excludedRole':r['role'],'keptRole':match['role']})
   quarantine.append(dict(r,reviewStatus='DUPLICATE_EXCLUDED',reviewReason='exact/full-or-crop dHash<=4 with '+match['id']))
  else:kept.append(r)
 for a,b in itertools.combinations(['reference','calibration','test'],2):
  assert not ({r['authorURL'] for r in kept if r['role']==a}&{r['authorURL'] for r in kept if r['role']==b})
 # Generic subtype metadata was added before calibration; no new target UUIDs.
 save(OUT/'visual-ontology.json',ont)
 manifest={'schema':'fixgo.full-catalog.data.v1','scope':'RESEARCH_ONLY','records':kept,
  'newCandidates':len(candidates),'reusedReferences':sum(bool(r.get('reusePriorReferenceId')) for r in kept),
  'quarantined':len(quarantine),'labelScope':'primary focused object/scene, not exhaustive full-frame annotation',
  'lineagePolicy':'Commons artist group kept in one pool; old references retained; known prior test identifiers/hashes excluded; device instance not always verifiable'}
 save(OUT/'evidence/library-manifest.json',manifest);save(OUT/'evidence/quarantine.json',quarantine)
 save(OUT/'evidence/duplicates.json',duplicates)
 counts={t['targetId']:{role:sum(r['targetId']==t['targetId'] and r['role']==role for r in kept) for role in ['reference','calibration','test']} for t in ont['targets']}
 save(OUT/'evidence/coverage-counts.json',counts)
 lock={'manifestSha256':sha(OUT/'evidence/library-manifest.json'),'ontologySha256':sha(OUT/'visual-ontology.json'),
  'lockedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'newTestInferencePerformed':False,
  'roleCounts':dict(collections.Counter(r['role'] for r in kept)),'countsByTarget':counts,
  'protectedV3V4PixelsRead':False,'priorPublishedTestUsedForTuning':False}
 save(OUT/'evidence/data-lock.json',lock)
 for batch in read(OUT/'evidence/candidate-inventory.json')['batches']:
  b=[r for r in kept if r['batchId']==batch['id']]
  checkpoint('DATA_REVIEW_BATCH_COMPLETE',{'batch':batch['id'],'approved':len(b),'roles':dict(collections.Counter(r['role'] for r in b)),
   'targetCounts':{t:counts[t] for t in batch['targetIds']},'blockers':[t for t in batch['targetIds'] if not counts[t]['reference'] or not counts[t]['test']]})
 print(json.dumps({'retained':len(kept),'quarantined':len(quarantine),'roles':lock['roleCounts'],
  'targetsWithReference':sum(v['reference']>0 for v in counts.values()),'targetsWithNewTest':sum(v['test']>0 for v in counts.values())},indent=2))

if __name__=='__main__':main()
