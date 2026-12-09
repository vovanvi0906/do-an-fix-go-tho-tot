"""Audit original publisher labels and propose corrections without mutating v1."""
import json
from collections import Counter
from pathlib import Path
from .mc_sources_coco_lvis import merge_boxes, iou_xywh
from .mc_sources_oi import load_oi_data
from .mc_sheets import make_sheet
from .records import digest


def source_proposals(rows, coco, lvis, oi):
    proposals = []
    for row in rows:
        expected = []
        if row['sourceId'] == 'coco-lvis-2017':
            expected = merge_boxes(row['id'].removeprefix('coco-'), coco, lvis)
        elif row['sourceId'].startswith('openimages-v7') and row.get('imageId'):
            split = row['sourceId'].removeprefix('openimages-v7-').removesuffix('-neg')
            expected = oi.get((split, row['imageId']), [])
        missing = [b for b in expected if not any(existing['className'] == b['className']
                   and iou_xywh(existing['xywh'], b['xywh']) >= .5 for existing in row['boxes'])]
        if missing:
            proposals.append({'id': row['id'], 'split': row.get('split', 'fresh-candidate'),
                              'imageSha256': row['sha256'], 'reason': 'PUBLISHER_BOX_MISSING_OR_EXTENT_MISMATCH',
                              'proposedBoxes': missing, 'currentBoxes': row['boxes'],
                              'decision': 'REVIEW_REQUIRED_SOURCE_PROPOSAL_NOT_APPLIED'})
    return proposals


def review_batches(rows, output):
    specifications = {'faucet-without-sink': lambda r: any(b['className'] == 'faucet' for b in r['boxes'])
                       and not any(b['className'] == 'sink' for b in r['boxes']),
                      'outlet-openimages': lambda r: 'openimages' in r['sourceId']
                       and any(b['className'] == 'power_outlet' for b in r['boxes']),
                      'negative': lambda r: r['negative']}
    index = {}
    for name, predicate in specifications.items():
        subset = [r for r in rows if predicate(r)]
        index[name] = [r['id'] for r in subset]
        for offset in range(0, len(subset), 30):
            make_sheet(subset[offset:offset + 30], output / f'{name}-{offset}.jpg')
    return index


def main():
    recovery = Path('docs/ai-object-detection-implementation/recovery')
    training_path = recovery / 'multiclass-dataset-manifest.json'
    training = json.loads(training_path.read_text())
    fresh = json.loads((recovery / 'codex-evidence/fresh-holdout-candidates.json').read_text())['records']
    coco_raw = json.loads(Path('.detector-data/coco/coco_fixgo_subset.json').read_text())
    lvis_raw = json.loads(Path('.detector-data/lvis/lvis_fixgo_subset.json').read_text())
    coco = {i: b for subset in coco_raw.values() for i, b in subset.items()}
    lvis = {i: b for subset in lvis_raw.values() for i, b in subset.items()}
    _, _, oi, _ = load_oi_data()
    proposals = source_proposals(training['records'] + fresh, coco, lvis, oi)
    index = review_batches([r for r in training['records'] if r['split'] == 'train'],
                           Path('.detector-data/correction-proposals-v2/sheets'))
    report = {'status': 'CORRECTION_PROPOSALS_ONLY', 'baseDatasetVersion': training['version'],
              'baseManifestSha256': digest(training_path), 'baseDatasetModified': False,
              'modelInferencePerformed': False, 'reviewIndex': index, 'proposals': proposals,
              'proposalCountsBySplit': dict(Counter(p['split'] for p in proposals)),
              'limitations': ['Source-label absence is not proof of image-level completeness',
                             'OI Power plugs and sockets is broader than canonical power_outlet',
                             'Training sheets are screening aids; unresolved instances require full-image review']}
    (recovery / 'codex-evidence/annotation-correction-proposals.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps({'proposals': len(proposals), 'counts': report['proposalCountsBySplit'],
                      'reviewImages': {k: len(v) for k, v in index.items()}}, indent=2))


if __name__ == '__main__':
    main()
