"""Bounded batches from licensed existing metadata. Never fetch models or protected pixels."""
import csv,re,collections,concurrent.futures,urllib.request,time,zipfile
from common import *
from PIL import Image,ImageOps,ImageDraw

SOURCE_MAP={
 'Light bulb':('bong-den-den-led',None),'Light switch':('cong-tac-dien',None),
 'Houseplant':('cay-canh-chau-cay',None),'Couch':('sofa-nem-tham-rem','sofa'),
 'Curtain':('sofa-nem-tham-rem','curtain'),'Sofa bed':('sofa-nem-tham-rem','sofa'),
 'Gas stove':('bep-gas-bep-gas-am',None),'Tree':('cay-bong-mat-cay-lon',None),
 'Window':('cua-kinh-cua-so-ban-cong',None),'Oven':('lo-nuong-noi-chien-khong-dau',None),
 'Coffeemaker':('may-pha-ca-phe-am-sieu-toc','coffee machine'),
 'Kettle':('may-pha-ca-phe-am-sieu-toc','electric kettle'),
 'Dishwasher':('may-rua-chen-may-rua-bat',None),
 'Mechanical fan':('quat-dien-quat-dung-quat-ban',None),
 'Pressure cooker':('noi-com-dien-noi-ap-suat-dien','electric pressure cooker'),
 **{name:(None,None) for name in ['Laptop','Computer keyboard','Toaster','Printer','Television','Bottle','Cat','Dog']}}
LVIS_MAP={'vacuum_cleaner':'may-hut-bui-robot-hut-bui','pipe':'duong-ong-cap-thoat-nuoc',
 'fan':'quat-dien-quat-dung-quat-ban','lightbulb':'bong-den-den-led',
 'dishwasher':'may-rua-chen-may-rua-bat','mattress':'sofa-nem-tham-rem','runner_(carpet)':'sofa-nem-tham-rem'}

def forbidden():
 ids=set();hashes=set();authors=set();files=[]
 # V3/V4 and their candidates are conservatively metadata-excluded; never open their pixels.
 for p in (ROOT/'.detector-data').rglob('*.json'):
  s=str(p)
  if any(k in s for k in ['fresh','holdout','disclosure-ledger']):
   text=p.read_text(errors='replace');files.append(str(p.relative_to(ROOT)))
   ids.update(re.findall(r'(?<![a-f0-9])[a-f0-9]{16}(?![a-f0-9])',text))
   ids.update('coco-'+str(int(n)) for n in re.findall(r'(?:coco-|(?:train|val)2017/0*)(\d+)',text))
   hashes.update(re.findall(r'(?<![a-f0-9])[a-f0-9]{64}(?![a-f0-9])',text))
 # Old published test is never repurposed for prompt selection, references, or the new test.
 old=read(OLD/'evidence/poc-manifest.json')
 for r in old['records']:
  if r['role']!='reference':ids.add(r['id']);hashes.add(r['sha256']);authors.add(r['authorURL'])
 for p in (ROOT/'docs/ai-object-detection-implementation/recovery').glob('*dataset-manifest*.json'):
  d=read(p)
  for r in d.get('records',[]):
   if r.get('split') in ['test','ood']:
    ids.add(r.get('imageId',r['id']));ids.add(r['id']);hashes.add(r.get('sha256'))
 for r in read(OLD/'evidence/screening-rejections.json'):ids.add(r['id']);hashes.add(r['sha256'])
 return ids,hashes,authors,files

