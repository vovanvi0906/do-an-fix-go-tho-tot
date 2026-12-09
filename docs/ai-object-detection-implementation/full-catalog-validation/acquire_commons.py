"""Per-file licensed Commons acquisition, bounded globally and by target/batch."""
import urllib.request,urllib.parse,urllib.error,concurrent.futures,html,re,time,collections,threading
from PIL import Image,ImageOps,ImageDraw
from common import *
AGENT='FixGoCatalogResearch/1.0 (noncommercial local graduation research; bounded photo acquisition)'
_api_lock=threading.Lock()
_api_last=0
QUERY_OVERRIDES={
 'day-dien-cap-dien':['electrical cable copper','insulated electrical wire'],
 'duong-ong-cap-thoat-nuoc':['PVC plumbing pipe','water supply pipes plumbing'],
 'noi-com-dien-noi-ap-suat-dien':['electric rice cooker','electric pressure cooker'],
 'may-rua-chen-may-rua-bat':['dishwasher appliance','dishwasher kitchen'],
 'quat-dien-quat-dung-quat-ban':['table fan electric','pedestal fan'],
 'bep-gas-bep-gas-am':['gas stove cooktop','gas hob'],
 'lo-nuong-noi-chien-khong-dau':['electric oven appliance','air fryer'],
 'may-hut-bui-robot-hut-bui':['vacuum cleaner','robot vacuum cleaner'],
 'may-pha-ca-phe-am-sieu-toc':['electric kettle','coffee machine'],
 'sofa-nem-tham-rem':['mattress carpet','sofa curtain'],
 'bong-den-den-led':['LED light bulb','compact fluorescent lamp'],
 'cay-canh-chau-cay':['potted houseplant','bonsai pot'],
 'cay-bong-mat-cay-lon':['shade tree garden','large tree'],
 'cua-kinh-cua-so-ban-cong':['house window','balcony glass door'],
 'cong-tac-dien':['light switch wall','rocker switch wall'],
 'tu-dien-bang-dien':['domestic distribution board circuit breakers'],
 'hop-noi-dien-hop-ky-thuat':['electrical junction box'],
 'nguon-dien-adapter-bo-nguon':['AC power adapter brick'],
 'cong-tac-thong-minh-relay':['smart light switch relay'],
 'o-cam-thong-minh-hen-gio':['smart plug timer socket'],
 'aptomat-cb-mcb':['miniature circuit breaker'],
 'thiet-bi-chong-ro-chong-giat':['residual current device RCD'],
 'chuong-cua-nut-nhan':['doorbell push button'],
 'thiet-bi-do-dien-cong-to-dien':['electricity meter'],
 'bo-sac-xe-dien-o-cam-sac':['electric vehicle charging wallbox'],
 'den-su-co-den-thoat-hiem':['emergency exit light'],
 'den-ngoai-troi-san-vuon':['garden outdoor light lamp'],
 'den-trang-tri-den-chum':['chandelier pendant light'],
 'cam-bien-thiet-bi-tu-dong':['PIR motion sensor'],
 'quat-thong-gio-quat-hut':['bathroom extractor fan'],
 'may-bom-nuoc-phan-dien':['water pump electric motor terminal box'],
 'on-ap-ups-bo-luu-dien':['uninterruptible power supply UPS'],
 'may-nuoc-uong-nong-lanh':['water cooler dispenser'],
 'may-say-quan-ao':['tumble clothes dryer'],
 'tu-dong-tu-mat':['chest freezer display refrigerator'],
 'may-hut-mui':['kitchen range hood'],
 'bep-tu-bep-hong-ngoai':['induction cooktop'],
 'may-loc-nuoc-ro-nano':['reverse osmosis water purifier'],
 'binh-nong-lanh-dien':['electric water heater'],
 'may-lam-mat-quat-dieu-hoa':['evaporative air cooler appliance'],
 'ban-ui-ban-la-hoi-nuoc':['electric clothes iron'],
 'may-loc-khong-khi-may-hut-am':['air purifier dehumidifier'],
 'pheu-thoat-san-khu-vuc-phong-tam':['bathroom floor drain'],
 'bon-nuoc-may-bom-phao-nuoc':['water storage tank pump float valve'],
 'khu-vuc-bep-thiet-bi-bep-ben-ngoai':['domestic kitchen interior'],
 'nha-ve-sinh-phong-tam':['bathroom interior'],
 'nha-o-can-ho':['living room interior'],
 'van-phong-cua-hang':['office workspace interior'],
 'san-nha-tuong-tran-noi-that':['interior wall floor ceiling'],
 'tham-co-bai-co':['residential grass lawn'],
 'hang-rao-cay-bon-hoa-vuon-rau':['garden hedge flower bed'],
 'he-thong-tuoi-san-vuon-tong-the':['garden drip irrigation'],
 'dien-cua-cuon-cong-tu-dong':['automatic gate motor installation'],
 'dien-mat-troi-inverter':['rooftop solar inverter installation'],
 'tiep-dia-chong-set':['lightning protection grounding rod'],
 'be-tu-hoai-ho-ga-cong-thoat':['septic tank manhole drain'],
}

