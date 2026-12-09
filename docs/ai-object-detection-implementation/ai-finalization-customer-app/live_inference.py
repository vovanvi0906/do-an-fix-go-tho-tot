"""HTTP contract checks on calibration/reference only; no independent benchmark."""
import json,io,time,urllib.request,uuid
from pathlib import Path
from PIL import Image
OUT=Path(__file__).resolve().parent
ROOT=OUT.parents[2]
def post_image(raw):
    boundary='fixgo-'+uuid.uuid4().hex
    body=('--'+boundary+'\r\nContent-Disposition: form-data; name="file"; filename="fixture.jpg"\r\nContent-Type: image/jpeg\r\n\r\n').encode()+raw+('\r\n--'+boundary+'--\r\n').encode()
    req=urllib.request.Request('http://127.0.0.1:8000/ai/v2/diagnose',body,{'Content-Type':'multipart/form-data; boundary='+boundary})
    start=time.perf_counter()
    with urllib.request.urlopen(req,timeout=45) as response:result=json.load(response)
    return {'response':result,'httpWallMs':(time.perf_counter()-start)*1000}
def main():
    prior=ROOT/'docs/ai-object-detection-implementation/full-catalog-validation/evidence'
    manifest=json.loads((prior/'library-manifest.json').read_text())['records']
    row=next(r for r in manifest if r['role']=='calibration' and not r['negative'])
    actual=post_image((ROOT/row['path']).read_bytes());response=actual['response']
    assert response['requiresConfirmation'] is True and response['confidence'] is None
    assert 'suggestedServiceId' not in response
    cases={'calibration_photo':actual|{'recordId':row['id'],'role':row['role']}}
    for name,color,expected in [('dark',0,'IMAGE_TOO_DARK'),('blur',127,'IMAGE_TOO_BLURRY')]:
        stream=io.BytesIO();Image.new('RGB',(128,128),(color,color,color)).save(stream,format='JPEG')
        result=post_image(stream.getvalue())
        assert result['response']['recognitionStatus']=='INVALID_IMAGE' and result['response']['notes']==expected
        cases[name]=result
    report={'status':'PASS','kind':'REAL_RUNNING_AI_HTTP_CONTRACT','scope':'RESEARCH_ONLY','freshAccuracyClaim':False,
            'publishedFinalTestRead':False,'phoneCameraUsed':False,'cases':cases}
    (OUT/'evidence/live-inference.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    print('PASS: real AI HTTP calibration photo and two synthetic quality fixtures; no new accuracy metric')
if __name__=='__main__':main()
