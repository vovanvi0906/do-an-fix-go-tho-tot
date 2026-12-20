#!/usr/bin/env python3
"""Stage only inventoried model artifacts locally; never SSH, never copy datasets/biometrics."""
import argparse
import hashlib
import json
import shutil
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]


def digest(path):
    h = hashlib.sha256()
    with path.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--output', required=True)
    args = parser.parse_args()
    target = Path(args.output).expanduser().resolve()
    if target.exists() or target.is_relative_to(ROOT) or not target.parent.is_dir():
        raise ValueError('Output must be a new directory outside repository with an existing parent')
    rows = json.loads((ROOT / 'docs/aws-production-deployment/evidence/model-artifacts.json').read_text())['artifacts']
    selected = [row for row in rows if row['required'] and not row['path'].startswith('weights/multiservice-observer-')]
    total = sum(row['bytes'] for row in selected)
    if shutil.disk_usage(target.parent).free < total + 512 * 1024 * 1024:
        raise ValueError('Insufficient staging space; keep >=512 MiB additional free')
    allowed = [(ROOT / 'ai-service/weights').resolve(), (Path.home() / '.cache/fixgo-pad-mn3').resolve(),
               (Path.home() / '.cache/huggingface/hub/models--openai--clip-vit-base-patch32').resolve()]
    target.mkdir(mode=0o755)
    for row in selected:
        source = Path(row['source']).expanduser()
        if not source.is_absolute():
            source = ROOT / source
        if '..' in source.parts:
            raise ValueError('Source traversal is forbidden')
        lexical_source = source.absolute()
        source = source.resolve()
        destination = (target / row['path']).resolve()
        if not any(lexical_source.is_relative_to(folder) for folder in allowed) or not destination.is_relative_to(target):
            raise ValueError('Artifact path outside approved model roots')
        if digest(source) != row['sha256']:
            raise ValueError('Source artifact changed: ' + row['path'])
        destination.parent.mkdir(mode=0o755, parents=True, exist_ok=True)
        shutil.copyfile(source, destination)  # dereference Hugging Face blob links
        destination.chmod(0o644)
        if digest(destination) != row['sha256']:
            raise ValueError('Staged artifact hash mismatch: ' + row['path'])
    (target / 'checksums.sha256').write_text(''.join(row['sha256'] + '  ' + row['path'] + '\n' for row in selected))
    print(json.dumps({'status': 'PASS', 'staging_directory': str(target), 'artifacts': len(selected),
                      'bytes': total, 'verification': 'source and copy SHA256 match inventory',
                      'scope': 'Local model artifacts only; no transfer or cloud deployment.'}, indent=2))


if __name__ == '__main__':
    main()
