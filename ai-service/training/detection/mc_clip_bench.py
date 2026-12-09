"""Shared target-universe/top-k benchmark; historical Test v1 is not a fresh holdout."""
import argparse
import json
import random
import time
from pathlib import Path
from PIL import Image
from .records import digest, write_json
from .recovery_baseline import load_catalog, score_image
from .comparison_retrieval import detection_targets, retrieval_row, retrieval_summary


def pick_shared(manifest, per_cls=20, ood_n=50, seed=42):
    rng, chosen = random.Random(seed), {}
    for cls in manifest['classes']:
        pool = [r for r in manifest['records'] if r['split'] == 'test'
                and any(b['className'] == cls for b in r['boxes'])]
        rng.shuffle(pool)
        chosen.update({r['id']: r for r in pool[:per_cls]})
    ood = [r for r in manifest['records'] if r['split'] == 'ood']
    rng.shuffle(ood)
    return list(chosen.values()), ood[:ood_n]


def compare(weights, threshold, mapping, manifest, rec_dir):
    from ultralytics import YOLO
    targets_by_class = {c['canonicalName']: {t['targetId'] for t in c['targets']}
                        for c in mapping['classes']}
    allowed = set().union(*targets_by_class.values())
    clip, targets, embeddings, negatives = load_catalog(rec_dir)
    indices = [i for i, t in enumerate(targets) if t['id'] in allowed]
    targets, embeddings = [targets[i] for i in indices], embeddings[indices]
    if {t['id'] for t in targets} != allowed:
        raise ValueError('CLIP_TARGET_UNIVERSE_MISMATCH')
    detector = YOLO(str(weights))
    if detector.task != 'detect' or list(detector.names.values()) != manifest['classes']:
        raise ValueError('DETECTOR_MAPPING_MISMATCH')
    positive, negative = pick_shared(manifest)
    output = {'clip': [], 'yolo': []}
    for row in positive + negative:
        expected = {t for b in row['boxes'] for t in targets_by_class[b['className']]}
        started = time.monotonic()
        with Image.open(row['path']) as image:
            score = score_image(clip, targets, embeddings, negatives, image, expected)
        candidates = score['top3Targets'] if score['recognized'] else []
        output['clip'].append(retrieval_row(row, candidates, expected, (time.monotonic()-started)*1000))
        started = time.monotonic()
        result = detector.predict(row['path'], conf=threshold, iou=0.6, imgsz=640,
                                  device='cpu', verbose=False)[0]
        candidates = detection_targets(result, detector.names, targets_by_class)
        output['yolo'].append(retrieval_row(row, candidates, expected, (time.monotonic()-started)*1000))
    return {'datasetVersion': manifest['version'], 'mappingVersion': mapping['version'],
            'modelSha256': digest(weights), 'candidateTargetIds': sorted(allowed),
            'scope': 'HISTORICAL_TEST_V1_NOT_FRESH_FINAL_EVALUATION',
            'definition': 'Any expected target in accepted unique target ranking at k=1 or k=3; shared 10-target universe',
            'operatingPolicies': {'clip': 'existing cosine>=.20, negative-prompt rejection, top1 margin>=.01',
                                  'yolo': {'validationSelectedConfidence': threshold, 'nmsIou': 0.6}},
            'latencyMethod': 'CPU wall time including image decode/preprocessing; excludes model loading; no warmup',
            'limitations': ['Target retrieval is not box AP or exclusive single-label accuracy',
                           'OOD labels are relative to the ten supported visual identities',
                           'Model-specific confidence scales differ; policies are fixed before evaluation',
                           'No claim of equivalence to full-catalog serving CLIP; candidate pool is restricted'],
            'summary': {name: retrieval_summary(rows) for name, rows in output.items()}, 'records': output}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--policy', required=True)
    parser.add_argument('--out', required=True)
    args = parser.parse_args()
    rec = Path('docs/ai-object-detection-implementation/recovery')
    manifest = json.loads((rec / 'multiclass-dataset-manifest.json').read_text())
    mapping = json.loads((rec / 'multiclass-class-mapping.json').read_text())
    policy = json.loads(Path(args.policy).read_text())
    weights = Path(policy['modelPath'])
    if digest(weights) != policy['validationSelectedModelSha256']:
        raise ValueError('VALIDATION_SELECTED_MODEL_REQUIRED')
    report = compare(weights, policy['validationSelectedThreshold'], mapping, manifest, rec)
    write_json(Path(args.out), report)
    print(json.dumps(report['summary'], indent=2))


if __name__ == '__main__':
    main()
