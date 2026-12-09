"""Train/validate in isolated run folders; never touch deployed weights or test for tuning."""
from pathlib import Path
import json
import time
from .records import digest, version, resources, write_json, within
from .splitting import assert_disjoint


def validate_training(manifest, quality, exported, ontology, config):
    if manifest['version'] != version({k: v for k, v in manifest.items() if k != 'version'}):
        raise ValueError('DATASET_MANIFEST_CHANGED')
    smoke = config.get('purpose') == 'SMOKE' and quality.get('status') == 'REVIEWED_SAMPLE_SMOKE_ONLY'
    if smoke and (config['epochs'] != 1 or config['imageSize'] > 320 or config['batch'] > 2 or len(manifest['records']) > 36):
        raise ValueError('SMOKE_BUDGET_EXCEEDED')
    if (not smoke and quality.get('status') != 'READY_FOR_TRIAL') or not manifest.get('independentTestLocked'):
        raise ValueError('TRAINING_BLOCKED_DATA')
    if manifest['ontologyVersion'] != ontology['version']:
        raise ValueError('ONTOLOGY_VERSION_CHANGED')
    assert_disjoint(manifest['records'])
    pins = json.loads((exported / 'pins.json').read_text())
    for name, checksum in pins.items():
        if digest(within(exported, name)) != checksum:
            raise ValueError('EXPORTED_DATA_CHANGED')
    if config.get('selectionSplit') != 'val' or not 1 <= config['epochs'] <= 100:
        raise ValueError('INVALID_TRAINING_CONFIG')
    weights = Path(config['pretrainedPath']).resolve()
    if digest(weights) != config['pretrainedSha256'] or not config.get('pretrainedSourceVerified'):
        raise ValueError('PRETRAINED_PROVENANCE_REQUIRED')
    return weights


def train(manifest, quality, exported, ontology, config, output):
    weights = validate_training(manifest, quality, exported, ontology, config)
    if output.exists() or 'weights' in output.parts or not output.resolve().is_relative_to(Path(config['experimentRoot']).resolve()):
        raise ValueError('ISOLATED_NEW_OUTPUT_REQUIRED')
    resources(output.parent, 1024**3, min_ram=2*1024**3)
    output.parent.mkdir(parents=True, exist_ok=True)
    from ultralytics import YOLO
    import torch
    if config['device'] != 'cpu' and not torch.cuda.is_available():
        raise ValueError('GPU_UNAVAILABLE')
    torch.set_num_threads(config.get('cpuThreads', 2))
    model = YOLO(str(weights))
    if model.task != 'detect':
        raise ValueError('DETECTION_TASK_REQUIRED')
    started = time.monotonic()
    extra = {k: config[k] for k in ('freeze', 'optimizer', 'lr0', 'lrf', 'warmup_epochs', 'warmup_bias_lr', 'amp') if k in config}
    model.train(data=str(exported / 'data.yaml'), project=str(output.parent.resolve()), name=output.name,
                exist_ok=bool(config.get('resume', False)), resume=bool(config.get('resume', False)),
                epochs=config['epochs'], imgsz=config['imageSize'], batch=config['batch'],
                device=config['device'], workers=config.get('workers', 0), seed=config['seed'], deterministic=True,
                patience=config['patience'], save=True, save_period=1, cache=config.get('cache', False),
                mosaic=config.get('mosaic', .2), mixup=0, fliplr=.5, hsv_v=.2, scale=.2, translate=.1, plots=True, **extra)
    result = {'status': 'TRAINED_EXPERIMENTAL', 'durationSeconds': time.monotonic()-started,
              'datasetVersion': manifest['version'], 'ontologyVersion': manifest['ontologyVersion'],
              'purpose': config.get('purpose', 'TRAINING'), 'configuration': config, 'bestSha256': digest(output/'weights/best.pt'),
              'lastSha256': digest(output/'weights/last.pt'), 'releaseStatus': 'EXPERIMENTAL'}
    write_json(output / 'training-record.json', result)
    return result
