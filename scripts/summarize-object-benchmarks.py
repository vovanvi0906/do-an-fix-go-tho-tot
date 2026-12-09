#!/usr/bin/env python3
import importlib.util,json,pathlib
ROOT=pathlib.Path(__file__).resolve().parents[1];E=ROOT/'docs/ai-object-recognition/evidence'
def main():
 spec=importlib.util.spec_from_file_location('object_bench',ROOT/'scripts/benchmark-object-recognition.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
 old=json.loads((E/'baseline-http.json').read_text());ids={t['id']:t['slug'] for t in old['catalog']};out={}
 for name in ['baseline-http','final-http']:
  d=json.loads((E/(name+'.json')).read_text());rows=[]
  for r in d['cases']:
   rec={k:r[k] for k in ['id','suite','accept','image']}
   if 'error' in r:rec['error']=r['error']
   else:
    v=r['result'];rec.update(ranking=[ids.get(c['targetId'],c['targetId']) for c in v.get('targetCandidates',[])],picked=ids.get(v.get('suggestedTargetId'),v.get('suggestedTargetId')),ms=r['ms'])
   rows.append(rec)
  out[name]=m.summarize(rows)
 (E/'http-summary.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
 print(json.dumps({k:{m:v for m,v in s['real_roboflow_ai_labeled'].items() if m not in ['perTargetSetMembership','confusionAcceptSetToAutoPick']} for k,s in out.items()}))
if __name__=='__main__':main()
