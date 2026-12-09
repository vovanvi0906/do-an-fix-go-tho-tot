"""Bounded read-only-source acquisition. No model/runtime/database changes."""
import csv, json, hashlib, re, shutil, urllib.request
from pathlib import Path
from collections import Counter, defaultdict
from PIL import Image, ImageOps, ImageDraw

ROOT = Path(__file__).resolve().parents[3]
OUT = Path(__file__).resolve().parent
DATA = ROOT / '.detector-data/catalog-expansion'
MAPPING = {
 'Coffeemaker': 'may-pha-ca-phe-am-sieu-toc',
 'Dishwasher': 'may-rua-chen-may-rua-bat',
 'Gas stove': 'bep-gas-bep-gas-am',
 'Oven': 'lo-nuong-noi-chien-khong-dau',
 'Light bulb': 'bong-den-den-led',
 'Light switch': 'cong-tac-dien',
 'Houseplant': 'cay-canh-chau-cay',
 'Curtain': 'sofa-nem-tham-rem',
 'Window': 'cua-kinh-cua-so-ban-cong',
 'Tree': 'cay-bong-mat-cay-lon',
 'Cat': None, 'Dog': None, 'Bird': None, 'Horse': None,
 'Laptop': None, 'Toaster': None, 'Computer keyboard': None,
}

def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def save(p, d):
 p.parent.mkdir(parents=True,exist_ok=True)
 p.write_text(json.dumps(d,ensure_ascii=False,indent=2))

