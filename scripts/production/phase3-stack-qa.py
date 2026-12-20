#!/usr/bin/env python3
"""Bounded local Compose diagnostic; preserves PAD readiness, user containers and all volumes.

Requires existing backend/AI/Caddy images. No build, pull, real credentials, provider mutations,
cloud access, database downgrade or volume deletion. Reports the production Caddy gate as
blocked, then explicitly starts Caddy without dependencies for isolated diagnostic coverage.
"""
import concurrent.futures
import hashlib
import json
import os
from pathlib import Path
import secrets
import shutil
import socket
import ssl
import subprocess
import tempfile
import threading
import time
import urllib.error
import urllib.request

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'docs/aws-production-deployment/evidence/phase3-stack-results.json'
BUNDLE = Path('/tmp/fixgo-production-model-bundle-verified-dce7336')


def main():
    assert shutil.disk_usage(ROOT).free > 1200 * 1024**2, 'Insufficient disk: no cleanup authorized'
    mem = dict(line.split(':', 1) for line in Path('/proc/meminfo').read_text().splitlines())
    assert int(mem['MemAvailable'].split()[0]) > 4 * 1024**2, 'Insufficient available RAM'
    endpoint = json.loads(subprocess.check_output(['docker', 'context', 'inspect']))[0]['Endpoints']['docker']['Host']
    assert endpoint.startswith('unix://') and not os.environ.get('DOCKER_HOST'), 'Local daemon only'
    assert BUNDLE.is_dir()
    resume = os.environ.get('FIXGO_PHASE3_RESUME')
    work = Path(resume).resolve() if resume else Path(tempfile.mkdtemp(prefix='fixgo-phase3-'))
    assert work.parent == Path('/tmp') and work.name.startswith('fixgo-phase3-')
    work.chmod(0o700)
    project = 'fixgo-phase3-' + secrets.token_hex(4)
    report = {'project': project, 'workdir': str(work), 'tests': {}, 'resources': [],
              'scope': 'Local diagnostic, synthetic actors and fixtures plus one public vendor demo image read; unchanged production healthchecks, not release acceptance.',
              'disk_free_before': shutil.disk_usage(ROOT).free, 'mem_available_kib_before': int(mem['MemAvailable'].split()[0])}
    password, jwt, face_token = (secrets.token_hex(32) for _ in range(3))
    def readenv(name):
        return dict(line.split('=', 1) for line in (work / name).read_text().splitlines() if '=' in line)
    if resume:
        previous = json.loads(OUT.read_text())
        assert previous['workdir'] == str(work)
        report = previous
        project = report['project']
        report.pop('failure', None)
        original = readenv('backend.env')
        password, jwt, face_token = original['REDIS_PASSWORD'], original['JWT_SECRET'], original['AI_FACE_SERVICE_TOKEN']

    def write(name, value):
        p = work / name
        p.write_text(value)
        p.chmod(0o600)
        return str(p)

    def envfile(name, values):
        return write(name, ''.join(k + '=' + v + '\n' for k, v in values.items()))

    def port():
        with socket.socket() as s:
            s.bind(('127.0.0.1', 0))
            return s.getsockname()[1]

    http_port, https_port = port(), port()
    if resume:
        existing = readenv('compose.env')
        http_port, https_port = int(existing['HTTP_PORT']), int(existing['HTTPS_PORT'])
    backend_env = envfile('backend.env', {
        'NODE_ENV': 'production', 'DATABASE_URL': f'postgresql://fixgo:{password}@postgres:5432/fixgo',
        'REDIS_URL': f'redis://:{password}@redis:6379', 'REDIS_PASSWORD': password,
        'JWT_SECRET': jwt, 'JWT_REFRESH_SECRET': original['JWT_REFRESH_SECRET'] if resume else secrets.token_hex(32),
        'CORS_ORIGINS': 'https://admin.fixgo.test', 'AI_FACE_SERVICE_TOKEN': face_token,
        'FACE_CORE_ENABLED': 'true', 'FACE_PAD_MODE': 'evaluated', 'FACE_BIOMETRIC_CAPTURE_APPROVED': 'false',
        'SMTP_HOST': '', 'SMTP_USER': '', 'SMTP_PASS': '', 'FIREBASE_PROJECT_ID': 'fixgo-isolated-qa'})
    ai_env = envfile('ai.env', {
        'FACE_CORE_ENABLED': 'true', 'AI_FACE_SERVICE_TOKEN': face_token, 'OBJECT_DETECTOR_ENABLED': 'false',
        'HF_HUB_OFFLINE': '1', 'TRANSFORMERS_OFFLINE': '1', 'OMP_NUM_THREADS': '2', 'OPENBLAS_NUM_THREADS': '2'})
    caddy = write('Caddyfile', (ROOT / 'deploy/production/Caddyfile').read_text().replace('{$API_SITE} {', '{$API_SITE} {\n\ttls internal'))
    compose_env = envfile('compose.env', {
        'RELEASE_ID': 'aws-phase2-local-dce7336', 'BACKEND_ENV_FILE': backend_env, 'AI_ENV_FILE': ai_env,
        'POSTGRES_PASSWORD_FILE': write('postgres-password', password), 'REDIS_PASSWORD_FILE': write('redis-password', password),
        'FIREBASE_CREDENTIAL_FILE': write('firebase.json', '{}'),
        'MODEL_WEIGHTS_DIR': str(BUNDLE / 'weights'), 'MODEL_CACHE_DIR': str(BUNDLE / 'cache'),
        'API_SITE': 'https://localhost', 'CADDY_BIND_IP': '127.0.0.1',
        'HTTP_PORT': str(http_port), 'HTTPS_PORT': str(https_port)})
    # Only QA differences: local CA and inference fixture mounts. No DB port publish.
    override = write('qa-compose.json', json.dumps({'services': {
        'caddy': {'volumes': [f'{caddy}:/etc/caddy/Caddyfile:ro']},
        'ai-service': {'volumes': [f'{ROOT / "ai-service/eval/images"}:/qa-fixtures:ro']}}}))
    cmd = ['docker', 'compose', '--project-directory', str(ROOT), '--env-file', compose_env,
           '-p', project, '-f', str(ROOT / 'docker-compose.prod.yml'), '-f', override]
    def run(args, **kwargs):
        return subprocess.run(args, check=True, capture_output=True, text=True, timeout=kwargs.pop('timeout', 90), **kwargs)
    def compose(*args, **kwargs):
        return run(cmd + list(args), **kwargs)
    def container(service):
        return compose('ps', '-aq', service).stdout.strip()
    def execute(service, *args, **kwargs):
        return compose('exec', '-T', service, *args, **kwargs)
    def wait(service, path, expected):
        script = ("import urllib.request,urllib.error\ntry:\n r=urllib.request.urlopen('http://127.0.0.1:8000" + path + "',timeout=3); print(r.status)\nexcept urllib.error.HTTPError as e: print(e.code)") if service == 'ai-service' else "fetch('http://127.0.0.1:3000" + path + "').then(r=>console.log(r.status)).catch(()=>process.exit(1))"
        for _ in range(90):
            p = subprocess.run(cmd + ['exec', '-T', service] + (['python', '-c', script] if service == 'ai-service' else ['node', '-e', script]), capture_output=True, text=True, timeout=10)
            if p.returncode == 0 and p.stdout.strip() == str(expected):
                return
            time.sleep(1)
        raise RuntimeError('Startup probe failed: ' + service)

    monitoring = threading.Event()
    def monitor():
        while not monitoring.is_set():
            try:
                ids = compose('ps', '-q').stdout.split()
                if ids:
                    rows = [json.loads(x) for x in run(['docker', 'stats', '--no-stream', '--format', '{{json .}}', *ids]).stdout.splitlines()]
                    host_mem = dict(line.split(':', 1) for line in Path('/proc/meminfo').read_text().splitlines())
                    report['resources'].append({'offset_s': round(time.monotonic() - started, 2), 'containers': rows,
                                                'host_mem_available_kib': int(host_mem['MemAvailable'].split()[0]),
                                                'host_swap_free_kib': int(host_mem['SwapFree'].split()[0]),
                                                'host_loadavg': Path('/proc/loadavg').read_text().strip(),
                                                'disk_free': shutil.disk_usage(ROOT).free})
            except Exception:
                pass
            monitoring.wait(2)

    started = time.monotonic()
    thread = threading.Thread(target=monitor, daemon=True)
    try:
        images = ['fixgo/backend:aws-phase2-local-dce7336', 'fixgo/ai-service:aws-phase2-local-dce7336',
                  'postgis/postgis:16-3.4-alpine', 'redis:7-alpine', 'caddy:2.10-alpine']
        report['images'] = [{k: d[k] for k in ['Id', 'RepoTags', 'RepoDigests', 'Size']} for d in json.loads(run(['docker', 'image', 'inspect', *images]).stdout)]
        compose('up', '-d', '--no-build', '--pull', 'never', '--wait', 'postgres', 'redis')
        thread.start()
        if not resume:
            compose('run', '--no-deps', 'backend', 'npx', '--no-install', 'prisma', 'migrate', 'deploy', '--schema', 'prisma-production/schema.prisma')
        compose('up', '-d', '--no-build', '--pull', 'never', 'backend')
        wait('backend', '/api/health/ready', 200)
        seed = "const{PrismaClient}=require('@prisma/client');const p=new PrismaClient();(async()=>{const c=await p.serviceCategory.create({data:{name:'Synthetic QA',slug:'phase3-qa'}});await p.serviceTarget.create({data:{categoryId:c.id,name:'Air conditioner',slug:'air-conditioner',aiPrompts:['a photo of an air conditioner']}});})().finally(()=>p.$disconnect())"
        if not resume:
            execute('backend', 'node', '-e', seed)
        compose('up', '-d', '--no-build', '--pull', 'never', 'ai-service')
        wait('ai-service', '/health', 200)
        ready = execute('ai-service', 'python', '-c', "import requests,json;r=requests.get('http://localhost:8000/ready');print(json.dumps({'http':r.status_code,'body':r.json()}))")
        report['tests']['ai_readiness'] = json.loads(ready.stdout)
        assert report['tests']['ai_readiness']['http'] == 503
        assert report['tests']['ai_readiness']['body']['checks']['backend_catalog'] is True
        assert report['tests']['ai_readiness']['body']['checks']['pad_approved'] is False
        if not resume or 'production_start_gate' not in report['tests']:
            try:
                blocked = subprocess.run(cmd + ['up', '-d', '--no-build', '--pull', 'never', '--wait', '--wait-timeout', '10', 'caddy'], capture_output=True, text=True, timeout=25)
                code, timed_out = blocked.returncode, False
            except subprocess.TimeoutExpired:
                # Compose's dependency-health wait can exceed --wait-timeout.
                code, timed_out = None, True
            report['tests']['production_start_gate'] = {'status': 'BLOCKED_PAD', 'exit_code': code, 'bounded_wait_expired': timed_out,
                'caddy_running': bool(compose('ps', '-q', '--status', 'running', 'caddy').stdout.strip())}
            assert code != 0 and report['tests']['production_start_gate']['caddy_running'] is False
        # Diagnostic only: no readiness modification, no acceptance or production start claim.
        compose('up', '-d', '--no-deps', '--no-build', '--pull', 'never', 'caddy')
        for _ in range(25):
            cert = subprocess.run(['docker', 'cp', container('caddy') + ':/data/caddy/pki/authorities/local/root.crt', str(work / 'root.crt')], capture_output=True)
            if cert.returncode == 0:
                break
            time.sleep(1)
        context = ssl.create_default_context(cafile=str(work / 'root.crt'))
        base = f'https://localhost:{https_port}'
        for _ in range(20):
            try:
                with urllib.request.urlopen(base + '/api/health', context=context, timeout=3) as r:
                    if r.status == 200:
                        break
            except (OSError, urllib.error.URLError):
                pass
            time.sleep(1)
        else:
            raise RuntimeError('Caddy TLS listener startup timeout')
        report['tests']['tls'] = {'status': 'PASS_LOCAL_CA', 'verification': 'Trusted session CA and localhost hostname; no insecure TLS flag.'}
        report['tests']['http'] = {}
        for route, expected in [('/api/health', 200), ('/api/health/ready', 404), ('/api/docs', 404), ('/api/test-face', 404), ('/api/ai/v2/internal/probe', 404), ('/api/payments/webhook/mock-success', 404), ('/ai/face-capabilities', 404), ('/api/users/profile', 401)]:
            try:
                with urllib.request.urlopen(base + route, context=context, timeout=10) as r:
                    status = r.status
            except urllib.error.HTTPError as e:
                status = e.code
            assert status == expected, (route, status)
            report['tests']['http'][route] = status
        pg_info = json.loads(run(['docker', 'inspect', container('postgres')]).stdout)[0]
        pg_host = pg_info['NetworkSettings']['Networks'][project + '_data']['IPAddress']
        probe = run(['node', str(ROOT / 'scripts/production/phase3-stack-probe.cjs')], timeout=100,
            env={**os.environ, 'FIXGO_QA_DATABASE_URL': f'postgresql://fixgo:{password}@{pg_host}:5432/fixgo',
                 'FIXGO_QA_DATABASE_HOST': pg_host, 'FIXGO_QA_DATABASE_PROJECT': project,
                 'FIXGO_QA_HTTPS_ORIGIN': base, 'FIXGO_QA_CA': str(work / 'root.crt'), 'NODE_EXTRA_CA_CERTS': str(work / 'root.crt'),
                 'FIXGO_QA_JWT_SECRET': jwt})
        report['tests']['proxy_probe'] = json.loads(probe.stdout)
        # Small sequential inference batches on one synthetic fixture, concurrency <=2.
        inference = execute('ai-service', 'python', '-c', "import requests,time,json,concurrent.futures\ndef f(i):\n t=time.perf_counter()\n with open('/qa-fixtures/sample_appliance.jpg','rb') as im:r=requests.post('http://localhost:8000/ai/v2/diagnose',files={'file':('qa.jpg',im,'image/jpeg')},timeout=25)\n return {'http':r.status_code,'ms':(time.perf_counter()-t)*1000}\nwith concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex: print(json.dumps(list(ex.map(f,range(8)))))")
        report['tests']['ai_load'] = json.loads(inference.stdout)
        assert all(r['http'] == 200 for r in report['tests']['ai_load'])
        failed_start = subprocess.run(cmd + ['run', '--no-deps', '--name', project + '-startup-failure', 'backend',
            'env', 'JWT_SECRET=short', 'node', 'dist/main.js'], capture_output=True, text=True, timeout=25)
        assert failed_start.returncode != 0
        wait('backend', '/api/health/ready', 200)
        report['tests']['startup_failure'] = {'status': 'PASS_REFUSED_INVALID_CONFIG', 'exit_code': failed_start.returncode,
            'existing_backend_still_ready': True, 'scope': 'One-off invalid configuration refusal; not migration/traffic rollback.'}
        execute('redis', 'sh', '-ec', 'REDISCLI_AUTH="$(cat /run/secrets/redis_password)" redis-cli SET phase3:persistence verified')
        compose('restart', 'postgres', 'redis', 'backend', timeout=100)
        wait('backend', '/api/health/ready', 200)
        count = execute('postgres', 'psql', '-U', 'fixgo', '-d', 'fixgo', '-At', '-c', 'SELECT count(*) FROM service_targets').stdout.strip()
        value = execute('redis', 'sh', '-ec', 'REDISCLI_AUTH="$(cat /run/secrets/redis_password)" redis-cli GET phase3:persistence').stdout.strip()
        assert count == '1' and value == 'verified'
        report['tests']['persistence_restart'] = {'status': 'PASS', 'postgres_targets': 1, 'redis_marker': True}
        compose('up', '-d', '--no-deps', '--force-recreate', '--no-build', '--pull', 'never', 'postgres', 'redis')
        wait('backend', '/api/health/ready', 200)
        assert execute('postgres', 'psql', '-U', 'fixgo', '-d', 'fixgo', '-At', '-c', 'SELECT count(*) FROM service_targets').stdout.strip() == '1'
        assert execute('redis', 'sh', '-ec', 'REDISCLI_AUTH="$(cat /run/secrets/redis_password)" redis-cli GET phase3:persistence').stdout.strip() == 'verified'
        report['tests']['persistence_recreate'] = {'status': 'PASS', 'scope': 'Named volumes; not host reboot or disaster recovery.'}
        report['tests']['rollback'] = {'status': 'NOT_RUN', 'reason': 'No distinct reviewed compatible prior release; baseline tag is not a proven rollback target.'}
        report['status'] = 'PARTIAL_PASS_RELEASE_BLOCKED'
    except Exception as e:
        report['status'] = 'FAILED_DIAGNOSTIC'
        report['failure'] = {'type': type(e).__name__, 'message': str(e) if not isinstance(e, subprocess.CalledProcessError) else 'Command failed; private details withheld'}
        # Private diagnostics stay outside Git; contain synthetic actors/config only.
        (work / 'failure.txt').write_text(str(e) + '\n' + str(getattr(e, 'stdout', '') or '') + '\n' + str(getattr(e, 'stderr', '') or ''))
    finally:
        monitoring.set()
        if thread.is_alive():
            thread.join(timeout=10)
        ids = compose('ps', '-aq').stdout.split()
        report['containers_before_stop'] = [{k: d[k] for k in ['Name', 'State', 'RestartCount']} for d in json.loads(run(['docker', 'inspect', *ids]).stdout)] if ids else []
        # No down -v, rm, prune, or deletion of previous/user resources.
        stopping = time.monotonic()
        compose('stop', '--timeout', '45', timeout=120)
        report['containers_after_stop'] = [{k: d[k] for k in ['Name', 'State', 'RestartCount']} for d in json.loads(run(['docker', 'inspect', *ids]).stdout)] if ids else []
        services = [d for d in report['containers_after_stop'] if any(d['Name'].endswith('-' + s + '-1') for s in ['postgres', 'redis', 'backend', 'ai-service', 'caddy'])]
        report['tests']['graceful_stop'] = {'elapsed_s': round(time.monotonic() - stopping, 2),
            'status': 'PASS_PROCESS_EXIT' if len(services) == 5 and all(not d['State']['OOMKilled'] and d['State']['ExitCode'] in (0,143) for d in services) else 'REVIEW_EXIT_STATES',
            'scope': 'No forced kill/OOM at stop; does not certify all in-flight business jobs drained.'}
        report['disk_free_after'] = shutil.disk_usage(ROOT).free
        report['elapsed_s'] = round(time.monotonic() - started, 2)
        OUT.write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps({'status': report['status'], 'evidence': str(OUT), 'workdir': str(work)}))
    return 0 if report['status'] == 'PARTIAL_PASS_RELEASE_BLOCKED' else 1


if __name__ == '__main__':
    raise SystemExit(main())
