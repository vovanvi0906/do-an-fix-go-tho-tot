"""Offline CLIP catalog baseline: Sink presence recall, not exclusive image labels."""
import json
import time
from pathlib import Path
import torch
from PIL import Image
from .records import write_json


def load_catalog(docs):
    import clip_classifier as clip
    from transformers import CLIPModel, CLIPProcessor
    from recommendation.object_prompts import prompts_for, NON_VISUAL, NEGATIVE_PROMPTS
    clip._model=CLIPModel.from_pretrained(clip.MODEL_NAME,local_files_only=True).to('cpu').eval()
    clip._processor=CLIPProcessor.from_pretrained(clip.MODEL_NAME,local_files_only=True)
    catalog=json.loads((docs.parent/'catalog-snapshot.json').read_text())['payload']
    categories={c['id']:c['slug'] for c in catalog['categories']}
    targets=[dict(t,category=categories[t['categoryId']]) for t in catalog['targets'] if t['isActive'] and t['slug'] not in NON_VISUAL]
    embeddings=torch.cat([clip._embed_prompts(prompts_for(t['slug'],t)) for t in targets])
    negatives=torch.cat([clip._embed_prompts([p]) for p in NEGATIVE_PROMPTS])
    return clip,targets,embeddings,negatives


def score_image(clip,targets,embeddings,negatives,image,expected):
    feature=clip._encode_image(image)
    scores=(feature@embeddings.T)[0];indices=scores.argsort(descending=True).tolist()
    best,second=float(scores[indices[0]]),float(scores[indices[1]])
    rejected=float((feature@negatives.T).max())>=best
    candidates=[targets[i]['id'] for i in indices[:3] if float(scores[i])>=.20] if not rejected else []
    selected=bool(candidates) and best-second>=.01
    return {'top1Sink':bool(candidates and candidates[0] in expected),
            'top3Sink':bool(set(candidates)&expected),'recognized':selected,
            'selectedSink':bool(selected and candidates[0] in expected),'top3Targets':candidates}


def main():
    torch.set_num_threads(1)
    docs=Path('docs/ai-object-detection-implementation/recovery')
    manifest=json.loads((docs/'sink-dataset-manifest.json').read_text())
    ontology=json.loads((docs/'sink-ontology.json').read_text())
    expected={t['id'] for c in ontology['classes'] if c['name']=='sink' for t in c['relatedTargets']}
    clip,targets,embeddings,negatives=load_catalog(docs)
    records=[r for r in manifest['records'] if r['split'] in ['test','ood']]
    output=[]
    for row in records:
        started=time.monotonic()
        with Image.open(row['path']) as image:
            score=score_image(clip,targets,embeddings,negatives,image,expected)
        output.append(dict(score,id=row['id'],negative=row['negative'],latencyMs=(time.monotonic()-started)*1000))
    positive=[r for r in output if not r['negative']];negative=[r for r in output if r['negative']]
    result={'status':'MEASURED','catalogTargets':len(targets),'positiveImages':len(positive),'negativeImages':len(negative),
            'targetPresenceTop1':sum(r['top1Sink'] for r in positive)/len(positive),
            'targetPresenceTop3':sum(r['top3Sink'] for r in positive)/len(positive),
            'recognitionCoverage':sum(r['recognized'] for r in positive)/len(positive),
            'sinkAbsenceRejection':sum(not r['selectedSink'] for r in negative)/len(negative),
            'meanLatencyMs':sum(r['latencyMs'] for r in output)/len(output),
            'limitations':['Full images may contain other valid catalog targets; metrics measure Sink presence retrieval',
                           'Negatives verify absence of Sink only, not all catalog targets; no global unknown metric',
                           'Existing CLIP gates .20 cosine/.01 margin; no tuning on test; no YOLO score comparison'],
            'datasetVersion':manifest['version'],'records':output}
    write_json(docs/'clip-baseline.json',result)
    print(json.dumps({k:v for k,v in result.items() if k!='records'}))


if __name__=='__main__':
    main()
