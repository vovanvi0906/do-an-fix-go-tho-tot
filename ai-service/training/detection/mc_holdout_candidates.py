"""Acquire model-blind fresh candidates; completeness review required before final lock."""
import json
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import boto3
from botocore import UNSIGNED
from botocore.config import Config
from .mc_sources_oi import load_oi_data, make_oi_row
from .mc_fetch import fetch_one
from .mc_validate import validate_row
from .grouping import group_records
from .records import digest, resources
from .mc_sheets import make_sheet


def select_candidates(previous, per_class=50):
    creators, negatives, boxes, invalid = load_oi_data()
    used_ids = {r.get('imageId', r['id']) for r in previous}
    used_authors = {r.get('authorUrl') for r in previous if r.get('authorUrl')}
    selected, counts = {}, Counter()
    for key in sorted(boxes):
        if key not in creators or key[1] in used_ids or creators[key][0] in used_authors:
            continue
        classes = {b['className'] for b in boxes[key]}
        if not any(counts[c] < per_class for c in classes):
            continue
        selected[key] = make_oi_row(*key, creators[key], boxes[key], False, False)
        counts.update(classes)
    for key in sorted(negatives):
        if (len([r for r in selected.values() if r['negative']]) >= 50):
            break
        if (key not in creators or key in boxes or key in invalid or key in selected
                or key[1] in used_ids or creators[key][0] in used_authors):
            continue
        if len(negatives[key]) >= 2:
            selected[key] = make_oi_row(*key, creators[key], [], True, False)
    return list(selected.values())


def acquire(rows, output, allowed):
    resources(output, planned_bytes=len(rows) * 5 * 1024**2)
    images = output / 'images'
    images.mkdir(exist_ok=True)
    s3 = boto3.client('s3', region_name='us-east-1', config=Config(
        signature_version=UNSIGNED, connect_timeout=10, read_timeout=20,
        retries={'max_attempts': 1}, max_pool_connections=6))
    valid, rejected = [], []
    with ThreadPoolExecutor(max_workers=6) as executor:
        for row in executor.map(lambda r: fetch_one(r, images, s3), rows):
            accepted, issue = validate_row(row, allowed, set(), set())
            (valid if accepted else rejected).append(accepted or issue)
    return valid, rejected


def main():
    rec = Path('docs/ai-object-detection-implementation/recovery')
    output = Path('.detector-data/fresh-holdout-v2-candidates')
    output.mkdir(exist_ok=True)
    manifest = json.loads((rec / 'multiclass-dataset-manifest.json').read_text())
    previous = manifest['records'] + json.loads((rec / 'sink-dataset-manifest.json').read_text())['records']
    rows = select_candidates(previous)
    valid, rejected = acquire(rows, output, set(manifest['classes']))
    grouped = group_records([dict(r, cohort='previous') for r in previous]
                            + [dict(r, cohort='fresh') for r in valid])
    old_groups = {r['leakageGroup'] for r in grouped if r['cohort'] == 'previous'}
    fresh = [r for r in grouped if r['cohort'] == 'fresh' and r['leakageGroup'] not in old_groups]
    checksums = {str(Path(r['path']).relative_to(output.resolve())): digest(r['path']) for r in fresh}
    report = {'status': 'REVIEW_REQUIRED_NOT_FINAL_LOCKED', 'modelInferencePerformed': False,
              'sources': ['https://storage.googleapis.com/openimages/web/download_v7.html'],
              'positiveCounts': dict(Counter(b['className'] for r in fresh for b in
                  {b['className']: b for b in r['boxes']}.values())),
              'negativeCandidates': sum(r['negative'] for r in fresh), 'records': fresh,
              'nearDuplicateRejected': len(valid) - len(fresh), 'downloadOrStructureRejected': rejected,
              'checksums': checksums, 'missingClasses': ['air_conditioner'],
              'blockers': ['Per-image all-class completeness review pending; negatives only have partial absence labels',
                           'Cross-source creator/augmentation lineage cannot be fully established from COCO metadata',
                           'No verified air_conditioner holdout source in cached Open Images class mapping']}
    path = rec / 'codex-evidence/fresh-holdout-candidates.json'
    path.write_text(json.dumps(report, indent=2) + '\n')
    for cls in manifest['classes'] + ['negative']:
        subset = [r for r in fresh if r['negative']] if cls == 'negative' else [r for r in fresh if any(b['className'] == cls for b in r['boxes'])]
        for offset in range(0, len(subset), 30):
            make_sheet(subset[offset:offset+30], output / 'sheets' / f'{cls}-{offset}.jpg')
    print(json.dumps({k: v for k, v in report.items() if k not in ['records', 'checksums']}, indent=2))


if __name__ == '__main__':
    main()
