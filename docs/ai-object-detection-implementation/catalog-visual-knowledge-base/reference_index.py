"""Versioned NumPy reference index; no vector DB or serving changes."""
from common import *
import numpy as np

class ReferenceIndex:
 def __init__(self,directory,all_target_ids):
  self.directory=Path(directory);self.meta=read(self.directory/'metadata.json')
  self.vectors=np.load(self.directory/'vectors.npy',allow_pickle=False)
  self.target_ids=all_target_ids;self.target_columns={v:i for i,v in enumerate(all_target_ids)}
  assert self.vectors.shape==(len(self.meta['references']),512)
  assert np.allclose(np.linalg.norm(self.vectors,axis=1),1,atol=1e-5)
  self.groups={t:[i for i,r in enumerate(self.meta['references']) if r['targetId']==t] for t in set(r['targetId'] for r in self.meta['references'])}
  self.subgroups={}
  for t,indices in self.groups.items():
   self.subgroups[t]={s:[i for i in indices if self.meta['references'][i]['subtypeId']==s]
    for s in {self.meta['references'][i]['subtypeId'] for i in indices}}
  self.prototypes={t:self.prototype(indices) for t,indices in self.groups.items()}
  self.subprototypes={t:[self.prototype(indices) for indices in groups.values()] for t,groups in self.subgroups.items()}

 def prototype(self,indices):
  v=self.vectors[indices].mean(0);return v/max(float(np.linalg.norm(v)),1e-12)

 def scores(self,feature,method):
  values=self.vectors@feature
  out=np.full(len(self.target_ids),-np.inf,dtype=np.float32)
  for t,indices in self.groups.items():
   if method=='nearest':score=float(values[indices].max())
   elif method=='topk':score=float(np.sort(values[indices])[-min(3,len(indices)):].mean())
   elif method=='prototype':score=float(self.prototypes[t]@feature)
   elif method=='subtype':score=max(float(v@feature) for v in self.subprototypes[t])
   else:raise ValueError(method)
   out[self.target_columns[t]]=score
  return out

def build():
 import encoder
 manifest=read(OUT/'evidence/library-manifest.json');ontology=read(OUT/'visual-ontology.json')
 refs=[r for r in manifest['records'] if r['role']=='reference' and r['reviewStatus']=='APPROVED']
 assert refs and len({r['cropPixelSha256'] for r in refs})==len(refs)
 ident=encoder.identity();vectors=[];metadata=[];hits=0
 for r in refs:
  v,hit,key=encoder.cached_reference(r,ident);vectors.append(v);hits+=hit
  metadata.append({k:r[k] for k in ['id','targetId','targetSlug','subtypeId','sha256','cropPixelSha256','source','license','author','landingURL','path','boxXYXY']}|{'embeddingCacheKey':key})
 payload={'schema':'fixgo.clip-reference-index.v1','scope':'RESEARCH_ONLY','references':metadata,
  'encoder':ident,'ontologySha256':sha(OUT/'visual-ontology.json'),'catalogVersion':ontology['catalogVersion']}
 version=hashlib.sha256(json.dumps(payload,sort_keys=True,ensure_ascii=False).encode()).hexdigest()
 directory=DATA/'indexes'/version;directory.mkdir(parents=True,exist_ok=True)
 if not (directory/'metadata.json').exists():
  np.save(directory/'vectors.npy',np.stack(vectors),allow_pickle=False);save(directory/'metadata.json',payload|{'version':version,'vectorsSha256':sha(directory/'vectors.npy')})
 result={'version':version,'directory':str(directory.relative_to(ROOT)),'references':len(refs),
  'targetCount':len(set(r['targetId'] for r in refs)),'subtypes':len(set(r['subtypeId'] for r in refs)),
  'cacheHits':hits,'cacheMisses':len(refs)-hits,'vectorsSha256':sha(directory/'vectors.npy'),'model':ident,
  'matrixBytes':int(np.stack(vectors).nbytes),'immutable':True}
 previous=read(OUT/'evidence/index-builds.json') if (OUT/'evidence/index-builds.json').exists() else []
 save(OUT/'evidence/index-builds.json',previous+[result]);save(OUT/'evidence/index-current.json',result)
 checkpoint('REFERENCE_INDEX_BUILT',result);print(json.dumps(result,indent=2))

if __name__=='__main__':build()
