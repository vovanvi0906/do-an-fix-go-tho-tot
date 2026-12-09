"""Validation-only metrics and portable export, independent of Test/OOD."""
import csv
import json
import shutil
from pathlib import Path
from ultralytics import YOLO
from colab_integrity import digest
from operating_metrics import summarize


def validation_predictions(model, data_root, classes):
    rows = []
    for image in sorted((data_root / 'images/val').glob('*')):
        label = data_root / 'labels/val' / (image.stem + '.txt')
        truth = []
        for line in label.read_text().splitlines():
            cid, *box = map(float, line.split())
            truth.append({'className': classes[int(cid)], 'xywh': box})
        result = model.predict(str(image), conf=0.15, iou=0.6, imgsz=640,
                               device=0, verbose=False)[0]
        rows.append({'id': image.stem, 'negative': not truth, 'truth': truth,
                     'boxes': result.boxes.xyxyn.tolist(), 'scores': result.boxes.conf.tolist(),
                     'classes': [classes[int(c)] for c in result.boxes.cls.tolist()],
                     'latencyMs': sum(result.speed.values())})
    return rows


def validate(run, data_root, data_yaml, classes):
    model = YOLO(str(run / 'weights/best.pt'))
    metrics = model.val(data=str(data_yaml), split='val', imgsz=640, conf=0.001,
                        iou=0.6, device=0, plots=True, project=str(run), name='validation')
    rows = validation_predictions(model, data_root, classes)
    grid = []
    for threshold in [0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.6]:
        per_class = {c: summarize(rows, threshold, c) for c in classes}
        grid.append({'threshold': threshold, 'micro': summarize(rows, threshold),
                     'macroF1': sum(v['f1'] for v in per_class.values()) / len(classes),
                     'perClass': per_class})
    selected = max(grid, key=lambda r: (r['macroF1'], r['micro']['precision'], r['threshold']))
    policy = {'selectionSplit': 'val', 'finalEvaluationPerformed': False, 'approved': False,
              'modelSha256': digest(run / 'weights/best.pt'), 'imageSize': 640, 'nmsIou': 0.6,
              'matchingIou': 0.5, 'selected': selected, 'grid': grid,
              'macroAP50': float(metrics.box.map50), 'macroAP5095': float(metrics.box.map),
              'perClassAP': {classes[int(cid)]: {'AP50': float(metrics.box.ap50[i]),
                             'AP5095': float(metrics.box.ap[i])}
                             for i, cid in enumerate(metrics.box.ap_class_index)}}
    (run / 'validation-policy.json').write_text(json.dumps(policy, indent=2))
    return policy


def export_run(run, package, output):
    run, package, output = Path(run), Path(package), Path(output)
    for name in ['weights/best.pt', 'weights/last.pt', 'results.csv', 'args.yaml',
                 'runtime.json', 'validation-policy.json']:
        if not (run / name).is_file():
            raise ValueError('EXPORT_MISSING: ' + name)
    if (run / 'provenance.json').is_file():
        raw_prov = (run / 'provenance.json').read_text()
        if raw_prov.lstrip().startswith('{') and json.loads(raw_prov) != json.loads((package / 'provenance.json').read_text()):
            raise ValueError('EXPORT_PROVENANCE_MISMATCH')
    elif not (package / 'provenance.json').is_file():
        raise ValueError('EXPORT_MISSING: provenance.json')
    output.mkdir(parents=True, exist_ok=False)
    shutil.copytree(run, output / 'run', ignore=shutil.ignore_patterns('epoch*.pt', '*.partial'))
    if not (output / 'run/provenance.json').is_file():
        shutil.copy2(package / 'provenance.json', output / 'run/provenance.json')
    for name in ['gpu-config.json', 'provenance.json', 'class-mapping.json', 'dataset-manifest.json']:
        shutil.copy2(package / name, output / name)
    with (run / 'results.csv').open() as source:
        epochs = len(list(csv.DictReader(source)))
    inventory = {str(p.relative_to(output)): digest(p) for p in output.rglob('*') if p.is_file()}
    (output / 'export-manifest.json').write_text(json.dumps({
        'status': 'EXPERIMENTAL_UNREVIEWED', 'epochsRecorded': epochs,
        'finalTestPerformed': False, 'files': inventory}, indent=2))
    return shutil.make_archive(str(output), 'zip', output)
