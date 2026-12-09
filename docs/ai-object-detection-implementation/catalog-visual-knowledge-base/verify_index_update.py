"""Structural update round-trip using reference vectors only; never reports accuracy."""
from common import *
import numpy as np
from reference_index import ReferenceIndex

def main():
 current=read(OUT/'evidence/index-current.json');directory=ROOT/current['directory']
 meta=read(directory/'metadata.json');vectors=np.load(directory/'vectors.npy',allow_pickle=False)
 counts=__import__('collections').Counter(r['targetId'] for r in meta['references'])
 target=min(counts,key=counts.get)
 initial=[i for i,r in enumerate(meta['references']) if r['targetId']!=target]
 restored=list(range(len(meta['references'])));descriptors=[]
 ids=[t['targetId'] for t in read(OUT/'visual-ontology.json')['targets'] if t['recognitionStrategy']!='manual_only']
 for indices in [initial,restored]:
  payload={k:v for k,v in meta.items() if k not in ['version','vectorsSha256','references']}
  payload['references']=[meta['references'][i] for i in indices]
  version=hashlib.sha256(json.dumps(payload,sort_keys=True,ensure_ascii=False).encode()).hexdigest()
  dst=DATA/'index-update-validation'/version;dst.mkdir(parents=True,exist_ok=True)
  np.save(dst/'vectors.npy',vectors[indices],allow_pickle=False)
  save(dst/'metadata.json',payload|{'version':version,'vectorsSha256':sha(dst/'vectors.npy')})
  index=ReferenceIndex(dst,ids)
  descriptors.append({'version':version,'references':len(indices),'targets':len(index.groups)})
  if indices==initial:assert target not in index.groups
  else:
   assert target in index.groups
   i=next(i for i,r in enumerate(meta['references']) if r['targetId']==target)
   scores=index.scores(vectors[i],'nearest');assert ids[int(scores.argmax())]==target
 assert descriptors[0]['version']!=descriptors[1]['version']
 assert descriptors[1]['version']==current['version']
 report={'status':'PASS','kind':'structural_only_not_independent_accuracy','updates':descriptors,
  'addedTargetId':target,'queryImageInferencePerformed':False,'servingPointerChanged':False,
  'note':'Reference self-match is used only to verify UUID/index row round-trip, never added to benchmark metrics'}
 save(OUT/'evidence/index-update-validation.json',report);print(json.dumps(report,indent=2))

if __name__=='__main__':main()
