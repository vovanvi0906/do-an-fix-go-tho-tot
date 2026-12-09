"""Explicit visual-screening decisions; not automatic acceptance from source labels."""
import itertools,collections
from PIL import Image
from common import *

# Reviewed contact sheets 01–13. Later recovered/new candidates need separate review.
REJECT={
 'identity_insufficient_or_blurred':[3,10,100,102,103,109,126,129,134,142,144,150,151,155,173,175,178,181,183,189,192,196,197,198,207,211,212,215,217,220,223,224,227,230,236,237,238,246,255,266,340,345,357],
 'electric_stove_not_gas':[99,105,107,110,115,121,122],
 'barbecue_or_griddle_not_kitchen_gas_hob':[108,114],
 'fixture_or_lantern_not_bulb':[138,139,141],
 'not_large_tree_or_crown_context':[147,148,152,154,156,157,158,159,162,166,167,169,171,172],
 'garden_crop_or_artifact_not_potted_ornamental':[182,186,188],
 'socket_not_switch':[205],
 'non_household_glazing':[214,222,225,232],
 'wood_stove_or_fireplace_not_catalog_oven':[241,243,244,245,248,249,261,263,264,265,267,268],
 'microwave_not_oven':[252,262],
 'mixer_not_coffee_machine':[269],
 'non_electric_kettle_or_pitcher':[270,271,272,273,274,275,277,279,281,282,284,285,286,287,288,289,290,291,292,293,294,295,298],
 'ceiling_or_component_fan_wrong_target':[301,302,303,304,305,306,307,308,309,310,311,313,314,315,316,317,319,320,321,323,324,325,326,327,328,331,332],
 'non_upholstered_cot_not_sofa_mattress':[343],
 'bars_or_drawing_not_curtain':[351,356],
}

def subtype_label(r):
 i=r['reviewIndex'];s=r['targetSlug'];label=r['sourceLabel']
 if s=='bong-den-den-led':
  if i in [4,131,137]:return 'CFL tube bulb'
  if i==133:return 'LED bulb'
  if i in [123,124,125,128,130,132,135,136,140]:return 'incandescent bulb'
  return 'household bulb (technology unverified)'
 if s=='cay-canh-chau-cay':
  if i in [177,187,190,194,201,203]:return 'potted bonsai'
  if i in [6,7,174,180,185,193,195]:return 'potted flowering plant'
  return 'potted foliage plant'
 if s=='sofa-nem-tham-rem':
  if label=='Curtain':return 'curtain'
  if label=='mattress':return 'mattress'
  if label=='runner_(carpet)':return 'carpet'
  if i in [350,352,353,358]:return 'upholstered armchair'
  if i==338:return 'mattress'
  return 'sofa'
 if s=='bep-gas-bep-gas-am':
  return 'built-in gas hob' if i in [97,106,112] else 'portable gas burner' if i==113 else 'gas hob (form factor unverified)'
 if s=='lo-nuong-noi-chien-khong-dau':return 'toaster oven' if i in [242,253,259] else 'domestic oven (fuel unverified)'
 if s=='may-pha-ca-phe-am-sieu-toc':return 'electric kettle' if i==276 else 'coffee machine'
 if s=='cua-kinh-cua-so-ban-cong':return 'glass door' if i==208 else 'house window'
 if s=='cay-bong-mat-cay-lon':return 'broadleaf shade tree'
 if s=='cong-tac-dien':return 'rocker light switch' if i==204 else 'toggle light switch'
 if s=='quat-dien-quat-dung-quat-ban':return 'box fan' if i==329 else 'table fan'
 if s=='noi-com-dien-noi-ap-suat-dien':return 'electric rice cooker'
 if s=='may-rua-chen-may-rua-bat':return 'freestanding dishwasher'
 if s=='may-hut-bui-robot-hut-bui':return 'canister vacuum'
 if s=='duong-ong-cap-thoat-nuoc':return 'exposed plumbing fittings'
 return None

def dhash(im):
 a=list(im.resize((9,8)).convert('L').get_flattened_data())
 return sum(int(a[y*9+x]>a[y*9+x+1])<<i for i,(y,x) in enumerate(itertools.product(range(8),range(8))))

