"""Apply explicit review decisions and group splits without modifying source datasets."""
import json
from collections import Counter
from pathlib import Path
from .records import digest, version, write_json
from .v2_quality_groups import split_conflicts

ROOT = Path('.detector-data/v2-recovery-20261206')
EV = Path('docs/ai-object-detection-implementation/recovery/codex-evidence')
VERIFIED = {'COMMERCIAL_AND_ACADEMIC_VERIFIED', 'ACADEMIC_NONCOMMERCIAL_ATTRIBUTION_VERIFIED',
            'PUBLISHER_PER_IMAGE_CC_BY2_ATTRIBUTION', 'PER_IMAGE_ATTRIBUTION_LICENSE_MATCH'}


def disposition(row, reviewed):
    if row['protectedV3Overlap']:
        return 'QUARANTINED', 'PROTECTED_V3_CONNECTED_GROUP'
    if row['intendedUse'].startswith('V4'):
        return 'RESERVED_HOLDOUT', 'V4_RESERVED_NEVER_TRAIN_OR_TUNE'
    if reviewed and reviewed['decision'] in ['EXCLUDED', 'QUARANTINED']:
        return reviewed['decision'], 'VISUAL_REVIEW_SCOPE_OR_COMPLETENESS_' + reviewed['decision']
    if row['knownAnnotationIssueUnresolved'] and not reviewed:
        return 'EXCLUDED', 'KNOWN_ANNOTATION_CASE_EXCLUDED_NOT_REPAIRED'
    rights = row['imageRights']
    if (not rights['attributionCaptured'] or rights['evidenceStatus'] not in VERIFIED
            or 'ND' in str(rights['imageLicense']).upper().replace('-', ' ').split() or not (str(rights['imageLicense']).upper() == 'CC0' or str(rights['imageLicense']).upper().startswith(('CC0 ', 'CC BY ', 'CC BY-SA ', 'CC BY-NC ', 'CC BY-NC-SA ')))):
        return 'QUARANTINED', 'PER_IMAGE_RIGHTS_EVIDENCE_PENDING'
    if reviewed or row['reviewStatus'] == 'APPROVED_ALL_CLASSES':
        return 'APPROVED', 'FULL_FRAME_ALL_CLASS_REVIEW_WITH_RIGHTS'
    return 'REVIEW_REQUIRED', 'ALL_CLASS_REVIEW_PENDING'


def apply_reviews(rows, manual, rights, conflicts):
    result, inherited_splits = [], {}
    for row in rows:
        if row.get('split'):
            inherited_splits.setdefault(row['leakageGroup'], set()).add(row['split'])
    assignments = {g: 'train' if g in conflicts or len(s) > 1 else next(iter(s))
                   for g, s in inherited_splits.items()}
    for original in rows:
        row = dict(original, imageRights=dict(original['imageRights']))
        review = manual.get(row['id'])
        if review:
            if review['sha256'] != row['sha256']:
                raise ValueError('MANUAL_REVIEW_IDENTITY_OR_COMPLETENESS_INVALID')
            if review['decision'] not in ['APPROVED', 'EXCLUDED', 'QUARANTINED']:
                raise ValueError('EXPLICIT_MANUAL_DECISION_REQUIRED')
            if review['decision'] == 'APPROVED' and not review['allTargetClassesReviewed']:
                raise ValueError('MANUAL_REVIEW_COMPLETENESS_REQUIRED')
        if row['id'] in rights:
            grant = rights[row['id']]
            if grant['sha256'] != row['sha256']:
                raise ValueError('RIGHTS_IDENTITY_MISMATCH')
            row['imageRights'].update({k: v for k, v in grant.items() if k not in ['id', 'sha256', 'scope']})
        row['priorKnownAnnotationIssueUnresolved'] = original['knownAnnotationIssueUnresolved']
        row['originalSplit'] = row.get('split')
        row['split'] = assignments.get(row['leakageGroup'], 'train')
        row['acceptanceStatus'], row['acceptanceReason'] = disposition(row, review)
        if row['acceptanceStatus'] == 'APPROVED' and review:
            row.update(boxes=review['boxes'], negative=review['negative'], reviewEvidence=review,
                       reviewStatus='APPROVED_ALL_CLASSES', knownAnnotationIssueUnresolved=False)
        result.append(row)
    return result


def main():
    load = lambda p: json.loads(p.read_text())
    preview = load(ROOT / 'v2-research-review-preview.json')
    audit = load(EV / 'v2-research-quality-audit.json')
    reviews = load(EV / 'v2-efficient-manual-review.json')
    if reviews['inputReviewVersion'] != preview['version']:
        raise ValueError('REVIEW_VERSION_MISMATCH')
    rights = load(EV / 'v2-efficient-rights-restoration.json')['records']
    rows = apply_reviews(preview['records'], {r['id']: r for r in reviews['reviews']},
                         {r['id']: r for r in rights}, audit['recomputedSplitConflicts'])
    eligible = [r for r in rows if r['acceptanceStatus'] in ['APPROVED', 'REVIEW_REQUIRED']]
    assert not split_conflicts(eligible)
    approved = [r for r in rows if r['acceptanceStatus'] == 'APPROVED']
    for row in approved:
        assert digest(row['path']) == row['sha256']
    snapshot = {'inputReviewVersion': preview['version'], 'version': version(rows), 'records': rows,
                'usageScope': 'RESEARCH_ONLY', 'exportAndTrainingReady': False}
    target = ROOT / ('v2-adjudicated-' + snapshot['version'][:12] + '.json')
    accepted = ROOT / ('accepted-images-' + version(approved)[:12] + '-' + snapshot['version'][:8] + '.json')
    if not target.exists():
        write_json(target, snapshot)
    if not accepted.exists():
        write_json(accepted, dict(snapshot, records=approved, version=version(approved), datasetReviewVersion=snapshot['version']))
    summary = {'reviewManifest': str(target), 'acceptedManifest': str(accepted), 'version': snapshot['version'],
               'acceptedVersion': version(approved), 'statusCounts': dict.fromkeys(['RAW_CANDIDATE', 'REVIEW_REQUIRED', 'APPROVED', 'EXCLUDED', 'QUARANTINED', 'RESERVED_HOLDOUT'], 0) | dict(Counter(r['acceptanceStatus'] for r in rows)),
               'approvedPositiveImagesPerClass': dict.fromkeys(load(EV.parent / 'multiclass-dataset-manifest.json')['classes'], 0) | dict(Counter(c for r in approved for c in {b['className'] for b in r['boxes']})),
               'approvedNegativeImages': sum(r['negative'] for r in approved), 'resolvedSplitGroups': len(audit['recomputedSplitConflicts']),
               'eligibleCrossSplitConflicts': split_conflicts(eligible), 'exportAndTrainingReady': False,
               'priorKnownCases': sum(r['priorKnownAnnotationIssueUnresolved'] for r in rows),
               'knownCaseDispositions': dict(Counter(r['acceptanceStatus'] for r in rows if r['priorKnownAnnotationIssueUnresolved']))}
    (EV / 'v2-efficient-acceptance-summary.json').write_text(json.dumps(summary, indent=2) + '\n')
    print(json.dumps(summary, indent=2))


if __name__ == '__main__':
    main()
