"""Contract and real inference checks of the offline CLI, not extra accuracy samples."""
from common import *
import subprocess,time,resource

def main():
 lock=read(OUT/'evidence/selection-lock.json');final=read(OUT/'evidence/final-results.json')
 p=final['pipelines'][lock['selectedResearchCandidate']]['predictions']
 rows={r['id']:r for r in read(OUT/'evidence/library-manifest.json')['records'] if r['role']=='test'}
 positive=next(r for r in p if not r['negative'])
 unknown=next(r for r in p if not r['candidates'])
 scene=next(r for r in final['scene']['predictions'] if not r['negative'])
 results=[]
 for label,expected,is_scene in [('positive_contract',positive,False),('unknown_contract',unknown,False),('explicit_scene_scope_contract',scene,True)]:
  command=[str(ROOT/'ai-service/.venv-detector/bin/python'),str(OUT/'recognize.py'),str(ROOT/rows[expected['id']]['path'])]
  if is_scene:command+=['--scene']
  started=time.perf_counter();proc=subprocess.run(command,text=True,capture_output=True,cwd=ROOT,check=True)
  wall=time.perf_counter()-started;response=json.loads(proc.stdout)
  assert [r['targetId'] for r in response['candidates']]==expected['candidates']
  assert response['scope']=='RESEARCH_ONLY' and response['confirmationRequired'] is True and response['servicesQueried'] is False
  assert response['status']==('AWAIT_CUSTOMER_CONFIRMATION' if expected['candidates'] else 'UNKNOWN')
  assert response['manualPickerRequired']==(not bool(expected['candidates']))
  assert response['pipelineVersion']==sha(OUT/'evidence/selection-lock.json')
  results.append({'case':label,'testId':expected['id'],'coldProcessWallSeconds':wall,'response':response})
 save(OUT/'evidence/real-inference-smoke.json',{'status':'PASS','scope':'offline CLI only; selected already-disclosed test examples used solely for contract parity; no new quality evidence',
  'cases':results,'childPeakRssKiB':resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss,'servingApiTested':False})
 print('PASS offline CLI real inference, 3 cases',flush=True)

if __name__=='__main__':main()
