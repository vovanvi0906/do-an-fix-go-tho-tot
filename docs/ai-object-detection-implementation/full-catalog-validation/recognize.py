"""Offline research CLI; no app/server route, no automatic service recommendation."""
from evaluate import *
from PIL import Image

def main():
 import argparse
 p=argparse.ArgumentParser();p.add_argument('image');p.add_argument('--scene',action='store_true');a=p.parse_args()
 manifest,descriptor,prompt,v,ids,index=setup();lock=read(OUT/'evidence/selection-lock.json')
 for path,h in lock['criticalFiles'].items():assert sha(ROOT/path)==h
 assert descriptor['version']==lock['indexVersion']
 assert sha(OUT/'evidence/library-manifest.json')==lock['manifestSha256']
 path=Path(a.image).resolve()
 with Image.open(path) as im:w,h=im.size
 row={'id':'offline-input','path':str(path),'boxXYXY':[0,0,w,h],'targetId':None,'negative':False}
 f,ms=encoder.image_embedding(row);values,cost,reject=scores(f[None,:],v,index,lock['fusionScales'],lock['fusionAlpha'],lock['selectedReferenceAggregation'])
 name=lock['selectedResearchCandidate'];score=values[name];policy=lock['policies'][name];negative=reject[name]
 if a.scene:
  name='S_scene';assert lock['scenePolicy']
  sceneids=lock['sceneTargetIds'];score=values['C_subtype_prompt'][:,[ids.index(t) for t in sceneids]]
  ids=sceneids;policy=lock['scenePolicy'];negative=reject['C_subtype_prompt']
 result=predictions(score,negative,[row],ids,policy,[ms],cost.get(name,0))[0]
 ontology=read(OUT/'visual-ontology.json');targets={t['targetId']:t for t in ontology['targets']}
 print(json.dumps({'scope':'RESEARCH_ONLY','pipelineVersion':sha(OUT/'evidence/selection-lock.json'),
  'candidate':name,'status':'AWAIT_CUSTOMER_CONFIRMATION' if result['candidates'] else 'UNKNOWN',
  'candidates':[{'targetId':t,'nameVi':targets[t]['nameVi']} for t in result['candidates']],
  'confirmationRequired':True,'manualPickerRequired':not bool(result['candidates']),'latencyMs':result['latencyMs'],
  'servicesQueried':False,'note':'After explicit confirmation, serving application must query current DB by UUID; this offline CLI creates no order and queries no services.'},ensure_ascii=False,indent=2))

if __name__=='__main__':main()
