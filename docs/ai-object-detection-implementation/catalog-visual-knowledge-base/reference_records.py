"""Prepare a focused photograph without requiring hand-drawn boxes; does not approve it."""
from common import *
from PIL import Image

def prepare_focused_reference(path,target_id,subtype_id,provenance,box=None):
 ontology=read(OUT/'visual-ontology.json')
 target=next((t for t in ontology['targets'] if t['targetId']==target_id),None)
 if not target or target['recognitionStrategy']=='manual_only':raise ValueError('NON_VISUAL_OR_UNKNOWN_TARGET')
 if subtype_id not in {s['id'] for s in target['visualSubtypes']}:raise ValueError('SUBTYPE_TARGET_MISMATCH')
 for key in ['source','sourceURL','landingURL','license','author','attribution']:
  if not provenance.get(key):raise ValueError('MISSING_PROVENANCE_'+key)
 license_url=provenance['license'].replace('http:','https:')
 if not any(p in license_url for p in ['creativecommons.org/licenses/by/','creativecommons.org/licenses/by-sa/',
  'creativecommons.org/licenses/by-nc/','creativecommons.org/licenses/by-nc-sa/','creativecommons.org/publicdomain/zero/']):
  raise ValueError('LICENSE_NOT_REVIEWED_FOR_THIS_RESEARCH')
 p=Path(path).resolve()
 with Image.open(p) as im:
  im=im.convert('RGB');w,h=im.size;bounds=box if box is not None else [0,0,w,h]
  crop=im.crop(bounds)
  if min(crop.size)<50:raise ValueError('IMAGE_TOO_SMALL')
  record={**provenance,'id':'focused-'+sha(p)[:20],'path':str(p.relative_to(ROOT)),
   'targetId':target_id,'targetSlug':target['slug'],'subtypeId':subtype_id,'role':'reference','negative':False,
   'sha256':sha(p),'pixelSha256':hashlib.sha256(im.tobytes()).hexdigest(),
   'cropPixelSha256':hashlib.sha256(crop.tobytes()).hexdigest(),'boxXYXY':bounds,
   'cropOrigin':'full_image_without_manual_box' if box is None else 'user_supplied_crop',
   'reviewStatus':'PENDING_VISUAL_AND_RIGHTS_REVIEW'}
 return record
