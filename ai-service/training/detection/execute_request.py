"""File requests keep train/evaluate/registry invocations reproducible."""
import json
from pathlib import Path


def load(path):
    return json.loads(Path(path).read_text())


def execute_request(stage, request):
    if stage == 'resume':
        from .resume_run import resume
        return resume(Path(request['run']), Path(request['exportedDataset']), request['expectedLastSha256'])
    manifest = load(request['datasetManifest'])
    if stage == 'train':
        from .train_run import train
        return train(manifest, load(request['qualityReport']), Path(request['exportedDataset']),
                     load(request['ontology']), load(request['configuration']), Path(request['output']))
    if stage == 'evaluate':
        from .evaluate import evaluate
        return evaluate(Path(request['weights']), Path(request['exportedDataset']), manifest,
                        load(request['policy']), Path(request['output']))
    if stage == 'register':
        from .registry import register
        return register(Path(request['run']), manifest, load(request['ontology']),
                        Path(request['output']), request['modelVersion'],
                        load(request['catalogSnapshot'])['payload']['targets'] if request.get('catalogSnapshot') else None)
    raise ValueError('UNKNOWN_STAGE')
