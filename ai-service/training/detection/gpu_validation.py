"""Comparable validation AP and fixed-threshold matching for imported checkpoints."""
from pathlib import Path
from ultralytics import YOLO
from .records import digest
from .operating_metrics import predictions, summarize


def validate_checkpoint(weights, manifest, dataset, output):
    model = YOLO(str(weights))
    if model.task != 'detect' or list(model.names.values()) != manifest['classes']:
        raise ValueError('VALIDATION_MODEL_MAPPING_MISMATCH')
    metrics = model.val(data=str(dataset / 'data.yaml'), split='val', imgsz=640,
                        conf=.001, iou=.6, device='cpu', batch=2, workers=0,
                        project=str(output), name='ap', plots=False, verbose=False)
    rows = predictions(model, [r for r in manifest['records'] if r['split'] == 'val'], 640)
    grid = []
    for threshold in [.15, .2, .25, .3, .35, .4, .45, .5, .6]:
        per_class = {name: summarize(rows, threshold, name) for name in manifest['classes']}
        grid.append({'threshold': threshold, 'perClass': per_class,
                     'micro': summarize(rows, threshold),
                     'macroF1': sum(r['f1'] for r in per_class.values()) / len(per_class)})
    selected = max(grid, key=lambda r: (r['macroF1'], r['micro']['precision'], r['threshold']))
    return {'weights': str(Path(weights).resolve()), 'modelSha256': digest(weights),
            'selectionSplit': 'val', 'imageSize': 640, 'nmsIou': .6, 'matchingIou': .5,
            'datasetVersion': manifest['version'], 'macroAP50': float(metrics.box.map50),
            'macroAP5095': float(metrics.box.map), 'selected': selected, 'grid': grid}
