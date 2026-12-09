"""New local registry versions only; training does not activate a model."""
from pathlib import Path
import shutil
from .records import digest, write_json


def register(run, manifest, ontology, output, model_version, catalog_targets=None):
    if output.exists():
        raise ValueError('MODEL_VERSION_EXISTS')
    record = __import__('json').loads((run/'training-record.json').read_text())
    weights = run/'weights/best.pt'
    if digest(weights) != record['bestSha256'] or record['datasetVersion'] != manifest['version']:
        raise ValueError('TRAINED_ARTIFACT_CHANGED')
    classes = []
    for i, name in enumerate(manifest['classes']):
        entry = next(c for c in ontology['classes'] if c['name'] == name)
        classes.append({'classId': i, 'name': name, 'targets': entry['relatedTargets'],
                        'mappingReviewed': entry['mappingReviewed'], 'threshold': None})
    output.mkdir(parents=True)
    shutil.copyfile(weights, output/'best.pt')
    result = {'schema': 'fixgo.object-detector.v1', 'task': 'detect', 'modelId': 'fixgo-object-detector',
              'modelVersion': model_version, 'architecture': 'YOLOv8n', 'artifactPath': 'best.pt',
              'sha256': digest(weights), 'artifactProvenance': 'LOCAL_TRAINED', 'license': 'AGPL-3.0',
              'datasetVersion': manifest['version'], 'ontologyVersion': ontology['version'],
              'classes': classes, 'imageSize': record['configuration']['imageSize'],
              'trainingConfiguration': record['configuration'], 'pretrainedSource': record['configuration'].get('pretrainedSource', record['configuration'].get('pretrainedPath')),
              'releaseStatus': 'EXPERIMENTAL', 'evaluation': None, 'metrics': None,
              'supportedTargets': [], 'unsupportedTargets': catalog_targets,
              'configuredTargetIds': sorted({t['id'] for c in classes for t in c['targets']}), 'rollback': 'OBJECT_DETECTOR_ENABLED=false'}
    write_json(output/'model-manifest.json', result)
    return result
