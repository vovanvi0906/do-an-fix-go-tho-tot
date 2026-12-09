"""Refresh mutable review snapshots atomically; immutable manifests use records.write_json."""
import json
from pathlib import Path


def write_snapshot(path, data):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(path.name + '.pending')
    with temporary.open('x', encoding='utf-8') as stream:
        stream.write(json.dumps(data, indent=2, ensure_ascii=False) + '\n')
    temporary.replace(path)
