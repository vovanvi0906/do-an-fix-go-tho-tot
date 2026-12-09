"""Fail closed until curated fresh images have complete labels, rights and lineage."""
import argparse
from collections import Counter
from datetime import datetime, timezone
import json
from pathlib import Path
from .records import digest, version
from .grouping import group_records
from .mc_validate import normalize_boxes
from .fresh_inventory import load_references


def blockers(curated, previous, classes):
    errors = []
    records = curated['records']
    if len({r['sha256'] for r in records}) != len(records):
        errors.append({'reason': 'DUPLICATE_FRESH_IMAGES'})
    for row in records:
        for field, required in [('reviewStatus', 'APPROVED_ALL_CLASSES'),
                                ('rightsStatus', 'VERIFIED'), ('independenceStatus', 'VERIFIED')]:
            if row.get(field) != required:
                errors.append({'id': row['id'], 'reason': field.upper() + '_REQUIRED'})
        if row['negative'] == bool(row['boxes']):
            errors.append({'id': row['id'], 'reason': 'NEGATIVE_BOX_CONFLICT'})
        _, fixed, box_errors = normalize_boxes(row['boxes'], set(classes))
        if fixed or box_errors or not row.get('lineage'):
            errors.append({'id': row['id'], 'reason': 'INVALID_BOXES_OR_MISSING_LINEAGE'})
    if any(row.get('modelInferencePerformed') for row in records) or curated.get('modelInferencePerformed'):
        errors.append({'reason': 'HOLDOUT_PREVIOUSLY_INFERRED'})
    for cls in classes:
        count = sum(any(b['className'] == cls for b in r['boxes']) for r in records)
        if count < 50:
            errors.append({'class': cls, 'reason': 'BELOW_50_REVIEWED_POSITIVE_IMAGES', 'count': count})
    if sum(r['negative'] for r in records) < 20:
        errors.append({'reason': 'BELOW_20_REVIEWED_NEGATIVES'})
    if not errors:
        grouped = group_records([dict(r, cohort='old') for r in previous]
                                + [dict(r, cohort='fresh') for r in records])
        old = {r['leakageGroup'] for r in grouped if r['cohort'] == 'old'}
        if any(r['cohort'] == 'fresh' and r['leakageGroup'] in old for r in grouped):
            errors.append({'reason': 'CROSS_COHORT_HASH_PIXEL_DHASH_OR_CREATOR_OVERLAP'})
    return errors


def lock_holdout(curated, previous, classes, output):
    errors = blockers(curated, previous, classes)
    if errors:
        return {'status': 'BLOCKED_NOT_LOCKED', 'blockers': errors, 'modelInferencePerformed': False}
    for row in curated['records']:
        if digest(row['path']) != row['sha256']:
            raise ValueError('CURATED_HOLDOUT_IMAGE_CHANGED')
    manifest = {'schema': 'fixgo.detector.fresh-holdout.v2', 'purpose': 'FINAL_INDEPENDENT_EVALUATION',
                'status': 'LOCKED', 'independentTestLocked': True, 'classes': classes,
                'lockedAt': datetime.now(timezone.utc).isoformat(), 'modelInferencePerformed': False,
                'records': [dict(row, split='ood' if row['negative'] else 'test') for row in curated['records']],
                'sources': curated.get('sources', [])}
    manifest['version'] = version(manifest)
    output = Path(output)
    output.parent.mkdir(parents=True, exist_ok=True)
    with output.open('x') as stream:
        stream.write(json.dumps(manifest, indent=2) + '\n')
    return manifest


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('curated_manifest', type=Path)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    recovery = Path('docs/ai-object-detection-implementation/recovery')
    training = json.loads((recovery / 'multiclass-dataset-manifest.json').read_text())
    previous, _ = load_references(recovery)
    result = lock_holdout(json.loads(args.curated_manifest.read_text()),
                          previous, training['classes'], args.output)
    print(json.dumps(result if result.get('blockers') else {'status': result['status']}, indent=2))
    if result.get('blockers'):
        raise SystemExit(2)


if __name__ == '__main__':
    main()