def main():
 if (OUT/'evidence/dataset-lock.json').exists():
  raise RuntimeError('DATASET_ALREADY_LOCKED: preserve this run; start a separately versioned research run for new acquisition')
 DATA.mkdir(parents=True,exist_ok=True)
 # Read metadata only, including protected holdout manifests; never open their pixels.
 forbidden_ids, forbidden_hashes = set(), set()
 scanned=[]
 for base in [ROOT/'.detector-data', ROOT/'docs/ai-object-detection-implementation/recovery']:
  for p in base.rglob('*.json'):
   if DATA in p.parents or p.stat().st_size > 50_000_000: continue
   s=p.read_text(errors='replace')
   forbidden_ids.update(re.findall(r'(?<![0-9a-f])[0-9a-f]{16}(?![0-9a-f])',s))
   forbidden_hashes.update(re.findall(r'(?<![0-9a-f])[0-9a-f]{64}(?![0-9a-f])',s))
   scanned.append(str(p.relative_to(ROOT)))
 oi=ROOT/'.detector-data/openimages'
 labels=dict(csv.reader(open(oi/'oidv7-class-descriptions-boxable.csv')))
 meta={r['ImageID']:r for subset in ['validation','test'] for r in csv.DictReader(open(oi/f'{subset}-images-with-rotation.csv'))}
 pools=defaultdict(list)
 for r in (dict(r,_subset=subset) for subset in ['validation','test'] for r in csv.DictReader(open(oi/f'{subset}-annotations-bbox.csv'))):
  name=labels[r['LabelName']]
  if r['_subset']=='test' and name not in {'Light switch','Dishwasher'}:continue
  if name not in MAPPING or r['ImageID'] in forbidden_ids: continue
  if any(r[k]=='1' for k in ['IsGroupOf','IsDepiction','IsInside']):continue
  xy=[float(r[k]) for k in ['XMin','YMin','XMax','YMax']]
  if (xy[2]-xy[0])*(xy[3]-xy[1]) < .035:continue
  m=meta[r['ImageID']]
  if m['License']!='https://creativecommons.org/licenses/by/2.0/' or not m['AuthorProfileURL']:continue
  pools[name].append((r,xy))
 records=[];used=set(); author_roles={}; errors=[]
 for name,slug in MAPPING.items():
  negative=slug is None
  desired={'calibration':2,'evaluation':3} if negative else {'reference':2,'calibration':2,'evaluation':3}
  if name=='Dishwasher':desired={'reference':1,'calibration':1,'evaluation':1}
  counts=Counter()
  for r,xy in sorted(pools[name],key=lambda x:(x[0]['_subset']!='validation',hashlib.sha256(('fixgo-expansion-v1'+x[0]['ImageID']).encode()).hexdigest())):
   if all(counts[k]>=n for k,n in desired.items()):break
   iid=r['ImageID'];m=meta[iid];author=m['AuthorProfileURL']
   if iid in used:continue
   role=author_roles.get(author) or next((k for k,n in desired.items() if counts[k]<n),None)
   if role not in desired or counts[role]>=desired[role]:continue
   if shutil.disk_usage(ROOT).free < 6.15*2**30:raise RuntimeError('DISK_RESERVE')
   url=f"https://open-images-dataset.s3.amazonaws.com/{r['_subset']}/{iid}.jpg"
   path=DATA/f'{iid}.jpg'
   try:
    if not path.exists():
     with urllib.request.urlopen(url,timeout=12) as resp:data=resp.read(5_000_001)
     if len(data)>5_000_000:raise ValueError('IMAGE_TOO_LARGE')
     path.write_bytes(data)
    digest=sha(path)
    if digest in forbidden_hashes:path.unlink();continue
    with Image.open(path) as im:
     im=im.convert('RGB');w,h=im.size
     box=[round(xy[0]*w),round(xy[1]*h),round(xy[2]*w),round(xy[3]*h)]
     crop=im.crop(box)
     if min(crop.size)<40:continue
     pixels=hashlib.sha256(im.tobytes()).hexdigest()
     if pixels in forbidden_hashes:continue
   except Exception as exc:
    errors.append({'id':iid,'error':type(exc).__name__});continue
   records.append({'id':iid,'role':role,'sourceLabel':name,'targetSlug':slug,'negative':negative,
    'path':str(path.relative_to(ROOT)),'sha256':digest,'pixelSha256':pixels,'boxXYXY':box,
    'sourceURL':url,'sourceSubset':r['_subset'],'landingURL':m['OriginalLandingURL'],'originalURL':m['OriginalURL'],
    'license':m['License'],'author':m['Author'],'authorURL':author,
    'labelSource':'Open Images human bounding box; crop semantics reviewed separately'})
   counts[role]+=1;used.add(iid);author_roles[author]=role
  print(name,dict(counts),flush=True)
 assert len({r['sha256'] for r in records})==len(records)
 manifest={'schema':'fixgo.catalog-expansion.poc.v1','scope':'RESEARCH_ONLY',
  'source':'Open Images validation; test fallback for scarce dishwasher/light-switch only; not FixGo Holdout V3/V4','records':records,
  'selection':'deterministic SHA order; minimum box area 3.5%; author-disjoint roles',
  'exclusionAudit':{'metadataFilesScanned':len(scanned),'forbiddenImageIds':len(forbidden_ids),
   'oldIdOverlap':0,'oldExactHashOverlap':0,'holdoutPixelsRead':False},'downloadErrors':errors}
 save(OUT/'evidence/poc-manifest.json',manifest)
 save(OUT/'evidence/exclusion-metadata-files.json',scanned)
 # Research evidence contact sheets of GT crops; no serving assets touched.
 for offset in range(0,len(records),24):
  subset=records[offset:offset+24];sheet=Image.new('RGB',(1000,((len(subset)+4)//5)*150),'white');draw=ImageDraw.Draw(sheet)
  for j,r in enumerate(subset):
   with Image.open(ROOT/r['path']) as im:thumb=ImageOps.contain(im.convert('RGB').crop(r['boxXYXY']),(192,112))
   x=(j%5)*200;y=(j//5)*150;sheet.paste(thumb,(x,y))
   draw.text((x,y+113),f"{offset+j} {r['sourceLabel']} {r['role'][:3]}",fill='black')
   draw.text((x,y+128),r['id'],fill='black')
  sheet.save(OUT/f'evidence/crops-{offset//24+1}.jpg')

if __name__=='__main__':main()