def plain(s):return html.unescape(re.sub('<[^>]+>',' ',s or '')).strip()
def canonical(s):return urllib.parse.unquote(s).split('?',1)[0].replace('http:','https:').strip().lower()
def api(params):
 global _api_last
 url='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(params)
 with _api_lock:
  delay=4-(time.monotonic()-_api_last)
  if delay>0:time.sleep(delay)
  for attempt in range(2):
   req=urllib.request.Request(url,headers={'User-Agent':AGENT})
   try:
    with urllib.request.urlopen(req,timeout=30) as r:result=json.load(r)
    _api_last=time.monotonic();return result
   except urllib.error.HTTPError as e:
    _api_last=time.monotonic()
    if e.code!=429 or attempt:raise
    pause=max(60,int(e.headers.get('Retry-After','60')) if e.headers.get('Retry-After','60').isdigit() else 60)
    checkpoint('SOURCE_RATE_LIMIT_BACKOFF',{'retryAfterSeconds':pause,'action':'wait then one retry; cached sources retained'})
    while pause>0:
     chunk=min(pause,60);time.sleep(chunk);pause-=chunk

def exclusions():
 titles=set();hashes=set();authors=set();urls=set();dhashes=set();crop_dhashes=set()
 # Read protected metadata only; never access V3/V4 pixels.
 for folder in [BASE/'catalog-expansion/evidence',PRIOR/'evidence',ROOT/'.detector-data/fresh-disclosure-ledger']:
  for p in folder.glob('*.json'):
   text=p.read_text(errors='replace')
   hashes.update(re.findall(r'(?<![a-f0-9])[a-f0-9]{64}(?![a-f0-9])',text))
 # Reusable references are explicitly exempted only when carrying their existing file/vector.
 old=read(PRIOR/'evidence/library-manifest.json')
 for r in old['records']:
  if r['role']!='reference':
   dhashes.add(r['dhash']);crop_dhashes.add(r['cropDhash']);authors.add(r['authorURL'])
   for key in ['sourceURL','landingURL','originalURL']:urls.add(canonical(r.get(key,'')))
 for p in (ROOT/'.detector-data').rglob('*.json'):
  if not any(s in str(p) for s in ['fresh','holdout','disclosure-ledger']):continue
  text=p.read_text(errors='replace')
  hashes.update(re.findall(r'(?<![a-f0-9])[a-f0-9]{64}(?![a-f0-9])',text))
  titles.update(plain(urllib.parse.unquote(s)).lower().replace('_',' ') for s in re.findall(r'File:[^"\n]+',text))
 return titles,hashes,authors,urls,dhashes|crop_dhashes

