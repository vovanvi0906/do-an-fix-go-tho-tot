"""Use remaining cached OI candidates, prioritizing missing classes and verified absences."""
import json
from collections import Counter
from pathlib import Path
from .mc_sources_oi import load_oi_data, make_oi_row
from .mc_holdout_candidates import acquire
from .grouping import group_records
from .mc_sheets import make_sheet


def select_remaining(previous):
    creators, negatives, boxes, invalid = load_oi_data()
    ids = {row.get('imageId', row['id']) for row in previous}
    authors = {row.get('authorUrl') for row in previous if row.get('authorUrl')}
    available = lambda key: key in creators and key[1] not in ids and creators[key][0] not in authors
    selected = {}
    priority = {'blender', 'ceiling_fan', 'washing_machine', 'power_outlet'}
    for key, annotations in boxes.items():
        if available(key) and any(b['className'] in priority for b in annotations):
            selected[key] = make_oi_row(*key, creators[key], annotations, False, False)
    for key, absent in sorted(negatives.items(), key=lambda item: (-len(item[1]), item[0])):
        if sum(row['negative'] for row in selected.values()) >= 25:
            break
        if available(key) and key not in boxes and key not in invalid and len(absent) >= 4:
            row = make_oi_row(*key, creators[key], [], True, False)
            selected[key] = dict(row, publisherAbsentClasses=sorted(absent))
    return list(selected.values())


def main():
    recovery = Path('docs/ai-object-detection-implementation/recovery')
    evidence = recovery / 'codex-evidence'
    training = json.loads((recovery / 'multiclass-dataset-manifest.json').read_text())
    previous = training['records'] + json.loads((recovery / 'sink-dataset-manifest.json').read_text())['records']
    previous += json.loads((evidence / 'fresh-holdout-candidates.json').read_text())['records']
    rows = select_remaining(previous)
    output = Path('.detector-data/fresh-holdout-v2-candidates/openimages-expansion')
    output.mkdir(exist_ok=True)
    valid, failed = acquire(rows, output, set(training['classes']))
    references = previous + json.loads(Path('.detector-data/outlet-structural-records.json').read_text())['valid']
    references += json.loads(Path('.detector-data/raw-reference-fingerprints-v2.json').read_text())['records']
    grouped = group_records([dict(row, cohort='previous') for row in references]
                            + [dict(row, cohort='new') for row in valid])
    old = {row['leakageGroup'] for row in grouped if row['cohort'] == 'previous'}
    fresh = [dict(row, annotationStatus='REVIEW_REQUIRED_ALL_CLASSES') for row in grouped
             if row['cohort'] == 'new' and row['leakageGroup'] not in old]
    report = {'status': 'REVIEW_REQUIRED_NOT_LOCKED', 'records': fresh, 'downloadOrStructureFailed': failed,
              'overlapRejectedRecords': [{'id': row['id'], 'sha256': row['sha256'], 'reason': 'OLD_HASH_PIXEL_DHASH_OR_LINEAGE_GROUP'}
                                        for row in grouped if row['cohort'] == 'new' and row['leakageGroup'] in old],
              'overlapRejected': len(valid) - len(fresh), 'modelInferencePerformed': False,
              'positiveCounts': dict(Counter(c for row in fresh for c in {b['className'] for b in row['boxes']})),
              'negativeCandidates': sum(row['negative'] for row in fresh),
              'limitation': 'Publisher absence of four or more OI classes does not prove absence of all ten targets'}
    (evidence / 'openimages-holdout-expansion.json').write_text(json.dumps(report, indent=2) + '\n')
    for offset in range(0, len(fresh), 30):
        make_sheet(fresh[offset:offset+30], output / f'review-{offset}.jpg')
    print(json.dumps({k: v for k, v in report.items() if k != 'records'}, indent=2))


if __name__ == '__main__':
    main()
