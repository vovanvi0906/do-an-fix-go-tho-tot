"""One bounded follow-up batch after semantic screening, before inference."""
import csv,collections,hashlib
from common import *
from acquire_batch import forbidden,download

def main():
 if (OUT/'evidence/dataset-lock.json').exists():raise RuntimeError('DATASET_LOCKED')
 inv=read(OUT/'evidence/candidate-inventory.json');save(OUT/'evidence/candidate-inventory-batch1.json',inv)
 records=inv['records'];seen={r['originId'] for r in records};roles={r['authorURL']:r['role'] for r in records}
 ids,_,authors,_=forbidden();oi=ROOT/'.detector-data/openimages'
 labelnames=dict(csv.reader(open(oi/'oidv7-class-descriptions-boxable.csv')))
 meta={r['ImageID']:r for ss in ['validation','test'] for r in csv.DictReader(open(oi/f'{ss}-images-with-rotation.csv'))}
 mapping={
  'Houseplant':('cay-canh-chau-cay',30),'Couch':('sofa-nem-tham-rem',8),'Curtain':('sofa-nem-tham-rem',8),
  'Window':('cua-kinh-cua-so-ban-cong',20),'Tree':('cay-bong-mat-cay-lon',20),
  'Coffeemaker':('may-pha-ca-phe-am-sieu-toc',10)}
 pool=[];targetmap={t['slug']:t['targetId'] for t in read(OUT/'visual-ontology.json')['targets']}
 for subset in ['validation','test']:
  for b in csv.DictReader(open(oi/f'{subset}-annotations-bbox.csv')):
   name=labelnames[b['LabelName']]
   if name not in mapping:continue
   iid=b['ImageID'];m=meta[iid]
   if iid in ids or iid in seen or m['AuthorProfileURL'] in authors:continue
   if any(b[k]=='1' for k in ['IsGroupOf','IsDepiction','IsInside']):continue
   xy=[float(b[k]) for k in ['XMin','YMin','XMax','YMax']]
   if (xy[2]-xy[0])*(xy[3]-xy[1])<.25:continue
   if m['License']!='https://creativecommons.org/licenses/by/2.0/' or not m['AuthorProfileURL']:continue
   author=m['AuthorProfileURL'];bucket=int(hashlib.sha256(author.encode()).hexdigest(),16)%5
   role=roles.get(author) or ('reference' if bucket<3 else 'calibration' if bucket==3 else 'test')
   if name!='Coffeemaker' and role!='reference':continue
   pool.append((hashlib.sha256(('vkb-supplement'+iid).encode()).hexdigest(),name,subset,b,xy,m,role))
 counts=collections.Counter();authorcount=collections.Counter((r['authorURL'],r['role']) for r in records)
 for _,name,subset,b,xy,m,role in sorted(pool,key=lambda p:p[0]):
  iid=b['ImageID'];slug,quota=mapping[name];quota=quota if role=='reference' else 3
  if iid in seen or counts[(name,role)]>=quota or authorcount[(m['AuthorProfileURL'],role)]>=2:continue
  records.append({'id':'oi-'+iid,'originId':iid,'targetSlug':slug,'targetId':targetmap[slug],'sourceLabel':name,
   'source':'Open Images semantic-screening supplement','sourceURL':f'https://open-images-dataset.s3.amazonaws.com/{subset}/{iid}.jpg',
   'landingURL':m['OriginalLandingURL'],'originalURL':m['OriginalURL'],'license':m['License'],'author':m['Author'],
   'authorURL':m['AuthorProfileURL'],'role':role,'negative':False,'normalizedBox':xy,'sourcePool':subset,
   'path':str((DATA/'images'/f'{iid}.jpg').relative_to(ROOT)),'sourceReuse':False,'reviewStatus':'PENDING_VISUAL_REVIEW',
   'acquisitionBatch':2})
  seen.add(iid);roles[m['AuthorProfileURL']]=role;counts[(name,role)]+=1;authorcount[(m['AuthorProfileURL'],role)]+=1
 for r in records:
  if r['source'].startswith('LVIS') and 'images.cocodataset.org/' in r['sourceURL']:
   suffix=r['sourceURL'].split('images.cocodataset.org/',1)[1]
   r['originalDownloadURL']=r['sourceURL'];r['sourceURL']='https://s3.amazonaws.com/images.cocodataset.org/'+suffix
 assert len(records)<=600
 inv['records']=records;inv['semanticSupplementCounts']={str(k):v for k,v in counts.items()}
 inv['networkRetry']='one retry for failed files; COCO official S3 path-style HTTPS, no TLS bypass'
 save(OUT/'evidence/candidate-inventory.json',inv)
 checkpoint('SEMANTIC_SUPPLEMENT_PLANNED',{'totalCandidates':len(records),'newCandidates':len(records)-385,'newBySourceRole':inv['semanticSupplementCounts']})
 print('Total candidates',len(records),flush=True)
 download()

if __name__=='__main__':main()