def fetch_target(t,priority,existing,blocked):
 titles,hashes,authors,urls,_=blocked;result=[];failures=[];seen=set()
 queries=QUERY_OVERRIDES.get(t['slug']) or [t['visualSubtypes'][0]['nameEn'] if t['visualSubtypes'] else t['conceptEn']]
 for q in queries:
  params={'action':'query','format':'json','generator':'search','gsrnamespace':6,
   'gsrsearch':q+' filetype:bitmap','gsrlimit':50 if priority else 18,
   'prop':'imageinfo','iiprop':'url|size|mime|sha1|extmetadata','iiurlwidth':640}
  cache=OUT/'evidence/source-metadata'/f"{t['slug']}-{hashlib.sha256(q.encode()).hexdigest()[:8]}.json"
  try:d=read(cache) if cache.exists() else api(params)
  except Exception as e:failures.append({'query':q,'error':type(e).__name__+':'+str(e)[:150]});continue
  save(OUT/'evidence/source-metadata'/f"{t['slug']}-{hashlib.sha256(q.encode()).hexdigest()[:8]}.json",d)
  for page in d.get('query',{}).get('pages',{}).values():
   infos=page.get('imageinfo') or []
   if not infos:continue
   info=infos[0];meta=info.get('extmetadata',{});get=lambda k:plain(meta.get(k,{}).get('value',''))
   title=page['title'];pid=str(page['pageid'])
   if pid in seen or info.get('mime') not in ['image/jpeg','image/png','image/webp']:continue
   if any(term in title.lower() for term in ['diagram','schematic','icon','logo','drawing','advertisement','page of','patent','illustration','rendering']):continue
   if title.lower().replace('_',' ') in titles or canonical(info['url']) in urls or canonical(info['descriptionurl']) in urls:continue
   license_name=get('LicenseShortName');license_url=get('LicenseUrl');artist=get('Artist')
   allowed=any(x in license_name.lower() for x in ['cc by','cc0','public domain'])
   if not allowed or re.search(r'(?:^|[-\s])nd(?:$|[-\s])',license_name.lower()) or 'no derivative' in license_name.lower():continue
   if not artist or artist.lower() in ['unknown','anonymous','own work']:continue
   raw_artist=meta.get('Artist',{}).get('value','')
   links=re.findall(r'href=["\x27]([^"\x27]+)',raw_artist)
   userlinks=[s for s in links if any(k in s.lower() for k in ['user:','/people/','/users/'])]
   author_url=userlinks[0] if userlinks else re.sub(r'\s+',' ',artist.lower())
   parsed=urllib.parse.urlparse(author_url)
   if 'title' in urllib.parse.parse_qs(parsed.query):author_url=urllib.parse.parse_qs(parsed.query)['title'][0]
   author_group='commons-artist:'+canonical(author_url)
   bucket=int(hashlib.sha256(author_group.encode()).hexdigest(),16)%10
   role='reference' if bucket<3 else 'calibration' if bucket<5 else 'test'
   thumb=info.get('thumburl') or info['url']
   seen.add(pid)
   result.append({'id':'commons-'+pid,'originId':'commons-'+pid,'targetId':t['targetId'],'targetSlug':t['slug'],
    'role':role,'negative':False,'query':q,'title':title,'source':'Wikimedia Commons per-file metadata',
    'sourceURL':thumb,'originalURL':info['url'],'landingURL':info['descriptionurl'],
    'license':license_url or license_name,'licenseName':license_name,'author':artist,'authorURL':author_group,
    'credit':get('Credit'),'description':get('ImageDescription'),'sourceSha1':info.get('sha1'),
    'sourceLineage':author_group,'attribution':f"{artist} — {info['descriptionurl']} — {license_name} {license_url}",
    'path':str((DATA/'images'/f'commons-{pid}.jpg').relative_to(ROOT)),
    'sourceReuse':False,'reviewStatus':'PENDING_SEMANTIC_AND_PHOTO_REVIEW'})
 # No file outside the per-target explicit role quotas is downloaded.
 count=collections.Counter();author_count=collections.Counter();selected=[]
 for r in sorted(result,key=lambda r:hashlib.sha256(('fixgo-fullcat-v1'+r['id']).encode()).hexdigest()):
  role=r['role']
  if priority:quotas={'reference':max(4 if t['slug']=='sofa-nem-tham-rem' else 0,22-existing),'calibration':7,'test':22}
  elif t.get('recognitionKind')=='CONTEXT':quotas={'reference':1,'calibration':2,'test':3}
  elif t.get('recognitionKind')=='YOLO_TRAINED':quotas={'reference':0,'calibration':1,'test':2}
  else:quotas={'reference':1,'calibration':1,'test':3}
  if count[role]>=quotas[role] or author_count[r['authorURL']]>=3:continue
  selected.append(r);count[role]+=1;author_count[r['authorURL']]+=1
 return t['slug'],selected,failures

