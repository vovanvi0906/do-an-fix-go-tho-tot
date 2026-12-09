"""Fail closed before executing any serialized model."""
import hashlib
import json
import math
from pathlib import Path


def sha256(path):
    result = hashlib.sha256()
    with path.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024*1024), b''):
            result.update(chunk)
    return result.hexdigest()


def pinned(root, relative, checksum):
    path = (root / relative).resolve()
    if not path.is_relative_to(root) or not path.is_file() or sha256(path) != checksum:
        raise ValueError('DETECTOR_ARTIFACT_INTEGRITY')
    return path


def validate_manifest(path, environment='production', preview=False):
    path = Path(path).resolve()
    root = path.parent
    manifest = json.loads(path.read_text())
    if manifest.get('schema') != 'fixgo.object-detector.v1' or manifest.get('task') != 'detect':
        raise ValueError('DETECTOR_TASK_MISMATCH')
    statuses = ['APPROVED', 'ACTIVE'] + (['CANDIDATE'] if environment in ['development', 'test'] else [])
    exp_preview = preview and environment in ['development', 'test'] and manifest.get('releaseStatus') == 'EXPERIMENTAL'
    if manifest.get('releaseStatus') not in statuses and not exp_preview:
        raise ValueError('DETECTOR_RELEASE_NOT_APPROVED')
    if manifest.get('artifactProvenance') not in ['LOCAL_TRAINED', 'VERIFIED_OFFICIAL'] or not manifest.get('license'):
        raise ValueError('DETECTOR_PROVENANCE_REQUIRED')
    weights = pinned(root, manifest['artifactPath'], manifest['sha256'])
    evaluation = manifest.get('evaluation', {})
    report = json.loads(pinned(root, evaluation['path'], evaluation['sha256']).read_text())
    if (report.get('independentTest') is not True
            or (report.get('acceptancePassed') is not True and not exp_preview)
            or report.get('modelSha256') != manifest['sha256']
            or report.get('datasetVersion') != manifest.get('datasetVersion')):
        raise ValueError('DETECTOR_INDEPENDENT_EVALUATION_REQUIRED')
    classes = manifest['classes']
    if not classes or len({c['name'] for c in classes}) != len(classes):
        raise ValueError('DETECTOR_CLASS_MAPPING')
    for index, row in enumerate(classes):
        threshold = row.get('threshold')
        if (row.get('classId') != index or row.get('mappingReviewed') is not True
                or not row.get('targets') or type(threshold) not in [int, float]
                or not math.isfinite(threshold) or not .05 <= threshold <= 1):
            raise ValueError('DETECTOR_CLASS_MAPPING')
    return manifest, weights
