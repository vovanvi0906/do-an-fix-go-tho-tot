"""Versioned continuation. Published runs are read-only inputs."""
import json, hashlib, shutil
from pathlib import Path
OUT = Path(__file__).resolve().parent
ROOT = OUT.parents[2]
BASE = OUT.parent
PRIOR = BASE / 'full-catalog-validation'
def read(p): return json.loads(Path(p).read_text())
def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def save(name, value):
    if shutil.disk_usage(ROOT).free < 6.15 * 2**30: raise RuntimeError('DISK_RESERVE')
    (OUT / name).write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')
def freeze():
    paths = []
    for folder in ['full-catalog-validation','catalog-visual-knowledge-base','v2-final-evaluation']:
        paths += [p for p in (BASE/folder).rglob('*') if p.is_file() and '__pycache__' not in p.parts]
    # Existing protected serving, FaceID, V1/V2 weights and source files.
    paths += [ROOT/p for p in read(PRIOR/'evidence/baseline.json')['protectedHashes']]
    save('evidence/input-lock.json', {str(p.relative_to(ROOT)):sha(p) for p in paths})
if __name__ == '__main__': freeze()
