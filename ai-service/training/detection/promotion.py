"""Create a candidate bundle only from approved criteria and measured evaluation."""
import json
import shutil
from .records import digest, write_json


def candidate(experimental, evaluation, thresholds, output):
    manifest = json.loads((experimental/'model-manifest.json').read_text())
    report = json.loads(evaluation.read_text())
    if (manifest['releaseStatus'] != 'EXPERIMENTAL' or not report.get('acceptancePassed')
            or not report.get('independentTest') or report['modelSha256'] != manifest['sha256']
            or report['datasetVersion'] != manifest['datasetVersion']):
        raise ValueError('CANDIDATE_ACCEPTANCE_REQUIRED')
    if thresholds.get('selectionSplit') != 'val' or thresholds.get('modelSha256') != manifest['sha256']:
        raise ValueError('VALIDATION_SELECTED_THRESHOLDS_REQUIRED')
    if digest(experimental/manifest['artifactPath']) != manifest['sha256']:
        raise ValueError('MODEL_ARTIFACT_CHANGED')
    for row in manifest['classes']:
        row['threshold'] = thresholds['byClass'][row['name']]
        if not row.get('mappingReviewed') or not .05 <= row['threshold'] <= 1:
            raise ValueError('REVIEWED_MAPPING_OR_THRESHOLD_REQUIRED')
    output.mkdir(parents=True, exist_ok=False)
    shutil.copyfile(experimental/manifest['artifactPath'], output/'best.pt')
    shutil.copyfile(evaluation, output/'evaluation-report.json')
    supported = sorted({t['id'] for c in manifest['classes'] for t in c['targets']})
    unsupported = [t for t in (manifest.get('unsupportedTargets') or []) if t['id'] not in supported]
    manifest.update(artifactPath='best.pt', releaseStatus='CANDIDATE',
                    supportedTargets=supported, unsupportedTargets=unsupported,
                    evaluation={'path':'evaluation-report.json', 'sha256':digest(output/'evaluation-report.json')})
    write_json(output/'model-manifest.json', manifest)
    return manifest
