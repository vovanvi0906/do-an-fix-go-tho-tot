#!/usr/bin/env python3
"""Boot built backend against a fresh schema fixture, distinct from migration replay QA."""
import json
import os
import secrets
import subprocess
import tempfile
import time
import shutil
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
EVIDENCE = ROOT / 'docs/aws-production-deployment/evidence'


def main():
    endpoint = json.loads(subprocess.check_output(['docker', 'context', 'inspect'], text=True))[0]['Endpoints']['docker']['Host']
    assert endpoint.startswith('unix://') and not os.environ.get('DOCKER_HOST', '').startswith(('tcp:', 'ssh:'))
    name = 'fixgo-image-qa-' + secrets.token_hex(4)
    containers = [name + '-' + service for service in ['postgres', 'redis', 'backend']]
    pg, redis, backend = containers
    password = secrets.token_hex(24)
    temp = Path(tempfile.mkdtemp(prefix='fixgo-backend-image-qa-'))
    def run(args, **kwargs):
        return subprocess.run(args, check=True, text=True, **kwargs)
    report = {'scope': 'Current Node22 production image after production-baseline migrate deploy. Synthetic actors only; no development data or provider requests.', 'tests': {}}
    try:
        run(['docker', 'network', 'create', name], stdout=subprocess.DEVNULL)
        run(['docker', 'run', '-d', '--pull=never', '--name', pg, '--network', name, '--network-alias', 'postgres',
             '--tmpfs', '/var/lib/postgresql/data:rw,size=512m', '--memory=768m', '-p', '127.0.0.1::5432',
             '-e', 'POSTGRES_USER=fixgo', '-e', 'POSTGRES_DB=fixgo', '-e', 'POSTGRES_PASSWORD=' + password,
             'postgis/postgis:16-3.4-alpine'], stdout=subprocess.DEVNULL)
        run(['docker', 'run', '-d', '--pull=never', '--name', redis, '--network', name, '--network-alias', 'redis',
             '--tmpfs', '/data:rw,size=64m', '--memory=128m', 'redis:7-alpine', 'redis-server', '--save', '',
             '--requirepass', password], stdout=subprocess.DEVNULL)
        for _ in range(60):
            if subprocess.run(['docker', 'exec', pg, 'pg_isready', '-h', '127.0.0.1', '-U', 'fixgo'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode == 0:
                break
            time.sleep(1)
        else:
            raise RuntimeError('PostgreSQL startup timeout')
        port = subprocess.check_output(['docker', 'port', pg, '5432/tcp'], text=True).strip().rsplit(':', 1)[1]
        schema = temp / 'schema.prisma'
        shutil.copyfile(ROOT / 'server/prisma/schema.prisma', schema)
        shutil.copytree(ROOT / 'server/prisma/production-baseline', temp / 'migrations')
        isolated = json.loads((EVIDENCE / 'phase2-isolated-backend.json').read_text())
        with (EVIDENCE / 'phase2-backend-baseline-migration.log').open('w') as log:
            run([isolated['node'], str(Path(isolated['server']) / 'node_modules/prisma/build/index.js'), 'migrate', 'deploy', '--schema', str(schema)], cwd=temp, env={**os.environ, 'DATABASE_URL': f'postgresql://fixgo:{password}@127.0.0.1:{port}/fixgo'}, stdout=log, stderr=subprocess.STDOUT)
        values = {'NODE_ENV': 'production', 'DATABASE_URL': f'postgresql://fixgo:{password}@postgres:5432/fixgo',
                  'REDIS_URL': f'redis://:{password}@redis:6379', 'REDIS_HOST': 'redis', 'REDIS_PORT': '6379', 'REDIS_PASSWORD': password,
                  'JWT_SECRET': secrets.token_hex(32), 'JWT_REFRESH_SECRET': secrets.token_hex(32), 'CORS_ORIGINS': 'https://admin.fixgo.test',
                  'AI_SERVICE_URL': 'http://ai-service:8000', 'FACE_PAD_MODE': 'evaluated', 'FACE_CORE_ENABLED': 'true', 'FACE_BIOMETRIC_CAPTURE_APPROVED': 'false',
                  'SMTP_HOST': '', 'SMTP_USER': '', 'SMTP_PASS': ''}
        envfile = temp / 'backend.env';envfile.write_text(''.join(k + '=' + v + '\n' for k, v in values.items()));envfile.chmod(0o600)
        image = os.environ.get('FIXGO_QA_BACKEND_IMAGE', 'fixgo/backend:aws-phase2-local-dce7336')
        run(['docker', 'run', '-d', '--pull=never', '--name', backend, '--network', name, '--memory=1g', '--init',
             '--env-file', str(envfile), image], stdout=subprocess.DEVNULL)
        script = "Promise.all(['/api/health','/api/health/ready','/api/docs'].map(async p=>[p,(await fetch('http://127.0.0.1:3000'+p)).status])).then(v=>{console.log(JSON.stringify(v));if(v[0][1]!==200||v[1][1]!==200||v[2][1]!==404)process.exit(1)}).catch(()=>process.exit(1))"
        for _ in range(45):
            probe = subprocess.run(['docker', 'exec', backend, 'node', '-e', script], capture_output=True, text=True)
            if probe.returncode == 0:
                break
            time.sleep(1)
        else:
            raise RuntimeError('Backend startup or readiness failed')
        report['tests']['startup_and_health'] = {'status': 'PASS', 'http': json.loads(probe.stdout)}
        origin = 'http://' + json.loads(subprocess.check_output(['docker', 'inspect', backend], text=True))[0]['NetworkSettings']['Networks'][name]['IPAddress'] + ':3000'
        network = subprocess.run(['node', str(ROOT / 'scripts/production/backend-network-probe.cjs')], env={**os.environ,
                                 'FIXGO_QA_DATABASE_URL': f'postgresql://fixgo:{password}@127.0.0.1:{port}/fixgo',
                                 'FIXGO_QA_BACKEND_ORIGIN': origin, 'FIXGO_QA_JWT_SECRET': values['JWT_SECRET']}, capture_output=True, text=True, timeout=60)
        if network.returncode:
            raise RuntimeError('Disposable backend network probe failed; values withheld')
        report['network_checks'] = json.loads(network.stdout)
        report['node'] = subprocess.check_output(['docker', 'exec', backend, 'node', '--version'], text=True).strip()
        report['user'] = subprocess.check_output(['docker', 'exec', backend, 'id', '-u'], text=True).strip()
        run(['docker', 'restart', backend], stdout=subprocess.DEVNULL)
        for _ in range(30):
            probe = subprocess.run(['docker', 'exec', backend, 'node', '-e', script], capture_output=True, text=True)
            if probe.returncode == 0:
                break
            time.sleep(1)
        else:
            raise RuntimeError('Backend restart readiness failed')
        report['tests']['restart'] = {'status': 'PASS'}
        report['resource_snapshot'] = json.loads(subprocess.check_output(['docker', 'stats', '--no-stream', '--format', '{{json .}}', backend], text=True))
        report['image_id'] = subprocess.check_output(['docker', 'image', 'inspect', '--format', '{{.Id}}', image], text=True).strip()
    finally:
        logs = subprocess.run(['docker', 'logs', backend], capture_output=True, text=True)
        (EVIDENCE / 'phase2-backend-image-startup.log').write_text(logs.stdout + logs.stderr)
        subprocess.run(['docker', 'stop', '--time', '5', *containers], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        subprocess.run(['docker', 'rm', *containers], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        subprocess.run(['docker', 'network', 'rm', name], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        (EVIDENCE / 'phase2-backend-image-results.json').write_text(json.dumps(report, indent=2) + '\n')
        envfile = temp / 'backend.env'
        if envfile.exists():
            envfile.unlink()
    print(json.dumps(report, indent=2))


if __name__ == '__main__':
    main()
