"""Bounded source check for three highest-service concrete gaps. Stop on rate limit."""
from common import *
import urllib.request, urllib.parse, urllib.error, time, re, html

def main():
    queries=[('may-lanh-dieu-hoa','split air conditioner indoor unit'),('bon-nuoc-may-bom-phao-nuoc','domestic water tank float valve'),('tu-dong-tu-mat','chest freezer appliance')]
    report=[];stop=False
    for slug,q in queries:
        if stop: report.append({'slug':slug,'status':'BLOCKED_SOURCE_BACKOFF'});continue
        params={'action':'query','format':'json','generator':'search','gsrnamespace':6,'gsrsearch':q+' filetype:bitmap','gsrlimit':5,
          'prop':'imageinfo','iiprop':'url|mime|extmetadata','iiurlwidth':500}
        url='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(params)
        entry={'slug':slug,'query':q,'metadataURL':url,'newImagesDownloaded':0}
        try:
            req=urllib.request.Request(url,headers={'User-Agent':'FixGoResearch/1.0 bounded noncommercial targeted source audit'})
            with urllib.request.urlopen(req,timeout=20) as response: data=json.load(response)
            save('evidence/source-'+slug+'.json',data)
            candidates=[]
            for page in data.get('query',{}).get('pages',{}).values():
                ii=(page.get('imageinfo') or [{}])[0];meta=ii.get('extmetadata',{})
                plain=lambda k:html.unescape(re.sub('<[^>]+>',' ',meta.get(k,{}).get('value',''))).strip()
                lic=plain('LicenseShortName');author=plain('Artist')
                candidates.append({'title':page['title'],'landingURL':ii.get('descriptionurl'),'imageURL':ii.get('thumburl'),
                  'license':lic,'author':author,'attribution':f"{author} — {ii.get('descriptionurl')} — {lic}",
                  'status':'PENDING_RIGHTS_LINEAGE_AND_VISUAL_REVIEW'})
            entry.update(status='METADATA_ONLY_NOT_EVIDENCE',candidates=candidates,
              blocker='Do not promote search matches or quarantined images; fresh author/device/site split and visual adjudication required before independent test')
        except urllib.error.HTTPError as e:
            entry.update(status='BLOCKED_HTTP_'+str(e.code),retryAfter=e.headers.get('Retry-After'),blocker='No host/proxy change or automatic retry')
            stop=e.code==429
        except Exception as e:entry.update(status='BLOCKED_SOURCE_ACCESS',error=str(e)[:250])
        report.append(entry);save('evidence/targeted-source-check.json',report)
        time.sleep(4)
    print([(r['slug'],r['status']) for r in report])
if __name__=='__main__':main()
