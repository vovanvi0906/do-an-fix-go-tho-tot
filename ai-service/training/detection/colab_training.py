"""GPU-only warm start and optimizer-preserving interrupted-run resume."""
import json, os, platform, shutil
from pathlib import Path
import torch, ultralytics
from ultralytics import YOLO
from colab_integrity import digest


def verify_model(path, classes):
    model = YOLO(str(path))
    if model.task != 'detect' or list(model.names.values()) != classes:
        raise ValueError('MODEL_TASK_OR_MAPPING_MISMATCH')
    return model


def _write_meta(folders, pin, mode):
    runtime_info = json.dumps({'mode': mode, 'torch': torch.__version__, 'ultralytics': ultralytics.__version__,
                               'python': platform.python_version(), 'cuda': torch.version.cuda,
                               'gpu': torch.cuda.get_device_name(0)}, indent=2) + '\n'
    prov_info = json.dumps(pin, indent=2) + '\n'
    for folder in folders:
        folder.mkdir(parents=True, exist_ok=True)
        (folder / 'provenance.json').write_text(prov_info)
        (folder / 'runtime.json').write_text(runtime_info)


def run_training(package, data_yaml, run_dir, persistent_dir, classes):
    if not torch.cuda.is_available():
        raise RuntimeError('CUDA_GPU_REQUIRED; CPU fallback forbidden')
    cfg, pin = json.loads((package / 'gpu-config.json').read_text()), json.loads((package / 'provenance.json').read_text())
    if digest(package / 'stage2-best.pt') != pin['initialSha256']:
        raise ValueError('INITIAL_CHECKPOINT_CHANGED')
    run_dir, persistent_dir = Path(run_dir), Path(persistent_dir)
    persistent_dir.mkdir(parents=True, exist_ok=True)
    last, record = persistent_dir / 'weights/last.pt', persistent_dir / 'provenance.json'
    if record.exists() and json.loads(record.read_text()) != pin:
        raise ValueError('RESUME_PROVENANCE_CHANGED')
    record.write_text(json.dumps(pin, indent=2) + '\n')
    model = verify_model(last if last.exists() else package / 'stage2-best.pt', classes)
    if last.exists():
        if digest(last) != json.loads((persistent_dir / 'checkpoint-state.json').read_text())['lastSha256']:
            raise ValueError('RESUME_CHECKPOINT_CHANGED')
        options = resume_options(last, data_yaml, run_dir, persistent_dir)
        if options is None:
            _sync_metadata(persistent_dir, run_dir)
            print('Completed run: export existing checkpoints; no additional training.')
            return persistent_dir
        mode = 'TRUE_RESUME'
    else:
        mode = 'WARM_START_FROM_STAGE2; new optimizer and schedule'
        options = dict(cfg, data=str(data_yaml), project=str(run_dir.parent), name=run_dir.name, exist_ok=True, device=0)
    _write_meta((persistent_dir, run_dir), pin, mode)
    model.add_callback('on_model_save', lambda trainer: persist_run(trainer, persistent_dir))
    model.train(**options)
    persist_run(model.trainer, persistent_dir)
    save_dir = getattr(getattr(model, 'trainer', None), 'save_dir', None)
    if isinstance(save_dir, (str, os.PathLike)):
        _sync_metadata(persistent_dir, Path(save_dir))
    return persistent_dir


def resume_options(last, data_yaml, run_dir, persistent_dir):
    state = torch.load(last, map_location='cpu', weights_only=False)
    if state.get('epoch', -1) < 0 or state['epoch'] + 1 >= state['train_args']['epochs']:
        return None
    if state.get('optimizer') is None:
        raise ValueError('UNFINISHED_CHECKPOINT_MISSING_OPTIMIZER')
    if run_dir.resolve() != persistent_dir.resolve():
        shutil.copytree(persistent_dir, run_dir, dirs_exist_ok=True)
    return dict(resume=True, data=str(data_yaml), device=0, save_dir=str(run_dir))


def _sync_metadata(source_dir, target_dir):
    source_dir, target_dir = Path(source_dir), Path(target_dir)
    if source_dir.resolve() == target_dir.resolve():
        return
    target_dir.mkdir(parents=True, exist_ok=True)
    for name in ('provenance.json', 'runtime.json'):
        if (source_dir / name).is_file():
            shutil.copy2(source_dir / name, target_dir / name)


def persist_run(trainer, destination):
    destination = Path(destination)
    for relative in ['weights/last.pt', 'weights/best.pt', 'args.yaml', 'results.csv', 'provenance.json', 'runtime.json']:
        source = Path(trainer.save_dir) / relative
        if source.is_file() and source.resolve() != (destination / relative).resolve():
            target = destination / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            temp = target.with_suffix(target.suffix + '.partial')
            shutil.copy2(source, temp)
            os.replace(temp, target)
    last = destination / 'weights/last.pt'
    if last.is_file():
        temp = destination / 'checkpoint-state.json.partial'
        temp.write_text(json.dumps({'lastSha256': digest(last)}))
        os.replace(temp, destination / 'checkpoint-state.json')
