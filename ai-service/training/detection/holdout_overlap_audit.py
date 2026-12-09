"""Model-free overlap audit against all prior splits and cached raw outlet variants."""
import hashlib
import json
import re
from collections import Counter
from pathlib import Path
from PIL import Image
from .grouping import group_records
from .mc_sheets import make_sheet


def fingerprint(row):
    with Image.open(row['path']) as image:
        if image.getexif().get(274, 1) != 1 or image.width * image.height > 16_000_000:
            raise ValueError('IMAGE_ORIENTATION_OR_DIMENSION_REVIEW')
        rgb = image.convert('RGB')
        gray = rgb.resize((9, 8)).convert('L')
        pixels = list(gray.get_flattened_data() if hasattr(gray, 'get_flattened_data') else gray.getdata())
        pixel_sha = hashlib.sha256(f'{rgb.size}:'.encode() + rgb.tobytes()).hexdigest()
        dhash = sum((pixels[y * 9 + x] > pixels[y * 9 + x + 1]) << (y * 8 + x)
                    for y in range(8) for x in range(8))
    return dict(row, pixelSha256=pixel_sha, dhash=dhash)


def photo_ids(row):
    text = ' '.join(str(row.get(k, '')) for k in ['landingURL', 'sourceCredit', 'originalUrl', 'flickr_url'])
    return set(re.findall(r'flickr\.com/photos/[^/\s"<>]+/(\d+)', text)
               + re.findall(r'staticflickr\.com/[^/\s"<>]+/(\d+)_', text))


def audit_overlap(fresh, previous, old_photo_ids):
    grouped = group_records([dict(r, cohort='old') for r in previous]
                            + [dict(r, cohort='fresh') for r in fresh])
    old_groups = {r['leakageGroup'] for r in grouped if r['cohort'] == 'old'}
    results = []
    for row in grouped:
        if row['cohort'] != 'fresh':
            continue
        overlap = row['leakageGroup'] in old_groups or bool(photo_ids(row) & old_photo_ids)
        results.append(dict(row, overlapStatus='QUARANTINE_OVERLAP' if overlap else 'NO_OBSERVED_OVERLAP',
                            independenceStatus='REVIEW_REQUIRED_CREATOR_ALIAS_AND_SOURCE_LINEAGE'))
    return results


def main():
    from .raw_reference_fingerprints import remaining_raw_references
    recovery = Path('docs/ai-object-detection-implementation/recovery')
    evidence = recovery / 'codex-evidence'
    previous = []
    for name in ['multiclass-dataset-manifest.json', 'sink-dataset-manifest.json']:
        previous.extend(json.loads((recovery / name).read_text())['records'])
    raw = json.loads(Path('.detector-data/outlet-structural-records.json').read_text())
    previous.extend(raw['valid'])
    additional = remaining_raw_references(previous)
    previous.extend(additional['records'])
    images = json.loads(Path('.detector-data/lvis/image-license-index.json').read_text())['images']
    old_ids = set().union(*(photo_ids(r) for r in previous))
    for row in previous:
        if row['sourceId'] == 'coco-lvis-2017':
            old_ids.update(photo_ids(images.get(row['id'].removeprefix('coco-'), {})))
    commons = json.loads((evidence / 'commons-holdout-candidates.json').read_text())['records']
    expansion = evidence / 'commons-holdout-expansion.json'
    if expansion.exists():
        commons.extend(json.loads(expansion.read_text())['records'])
    fresh, failed = [], []
    for row in commons:
        try:
            fresh.append(fingerprint(row))
        except (OSError, ValueError) as exc:
            failed.append({'id': row['id'], 'reason': str(exc)})
    rows = audit_overlap(fresh, previous, old_ids)
    report = {'status': 'CANDIDATE_OVERLAP_AUDIT_NOT_HOLDOUT_LOCK', 'referenceRows': len(previous),
              'additionalRawReferenceRows': len(additional['records']), 'rawReferenceFailures': additional['failures'],
              'counts': dict(Counter(r['focusClass'] for r in rows if r['overlapStatus'] == 'NO_OBSERVED_OVERLAP')),
              'modelInferencePerformed': False, 'records': rows, 'structureRejected': failed,
              'limitations': ['dHash<=4 is a bounded heuristic, not complete semantic duplicate detection',
                             'Unknown creator aliases and upstream Roboflow provenance remain unresolved']}
    (evidence / 'commons-overlap-audit.json').write_text(json.dumps(report, indent=2) + '\n')
    for name in report['counts']:
        subset = [dict(r, boxes=[]) for r in rows if r['focusClass'] == name]
        for offset in range(0, len(subset), 30):
            make_sheet(subset[offset:offset+30], Path('.detector-data/fresh-holdout-v2-candidates/commons-sheets') / f'{name}-{offset}.jpg')
    print(json.dumps({'counts': report['counts'], 'referenceRows': len(previous), 'rejected': failed}, indent=2))


if __name__ == '__main__':
    main()
