"""Reuse a pinned raw version even when approval/mapping metadata evolves."""
import json
from pathlib import Path
from .records import within, digest


def source_identity(source):
    return tuple(source.get(k) for k in ['workspace', 'project', 'datasetVersion'])


def cached_source(root, source):
    root = Path(root)
    if not root.exists():
        return None
    for report in sorted(root.glob('*.json')):
        value = json.loads(report.read_text())
        if 'source' not in value or source_identity(value['source']) != source_identity(source):
            continue
        folder = within(root, value['sourceVersion'])
        if not folder.is_dir():
            raise ValueError('CACHED_SOURCE_MISSING')
        return folder, value
    return None


def verify_cache(folder, report):
    for relative, checksum in report['files'].items():
        if digest(within(folder, relative)) != checksum:
            raise ValueError('RAW_SOURCE_CHANGED')
