"""Offline Validation-only business comparison; no serving or holdout access."""
import json
import time
from pathlib import Path
from PIL import Image
import torch
from .audit_snapshot import write_snapshot
from .business_metrics import business_summary
from .comparison_retrieval import detection_targets, retrieval_row
from .hybrid_crop_review import verify_crops
from .records import digest, version
from .recovery_baseline import load_catalog, score_image

RECOVERY = Path('docs/ai-object-detection-implementation/recovery')


def validation_rows(records, classes):
    chosen = {}
    eligible = [r for r in records if r['split'] == 'val' and r.get('commercialEligible')]
    for cls in classes:
        pool = sorted((r for r in eligible if any(b['className'] == cls for b in r['boxes'])), key=lambda r: r['sha256'])
        chosen.update({r['id']: r for r in pool[:8]})
    chosen.update({r['id']: r for r in eligible if r['negative']})
    return list(chosen.values())


def compare(rows, mapping, weights):
    from ultralytics import YOLO
    clip, targets, embeddings, negatives = load_catalog(RECOVERY)
    target_mapping = {c['canonicalName']: {t['targetId'] for t in c['targets']} for c in mapping['classes']}
    allowed = set().union(*target_mapping.values())
    indices = [i for i, t in enumerate(targets) if t['id'] in allowed]
    targets, embeddings = [targets[i] for i in indices], embeddings[indices]
    detector = YOLO(str(weights))
    if detector.task != 'detect' or list(detector.names.values()) != list(target_mapping):
        raise ValueError('BUSINESS_DETECTION_MAPPING_MISMATCH')
    output = {name: [] for name in ['clip', 'yolo', 'hybrid_crop_verify']}
    for row in rows:
        expected = set().union(*(target_mapping[b['className']] for b in row['boxes']))
        started = time.monotonic()
        with Image.open(row['path']) as raw:
            image = raw.convert('RGB')
        decode_ms = (time.monotonic() - started) * 1000
        started = time.monotonic()
        clip_score = score_image(clip, targets, embeddings, negatives, image, expected)
        ranked = clip_score['top3Targets'] if clip_score['recognized'] else []
        output['clip'].append(retrieval_row(row, ranked, expected, decode_ms + (time.monotonic()-started)*1000))
        started = time.monotonic()
        result = detector.predict(image, conf=.35, iou=.6, imgsz=640, device='cpu', verbose=False)[0]
        yolo_ms = (time.monotonic() - started) * 1000
        output['yolo'].append(retrieval_row(row, detection_targets(result, detector.names, target_mapping), expected, decode_ms+yolo_ms))
        started = time.monotonic()
        ranked = verify_crops(result, image, detector.names, target_mapping, clip, targets, embeddings, negatives)
        output['hybrid_crop_verify'].append(retrieval_row(row, ranked, expected, decode_ms+yolo_ms+(time.monotonic()-started)*1000))
    return output


def main():
    torch.set_num_threads(2)
    checkpoint = json.loads((RECOVERY / 'checkpoint.json').read_text())
    selection = json.loads(Path(checkpoint['gpuSelectionLock']).read_text())
    weights = Path(selection['weights'])
    if digest(weights) != checkpoint['gpuBestPtSha256']:
        raise ValueError('GPU_CHECKPOINT_CHANGED')
    mapping = json.loads((RECOVERY / 'multiclass-class-mapping.json').read_text())
    overlay = json.loads(Path('.detector-data/correction-proposals-v2/multiclass-v2-reviewed-overlay.json').read_text())
    rows = validation_rows(overlay['records'], [c['canonicalName'] for c in mapping['classes']])
    output = compare(rows, mapping, weights)
    services = json.loads((RECOVERY / 'codex-evidence/target-services-readonly.json').read_text())
    service_map = {r['targetId']: [s for s in r['services'] if s['isActive']] for r in services}
    report = {'scope': 'VALIDATION_DIAGNOSTIC_NOT_FINAL_ACCEPTANCE', 'modelSha256': digest(weights),
              'validationImageIds': [r['id'] for r in rows], 'sampleVersion': version(rows),
              'policy': 'Fixed existing CLIP .20/.01/negative prompts; YOLO .35/NMS.6/640; crop top10 verifies same class',
              'targetUniverse': 'Shared ten mapped targets; differs from full-catalog serving CLIP',
              'limitations': ['Validation annotations remain provisional', 'Static read-only DB snapshot, no live service/API/UI measurement',
                             'Human confirmation rate and live E2E latency unavailable', 'Only two negative images; unknown rejection cannot qualify release',
                             'No model activation or detection-gate replacement'],
              'summary': {k: business_summary(v, service_map) for k, v in output.items()}, 'records': output}
    write_snapshot(RECOVERY / 'codex-evidence/validation-business-hybrid.json', report)
    print(json.dumps(report['summary'], indent=2))


if __name__ == '__main__':
    main()