def inventory():
 if (OUT/'evidence/dataset-lock.json').exists():raise RuntimeError('DATASET_LOCKED')
 DATA.mkdir(parents=True,exist_ok=True)
 ids,hashes,excluded_authors,files=forbidden();ontology=read(OUT/'visual-ontology.json')['targets']
 targetmap={t['slug']:t for t in ontology};candidates=[];author_roles={};counts=collections.Counter();seen=set()
 for old in read(OLD/'evidence/poc-manifest.json')['records']:
  if old['role']!='reference' or old['id'] in ids:continue
  r=dict(old,id='reuse-'+old['id'],originId=old['id'],source='Open Images reused reviewed reference',
   sourceReuse=True,sourceLabel=old['sourceLabel'],targetId=targetmap[old['targetSlug']]['targetId'],
   sourcePool='existing_reference',reviewStatus='PENDING_NEW_SUBTYPE_REVIEW')
  candidates.append(r);seen.add(old['id']);counts[(r['targetSlug'],'reference')]+=1;author_roles[r['authorURL']]='reference'
 # Metadata known on disk; do not redownload archives or install readers.
 oi=ROOT/'.detector-data/openimages';labels=dict(csv.reader(open(oi/'oidv7-class-descriptions-boxable.csv')))
 metas={r['ImageID']:r for subset in ['validation','test'] for r in csv.DictReader(open(oi/f'{subset}-images-with-rotation.csv'))}
 pools=collections.defaultdict(list)
 for subset in ['validation','test']:
  for b in csv.DictReader(open(oi/f'{subset}-annotations-bbox.csv')):
   name=labels[b['LabelName']]
   if name not in SOURCE_MAP:continue
   iid=b['ImageID'];m=metas[iid]
   if iid in ids or iid in seen or m['AuthorProfileURL'] in excluded_authors:continue
   if any(b[k]=='1' for k in ['IsGroupOf','IsDepiction','IsInside']):continue
   xy=[float(b[k]) for k in ['XMin','YMin','XMax','YMax']];area=(xy[2]-xy[0])*(xy[3]-xy[1])
   # Higher area than old PoC reduces unrecognizable leaf/detail crops; still requires visual review.
   if area<.12 or not m['AuthorProfileURL'] or m['License']!='https://creativecommons.org/licenses/by/2.0/':continue
   slug,hint=SOURCE_MAP[name]
   pools[slug or '__OOD_'+name].append({'id':'oi-'+iid,'originId':iid,'targetSlug':slug,'sourceLabel':name,
    'subtypeHint':hint,'normalizedBox':xy,'source':'Open Images human boxes',
    'sourceURL':f'https://open-images-dataset.s3.amazonaws.com/{subset}/{iid}.jpg',
    'landingURL':m['OriginalLandingURL'],'originalURL':m['OriginalURL'],'license':m['License'],
    'author':m['Author'],'authorURL':m['AuthorProfileURL'],'sourcePool':subset,'sourceReuse':False,
    'path':str((DATA/'images'/f'{iid}.jpg').relative_to(ROOT))})
 # Prioritize sources/subtypes rather than letting plentiful trees consume the budget.
 for group,pool in sorted(pools.items()):
  pool=sorted(pool,key=lambda r:hashlib.sha256(('fixgo-vkb-v1'+r['originId']).encode()).hexdigest())
  author_count=collections.Counter();source_count=collections.Counter()
  for r in pool:
   slug=r['targetSlug'];author=r['authorURL'];iid=r['originId']
   if iid in seen:continue
   role=author_roles.get(author)
   if role is None:
    bucket=int(hashlib.sha256(author.encode()).hexdigest(),16)%5
    role='reference' if bucket<3 else 'calibration' if bucket==3 else 'test'
   if slug is None and role=='reference':continue
   quota=20 if role=='reference' else 6
   key=(slug if slug else group,role)
   if counts[key]>=quota or author_count[(author,role)]>=2:continue
   # Furnishing reference quota reserves room for sofa as well as curtains.
   if slug=='sofa-nem-tham-rem' and role=='reference' and source_count[r['sourceLabel']]>=10:continue
   r.update(role=role,negative=slug is None,targetId=targetmap[slug]['targetId'] if slug else None,reviewStatus='PENDING_VISUAL_REVIEW')
   candidates.append(r);seen.add(iid);author_roles[author]=role;author_count[(author,role)]+=1
   source_count[r['sourceLabel']]+=1;counts[key]+=1
 # LVIS/COCO images: reuse physical files already present before considering bounded downloads.
 local={}
 for p in (ROOT/'.detector-data/multiclass-v1/images').glob('coco-*.jpg'):
  match=re.search(r'coco-(\d+)',p.name)
  if match:local[int(match[1])]=p
 with zipfile.ZipFile(ROOT/'.detector-data/lvis/lvis_v1_val.json.zip') as z:
  d=json.load(z.open(z.namelist()[0]))
 catnames={c['id']:c['name'] for c in d['categories']};images={i['id']:i for i in d['images']}
 rights=read(ROOT/'.detector-data/lvis/image-license-index.json')
 lvis=[]
 for b in d['annotations']:
  name=catnames[b['category_id']]
  if name not in LVIS_MAP:continue
  iid=b['image_id'];rid='coco-'+str(iid);slug=LVIS_MAP[name];im=images[iid]
  if rid in ids or rid in seen:continue
  x,y,w,h=b['bbox'];iw,ih=im['width'],im['height']
  if w*h/(iw*ih)<.12:continue
  right=rights['images'].get(str(iid))
  if not right or right['license'] not in [1,2,4,5]:continue
  lvis.append((iid not in local,hashlib.sha256(rid.encode()).hexdigest(),b,name,slug,im,right))
 for _,__,b,name,slug,im,right in sorted(lvis,key=lambda r:r[:2]):
  iid=im['id'];rid='coco-'+str(iid)
  if rid in seen or counts[(slug,'reference')]>=20:continue
  # Supplemental LVIS is reference-only: no false claim of author-independent held-out COCO data.
  x,y,w,h=b['bbox'];iw,ih=im['width'],im['height']
  path=local.get(iid,DATA/'images'/f'{rid}.jpg')
  candidates.append({'id':'lvis-'+str(iid),'originId':rid,'targetSlug':slug,'targetId':targetmap[slug]['targetId'],
   'sourceLabel':name,'source':'LVIS annotation with COCO per-image license',
   'sourceURL':right['coco_url'].replace('http:','https:'),'originalURL':right['flickr_url'],
   'landingURL':right['flickr_url'],'license':rights['licenses'][str(right['license'])]['url'],
   'author':'Flickr photographer; creator not supplied in COCO metadata; credit original image URL',
   'authorURL':right['flickr_url'],'attributionCaveat':'Author display name unavailable in COCO metadata; preserve original Flickr source and license',
   'role':'reference','negative':False,'normalizedBox':[x/iw,y/ih,(x+w)/iw,(y+h)/ih],
   'path':str(path.relative_to(ROOT)),'sourceReuse':iid in local,'sourcePool':'LVIS val reference-only',
   'reviewStatus':'PENDING_VISUAL_REVIEW'})
  seen.add(rid);counts[(slug,'reference')]+=1
 # Absolute bound includes negatives and reused files. No unattended acquisition beyond this manifest.
 assert len(candidates)<=600
 save(OUT/'evidence/candidate-inventory.json',{'scope':'RESEARCH_ONLY','records':candidates,
  'exclusion':{'metadataFiles':files,'protectedIds':len(ids),'protectedHashes':len(hashes),'protectedPixelsRead':False},
  'downloadCapImages':600,'downloadCapBytesPerImage':5_000_000,'newDownloadsPlanned':sum(not r['sourceReuse'] for r in candidates)})
 checkpoint('SOURCE_INVENTORY_COMPLETE',{'candidates':len(candidates),'localReuses':sum(r['sourceReuse'] for r in candidates),'byTargetRole':{str(k):v for k,v in counts.items()}})
 print('Candidates',len(candidates),'existing',sum(r['sourceReuse'] for r in candidates),flush=True)

