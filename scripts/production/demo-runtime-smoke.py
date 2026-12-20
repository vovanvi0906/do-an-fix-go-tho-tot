#!/usr/bin/env python3
"""Focused local demo startup/TLS/WSS smoke using existing images and synthetic QA DB.

No image builds/pulls, migrations, business writes, cloud access or volume deletion.
Bind updated deployment source into prior QA images; these are NOT release artifacts.
"""
import base64
import importlib.util
import json
import os
from pathlib import Path
import secrets
import shutil
import socket
import ssl
import subprocess
import tempfile
import time
import urllib.error
import urllib.request

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'docs/aws-production-deployment/evidence/phase3-stack-results.json'


def main():
    assert shutil.disk_usage(ROOT).free > 1200 * 1024**2, 'Insufficient disk; no cleanup authorized'
    mem = dict(line.split(':', 1) for line in Path('/proc/meminfo').read_text().splitlines())
    assert int(mem['MemAvailable'].split()[0]) > 4 * 1024**2, 'Insufficient available RAM'
    endpoint = json.loads(subprocess.check_output(['docker', 'context', 'inspect']))[0]['Endpoints']['docker']['Host']
    assert endpoint.startswith('unix://') and not os.environ.get('DOCKER_HOST'), 'Local daemon only'
    old = json.loads(OUT.read_text())
    prior_project = old['project']
    assert prior_project.startswith('fixgo-phase3-') and old['scope'].startswith('Local diagnostic') and 'synthetic actors' in old['scope']
    assert not subprocess.check_output(['docker', 'ps', '-q', '--filter', 'label=com.docker.compose.project=' + prior_project]).strip(), 'Prior QA project must be stopped'
    for name in ('postgres_data', 'redis_data'):
        info = json.loads(subprocess.check_output(['docker', 'volume', 'inspect', prior_project + '_' + name]))[0]
        assert info['Labels']['com.docker.compose.project'] == prior_project
    work = Path(tempfile.mkdtemp(prefix='fixgo-demo-runtime-')); work.chmod(0o700)
    project = 'fixgo-demo-' + secrets.token_hex(4)
    spec = importlib.util.spec_from_file_location('private_inputs', ROOT / 'scripts/production/validate-inputs.py')
    inputs = importlib.util.module_from_spec(spec); spec.loader.exec_module(inputs)
    old_config = inputs.envfile(Path(old['workdir']) / 'compose.env')
    old_backend = inputs.envfile(old_config['BACKEND_ENV_FILE'])
    report = dict(scope='Local targeted thesis-demo startup, real models/catalog, HTTPS/WSS; not AWS or human biometric acceptance',
                  project=project, workdir=str(work), checks={}, image_delivery='Existing QA images with reviewed source bind mounts, no rebuild/pull',
                  database='Reused stopped synthetic Phase3 QA volumes only; no business writes/migrations',
                  disk_free_before=shutil.disk_usage(ROOT).free)

    def write(name, data):
        p = work / name; p.write_text(data); p.chmod(0o600); return str(p)

    def envfile(name, values):
        return write(name, ''.join(f'{key}={value}\n' for key, value in values.items()))

    def run(args, timeout=30, **kwargs):
        result = subprocess.run(args, capture_output=True, text=True, timeout=timeout, **kwargs)
        if result.returncode:
            write('command-failure.txt', result.stdout + result.stderr)
            raise RuntimeError('Local demo command failed; private diagnostic retained, values withheld')
        return result

    def port():
        with socket.socket() as s:
            s.bind(('127.0.0.1', 0)); return str(s.getsockname()[1])

    backend = inputs.envfile(ROOT / 'deploy/demo/backend.env.example')
    ai = inputs.envfile(ROOT / 'deploy/demo/ai.env.example')
    for values in (backend, ai):
        for key, value in values.items():
            if 'CHANGE_ME' in value: values[key] = 'synthetic-test-only'
    key = base64.b64encode(secrets.token_bytes(32)).decode()
    backend.update(DATABASE_URL=old_backend['DATABASE_URL'], REDIS_URL=old_backend['REDIS_URL'],
                   REDIS_PASSWORD=old_backend['REDIS_PASSWORD'], JWT_SECRET=secrets.token_hex(32),
                   JWT_REFRESH_SECRET=secrets.token_hex(32), OTP_HASH_SECRET=secrets.token_hex(32),
                   AI_FACE_SERVICE_TOKEN=secrets.token_hex(32), CORS_ORIGINS='https://admin.fixgo.test',
                   FACE_TEMPLATE_KEYS_JSON=json.dumps({'v1': key}), FACE_NONCE_KEY_BASE64=key,
                   BANK_ACCOUNT_ENCRYPTION_KEY=key, FIREBASE_PROJECT_ID='fixgo-isolated-qa',
                   SMTP_HOST='', SMTP_USER='', SMTP_PASS='')
    ai['AI_FACE_SERVICE_TOKEN'] = backend['AI_FACE_SERVICE_TOKEN']
    config = dict(old_config, FIXGO_DEPLOYMENT_SCOPE='thesis-demo', BACKEND_ENV_FILE=envfile('backend.env', backend),
                  AI_ENV_FILE=envfile('ai.env', ai), HTTP_PORT=port(), HTTPS_PORT=port(),
                  DEMO_ALLOWED_CIDRS='127.0.0.1/32 ::1/128', API_SITE='https://localhost', CADDY_BIND_IP='127.0.0.1')
    config['FIREBASE_CREDENTIAL_FILE'] = write('firebase.json', json.dumps({'type': 'service_account', 'project_id': 'fixgo-isolated-qa'}))
    compiled = {}
    for name in ('config/production.config.js', 'modules/workers/face/face-core.config.js'):
        source = ROOT / 'server/src' / name
        babel = "const b=require('@babel/core'); process.stdout.write(b.transformFileSync(process.argv[1],{configFile:process.cwd()+'/.babelrc'}).code)"
        p = work / ('compiled-' + source.name)
        p.write_text(run(['node', '-e', babel, str(source)], cwd=ROOT / 'server').stdout)
        p.chmod(0o644); compiled[name] = str(p)
    caddy = write('Caddyfile', (ROOT / 'deploy/demo/Caddyfile').read_text().replace('{$API_SITE} {', '{$API_SITE} {\n\ttls internal'))
    override = {'services': {
        'backend': {'volumes': [f'{path}:/app/dist/{name}:ro' for name, path in compiled.items()]},
        'ai-service': {'volumes': [f'{ROOT / "ai-service" / name}:/app/{name}:ro' for name in ('demo_scope.py', 'face_pad.py', 'production_readiness.py')]},
        'caddy': {'volumes': [f'{caddy}:/etc/caddy/Caddyfile:ro']}},
        'volumes': {name: {'external': True, 'name': prior_project + '_' + name} for name in ('postgres_data', 'redis_data')}}
    override_path = write('qa-compose.json', json.dumps(override))
    config_path = envfile('compose.env', config)
    env = {k: v for k, v in os.environ.items() if k not in config and not k.startswith('FIXGO_')}
    env.update(FIXGO_COMPOSE_ENV=config_path, FIXGO_PROJECT=project)
    shell = 'source scripts/production/common.sh; FIXGO_COMPOSE_FILES+=(-f "$FIXGO_DEMO_QA_OVERRIDE"); compose "$@"'
    env['FIXGO_DEMO_QA_OVERRIDE'] = override_path

    def compose(*args, **kwargs):
        return run(['bash', '-c', shell, 'demo-qa', *args], env=env, cwd=ROOT, **kwargs)

    def execute(service, *args):
        return compose('exec', '-T', service, *args)

    def get(path, headers=None):
        context = ssl.create_default_context(cafile=str(work / 'root.crt'))
        request = urllib.request.Request('https://localhost:' + config['HTTPS_PORT'] + path, headers=headers or {})
        try:
            with urllib.request.urlopen(request, context=context, timeout=10) as response:
                return response.status, response.read()
        except urllib.error.HTTPError as response:
            return response.code, response.read()

    try:
        inputs.check(config)
        compose('up', '-d', '--no-build', '--pull', 'never', '--wait', 'postgres', 'redis', timeout=90)
        compose('create', '--no-build', '--pull', 'never', 'backend', 'ai-service', 'caddy', timeout=45)
        peers = ['127.0.0.1/32', '::1/128']
        for name in ('app', 'egress'):
            network = json.loads(run(['docker', 'network', 'inspect', project + '_' + name]).stdout)[0]
            peers.extend(row['Gateway'] + '/32' for row in network['IPAM']['Config'] if row.get('Gateway') and ':' not in row['Gateway'])
        config['DEMO_ALLOWED_CIDRS'] = ' '.join(peers); envfile('compose.env', config)
        started = time.monotonic()
        compose('up', '-d', '--no-build', '--pull', 'never', '--wait', '--wait-timeout', '240', 'backend', 'ai-service', 'caddy', timeout=270)
        report['checks']['normal_dependency_startup'] = {'status': 'PASS', 'seconds': round(time.monotonic() - started, 2), 'no_no_deps': True}
        ready = json.loads(execute('ai-service', 'python', '-c', "import urllib.request; print(urllib.request.urlopen('http://127.0.0.1:8000/ready').read().decode())").stdout)
        assert ready['status'] == 'ready' and ready['deploymentScope'] == 'thesis-demo' and ready['padEvaluated'] is False
        assert ready['padThreshold'] == .60 and all(ready['checks'].values())
        report['checks']['ai_readiness'] = {'http': 200, 'body': ready}
        caps = json.loads(execute('ai-service', 'python', '-c', "import os,json,urllib.request; r=urllib.request.Request('http://127.0.0.1:8000/ai/face-capabilities',headers={'x-face-service-token':os.environ['AI_FACE_SERVICE_TOKEN']}); print(urllib.request.urlopen(r).read().decode())").stdout)
        assert caps['identityModelReady'] and caps['padExperimentalReady'] and not caps['padEvaluated'] and caps['padThreshold'] == .60
        report['checks']['real_model_capabilities'] = {k: caps[k] for k in ('identityModelReady', 'padExperimentalReady', 'padEvaluated', 'padMode', 'padThreshold', 'modelVersion', 'padModelVersion')}
        run(['docker', 'cp', compose('ps', '-q', 'caddy').stdout.strip() + ':/data/caddy/pki/authorities/local/root.crt', str(work / 'root.crt')])
        http = {}
        for path, expected in [('/api/health', 200), ('/api/health/ready', 404), ('/api/docs', 404),
                               ('/api/test-face', 404), ('/ai/face-capabilities', 404), ('/api/users/profile', 401)]:
            http[path] = get(path)[0]; assert http[path] == expected
        report['checks']['https_tls_and_private_routes'] = http
        # Read existing synthetic admin only; no create/update or financial business operation.
        token_code = "const{PrismaClient}=require('@prisma/client');const{JwtService}=require('@nestjs/jwt');const p=new PrismaClient();(async()=>{try{const u=await p.user.findFirst({where:{role:'ADMIN',status:'ACTIVE'},select:{id:true}});if(!u)throw Error('No synthetic QA admin');process.stdout.write(new JwtService({secret:process.env.JWT_SECRET}).sign({sub:u.id},{expiresIn:'2m'}));}finally{await p.$disconnect()}})().catch(()=>process.exit(1))"
        token = execute('backend', 'node', '-e', token_code).stdout
        probe = "const fs=require('fs'),{io}=require(process.cwd()+'/server/node_modules/socket.io-client');let s='';process.stdin.on('data',x=>s+=x);process.stdin.on('end',async()=>{const x=JSON.parse(s);async function test(token,want){return new Promise((resolve,reject)=>{const a=io(x.origin,{auth:{token},transports:['websocket'],ca:fs.readFileSync(x.ca),rejectUnauthorized:true,reconnection:false,forceNew:true,timeout:4000});let done=false;const t=setTimeout(()=>finish(false),5000);function finish(ok){if(done)return;done=true;clearTimeout(t);a.disconnect();ok===want?resolve():reject(Error('WSS auth mismatch'))}a.once('connect',()=>setTimeout(()=>finish(a.connected),100));a.once('connect_error',()=>finish(false));a.once('disconnect',()=>finish(false))})}await test('',false);await test(x.token,true);process.stdout.write(JSON.stringify({anonymousRejected:true,activeAdminConnected:true,tlsVerified:true}));}).on('error',()=>process.exit(1));"
        result = run(['node', '-e', probe], cwd=ROOT, input=json.dumps({'origin': 'https://localhost:' + config['HTTPS_PORT'], 'ca': str(work / 'root.crt'), 'token': token}))
        report['checks']['wss'] = json.loads(result.stdout)
        allowed_peers = config['DEMO_ALLOWED_CIDRS']
        config['DEMO_ALLOWED_CIDRS'] = '192.0.2.44/32'; envfile('compose.env', config)
        compose('up', '-d', '--no-build', '--pull', 'never', '--wait', 'caddy', timeout=90)
        assert get('/api/health', {'X-Forwarded-For': '192.0.2.44'})[0] == 403
        report['checks']['unapproved_peer_and_spoofed_forwarded_header'] = {'http': 403, 'status': 'PASS'}
        config['DEMO_ALLOWED_CIDRS'] = allowed_peers; envfile('compose.env', config)
        compose('up', '-d', '--no-build', '--pull', 'never', '--wait', 'caddy', timeout=90)
        assert get('/api/health')[0] == 200
        report['status'] = 'PASS_LOCAL_TARGETED_DEMO'
    except Exception as exc:
        report['status'] = 'FAIL'
        report['failure_type'] = type(exc).__name__
        print('Local demo smoke failed; private diagnostics retained, no secret values printed.', flush=True)
    finally:
        try:
            compose('stop', '--timeout', '45', timeout=70)
            report['stopped'] = True
        except Exception:
            report['stopped'] = False
        report['disk_free_after'] = shutil.disk_usage(ROOT).free
        report['volumes_and_private_workdir_preserved'] = True
        old['thesis_demo_runtime_smoke'] = report
        OUT.write_text(json.dumps(old, indent=2, ensure_ascii=False) + '\n')
    print(json.dumps(report, indent=2, ensure_ascii=False))
    return 0 if report['status'] == 'PASS_LOCAL_TARGETED_DEMO' and report['stopped'] else 1


if __name__ == '__main__':
    raise SystemExit(main())
