"""Keep known source/annotation issues visible in the final acceptance verdict."""
import json


def data_review_blockers(recovery):
    result = []
    evidence = recovery / 'codex-evidence'
    rights_path = evidence / 'per-image-rights-audit.json'
    annotation_path = evidence / 'annotation-correction-proposals.json'
    if not rights_path.is_file() or not annotation_path.is_file():
        return ['TRAINING_DATA_REVIEW_EVIDENCE_REQUIRED']
    rights = json.loads(rights_path.read_text())
    if any('QUARANTINE' in status and count for status, count in rights['counts']['multiclass-v1'].items()):
        result.append('TRAINING_IMAGE_RIGHTS_REVIEW_UNRESOLVED')
    annotations = json.loads(annotation_path.read_text())
    if annotations.get('visualReview', {}).get('cases') and annotations.get('resolutionStatus') != 'APPROVED_REVIEW_CLOSED':
        result.append('TRAINING_ANNOTATION_CORRECTIONS_UNRESOLVED')
    return result
