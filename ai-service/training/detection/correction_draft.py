"""Create a separate, explicitly non-trainable correction overlay; never edit v1."""
import json
from pathlib import Path
from .records import version
from .audit_snapshot import write_snapshot


def build_draft(base, rights, proposals):
    bad_rights = {r['id'] for r in rights if r['status'].startswith('QUARANTINE')}
    bad_labels = {r['id'] for r in proposals['visualReview']['cases']}
    eligible = [dict(r, annotationReviewStatus='REQUIRES_FINAL_ALL_CLASS_REVIEW')
                for r in base['records'] if r['id'] not in bad_rights | bad_labels]
    counts = {c: sum(any(b['className'] == c for b in r['boxes']) for r in eligible)
              for c in base['classes']}
    draft = dict(base, purpose='CORRECTION_DRAFT_NOT_TRAINING', independentTestLocked=False,
                 baseDatasetVersion=base['version'], correctionReviewStatus='BLOCKED_RIGHTS_COMPLETENESS_AND_COUNTS',
                 quarantinedAnnotationIds=sorted(bad_labels), quarantinedRightsIds=sorted(bad_rights),
                 records=eligible, draftPositiveCounts=counts, doesNotReplaceTrainingBundle=True)
    draft.pop('version')
    draft['version'] = version(draft)
    return draft


def main():
    recovery = Path('docs/ai-object-detection-implementation/recovery')
    evidence = recovery / 'codex-evidence'
    base = json.loads((recovery / 'multiclass-dataset-manifest.json').read_text())
    rights = json.loads((evidence / 'per-image-rights-audit.json').read_text())['records']['multiclass-v1']
    proposals = json.loads((evidence / 'annotation-correction-proposals.json').read_text())
    draft = build_draft(base, rights, proposals)
    output = Path('.detector-data/correction-proposals-v2/multiclass-v2-correction-draft.json')
    write_snapshot(output, draft)
    summary = {'path': str(output), 'version': draft['version'], 'baseDatasetVersion': base['version'],
               'proposedAnnotationQuarantine': len(draft['quarantinedAnnotationIds']),
               'rightsQuarantine': len(draft['quarantinedRightsIds']), 'remainingDraftImages': len(draft['records']),
               'positiveCounts': draft['draftPositiveCounts'], 'status': draft['correctionReviewStatus'],
               'baseBundleModified': False}
    write_snapshot(evidence / 'correction-draft-summary.json', summary)
    print(json.dumps(summary, indent=2))


if __name__ == '__main__':
    main()
