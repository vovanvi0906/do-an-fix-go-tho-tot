"""Materialize one immutable YOLO dataset, preserving raw images via hard links."""
import os
import shutil
from .records import write_json, digest, resources, version
from .splitting import assert_disjoint


def export_dataset(manifest, root, evaluation_only=False):
    if manifest['version'] != version({k: v for k, v in manifest.items() if k != 'version'}):
        raise ValueError('DATASET_MANIFEST_CHANGED')
    assert_disjoint(manifest['records'])
    resources(root.parent, sum(__import__('pathlib').Path(r['path']).stat().st_size for r in manifest['records']))
    root.mkdir(exist_ok=False)
    classes = manifest['classes']
    for row in manifest['records']:
        if digest(row['path']) != row['sha256']:
            raise ValueError('RAW_IMAGE_CHANGED')
        name = row['sha256'] + __import__('pathlib').Path(row['path']).suffix.lower()
        image = root / 'images' / row['split'] / name
        label = root / 'labels' / row['split'] / (row['sha256'] + '.txt')
        image.parent.mkdir(parents=True, exist_ok=True)
        label.parent.mkdir(parents=True, exist_ok=True)
        try:
            os.link(row['path'], image)
        except OSError:
            shutil.copyfile(row['path'], image)
        text = '\n'.join(str(classes.index(b['className']))+' '+' '.join(map(str, b['xywh'])) for b in row['boxes'])
        label.write_text(text+'\n' if text else '')
    # JSON is valid YAML, preserving absolute path/names without unsafe YAML constructors.
    # Ultralytics requires train/val keys even for test-only data; no training is invoked.
    write_json(root / 'data.yaml', {'path': str(root.resolve()),
                                   'train': 'images/test' if evaluation_only else 'images/train',
                                   'val': 'images/test' if evaluation_only else 'images/val',
                                   'test': 'images/test', 'names': classes})
    write_json(root / 'ATTRIBUTION.json', manifest.get('sources', []))
    write_json(root / 'pins.json', {str(p.relative_to(root)): digest(p) for p in root.rglob('*') if p.is_file()})
