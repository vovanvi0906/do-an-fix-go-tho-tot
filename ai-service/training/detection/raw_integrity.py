"""Check the immutable download inventory before annotation normalization."""
import json
from .records import digest, within


def verify_raw(folder):
    manifest_path = folder.parent / (folder.name+'.json')
    if not manifest_path.is_file():
        raise ValueError('RAW_DOWNLOAD_MANIFEST_REQUIRED')
    inventory = json.loads(manifest_path.read_text())
    for relative, checksum in inventory['files'].items():
        if digest(within(folder, relative)) != checksum:
            raise ValueError('IMMUTABLE_SOURCE_CHANGED')
    return inventory
