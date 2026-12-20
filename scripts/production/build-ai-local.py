#!/usr/bin/env python3
"""Local AI build with measured disk guard. Does not prune or delete existing resources."""
import json
import os
import signal
import shutil
import subprocess
import time
import sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'docs/aws-production-deployment/evidence'
component = 'backend' if len(sys.argv) > 1 and sys.argv[1] == 'backend' else 'ai'
minimum = 2250 * 1024**2 if component == 'backend' else 4 * 1024**3
reserve = 750 * 1024**2
before = shutil.disk_usage(ROOT).free
if before < minimum:
    raise SystemExit('STOP: insufficient measured disk budget for this local build; no cleanup performed')
report = {'free_before_bytes': before, 'reserve_bytes': reserve, 'build_tag': 'fixgo/' + ('backend' if component == 'backend' else 'ai-service') + ':aws-phase2-local-dce7336', 'snapshots': []}
with (OUT / ('phase2-' + component + '-image-build.log')).open('w') as log:
    proc = subprocess.Popen(['docker', 'build', '-t', report['build_tag'], '-f', 'server/Dockerfile' if component == 'backend' else 'ai-service/Dockerfile.production', 'server' if component == 'backend' else 'ai-service'], cwd=ROOT, stdout=log, stderr=subprocess.STDOUT, start_new_session=True)
    while proc.poll() is None:
        available = shutil.disk_usage(ROOT).free
        report['snapshots'].append({'elapsed_seconds': len(report['snapshots']) * 5, 'free_bytes': available})
        if available < reserve:
            report['stopped_for_disk_reserve'] = True
            os.killpg(proc.pid, signal.SIGINT)
            break
        time.sleep(5)
    report['exit_code'] = proc.wait()
report['free_after_bytes'] = shutil.disk_usage(ROOT).free
if report['exit_code'] == 0:
    report['image'] = json.loads(subprocess.check_output(['docker', 'image', 'inspect', report['build_tag']], text=True))[0]['Id']
report['status'] = 'PASS' if report['exit_code'] == 0 else 'FAIL'
(OUT / ('phase2-' + component + '-image-build-results.json')).write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps({k:v for k,v in report.items() if k != 'snapshots'}, indent=2))
raise SystemExit(report['exit_code'])