def inventory():
 if (OUT/'evidence/data-lock.json').exists():raise RuntimeError('RUN_DATA_LOCKED')
 ont=read(PRIOR/'visual-ontology.json');save(OUT/'visual-ontology.json',ont)
 ts=ont['targets'];prior_counts=read(PRIOR/'evidence/coverage-counts.json')
 priority=sorted([t for t in ts if t['priority15']],key=lambda t:t['slug'])
 other=sorted([t for t in ts if t['recognitionKind']=='UNTRAINED_OBJECT' and not t['priority15']],key=lambda t:(-t['serviceCount'],t['slug']))
 scenes=sorted([t for t in ts if t['recognitionKind']=='CONTEXT'],key=lambda t:t['slug'])
 trained=sorted([t for t in ts if t['recognitionKind']=='YOLO_TRAINED'],key=lambda t:t['slug'])
 batches=[]
 for prefix,group,width in [('priority15',priority,5),('remaining',other,5),('scene',scenes,6),('trained-control',trained,5)]:
  for i in range(0,len(group),width):batches.append({'id':f'{prefix}-{i//width+1:02d}','kind':prefix,'targetIds':[t['targetId'] for t in group[i:i+width]]})
 byid={t['targetId']:t for t in ts};blocked=exclusions();all_records=[];errors=[];seen=set()
 for batch in batches:
  subset=[byid[t] for t in batch['targetIds']]
  with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
   tasks=[pool.submit(fetch_target,t,t['priority15'],prior_counts.get(t['slug'],{}).get('reference',0),blocked) for t in subset]
   for task in tasks:
    slug,records,failed=task.result();errors.extend([dict(e,target=slug) for e in failed])
    for r in records:
     if r['id'] in seen:continue
     r['batchId']=batch['id'];r['batchKind']=batch['kind'];all_records.append(r);seen.add(r['id'])
  # Explicit global cap; reserve room for a new OOD panel.
  if len(all_records)>850:all_records=all_records[:850]
  save(OUT/'evidence/candidate-inventory.json',{'records':all_records,'batches':batches,'errors':errors,
   'maxImages':1000,'maxNewDownloadedBytes':600*2**20,'protectedPixelsRead':False})
  checkpoint('SOURCE_METADATA_BATCH',{'batch':batch['id'],'selectedSoFar':len(all_records),'newMetadataErrors':len(errors)})
  print(batch['id'],'selected',len(all_records),flush=True)
 # OOD deliberately outside all 70 target identities, different author groups and fresh files.
 ood_queries=['cat animal','dog animal','laptop computer','computer keyboard','television screen','printer office','book stack','musical instrument guitar','bicycle','shoe']
 for j,q in enumerate(ood_queries):
  dummy={'slug':'ood-'+str(j),'targetId':None,'visualSubtypes':[{'nameEn':q}],'conceptEn':q}
  QUERY_OVERRIDES[dummy['slug']]=[q]
  _,records,failed=fetch_target(dummy,True,22,blocked)
  counts=collections.Counter()
  for r in records:
   if r['id'] in seen or r['role']=='reference':continue
   if counts[r['role']]>= (10 if r['role']=='test' else 4):continue
   r.update(targetSlug=None,targetId=None,negative=True,batchId='ood-panel',batchKind='ood');all_records.append(r);seen.add(r['id']);counts[r['role']]+=1
 errors.extend(failed)
 assert len(all_records)<=1000
 for i,r in enumerate(all_records):r['reviewIndex']=i
 save(OUT/'evidence/candidate-inventory.json',{'records':all_records,'batches':batches,'errors':errors,
   'maxImages':1000,'maxNewDownloadedBytes':600*2**20,'protectedPixelsRead':False})
 checkpoint('SOURCE_INVENTORY_READY',{'candidates':len(all_records),'batches':len(batches),'errors':len(errors)})

