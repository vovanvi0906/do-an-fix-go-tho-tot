#!/usr/bin/env python3
"""Run reproducible Node22 dependency/build/unit checks outside the development workspace."""
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
config = json.loads((ROOT / 'docs/aws-production-deployment/evidence/phase2-isolated-backend.json').read_text())
work, server = Path(config['directory']), Path(config['server'])
assert server.parent == work and work.name.startswith('fixgo-phase2-backend-') and not work.is_relative_to(ROOT)
# Refresh code only; never copy .env, credentials, generated clients or node_modules from development.
for folder in ['src', 'prisma', 'scripts', 'test', 'config']:
    shutil.copytree(ROOT / 'server' / folder, server / folder, dirs_exist_ok=True, ignore=shutil.ignore_patterns('__pycache__', '*.pyc', '.env*'))
for name in ['package.json', 'package-lock.json', '.babelrc']:
    shutil.copyfile(ROOT / 'server' / name, server / name)
label = sys.argv[1] if len(sys.argv) > 1 else 'final'
assert label.replace('-', '').isalnum()
env = {**os.environ, 'PATH': str(work / 'bin') + ':' + os.environ['PATH'], 'NODE_ENV': 'test',
       'DATABASE_URL': 'postgresql://offline:offline@127.0.0.1:1/offline', 'REDIS_URL': 'redis://127.0.0.1:1',
       'GIT_DIR': str(ROOT / '.git'), 'GIT_WORK_TREE': str(ROOT), 'SMTP_USER': '', 'SMTP_PASS': ''}
commands = [('install', ['npm', 'ci', '--ignore-scripts', '--no-audit', '--no-fund', '--cache', str(work / 'npm-cache')]),
            ('generate', [config['node'], 'node_modules/prisma/build/index.js', 'generate']),
            ('build', ['npm', 'run', 'build']), ('unit', ['npm', 'test', '--', '--runInBand'])]
results = {}
for stage, command in commands:
    with (ROOT / f'docs/aws-production-deployment/evidence/phase2-backend-{label}-{stage}.log').open('w') as log:
        process = subprocess.run(command, cwd=server, env=env, stdout=log, stderr=subprocess.STDOUT)
    results[stage] = {'status': 'PASS' if process.returncode == 0 else 'FAIL', 'exit_code': process.returncode}
    if process.returncode:
        break
(ROOT / f'docs/aws-production-deployment/evidence/phase2-backend-{label}-results.json').write_text(json.dumps(results, indent=2) + '\n')
print(json.dumps(results, indent=2))
raise SystemExit(1 if any(v['status'] == 'FAIL' for v in results.values()) else 0)
