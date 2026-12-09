"""Resume only a local, verified unfinished experiment with unchanged data pins."""
import json
from pathlib import Path
from .records import digest, resources, within


def resume(run, exported, expected_last_sha256):
    run, exported = Path(run), Path(exported)
    if (run/'training-record.json').exists():
        raise ValueError('COMPLETED_EXPERIMENT_CANNOT_RESUME')
    checkpoint = run/'weights/last.pt'
    if digest(checkpoint) != expected_last_sha256:
        raise ValueError('RESUME_CHECKPOINT_CHANGED')
    for relative, checksum in json.loads((exported/'pins.json').read_text()).items():
        if digest(within(exported, relative)) != checksum:
            raise ValueError('RESUME_DATA_CHANGED')
    resources(run, 1024**3, min_ram=2*1024**3)
    from ultralytics import YOLO
    model = YOLO(str(checkpoint))
    if model.task != 'detect':
        raise ValueError('DETECTION_TASK_REQUIRED')
    return model.train(resume=True)
