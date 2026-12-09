"""Unify candidate cohorts and audit old overlap without running any model."""
import json
from collections import Counter
from pathlib import Path
from .holdout_overlap_audit import audit_overlap, photo_ids
from .audit_snapshot import write_snapshot


def load_references(recovery):
    previous = []
    for name in ['multiclass-dataset-manifest.json', 'sink-dataset-manifest.json']:
        previous.extend(json.loads((recovery / name).read_text())['records'])
    previous.extend(json.loads(Path('.detector-data/outlet-structural-records.json').read_text())['valid'])
    previous.extend(json.loads(Path('.detector-data/raw-reference-fingerprints-v2.json').read_text())['records'])
    old_ids = set().union(*(photo_ids(r) for r in previous))
    metadata = json.loads(Path('.detector-data/lvis/image-license-index.json').read_text())['images']
    for row in previous:
        if row['sourceId'] == 'coco-lvis-2017':
            old_ids.update(photo_ids(metadata.get(row['id'].removeprefix('coco-'), {})))
    return previous, old_ids


def main():
    recovery = Path('docs/ai-object-detection-implementation/recovery')
    evidence = recovery / 'codex-evidence'
    files = ['fresh-holdout-candidates', 'commons-visual-curation',
             'openimages-holdout-expansion', 'ood-lookalike-candidates']
    fresh = [dict(r, candidateCohort=name) for name in files
             for r in json.loads((evidence / (name + '.json')).read_text())['records']]
    manual = {r['id']: r for r in json.loads((evidence / 'manual-holdout-annotations.json').read_text())['records']}
    previous, old_ids = load_references(recovery)
    rows = audit_overlap(fresh, previous, old_ids)
    sha_counts = Counter(r['sha256'] for r in rows)
    for row in rows:
        if row['id'] in manual:
            row.update({k: manual[row['id']][k] for k in ['boxes', 'reviewStatus']})
        row.setdefault('reviewStatus', 'NOT_APPROVED_ALL_CLASSES')
        row.setdefault('rightsStatus', 'PUBLISHER_METADATA_PENDING_USAGE_REVIEW')
        row['crossCohortExactDuplicate'] = sha_counts[row['sha256']] > 1
    report = {'status': 'NOT_LOCKED_QUALITY_GATE_FAILED', 'records': rows, 'referenceRows': len(previous),
              'candidateRows': len(rows), 'uniqueSha256': len(sha_counts),
              'overlapQuarantineRows': sum(r['overlapStatus'] == 'QUARANTINE_OVERLAP' for r in rows),
              'cohortCounts': dict(Counter(r['candidateCohort'] for r in rows)),
              'manuallyBoxAnnotatedPositiveImages': len(manual),
              'manuallyReviewedNegativeImages': sum(r['negative'] and r['reviewStatus'] == 'APPROVED_ALL_CLASSES' for r in rows),
              'modelInferencePerformed': False,
              'independenceVerifiedImages': 0,
              'blockers': ['Insufficient reviewed positive images per class', 'All-class annotations incomplete',
                           'Creator aliases and upstream source provenance unresolved',
                           'Source HTTP429 acquisition stops recorded; no quota bypass'],
              'limitations': ['dHash <=4 is heuristic; thumbnail screening is not complete annotation review',
                             'Counts are candidate records, never approved independent holdout positives']}
    write_snapshot(evidence / 'fresh-inventory-audit.json', report)
    print(json.dumps({k: v for k, v in report.items() if k != 'records'}, indent=2))


if __name__ == '__main__':
    main()
