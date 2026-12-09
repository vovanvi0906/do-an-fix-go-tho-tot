"""Build only the small Stage-2 continuation kit; preserve the historical dataset ZIP."""
import json
import re
import zipfile
from pathlib import Path
from .records import digest


def build_kit(root=Path('.')):
    source = root / 'ai-service/training/detection'
    recovery = root / 'docs/ai-object-detection-implementation/recovery'
    verified = json.loads((recovery / 'codex-evidence/artifact-verification.json').read_text())
    config = json.loads((recovery / 'mc-gpu-finetune-config.json').read_text())
    weights = root / '.detector-data/experiments/fixgo-mc10-stage2-v1/weights/best.pt'
    if digest(weights) != verified['stage2Best']['sha256']:
        raise ValueError('STAGE2_CHECKPOINT_CHANGED')
    provenance = {k: verified[k] for k in ['datasetVersion', 'mappingVersion']}
    provenance.update(initialSha256=digest(weights), ultralytics='8.4.188',
                      strategy='warm-start-stage2-new-optimizer', config=config)
    kit = root / '.detector-data/multiclass-v1/fixgo-stage2-gpu-kit-v1.zip'
    with zipfile.ZipFile(kit, 'w', compression=zipfile.ZIP_DEFLATED) as archive:
        archive.write(weights, 'stage2-best.pt')
        for name in ['colab_training.py', 'colab_export.py', 'colab_integrity.py', 'operating_metrics.py']:
            archive.write(source / name, name)
        archive.writestr('gpu-config.json', json.dumps(config, indent=2))
        archive.writestr('provenance.json', json.dumps(provenance, indent=2))
        for old, new in [('multiclass-class-mapping.json', 'class-mapping.json'),
                         ('multiclass-dataset-manifest.json', 'dataset-manifest.json')]:
            archive.write(recovery / old, new)
        archive.write(weights.parent.parent / 'training-record.json', 'stage2-training-record.json')
    checksum = digest(kit)
    notebook = source / 'multiclass_train_colab.ipynb'
    body = json.loads(notebook.read_text())
    patch_notebook(body, checksum, (source / 'colab_integrity.py').read_text())
    notebook.write_text(json.dumps(body, indent=2, ensure_ascii=False) + '\n')
    result = {'path': str(kit), 'sha256': checksum, 'bytes': kit.stat().st_size,
              'config': config, 'provenance': provenance}
    (recovery / 'codex-evidence/gpu-kit.json').write_text(json.dumps(result, indent=2) + '\n')
    return result


def patch_notebook(body, checksum, integrity_source):
    patched = 0
    for cell in body['cells']:
        text = ''.join(cell['source'])
        if cell['cell_type'] != 'code':
            continue
        if text.startswith('"""Bounded, non-destructive archive import'):
            cell['source'] = integrity_source.splitlines(keepends=True)
        if 'safe_extract(KIT_ZIP,' in text:
            text, count = re.subn(r"(safe_extract\(KIT_ZIP, .*?, ')[0-9a-f]{64}('\))",
                                 lambda match: match[1] + checksum + match[2], text)
            cell['source'] = text.splitlines(keepends=True)
            patched += count
    if patched != 1:
        raise ValueError('NOTEBOOK_KIT_PIN_NOT_FOUND')


if __name__ == '__main__':
    print(json.dumps(build_kit(), indent=2))
