"""Load only checkpoint globals already present in the pinned trusted Stage-2 model."""
import importlib
import torch
from ultralytics.nn.tasks import DetectionModel
from ultralytics.nn.modules.head import Detect
from .colab_integrity import digest

STAGE2_SHA = 'c5b8428985c80ff237e2c8ea6140884d6c55a0f17dbb1b2304fc10792434372f'


def inspect_checkpoint(path, baseline, classes):
    if digest(baseline) != STAGE2_SHA:
        raise ValueError('TRUSTED_BASELINE_CHANGED')
    allowed = set(torch.serialization.get_unsafe_globals_in_checkpoint(baseline))
    incoming = set(torch.serialization.get_unsafe_globals_in_checkpoint(path))
    if incoming - allowed:
        raise ValueError('UNEXPECTED_CHECKPOINT_GLOBALS')
    globals_ = []
    for dotted in sorted(allowed):
        module, name = dotted.rsplit('.', 1)
        globals_.append(getattr(importlib.import_module(module), name))
    with torch.serialization.safe_globals(globals_):
        checkpoint = torch.load(path, map_location='cpu', weights_only=True)
    model = checkpoint.get('ema') or checkpoint['model']
    names = model.names
    names = [names[i] for i in range(len(names))] if isinstance(names, dict) else names
    if (not isinstance(model, DetectionModel) or not isinstance(model.model[-1], Detect)
            or names != classes or model.model[-1].nc != len(classes)):
        raise ValueError('DETECTION_TASK_OR_CLASS_MAPPING_MISMATCH')
    return {'sha256': digest(path), 'task': 'detect', 'classes': names,
            'trainingArguments': checkpoint.get('train_args', {}),
            'epoch': checkpoint.get('epoch'), 'optimizerPresent': checkpoint.get('optimizer') is not None,
            'checkpointUltralyticsVersion': checkpoint.get('version')}