def download():
 inv=read(OUT/'evidence/candidate-inventory.json');_,forbidden_hashes,_,_=forbidden()
 def get(r):
  r=dict(r);p=ROOT/r['path']
  try:
   if not p.exists():
    reserve(40_000_000);p.parent.mkdir(parents=True,exist_ok=True)
    with urllib.request.urlopen(r['sourceURL'],timeout=15) as resp:data=resp.read(5_000_001)
    if len(data)>5_000_000:raise ValueError('MAX_IMAGE_BYTES')
    p.write_bytes(data)
   r['sha256']=sha(p)
   if r['sha256'] in forbidden_hashes:raise ValueError('PROTECTED_EXACT_HASH')
   with Image.open(p) as im:
    im=im.convert('RGB');w,h=im.size
    if 'normalizedBox' in r:r['boxXYXY']=[round(r['normalizedBox'][0]*w),round(r['normalizedBox'][1]*h),round(r['normalizedBox'][2]*w),round(r['normalizedBox'][3]*h)]
    crop=im.crop(r['boxXYXY'])
    if min(crop.size)<50:raise ValueError('CROP_TOO_SMALL')
    r['pixelSha256']=hashlib.sha256(im.tobytes()).hexdigest();r['cropPixelSha256']=hashlib.sha256(crop.tobytes()).hexdigest()
    r['imageSize']=[w,h];r['cropSize']=list(crop.size)
   r['downloadStatus']='READY'
  except Exception as exc:r['downloadStatus']='FAILED';r['error']=type(exc).__name__+':'+str(exc)[:90]
  return r
 results=[]
 with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
  for i,r in enumerate(pool.map(get,inv['records'])):
   r['reviewIndex']=i;results.append(r)
   if (i+1)%40==0:
    save(OUT/'evidence/download-progress.json',results);checkpoint('ACQUISITION_BATCH',{'completed':i+1,'ready':sum(r['downloadStatus']=='READY' for r in results)})
    print('Processed',i+1,flush=True)
 save(OUT/'evidence/candidates-downloaded.json',results)
 for offset in range(0,len(results),30):
  subset=results[offset:offset+30];sheet=Image.new('RGB',(1200,6*166),'white');draw=ImageDraw.Draw(sheet)
  for j,r in enumerate(subset):
   x=j%6*200;y=j//6*166
   if r['downloadStatus']=='READY':
    with Image.open(ROOT/r['path']) as im:thumb=ImageOps.contain(im.convert('RGB').crop(r['boxXYXY']),(196,119))
    sheet.paste(thumb,(x,y))
   draw.text((x,y+120),f"{r['reviewIndex']} {r['role'][:3]} {r['sourceLabel'][:20]}",fill='black')
   draw.text((x,y+135),r['originId'][:23],fill='black')
   draw.text((x,y+150),r['downloadStatus'],fill='black')
  sheet.save(OUT/f'evidence/contact-{offset//30+1:02d}.jpg')
 checkpoint('ACQUISITION_COMPLETE',{'candidates':len(results),'ready':sum(r['downloadStatus']=='READY' for r in results),'failed':sum(r['downloadStatus']!='READY' for r in results)})

if __name__=='__main__':
 inventory();download()
