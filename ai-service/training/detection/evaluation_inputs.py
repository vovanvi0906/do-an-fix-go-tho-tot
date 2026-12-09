"""Verify selected local training checkpoint and locked data before test loading."""
import json
import math
from .records import digest, version, within


def validate_evaluation(weights, dataset, manifest, policy):
    if policy.get('finalEvaluationAllowed') is False:
        raise ValueError('FRESH_HOLDOUT_REQUIRED_AFTER_VALIDATION_REVIEW')
    if version({k:v for k,v in manifest.items() if k != 'version'}) != manifest['version']:
        raise ValueError('EVALUATION_MANIFEST_CHANGED')
    record_path = weights.parent.parent/'training-record.json'
    if not record_path.is_file():
        raise ValueError('LOCAL_TRAINING_PROVENANCE_REQUIRED')
    record = json.loads(record_path.read_text())
    checksum = digest(weights)
    if (checksum != record['bestSha256'] or checksum != policy.get('validationSelectedModelSha256')
            or record['datasetVersion'] != policy.get('trainingDatasetVersion', manifest['version'])
            or record.get('purpose') == 'SMOKE'):
        raise ValueError('VALIDATION_SELECTED_CHECKPOINT_REQUIRED')
    threshold = policy.get('validationSelectedThreshold')
    if type(threshold) not in [int, float] or not math.isfinite(threshold) or not .05 <= threshold <= 1:
        raise ValueError('VALIDATION_THRESHOLD_REQUIRED')
    for relative, checksum in json.loads((dataset/'pins.json').read_text()).items():
        if digest(within(dataset, relative)) != checksum:
            raise ValueError('EVALUATION_DATA_CHANGED')
