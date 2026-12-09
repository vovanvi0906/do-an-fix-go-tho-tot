"""Acquire a small model-blind lookalike OOD cohort from cached publisher annotations."""
import csv
import json
from collections import Counter
from pathlib import Path
from .mc_sources_oi import load_oi_data, make_oi_row, OI_CLS
from .mc_holdout_candidates import acquire
from .grouping import group_records
from .mc_sheets import make_sheet

NON_TARGET = {'/m/07xyvk': 'coffeemaker', '/m/03s_tn': 'kettle',
              '/m/0h8l4fh': 'light_bulb', '/m/03fp41': 'houseplant'}


def select_ood(previous, limit=24):
    creators, _, _, _ = load_oi_data()
    used = {row.get('imageId', row['id']) for row in previous}
    authors = {row.get('authorUrl') for row in previous if row.get('authorUrl')}
    rows, target_images = {}, set()
    for split, file in [('train', 'train-fixgo-bbox.csv'), ('validation', 'validation-annotations-bbox.csv'),
                         ('test', 'test-annotations-bbox.csv')]:
        with (Path('.detector-data/openimages') / file).open() as stream:
            for row in csv.DictReader(stream):
                key = (split, row['ImageID'])
                if row['LabelName'] in OI_CLS:
                    target_images.add(key)
                if row['LabelName'] in NON_TARGET and all(row[k] == '0' for k in ['IsGroupOf', 'IsDepiction', 'IsInside']):
                    rows[key] = NON_TARGET[row['LabelName']]
    selected, counts, creator_counts = [], Counter(), Counter()
    for key, related_class in sorted(rows.items()):
        if (key not in creators or key in target_images or key[1] in used or creators[key][0] in authors
                or counts[related_class] >= 6 or creator_counts[creators[key][0]] >= 2):
            continue
        row = make_oi_row(*key, creators[key], [], True, False)
        selected.append(dict(row, sourceNonTargetClass=related_class, negativeStatus='CANDIDATE_ALL_CLASS_REVIEW_REQUIRED'))
        counts[related_class] += 1
        creator_counts[creators[key][0]] += 1
        if len(selected) >= limit:
            break
    return selected


def main():
    recovery = Path('docs/ai-object-detection-implementation/recovery')
    evidence = recovery / 'codex-evidence'
    training = json.loads((recovery / 'multiclass-dataset-manifest.json').read_text())
    previous = training['records'] + json.loads((recovery / 'sink-dataset-manifest.json').read_text())['records']
    for file in ['fresh-holdout-candidates.json', 'openimages-holdout-expansion.json']:
        previous.extend(json.loads((evidence / file).read_text())['records'])
    output = Path('.detector-data/fresh-holdout-v2-candidates/ood-lookalikes')
    output.mkdir(exist_ok=True)
    valid, failures = acquire(select_ood(previous), output, set(training['classes']))
    references = previous + json.loads(Path('.detector-data/outlet-structural-records.json').read_text())['valid']
    references.extend(json.loads(Path('.detector-data/raw-reference-fingerprints-v2.json').read_text())['records'])
    grouped = group_records([dict(r, cohort='old') for r in references] + [dict(r, cohort='new') for r in valid])
    old = {r['leakageGroup'] for r in grouped if r['cohort'] == 'old'}
    fresh = [r for r in grouped if r['cohort'] == 'new' and r['leakageGroup'] not in old]
    report = {'status': 'OOD_CANDIDATES_NOT_LOCKED', 'records': fresh, 'failures': failures,
              'overlapRejected': len(valid) - len(fresh), 'modelInferencePerformed': False,
              'scope': 'OOD relative to the ten detector classes, not the entire service catalog'}
    (evidence / 'ood-lookalike-candidates.json').write_text(json.dumps(report, indent=2) + '\n')
    make_sheet(fresh, output / 'review.jpg')
    print(json.dumps({'images': len(fresh), 'overlapRejected': report['overlapRejected'],
                      'sourceClasses': dict(Counter(r['sourceNonTargetClass'] for r in fresh))}))


if __name__ == '__main__':
    main()
