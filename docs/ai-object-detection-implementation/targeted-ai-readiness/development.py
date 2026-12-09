"""Calibration-only framing ablation. Never opens a test image or test features."""
import os
os.environ.update(HF_HUB_OFFLINE='1', TRANSFORMERS_OFFLINE='1', YOLO_AUTOINSTALL='false')
from common import *
import time
import numpy as np

def main():
    import torch
    from PIL import Image, ImageOps, ImageStat
    from transformers import CLIPModel, CLIPProcessor
    torch.set_num_threads(2)
    manifest=read(PRIOR/'evidence/library-manifest.json'); rows=[r for r in manifest['records'] if r['role']=='calibration']
    assert rows and all(r['role']=='calibration' for r in rows)
    pm=read(PRIOR/'evidence/prompt-manifest.json'); vectors=np.load(ROOT/pm['vectorsPath'],allow_pickle=False)
    assert sha(ROOT/pm['vectorsPath'])==pm['vectorsSha256']
    lock=read(PRIOR/'evidence/selection-lock.json'); policy=lock['policies']['A_calibrated']; ids=pm['targetIds']
    cache=np.load(ROOT/'.detector-data/full-catalog-validation/calibration-features.npz',allow_pickle=False)
    assert list(cache['ids'])==[r['id'] for r in rows]
    processor=CLIPProcessor.from_pretrained('openai/clip-vit-base-patch32',local_files_only=True)
    model=CLIPModel.from_pretrained('openai/clip-vit-base-patch32',local_files_only=True).cpu().eval()
    features=[];lat=[];quality=[];native_parity=None
    for i,r in enumerate(rows):
        assert sha(ROOT/r['path'])==r['sha256']
        with Image.open(ROOT/r['path']) as im:
            im=im.convert('RGB').crop(r['boxXYXY'])
            gray=ImageOps.grayscale(im);stats=ImageStat.Stat(gray)
            quality.append({'id':r['id'],'width':im.width,'height':im.height,'brightnessMean':stats.mean[0],
                            'contrastStd':stats.stddev[0],'adjudicatedQualityLabel':None})
            if i==0:
                with torch.inference_mode():
                    z=model.get_image_features(**processor(images=im,return_tensors='pt'))
                    z=z.pooler_output if hasattr(z,'pooler_output') else z
                    z=torch.nn.functional.normalize(z,dim=-1)[0].cpu().numpy()
                native_parity=bool(np.allclose(z,cache['features'][0],atol=1e-5))
                assert native_parity
            start=time.perf_counter()
            # Fixed mean-color letterbox preserves the entire customer frame. No GT crop/localizer.
            padded=ImageOps.pad(im,(max(im.size),max(im.size)),color=(123,117,104))
            with torch.inference_mode():
                z=model.get_image_features(**processor(images=padded,return_tensors='pt'))
                z=z.pooler_output if hasattr(z,'pooler_output') else z
                z=torch.nn.functional.normalize(z,dim=-1)[0].cpu().numpy()
            features.append(z);lat.append((time.perf_counter()-start)*1000)
        if (i+1)%40==0: print('Calibration framing',i+1,flush=True)
    def evaluate(f,latencies):
        scores=f@vectors['baseline'].T;negative=(f@vectors['negative'].T).max(1)
        predictions=[]
        for i,r in enumerate(rows):
            order=np.argsort(-scores[i])[:3];best=scores[i,order[0]];margin=best-scores[i,order[1]]
            accepted=best>=policy['threshold'] and margin>=policy['margin'] and negative[i]<best
            c=[ids[j] for j in order if scores[i,j]>=policy['threshold']] if accepted else []
            predictions.append({'id':r['id'],'negative':r['negative'],'expectedTargetId':r['targetId'],'candidates':c})
        pos=[r for r in predictions if not r['negative']];ood=[r for r in predictions if r['negative']];acc=[r for r in predictions if r['candidates']]
        correct=sum(r['candidates'][:1]==[r['expectedTargetId']] for r in pos);wrong=len(acc)-correct
        return {'positiveImages':len(pos),'oodImages':len(ood),'correctAcceptedTop1':correct,'wrongAcceptedTop1':wrong,
          'precision':correct/len(acc) if acc else None,'coverage':sum(bool(r['candidates']) for r in pos)/len(pos),
          'oodFpr':sum(bool(r['candidates']) for r in ood)/len(ood),'utilityCorrectMinus2Wrong':correct-2*wrong,
          'p95CpuMs':float(np.percentile(latencies,95)),'predictions':predictions}
    baseline=evaluate(cache['features'],cache['latency']);padded=evaluate(np.stack(features),lat)
    # No threshold search; fixed existing calibration point. Keep simpler native unless utility improves,
    # coverage >=50% and OOD does not worsen on this reused development/calibration pool.
    choose=padded['utilityCorrectMinus2Wrong']>baseline['utilityCorrectMinus2Wrong'] and padded['coverage']>=.5 and padded['oodFpr']<=baseline['oodFpr']
    result={'scope':'RESEARCH_ONLY','split':'previous calibration reused as DEVELOPMENT_ONLY; NOT independent',
      'motivation':'Center crop may omit off-center identity: hypothesis, not proven test failure cause',
      'model':'existing local CLIP ViT-B/32','nativeCacheParity':native_parity,'policy':policy,
      'native':baseline,'letterbox':padded,'qualityDiagnostics':quality,
      'qualityGateChange':False,'qualityReason':'No adjudicated quality labels: no blur/light cutoff invented',
      'selectedFraming':'letterbox' if choose else 'native_center_crop','testPixelsOpened':0,'testFeaturesOpened':0,
      'freshIndependentEvaluation':'BLOCKED_NO_FRESH_REVIEWED_POOL','productionClaim':False}
    save('evidence/development-experiment.json',result)
    save('evidence/candidate-lock.json',{'scope':'RESEARCH_ONLY','framing':result['selectedFraming'],'policy':policy,
      'experimentSha256':sha(OUT/'evidence/development-experiment.json'),'codeSha256':sha(Path(__file__)),
      'parentSelectionSha256':sha(PRIOR/'evidence/selection-lock.json'),'promptSha256':pm['vectorsSha256'],
      'eligibleForApp':False,'independentTestPerformed':False,'trainingPerformed':False})
    print(json.dumps({k:result[k] for k in ['selectedFraming','nativeCacheParity','freshIndependentEvaluation']}))
if __name__=='__main__':main()
