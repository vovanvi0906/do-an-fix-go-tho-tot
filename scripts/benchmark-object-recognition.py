#!/usr/bin/env python3
"""Real local CPU inference. Exposed development comparisons, never production accuracy."""
import os
os.environ['HF_HUB_OFFLINE']='1'
os.environ['TRANSFORMERS_OFFLINE']='1'
import sys,json,time,hashlib,resource,statistics,math
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'ai-service'))
import torch,cv2
from ultralytics import YOLO
import clip_classifier as clip
from recommendation.category_classifier import evaluate_categories,fuse_category_scores
from recommendation.target_matcher import match_targets,select_target
from recommendation.catalog_manager import get_catalog_state
from recommendation.object_prompts import NON_VISUAL
OUT=ROOT/'docs/ai-object-recognition/evidence'

def summarize(rows):
    out={}
    for suite in sorted({r['suite'] for r in rows}):
        rs=[r for r in rows if r['suite']==suite];n=len(rs);ok=[r for r in rs if 'error' not in r];auto=[r for r in ok if r.get('picked')]
        conf={};per={}
        for r in ok:
            truth=' OR '.join(r['accept']);pred=r.get('picked') or 'ABSTAIN'
            conf.setdefault(truth,{});conf[truth][pred]=conf[truth].get(pred,0)+1
            for target in set(r['accept'])|({r['picked']} if r.get('picked') else set()):
                m=per.setdefault(target,{'TP':0,'FP':0,'FN':0})
                if target==r.get('picked'):m['TP' if target in r['accept'] else 'FP']+=1
                elif target in r['accept']:m['FN']+=1
        for m in per.values():
            m['precision']=m['TP']/(m['TP']+m['FP']) if m['TP']+m['FP'] else None
            m['recall']=m['TP']/(m['TP']+m['FN']) if m['TP']+m['FN'] else None
        lat=sorted(r['ms'] for r in ok)
        out[suite]={'n':n,'errors':n-len(ok),'rawTop1':sum(bool(r.get('ranking')) and r['ranking'][0] in r['accept'] for r in ok)/n if ok else None,
                    'top3':sum(bool(set(r.get('ranking',[])[:3]) & set(r['accept'])) for r in ok)/n if ok else None,
                    'autoCount':len(auto),'autoCorrect':sum(r['picked'] in r['accept'] for r in auto),
                    'autoWrong':sum(r['picked'] not in r['accept'] for r in auto),
                    'autoAccuracy':sum(r['picked'] in r['accept'] for r in auto)/len(auto) if auto else None,
                    'coverage':len(auto)/n,'unknown':sum(not r.get('ranking') for r in ok)/n,
                    'ambiguous':sum(bool(r.get('ranking')) and not r.get('picked') for r in ok)/n,
                    'p50Ms':statistics.median(lat) if lat else None,'p95Ms':lat[math.ceil(.95*len(lat))-1] if lat else None,
                    'perTargetSetMembership':per,'confusionAcceptSetToAutoPick':conf}
    return out

def main():
    torch.set_num_threads(2);start=time.perf_counter()
    if not clip.load_clip():raise RuntimeError('Local CLIP cache unavailable')
    yolo=YOLO(str(ROOT/'ai-service/weights/yolov8n-cls-fixgo.pt'))
    startup=(time.perf_counter()-start)*1000
    original=json.loads((OUT/'original-prompts.json').read_text())
    baseline=json.loads((OUT/'baseline-http.json').read_text())
    old={}
    for t in baseline['catalog']:
        slug=t['slug'];raw=t.get('aiPrompts') or [];generic=f"a photo of {slug.replace('-',' ')}"
        filtered=[p for p in raw if 'home appliance device' not in p and p!=generic]
        prompts=filtered or original['targets'].get(slug,{}).get('prompts') or raw
        old[slug]={'id':t['id'],'name':t['name'],'category':t['category']['slug'],'prompts':prompts}
    keys=list(old)
    oldemb=(keys,torch.cat([clip._embed_prompts(old[k]['prompts']) for k in keys]))
    oldcat=torch.cat([clip._embed_prompts(original['categories'][k]) for k in original['categories']])
    state=get_catalog_state();idtoslug={t['id']:t['slug'] for t in baseline['catalog']}
    variants={v:[] for v in ['global_original_prompts','global_identity_prompts','soft_clip_category','soft_clip_yolo_fusion']}
    # Fixed support weight for comparison (.01, same as existing cosine margin), not tuned by sweep.
    prior=.01
    for case in baseline['cases']:
        base={k:case[k] for k in ['id','suite','accept','image']}
        if 'error' in case:
            for v in variants:variants[v].append({**base,'error':case['error']})
            continue
        image=cv2.imread(case['image']);t=time.perf_counter();result=clip.predict_clip_full(image)
        if result is None:
            for v in variants:variants[v].append({**base,'error':'MODEL_UNAVAILABLE'})
            continue
        pred=yolo.predict(source=image,device='cpu',verbose=False)[0]
        yp={pred.names[i]:float(x) for i,x in enumerate(pred.probs.data.tolist())}
        cost=(time.perf_counter()-t)*1000
        fused,_=fuse_category_scores(result['category_probs'],yp,'')
        for variant in variants:
            t=time.perf_counter()
            meta,emb=(old,oldemb) if variant=='global_original_prompts' else (state['targets'],state['target_embeddings'])
            cs=result['category_probs'] if variant=='soft_clip_category' else fused if variant=='soft_clip_yolo_fusion' else None
            candidates=match_targets(result['img_feat'],None,meta,emb,category_scores=cs,prior_weight=prior if cs else 0,negative_similarity=result.get('negative_similarity'))
            chosen=select_target(candidates)
            variants[variant].append({**base,'sha256':case['sha256'],'ranking':[idtoslug.get(c['targetId'],c['targetId']) for c in candidates],
                                      'picked':idtoslug.get(chosen['targetId'],chosen['targetId']) if chosen else None,
                                      'candidates':candidates,'ms':cost+(time.perf_counter()-t)*1000})
    report={'scope':'EXPOSED_PRELIMINARY_AI_SOURCE_LABELS_NOT_PRODUCTION','negativePromptGate':'reject when strongest negative cosine >= best visual target cosine','startupMs':startup,
            'maxRssKiB':resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,'priorWeightComparison':prior,
            'gates':{'similarity':.2,'margin':.01},'nonVisual':sorted(NON_VISUAL),'summaries':{k:summarize(v) for k,v in variants.items()},'variants':variants,
            'clipRevision':getattr(clip._model.config,'_commit_hash',None),'catalogVersion':state['version'],'classifierSha256':hashlib.sha256((ROOT/'ai-service/weights/yolov8n-cls-fixgo.pt').read_bytes()).hexdigest(),
            'promptSourceSha256':hashlib.sha256((ROOT/'ai-service/recommendation/object_prompts.py').read_bytes()).hexdigest()}
    (OUT/'comparison.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
    print(json.dumps({k:{s:{m:v for m,v in x.items() if m not in ['perTargetSetMembership','confusionAcceptSetToAutoPick']} for s,x in y.items()} for k,y in report['summaries'].items()},ensure_ascii=False))
if __name__=='__main__':main()
