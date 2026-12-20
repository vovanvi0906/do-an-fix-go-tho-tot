#!/usr/bin/env python3
"""Copy only backend code/test inputs; keep development node_modules and private .env untouched."""
import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
work = Path(tempfile.mkdtemp(prefix='fixgo-phase2-backend-'))
server = work / 'server'
server.mkdir()
for folder in ['src', 'prisma', 'scripts', 'test', 'config']:
    shutil.copytree(ROOT / 'server' / folder, server / folder, ignore=shutil.ignore_patterns('__pycache__', '*.pyc', '.env*'))
for name in ['package.json', 'package-lock.json', '.babelrc']:
    shutil.copyfile(ROOT / 'server' / name, server / name)
(work / 'bin').mkdir()
node = work / 'bin/node'
with node.open('wb') as output:
    subprocess.run(['docker', 'run', '--rm', '--pull=never', 'node:22-bookworm-slim', 'cat', '/usr/local/bin/node'], stdout=output, check=True)
node.chmod(0o700)
report = {'directory': str(work), 'server': str(server), 'node': str(node), 'node_version': subprocess.check_output([str(node), '--version'], text=True).strip(), 'private_env_copied': False}
(ROOT / 'docs/aws-production-deployment/evidence/phase2-isolated-backend.json').write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps(report, indent=2))