def dhash(im):
 a=list(im.resize((9,8)).convert('L').get_flattened_data())
 return sum(int(a[y*9+x]>a[y*9+x+1])<<(y*8+x) for y in range(8) for x in range(8))

def acquire():
 inv=read(OUT/'evidence/candidate-inventory.json');_,blocked_hash,_,_,blocked_percept=exclusions()
 total_bytes=0;records=[]
 def get(r):
  r=dict(r);path=ROOT/r['path']
  try:
   reserve(30*2**20);path.parent.mkdir(parents=True,exist_ok=True)
   if not path.exists():
    with urllib.request.urlopen(urllib.request.Request(r['sourceURL'],headers={'User-Agent':AGENT}),timeout=18) as resp:data=resp.read(2_000_001)
    if len(data)>2_000_000:raise ValueError('PER_FILE_SIZE_LIMIT')
    path.write_bytes(data)
   r['sha256']=sha(path)
   if r['sha256'] in blocked_hash:raise ValueError('PUBLISHED_OR_PROTECTED_FILE_HASH')
   with Image.open(path) as im:
    im=im.convert('RGB');w,h=im.size
    if min(w,h)<100:raise ValueError('IMAGE_TOO_SMALL')
    if w*h>16_000_000:raise ValueError('DECODE_PIXEL_LIMIT')
    r.update(boxXYXY=[0,0,w,h],cropOrigin='full_image_no_manual_annotation',
     pixelSha256=hashlib.sha256(im.tobytes()).hexdigest(),dhash=dhash(im),imageSize=[w,h])
   if r['pixelSha256'] in blocked_hash or any((r['dhash']^b).bit_count()<=4 for b in blocked_percept):raise ValueError('PUBLISHED_EXACT_OR_PERCEPTUAL_MATCH')
   r.update(cropPixelSha256=r['pixelSha256'],cropDhash=r['dhash'],downloadStatus='READY',bytes=path.stat().st_size)
  except Exception as e:r.update(downloadStatus='FAILED',error=type(e).__name__+':'+str(e)[:180])
  return r
 for batchid in list(dict.fromkeys(r['batchId'] for r in inv['records'])):
  batch=[r for r in inv['records'] if r['batchId']==batchid]
  with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
   for r in pool.map(get,batch):records.append(r);total_bytes+=r.get('bytes',0)
  assert total_bytes<=inv['maxNewDownloadedBytes']
  save(OUT/'evidence/downloaded-candidates.json',records)
  checkpoint('IMAGE_ACQUISITION_BATCH',{'batch':batchid,'complete':len(records),'ready':sum(r['downloadStatus']=='READY' for r in records),'downloadedBytes':total_bytes})
  print('Downloaded',batchid,len(records),flush=True)
 # Review sheets show the actual full-frame input and source label/title.
 for offset in range(0,len(records),24):
  subset=records[offset:offset+24];sheet=Image.new('RGB',(1280,1000),'white');draw=ImageDraw.Draw(sheet)
  for j,r in enumerate(subset):
   x=j%4*320;y=j//4*166
   if r['downloadStatus']=='READY':
    with Image.open(ROOT/r['path']) as im:thumb=ImageOps.contain(im.convert('RGB'),(312,120))
    sheet.paste(thumb,(x,y))
   draw.text((x,y+121),f"{r['reviewIndex']} {r['role'][:3]} {(r['targetSlug'] or 'OOD')[:32]}",fill='black')
   draw.text((x,y+136),r['title'][5:45],fill='black');draw.text((x,y+151),r['downloadStatus'],fill='black')
  sheet.save(OUT/f'evidence/contact-{offset//24+1:02d}.jpg')

if __name__=='__main__':inventory();acquire()
