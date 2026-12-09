"""Produce a stricter review preview, isolated from legacy dataset and all weights."""
import argparse
import json
from collections import Counter
from pathlib import Path
from .audit_snapshot import write_snapshot
from .v2_quality_groups import recompute_groups, split_conflicts, duplicate_images, annotate_groups
from .records import digest, version
from .fresh_inventory import load_references
from .v2_rights_metadata import attach_rights

REC = Path('docs/ai-object-detection-implementation/recovery')
EV = REC / 'codex-evidence'
ROOT = Path('.detector-data/v2-recovery-20261206')


def candidate_records(research_only=False):
    base = json.loads(Path('.detector-data/correction-proposals-v2/multiclass-v2-reviewed-overlay.json').read_text())['records']
    base = [r for r in base if r.get('academicNcEligible' if research_only else 'commercialEligible')]
    additions = json.loads(Path('.detector-data/correction-proposals-v2/v2-additions/v2-recovery-additions.json').read_text())['additions']
    new = [r for name in ['v2-oi-training-recovery', 'v2-lvis-ac-recovery']
           for r in json.loads((EV / (name + '.json')).read_text())['records']]
    if research_only:
        new.extend(json.loads((EV / 'v2-lvis-ac-research-recovery.json').read_text())['records'])
    manual = {r['id']: r for r in json.loads((EV / 'v2-manual-corrections.json').read_text())['records']}
    if research_only:
        manual.update({r['id']: r for r in json.loads((EV / 'v2-research-manual-corrections.json').read_text())['records']})
    manual.update({r['id']: r for r in json.loads((EV / 'v2-existing-negative-review.json').read_text())['verifiedNegativeRecords']})
    rights = {r['id']: r for r in json.loads((EV / 'rights-adjudication-v2.json').read_text())['v1Records']}
    rows = []
    for r in base + additions + new:
        row = dict(manual.get(r['id'], r))
        row.setdefault('author', rights.get(r['id'], {}).get('author', ''))
        row.setdefault('authorUrl', rights.get(r['id'], {}).get('authorUrl', ''))
        row.setdefault('reviewStatus', 'ALL_CLASS_REVIEW_REQUIRED')
        rows.append(row)
    return attach_rights(rows)


def known_annotation_cases():
    oi = json.loads((EV / 'v2-oi-visual-screening.json').read_text())['cases']
    negative = json.loads((EV / 'v2-existing-negative-review.json').read_text())['cases']
    partial = json.loads((EV / 'v2-research-manual-corrections.json').read_text())['additionalFullImageReview']
    return {r['id'] for r in oi + negative + [partial]}


def main(research_only=False):
    rows = candidate_records(research_only)
    # Protected identity metadata only. No reads of sealed image bytes or predictions.
    protected = json.loads(Path('.detector-data/fresh-independent-v3-locked.json').read_text())['records']
    references, _ = load_references(REC)
    rows = recompute_groups(rows, protected, references)
    cases = known_annotation_cases()
    rows = annotate_groups(rows, cases)
    changed = [r['id'] for r in rows if digest(r['path']) != r['sha256']]
    classes = json.loads((REC / 'multiclass-dataset-manifest.json').read_text())['classes']
    train = [r for r in rows if not r['protectedV3Overlap'] and r['intendedUse'] == 'V2_REVIEW_CANDIDATE']
    counts = {c: sum(any(b['className'] == c for b in r['boxes']) for r in train) for c in classes}
    conflicts = split_conflicts(train)
    conflict_ids = [r['id'] for r in train if r['leakageGroup'] in conflicts]
    summary = {'splitConflictQuarantineIds': conflict_ids, 'status': 'BLOCKED_NOT_EXPORTED_NOT_TRAINED', 'candidateRows': len(rows), 'priorReferenceRows': len(references),
               'uniqueImageSha256': len({r['sha256'] for r in rows}), 'changedImageIds': changed,
               'protectedV3OverlapRows': sum(r['protectedV3Overlap'] for r in rows),
               'v4ReservedCandidateImages': sum(r['intendedUse'].startswith('V4_RESERVED') for r in rows),
               'remainingTrainingReviewCandidateCounts': counts, 'recomputedSplitConflicts': conflicts,
               'pixelDuplicateGroups': duplicate_images(rows),
               'knownAnnotationIssuesUnresolved': sum(r['knownAnnotationIssueUnresolved'] for r in rows),
               'allClassReviewApprovedImages': sum(r['reviewStatus'] == 'APPROVED_ALL_CLASSES' for r in train),
               'blockers': ['Approved usage scope is recorded; complete per-image rights evidence still required',
                            'Class targets 300-500 images remain unmet, including AC150 first-collection milestone',
                            'All-class annotation/negative review incomplete; unresolved known errors cannot enter export',
                            'Recomputed duplicate/group/split conflicts require adjudication',
                            'Reserved v4 candidate pool is incomplete and not locked'],
               'modelInferenceOnNewCandidates': False, 'exportAndTrainingReady': False,
               'limitations': ['Same creator name may conservatively merge distinct people; creator aliases need adjudication',
                              'Legacy commercial eligibility is a claim, not renewed legal clearance',
                              'Legacy allAnnotationCleaned does not imply exhaustive manual completeness']}
    summary['usageScope'] = 'RESEARCH_ONLY' if research_only else 'COMMERCIAL_REVIEW_UNAPPROVED'
    preview = dict(summary, records=rows, version=version(rows))
    suffix = '-research' if research_only else ''
    write_snapshot(ROOT / ('v2' + suffix + '-review-preview.json'), preview)
    write_snapshot(EV / ('v2-research-quality-audit.json' if research_only else 'v2-recovery-quality-audit.json'), summary)
    reserved = [r for r in rows if r['intendedUse'].startswith('V4_RESERVED')]
    write_snapshot(ROOT / 'fresh-v4-reserved-candidates.json', {'status': 'CANDIDATES_NOT_LOCKED', 'records': reserved,
                   'modelInferencePerformed': False, 'usage': 'Reserved from training and tuning; source/quality review required'})
    print(json.dumps(summary, indent=2))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--research-only', action='store_true')
    main(parser.parse_args().research_only)
