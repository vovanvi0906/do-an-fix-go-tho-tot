"""Provider-compliant cached-size thumbnail retry, bounded and stops on repeated rate limiting."""
from common import *
from acquire_commons import api,AGENT,dhash,exclusions
import urllib.request,urllib.error,re,time,collections
from PIL import Image,ImageOps,ImageDraw

def main():
 inv=read(OUT/'evidence/candidate-inventory.json');done=read(OUT/'evidence/downloaded-candidates.json')
 byid={r['id']:r for r in done};records=[byid.get(r['id'],r) for r in inv['records']]
 # Work remaining catalog/context/OOD before retrying missing priority photos.
 pending=sorted([r for r in records if r.get('downloadStatus')!='READY'],key=lambda r:(r['batchKind']=='priority15',r['reviewIndex']))
 pending=pending[:360]
 _,blocked_hash,_,_,blocked_percept=exclusions();consecutive=0;attempts=0
 checkpoint('CDN_COOLDOWN',{'seconds':60,'pendingPlanned':len(pending),'policy':'standard 500px via Imageinfo; one image request/sec; stop after 2 consecutive 429 responses'})
 time.sleep(60)
 for start in range(0,len(pending),40):
  chunk=pending[start:start+40]
  try:
   metadata=api({'action':'query','format':'json','pageids':'|'.join(r['id'].split('-',1)[1] for r in chunk),
    'prop':'imageinfo','iiprop':'url|size|mime','iiurlwidth':500})
  except Exception as e:checkpoint('THUMBNAIL_METADATA_BLOCKED',{'error':str(e),'remaining':len(pending)-start});break
  pages=metadata.get('query',{}).get('pages',{})
  for r in chunk:
   info=(pages.get(r['id'].split('-',1)[1],{}).get('imageinfo') or [{}])[0]
   url=info.get('thumburl') or info.get('url')
   if not url:continue
   # Only use a URL furnished by the official Imageinfo API; no host/IP/proxy workaround.
   try:
    reserve(5*2**20);time.sleep(1);attempts+=1
    request=urllib.request.Request(url,headers={'User-Agent':AGENT})
    with urllib.request.urlopen(request,timeout=15) as resp:data=resp.read(2_000_001)
    if len(data)>2_000_000:raise ValueError('PER_FILE_SIZE_LIMIT')
    path=ROOT/r['path'];path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(data)
    digest=sha(path)
    if digest in blocked_hash:raise ValueError('PUBLISHED_OR_PROTECTED_HASH')
    with Image.open(path) as im:
     im=im.convert('RGB');w,h=im.size
     if min(w,h)<100:raise ValueError('IMAGE_TOO_SMALL')
     dh=dhash(im);pixel=hashlib.sha256(im.tobytes()).hexdigest()
     if pixel in blocked_hash or any((dh^v).bit_count()<=4 for v in blocked_percept):raise ValueError('PUBLISHED_OR_PROTECTED_PIXEL_PERCEPTUAL_MATCH')
    r.update(sourceURL=url,downloadStatus='READY',sha256=digest,pixelSha256=pixel,cropPixelSha256=pixel,
     dhash=dh,cropDhash=dh,imageSize=[w,h],boxXYXY=[0,0,w,h],cropOrigin='full_image_no_manual_annotation',bytes=len(data),thumbnailRetry='official Imageinfo standard500')
    r.pop('error',None);consecutive=0
   except urllib.error.HTTPError as e:
    r.update(downloadStatus='FAILED',error='HTTPError:'+str(e));consecutive=consecutive+1 if e.code==429 else 0
    if e.code==429:
     checkpoint('CDN_RATE_LIMIT_RETRY_STOP' if consecutive>=2 else 'CDN_RATE_LIMIT_BACKOFF',{'consecutive':consecutive,'attempts':attempts,'retryAfter':e.headers.get('Retry-After'),'noFurtherBurstRequests':True})
     if consecutive<2:time.sleep(max(60,int(e.headers.get('Retry-After','60')) if e.headers.get('Retry-After','60').isdigit() else 60))
   except Exception as e:r.update(downloadStatus='FAILED',error=type(e).__name__+':'+str(e)[:150]);consecutive=0
   save(OUT/'evidence/downloaded-candidates.json',records)
   if consecutive>=2:break
  checkpoint('THUMBNAIL_RETRY_BATCH',{'attempts':attempts,'ready':sum(r.get('downloadStatus')=='READY' for r in records)})
  if consecutive>=2:break
 # Every unattempted record remains explicit, never silently counted as data.
 for r in records:
  if 'downloadStatus' not in r:r.update(downloadStatus='NOT_DOWNLOADED_SOURCE_RATE_LIMIT',error='Source CDN rate-limit; saved metadata for later permitted retry')
 save(OUT/'evidence/downloaded-candidates.json',records)
 for offset in range(0,len(records),24):
  sheet=Image.new('RGB',(1280,1000),'white');draw=ImageDraw.Draw(sheet)
  for j,r in enumerate(records[offset:offset+24]):
   x=j%4*320;y=j//4*166
   if r['downloadStatus']=='READY':
    with Image.open(ROOT/r['path']) as im:sheet.paste(ImageOps.contain(im.convert('RGB'),(312,120)),(x,y))
   draw.text((x,y+121),f"{r['reviewIndex']} {r['role'][:3]} {(r['targetSlug'] or 'OOD')[:32]}",fill='black')
   draw.text((x,y+136),r['title'][5:45],fill='black');draw.text((x,y+151),r['downloadStatus'][:30],fill='black')
  sheet.save(OUT/f'evidence/contact-{offset//24+1:02d}.jpg')
 checkpoint('SOURCE_RETRY_COMPLETE',{'ready':sum(r['downloadStatus']=='READY' for r in records),'attempts':attempts,'stillRateLimited':consecutive>=2})

if __name__=='__main__':main()
