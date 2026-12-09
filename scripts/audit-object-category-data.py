#!/usr/bin/env python3
"""Read-only exact leakage and label inventory; never trains or modifies images."""
from pathlib import Path
import hashlib,collections,json
ROOT=Path(__file__).resolve().parents[1]
def main():
 root=ROOT/'ai-service/dataset';hashes=collections.defaultdict(list);counts=collections.Counter()
 for p in root.glob('*/*/*'):
  if p.suffix.lower() not in ('.jpg','.jpeg','.png','.webp'):continue
  split,cls=p.relative_to(root).parts[:2];counts[split+'/'+cls]+=1;hashes[hashlib.sha256(p.read_bytes()).hexdigest()].append(str(p.relative_to(root)))
 duplicates=[v for v in hashes.values() if len(v)>1];overlap=[v for v in duplicates if len({p.split('/')[0] for p in v})>1]
 out={'status':'BLOCKED_DATA','counts':dict(counts),'uniqueImages':len(hashes),'duplicateGroups':len(duplicates),'crossSplitGroups':len(overlap),
      'crossSplitExamples':overlap,'source':'OpenCV synthetic generator ai-service/training/prepare_dataset.py',
      'missingYoloClass':'giup_viec','trainingPerformed':False,
      'requiredClasses':['dien_lanh','giup_viec','lam_vuon','sua_dien','sua_nuoc','thiet_bi','other_unclear'],
      'missingEvidence':['expert reviewed real category labels','source rights per image','group-disjoint independent validation and test','normal and out-of-catalog negatives'],
      'note':'Available real source/sign packs contain AI/source labels; not sufficient to relabel as an independent clean category benchmark.'}
 (ROOT/'docs/ai-object-recognition/evidence/category-dataset-audit.json').write_text(json.dumps(out,ensure_ascii=False,indent=2));print({k:out[k] for k in ['status','uniqueImages','duplicateGroups','crossSplitGroups','trainingPerformed']})
if __name__=='__main__':main()
