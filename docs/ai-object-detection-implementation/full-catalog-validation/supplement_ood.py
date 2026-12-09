"""Independent bounded OOD photos from already-cached Open Images human metadata."""
from common import *
from acquire_commons import exclusions,dhash
import csv,collections,concurrent.futures,urllib.request
from PIL import Image,ImageOps,ImageDraw

def main():
 oi=ROOT/'.detector-data/openimages';labels=dict(csv.reader(open(oi/'oidv7-class-descriptions-boxable.csv')))
 wanted=['Cat','Dog','Bird','Horse','Laptop','Computer keyboard','Book','Bicycle','Printer','Toaster']
 _,forbidden,_,_,percept=exclusions();prior_authors={r['authorURL'] for r in read(PRIOR/'evidence/library-manifest.json')['records']}
 metadata={r['ImageID']:r for subset in ['validation','test'] for r in csv.DictReader(open(oi/f'{subset}-images-with-rotation.csv'))}
 pool=[]
 for subset in ['validation','test']:
  for b in csv.DictReader(open(oi/f'{subset}-annotations-bbox.csv')):
   label=labels[b['LabelName']]
   if label not in wanted or any(b[k]=='1' for k in ['IsDepiction','IsGroupOf','IsInside']):continue
   x1,x2,y1,y2=[float(b[k]) for k in ['XMin','XMax','YMin','YMax']]
   if (x2-x1)*(y2-y1)<.65:continue
   meta=metadata[b['ImageID']]
   if meta['License']!='https://creativecommons.org/licenses/by/2.0/' or not meta['AuthorProfileURL'] or meta['AuthorProfileURL'] in prior_authors:continue
   pool.append((hashlib.sha256(('fresh-fullcat-ood'+b['ImageID']).encode()).hexdigest(),label,subset,b,meta))
 counts=collections.Counter();authors=collections.Counter();seen=set();rows=[]
 for _,label,subset,b,m in sorted(pool,key=lambda x:x[0]):
  author=m['AuthorProfileURL'];role='calibration' if int(hashlib.sha256(author.encode()).hexdigest(),16)%3==0 else 'test'
  if counts[(label,role)]>=(3 if role=='calibration' else 5) or authors[author]>=2 or b['ImageID'] in seen:continue
  id='oi-ood-'+b['ImageID'];rows.append({'id':id,'originId':id,'targetId':None,'targetSlug':None,'negative':True,
   'role':role,'batchId':'ood-supplement','batchKind':'ood','title':'File:Open Images '+label+' '+b['ImageID'],
   'source':'Open Images human verified label/bbox metadata; full frame retained','sourceLabel':label,
   'sourceURL':f"https://open-images-dataset.s3.amazonaws.com/{subset}/{b['ImageID']}.jpg",
   'originalURL':m['OriginalURL'],'landingURL':m['OriginalLandingURL'],'license':m['License'],'licenseName':'CC BY 2.0',
   'author':m['Author'],'authorURL':author,'sourceLineage':author,
   'attribution':f"{m['Author']} — {m['OriginalLandingURL']} — {m['License']}",
   'path':str((DATA/'images'/f'{id}.jpg').relative_to(ROOT)),'sourceReuse':False,
   'reviewIndex':911+len(rows),'reviewStatus':'PENDING_VISUAL_REVIEW'})
  counts[(label,role)]+=1;authors[author]+=1;seen.add(b['ImageID'])
 assert len(rows)<=80
 def get(r):
  r=dict(r)
  try:
   reserve(20*2**20);path=ROOT/r['path'];path.parent.mkdir(parents=True,exist_ok=True)
   if not path.exists():
    with urllib.request.urlopen(r['sourceURL'],timeout=15) as resp:data=resp.read(2_000_001)
    if len(data)>2_000_000:raise ValueError('SIZE_LIMIT')
    path.write_bytes(data)
   digest=sha(path)
   if digest in forbidden:raise ValueError('PROTECTED_HASH')
   with Image.open(path) as im:
    im=im.convert('RGB');w,h=im.size;pixel=hashlib.sha256(im.tobytes()).hexdigest();dh=dhash(im)
   if pixel in forbidden or any((dh^b).bit_count()<=4 for b in percept):raise ValueError('PROTECTED_PERCEPTUAL')
   r.update(downloadStatus='READY',sha256=digest,pixelSha256=pixel,cropPixelSha256=pixel,dhash=dh,cropDhash=dh,
    imageSize=[w,h],boxXYXY=[0,0,w,h],cropOrigin='full_image_no_manual_annotation',bytes=path.stat().st_size)
  except Exception as e:r.update(downloadStatus='FAILED',error=type(e).__name__+':'+str(e)[:120])
  return r
 with concurrent.futures.ThreadPoolExecutor(max_workers=3) as executor:results=list(executor.map(get,rows))
 save(OUT/'evidence/ood-supplement.json',results)
 for offset in range(0,len(results),24):
  sheet=Image.new('RGB',(1280,1000),'white');draw=ImageDraw.Draw(sheet)
  for j,r in enumerate(results[offset:offset+24]):
   x=j%4*320;y=j//4*166
   if r['downloadStatus']=='READY':
    with Image.open(ROOT/r['path']) as im:sheet.paste(ImageOps.contain(im.convert('RGB'),(312,120)),(x,y))
   draw.text((x,y+122),f"{r['reviewIndex']} {r['role'][:3]} {r['sourceLabel']}",fill='black');draw.text((x,y+139),r['downloadStatus'],fill='black')
  sheet.save(OUT/f'evidence/ood-extra-{offset//24+1:02d}.jpg')
 checkpoint('INDEPENDENT_OOD_SOURCE_BATCH',{'candidates':len(results),'ready':sum(r['downloadStatus']=='READY' for r in results),'wholeFrame':True,'manualBoxesAdded':False})

if __name__=='__main__':main()
