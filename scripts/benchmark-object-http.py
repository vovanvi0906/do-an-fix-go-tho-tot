#!/usr/bin/env python3
"""Repeat the real HTTP regression set. Only reads local images; never uploads cloud/DB."""
import argparse,json,pathlib,urllib.request,time,hashlib
ROOT=pathlib.Path(__file__).resolve().parents[1];E=ROOT/'docs/ai-object-recognition/evidence'
def main():
 parser=argparse.ArgumentParser();parser.add_argument('--label',choices=['baseline','final'],default='final');args=parser.parse_args()
 if args.label=='baseline' and (E/'baseline-http.json').exists():raise SystemExit('Baseline is immutable; use a separate evidence directory for a new baseline.')
 old=json.loads((E/'baseline-http.json').read_text());out={'kind':args.label+'-live-http','cases':[],
  'sourceSha256':{str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in [ROOT/'ai-service/main.py',ROOT/'ai-service/clip_classifier.py',*sorted((ROOT/'ai-service/recommendation').glob('*.py'))]}}
 for c in old['cases']:
  rec={k:c[k] for k in ['id','suite','accept','image']}
  if not pathlib.Path(c['image']).exists():rec['error']='FileNotFoundError';out['cases'].append(rec);continue
  try:
   raw=pathlib.Path(c['image']).read_bytes();rec['sha256']=hashlib.sha256(raw).hexdigest()
   mime='image/png' if raw.startswith(b'\x89PNG') else 'image/webp' if raw[:4]==b'RIFF' else 'image/jpeg'
   data=b'--B\r\nContent-Disposition: form-data; name="file"; filename="image"\r\nContent-Type: '+mime.encode()+b'\r\n\r\n'+raw+b'\r\n--B--\r\n'
   req=urllib.request.Request('http://127.0.0.1:8000/ai/v2/diagnose',data=data,headers={'Content-Type':'multipart/form-data; boundary=B'})
   start=time.monotonic();rec['result']=json.load(urllib.request.urlopen(req,timeout=25));rec['ms']=round((time.monotonic()-start)*1000,2)
  except Exception as e:rec['error']=type(e).__name__
  out['cases'].append(rec)
 for name,url in [('health','/health'),('catalog','/ai/v2/catalog/status')]:out[name]=json.load(urllib.request.urlopen('http://127.0.0.1:8000'+url,timeout=8))
 (E/(args.label+'-http.json')).write_text(json.dumps(out,ensure_ascii=False,indent=2))
 print({'declared':len(out['cases']),'errors':sum('error' in c for c in out['cases'])})
if __name__=='__main__':main()