def main():
 if (OUT/'evidence/dataset-lock.json').exists():raise RuntimeError('DATASET_ALREADY_LOCKED')
 candidates=read(OUT/'evidence/candidates-downloaded.json')
 extra=read(OUT/'evidence/supplement-review.json')
 rejected={i:reason for reason,indices in REJECT.items() for i in indices}
 rejected.update({int(i):reason for i,reason in extra['rejections'].items()})
 reviewed=set(range(385))|set(extra['reviewedIndices'])
 # Initial failed entries recovered later are only eligible if explicitly reviewed in supplement ledger.
 initial=read(OUT/'evidence/candidates-downloaded-batch1.json')
 initial_failed={r['reviewIndex'] for r in initial if r['downloadStatus']!='READY'}
 reviewed-=initial_failed-set(extra['reviewedIndices'])
 ontology=read(OUT/'visual-ontology.json');by_slug={t['slug']:t for t in ontology['targets']}
 additions={'bong-den-den-led':['household bulb (technology unverified)'],
  'bep-gas-bep-gas-am':['gas hob (form factor unverified)'],
  'lo-nuong-noi-chien-khong-dau':['domestic oven (fuel unverified)'],
  'sofa-nem-tham-rem':['upholstered armchair'],'quat-dien-quat-dung-quat-ban':['box fan'],
  'may-rua-chen-may-rua-bat':['dishwasher (installation unverified)'],
  'may-hut-bui-robot-hut-bui':['vacuum floor nozzle']}
 for slug,labels in additions.items():
  t=by_slug[slug]
  for label in labels:
   if not any(s['nameEn']==label for s in t['visualSubtypes']):
    t['visualSubtypes'].append({'id':f"{slug}::{len(t['visualSubtypes'])+1:02d}",'nameEn':label,
     'positivePrompts':[f'a photo of a {label}'],'visualAttributes':t['visualAttributes'],
     'contextualPrompts':[f'a {label} in a residential home'],'mapping':'same target UUID; unspecified physical subtype does not infer electrical technology/fuel'})
 save(OUT/'visual-ontology.json',ontology)
 approved=[];quarantine=[]
 for r in candidates:
  i=r['reviewIndex']
  if r['downloadStatus']!='READY':quarantine.append(dict(r,reviewStatus='DOWNLOAD_FAILED'));continue
  assert i in reviewed,('UNREVIEWED_IMAGE',i)
  if i in rejected:quarantine.append(dict(r,reviewStatus='REJECTED',reviewReason=rejected[i]));continue
  label=extra.get('subtypeOverrides',{}).get(str(i)) or subtype_label(r)
  if r['targetSlug']:
   t=by_slug[r['targetSlug']];matches=[s for s in t['visualSubtypes'] if s['nameEn']==label]
   assert matches,(i,label,r['targetSlug'])
   r=dict(r,subtypeId=matches[0]['id'],subtypeName=label)
  else:r=dict(r,subtypeId=None,subtypeName='OUT_OF_CATALOG')
  r.update(reviewStatus='APPROVED',reviewer='research agent visual screening before model inference',
   reviewReason='Visible focused identity matches target/subtype; recognition only, no fault inference',
   attribution=f"{r['author']} — {r['landingURL']} — {r['license']}",
   brand='not_verified',viewpoint='not_systematically_annotated',environment='source photograph; not verified customer capture')
  with Image.open(ROOT/r['path']) as im:
   im=im.convert('RGB');r['dhash']=dhash(im);r['cropDhash']=dhash(im.crop(r['boxXYXY']))
  approved.append(r)
 # Deduplicate conservatively before inference. Drop a later reference rather than changing any test labels.
 kept=[];dups=[]
 for r in sorted(approved,key=lambda r:({'test':0,'calibration':1,'reference':2}[r['role']],r['reviewIndex'])):
  match=next((p for p in kept if p['sha256']==r['sha256'] or p['pixelSha256']==r['pixelSha256'] or
   p['cropPixelSha256']==r['cropPixelSha256'] or (p['cropDhash']^r['cropDhash']).bit_count()<=4 or (p['dhash']^r['dhash']).bit_count()<=4),None)
  if match:
   dups.append({'dropped':r['id'],'kept':match['id'],'crossPool':r['role']!=match['role']})
   quarantine.append(dict(r,reviewStatus='DUPLICATE_EXCLUDED',reviewReason='Exact/perceptual duplicate of '+match['id']))
  else:kept.append(r)
 # Explicit old reference/cal/test separation; source authors remain isolated across new roles.
 for a,b in itertools.combinations(['reference','calibration','test'],2):
  assert not ({r['authorURL'] for r in kept if r['role']==a}&{r['authorURL'] for r in kept if r['role']==b})
 payload={'schema':'fixgo.subtype-reference-library.v1','scope':'RESEARCH_ONLY','catalogVersion':ontology['catalogVersion'],
  'records':sorted(kept,key=lambda r:r['reviewIndex']),'candidateCount':len(candidates),'quarantinedCount':len(quarantine),
  'review':'Agent screening; not independent human adjudication','labelScope':'focused crop primary target, not exhaustive full-frame annotations'}
 save(OUT/'evidence/library-manifest.json',payload);save(OUT/'evidence/quarantine-ledger.json',quarantine)
 save(OUT/'evidence/duplicate-audit.json',{'method':'source/pixel/crop SHA and 64-bit full/crop dHash Hamming<=4; conservative exclusion','excluded':dups,'crossRolePairsRemaining':0})
 by_target={t['slug']:{role:sum(r['targetSlug']==t['slug'] and r['role']==role for r in kept) for role in ['reference','calibration','test']} for t in ontology['targets'] if t['priority15']}
 save(OUT/'evidence/coverage-counts.json',by_target)
 save(OUT/'evidence/dataset-lock.json',{'manifestSha256':sha(OUT/'evidence/library-manifest.json'),
  'lockedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'modelInferencePerformed':False,
  'ontologySha256':sha(OUT/'visual-ontology.json'),'countsByTarget':by_target,
  'poolCounts':dict(collections.Counter(r['role'] for r in kept)),'protectedHoldoutPixelsRead':False,
  'priorPublishedTestUsedForTuning':False,'oldPerceptualOverlap':'Protected exact identifiers/hashes excluded; old full-corpus perceptual comparison not exhaustive'})
 checkpoint('LIBRARY_REVIEWED_AND_LOCKED',{'approved':len(kept),'quarantined':len(quarantine),'duplicatesExcluded':len(dups),'byTarget':by_target})
 print(json.dumps(by_target,indent=2));print('Retained',len(kept),'rejected',len(quarantine))

if __name__=='__main__':main()
