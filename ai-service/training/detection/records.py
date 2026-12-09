"""Canonical manifests and resource guards shared by pipeline stages."""
import hashlib
import json
import os
import shutil
from pathlib import Path


def digest(path):
    sha = hashlib.sha256()
    with Path(path).open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            sha.update(chunk)
    return sha.hexdigest()


def version(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, ensure_ascii=False,
                                    separators=(',', ':')).encode()).hexdigest()


def write_json(path, value):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('x', encoding='utf-8') as stream:
        json.dump(value, stream, ensure_ascii=False, indent=2)


def resources(root, planned_bytes=0, reserve_bytes=6 * 1024**3, min_ram=512 * 1024**2):
    root = Path(root)
    free = shutil.disk_usage(root).free
    mem = dict(line.split(':', 1) for line in Path('/proc/meminfo').read_text().splitlines())
    available = int(mem['MemAvailable'].split()[0]) * 1024
    if free < planned_bytes + reserve_bytes:
        raise ValueError('DISK_BUDGET_EXCEEDED')
    if available < min_ram:
        raise ValueError('RAM_BUDGET_EXCEEDED')
    return {'freeBytes': free, 'availableRamBytes': available,
            'cpuCount': os.cpu_count(), 'plannedBytes': planned_bytes}


def within(root, relative):
    root = Path(root).resolve()
    result = (root / relative).resolve()
    if not result.is_relative_to(root):
        raise ValueError('PATH_TRAVERSAL')
    return result
