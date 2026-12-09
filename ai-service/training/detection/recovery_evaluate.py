"""Select confidence solely on validation, freeze policy, then measure locked test once."""
import json
from pathlib import Path
import torch
from .records import digest,write_json
from .operating_metrics import predictions,summarize
from .evaluate import evaluate


def select_policy(model,manifest,weights,docs):
    val=predictions(model,[r for r in manifest['records'] if r['split']=='val'],640)
    grid=[dict(threshold=t,**summarize(val,t,'sink')) for t in [.1,.15,.2,.25,.3,.4,.5,.6,.7,.8,.9]]
    selected=max(grid,key=lambda r:(r['f1'],r['precision'],r['threshold']))
    policy={'approved':False,'businessMappingAcceptanceVerified':True,
            'validationSelectedThreshold':selected['threshold'],'validationSelectedModelSha256':digest(weights),
            'imageSize':640,'minimumTestNegatives':20,'maximumFalsePositiveImageRate':.05,
            'perClassMinimum':{'precision':.85,'recall':.80,'mAP50':.85,'mAP50_95':.60},
            'thresholdSelection':'Maximum validation F1 at IoU .5; ties precision then higher confidence',
            'acceptanceCriteriaStatus':'PROPOSED_NOT_USER_APPROVED'}
    write_json(docs/'validation-threshold-selection.json',{'selected':selected,'grid':grid,'predictions':val})
    write_json(docs/'sink-evaluation-policy.json',policy)
    return policy


def main():
    from ultralytics import YOLO
    torch.set_num_threads(2)
    docs=Path('docs/ai-object-detection-implementation/recovery')
    manifest=json.loads((docs/'sink-dataset-manifest.json').read_text())
    weights=Path('.detector-data/experiments/sink-main-v1/weights/best.pt').resolve()
    model=YOLO(str(weights))
    if model.task!='detect' or list(model.names.values())!=['sink']:
        raise ValueError('CHECKPOINT_TASK_OR_CLASSES_MISMATCH')
    policy=select_policy(model,manifest,weights,docs)
    result=evaluate(weights,Path('.detector-data/recovery/sink-yolo-v1'),manifest,policy,docs/'sink-test-v1')
    print(json.dumps(result))


if __name__=='__main__':main()
