"""Up to three AC reference candidates; never repurpose old test/calibration images."""
from common import *
import urllib.request, urllib.error, time, re, html

def main():
    if (OUT/'evidence/reference-supplement.json').exists():
        raise RuntimeError('SUPPLEMENT_ALREADY_RECORDED_PRESERVE_REVIEW_AND_PIXELS')
    from PIL import Image, ImageOps
    def dhash(im):
        values=list(ImageOps.grayscale(im).resize((9,8)).getdata());v=0
        for y in range(8):
            for x in range(8):v=(v<<1)|int(values[y*9+x]>values[y*9+x+1])
        return v
    protectedHashes=set();protectedAuthors=set();protectedDhash=set();protectedURLs=set()
    def visit(v,k=''):
        if isinstance(v,dict):
            for key,value in v.items():visit(value,key)
        elif isinstance(v,list):
            for value in v:visit(value,k)
        elif isinstance(v,str):
            if re.fullmatch('[a-f0-9]{64}',v):protectedHashes.add(v)
            if k in ['author','authorURL']:protectedAuthors.add(html.unescape(re.sub('<[^>]+>',' ',v)).strip().casefold())
            if k in ['sourceURL','landingURL','originalURL']:protectedURLs.add(v.split('?')[0])
        elif isinstance(v,int) and k.lower().endswith('dhash'):protectedDhash.add(v)
    for directory in [PRIOR,BASE/'catalog-visual-knowledge-base',BASE/'v2-final-evaluation',BASE/'catalog-expansion',ROOT/'.detector-data/fresh-disclosure-ledger']:
        for p in directory.rglob('*.json'):
            visit(read(p))
    data=read(OUT/'evidence/source-may-lanh-dieu-hoa.json');results=[]
    folder=ROOT/'.detector-data/targeted-ai-readiness';folder.mkdir(exist_ok=True)
    for page in list(data.get('query',{}).get('pages',{}).values())[:3]:
        ii=page['imageinfo'][0];meta=ii['extmetadata'];get=lambda k:html.unescape(re.sub('<[^>]+>',' ',meta.get(k,{}).get('value',''))).strip()
        entry={'id':'commons-'+str(page['pageid']),'title':page['title'],'targetSlug':'may-lanh-dieu-hoa',
          'targetId':next(t['targetId'] for t in read(PRIOR/'visual-ontology.json')['targets'] if t['slug']=='may-lanh-dieu-hoa'),
          'role':'reference','source':'Wikimedia Commons per-file metadata','author':get('Artist'),
          'authorHTML':meta.get('Artist',{}).get('value'),'license':get('LicenseShortName'),'licenseURL':get('LicenseUrl'),
          'landingURL':ii['descriptionurl'],'originalURL':ii['url'],'sourceURL':ii['thumburl'],
          'attribution':get('Artist')+' — '+ii['descriptionurl']+' — '+get('LicenseShortName'),
          'deviceInstanceVerified':False,'reviewStatus':'PENDING_VISUAL_REVIEW'}
        if entry['author'].casefold() in protectedAuthors or entry['landingURL'] in protectedURLs:
            entry['reviewStatus']='EXCLUDED_PRIOR_AUTHOR_OR_SOURCE';results.append(entry);continue
        if entry['license'] not in ['CC BY-SA 3.0','CC BY-SA 4.0','CC BY 3.0','CC BY 4.0','CC0'] or not entry['licenseURL']:
            entry['reviewStatus']='EXCLUDED_RIGHTS';results.append(entry);continue
        try:
            req=urllib.request.Request(entry['sourceURL'],headers={'User-Agent':'FixGoResearch/1.0 bounded noncommercial AC reference supplement'})
            with urllib.request.urlopen(req,timeout=20) as response:raw=response.read(3*2**20+1)
            if len(raw)>3*2**20:raise ValueError('SIZE_LIMIT')
            reserve=shutil.disk_usage(ROOT).free-len(raw)
            if reserve<6.15*2**30:raise RuntimeError('DISK_RESERVE')
            path=folder/(entry['id']+'.jpg');path.write_bytes(raw);entry.update(path=str(path.relative_to(ROOT)),sha256=sha(path),downloadedBytes=len(raw))
            with Image.open(path) as im:
                im=im.convert('RGB');entry.update(pixelSha256=hashlib.sha256(im.tobytes()).hexdigest(),dhash=dhash(im),imageSize=list(im.size),boxXYXY=[0,0,*im.size])
            if entry['sha256'] in protectedHashes or entry['pixelSha256'] in protectedHashes or any((entry['dhash']^d).bit_count()<=4 for d in protectedDhash):
                entry['reviewStatus']='EXCLUDED_PRIOR_DUPLICATE'
        except urllib.error.HTTPError as e:
            entry.update(reviewStatus='BLOCKED_HTTP_'+str(e.code),retryAfter=e.headers.get('Retry-After'));results.append(entry)
            if e.code==429:break
            continue
        except Exception as e:entry.update(reviewStatus='BLOCKED_DOWNLOAD',error=str(e))
        results.append(entry);save('evidence/reference-supplement.json',results);time.sleep(1)
    save('evidence/reference-supplement.json',results)
    print([(r['id'],r['reviewStatus'],r.get('path')) for r in results])
if __name__=='__main__':main()
