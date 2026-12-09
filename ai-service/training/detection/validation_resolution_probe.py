"""Controlled 640/960 Validation probe with fixed weights/confidence/NMS and sample."""
import json
from pathlib import Path
import torch
from .audit_snapshot import write_snapshot
from .records import digest
from .operating_metrics import predictions, summarize


def main():
    from ultralytics import YOLO
    torch.set_num_threads(2)
    recovery = Path('docs/ai-object-detection-implementation/recovery')
    checkpoint = json.loads((recovery / 'checkpoint.json').read_text())
    selection = json.loads(Path(checkpoint['gpuSelectionLock']).read_text())
    weights = Path(selection['weights'])
    if digest(weights) != checkpoint['gpuBestPtSha256']:
        raise ValueError('CHECKPOINT_CHANGED')
    business = json.loads((recovery / 'codex-evidence/validation-business-hybrid.json').read_text())
    overlay = json.loads(Path('.detector-data/correction-proposals-v2/multiclass-v2-reviewed-overlay.json').read_text())
    ids = set(business['validationImageIds'])
    rows = [r for r in overlay['records'] if r['id'] in ids and r['split'] == 'val']
    model, results = YOLO(str(weights)), {}
    for size in [640, 960]:
        predicted = predictions(model, rows, size)
        small = [dict(r, truth=[b for b in r['truth'] if b['xywh'][2]*b['xywh'][3] < .02]) for r in predicted]
        # Overall predictions are retained in small-slice calculation: interpret recall only.
        results[str(size)] = {'overall': summarize(predicted, .35), 'smallTargetRecall': summarize(small, .35)['recall'],
                              'perClass': {cls: summarize(predicted, .35, cls) for cls in model.names.values()}}
    report = {'scope': 'VALIDATION_CONTROLLED_RESOLUTION_PROBE', 'modelSha256': digest(weights),
              'imageIds': sorted(ids), 'threshold': .35, 'nmsIou': .6, 'matchingIou': .5,
              'results': results, 'limitations': ['Fixed-threshold metrics are not AP', 'Provisional Validation annotations',
                                                 'Offline CPU latency, excludes loading and live app/backend',
                                                 'Not a v2 trained model; no holdout inference or production recommendation']}
    write_snapshot(recovery / 'codex-evidence/validation-resolution-probe.json', report)
    print(json.dumps({k: {f: v for f, v in r.items() if f != 'perClass'} for k, r in results.items()}, indent=2))


if __name__ == '__main__':
    main()
