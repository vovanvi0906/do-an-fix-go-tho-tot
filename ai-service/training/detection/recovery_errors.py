"""Frozen-model error evidence only; no retuning after test disclosure."""
import json
from pathlib import Path
import torch
from .records import write_json
from .operating_metrics import predictions
from .recovery_sheets import sheet


def main():
    from ultralytics import YOLO
    torch.set_num_threads(2)
    root=Path('docs/ai-object-detection-implementation/recovery')
    manifest=json.loads((root/'sink-dataset-manifest.json').read_text())
    policy=json.loads((root/'sink-evaluation-policy.json').read_text())
    model=YOLO('.detector-data/experiments/sink-main-v1/weights/best.pt')
    negatives=[r for r in manifest['records'] if r['negative'] and r['split'] in ['test','ood']]
    measured=predictions(model,negatives,640)
    false=[]
    for row,pred in zip(negatives,measured):
        boxes=[]
        for b,score in zip(pred['boxes'],pred['scores']):
            if score>=policy['validationSelectedThreshold']:
                x1,y1,x2,y2=b
                boxes.append({'className':'sink','xywh':[(x1+x2)/2,(y1+y2)/2,x2-x1,y2-y1]})
        if boxes:
            false.append(dict(row,boxes=boxes,reason='Frozen model false positive, threshold .15',decision='ERROR_ANALYSIS_ONLY'))
    write_json(root/'ood-frozen-predictions.json',{'purpose':'Post-evaluation evidence; no tuning','records':measured})
    sheet(false,root/'evidence/ood-false-positives.jpg')
    sizes={s:[b['xywh'][2]*b['xywh'][3] for r in manifest['records'] if r['split']==s for b in r['boxes']] for s in ['train','val','test']}
    write_json(root/'box-scale-audit.json',{s:{'instances':len(a),'under1PercentArea':sum(v<.01 for v in a),'medianArea':sorted(a)[len(a)//2]} for s,a in sizes.items()})
    print(json.dumps({'falsePositiveImages':len(false)}))


if __name__=='__main__':main()
