#!/usr/bin/env python3
"""Run existing business disposable scripts on a new tmpfs PostgreSQL container only."""
import base64
import json
import os
import secrets
import subprocess
import time
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'docs/aws-production-deployment/evidence'


def main():
    endpoint = json.loads(subprocess.check_output(['docker', 'context', 'inspect'], text=True))[0]['Endpoints']['docker']['Host']
    assert endpoint.startswith('unix://') and not os.environ.get('DOCKER_HOST', '').startswith(('tcp:', 'ssh:'))
    name = 'fixgo-business-qa-' + secrets.token_hex(4)
    password = secrets.token_hex(24)
    selected = [item for item in os.environ.get('FIXGO_BUSINESS_CASES', '').split(',') if item]
    user = 'fixgo_disposable' if not selected or 'symptoms' in selected else 'fixgo'
    binding = '127.0.0.1:55439:5432' if user == 'fixgo_disposable' else '127.0.0.1::5432'
    result = {'scope': 'Existing scripts against uniquely-created tmpfs PostgreSQL. No development database, real users or provider transactions.', 'tests': {}}
    try:
        subprocess.run(['docker', 'run', '-d', '--pull=never', '--name', name, '--tmpfs', '/var/lib/postgresql/data:rw,size=768m',
                        '--memory=1g', '-e', 'POSTGRES_USER=' + user, '-e', 'POSTGRES_DB=fixgo', '-e', 'POSTGRES_PASSWORD=' + password,
                        '-p', binding, 'postgis/postgis:16-3.4-alpine'], check=True, stdout=subprocess.DEVNULL)
        for _ in range(60):
            if subprocess.run(['docker', 'exec', name, 'pg_isready', '-h', '127.0.0.1', '-U', user], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode == 0:
                break
            time.sleep(1)
        else:
            raise RuntimeError('Disposable PostgreSQL startup timeout')
        port = subprocess.check_output(['docker', 'port', name, '5432/tcp'], text=True).strip().rsplit(':', 1)[1]
        # Prevent existing dotenv loaders from injecting actual provider credentials.
        env = dict(os.environ)
        dotenv = ROOT / 'server/.env'
        if dotenv.exists():
            import re
            for line in dotenv.read_text().splitlines():
                key = line.partition('=')[0].strip()
                if re.fullmatch('[A-Z][A-Z0-9_]*', key):
                    env[key] = ''
        base = f'postgresql://{user}:{password}@127.0.0.1:{port}/'
        env.update(NODE_ENV='test', DATABASE_URL=base + 'fixgo', JWT_SECRET='synthetic-local-test-' * 3,
                   JWT_REFRESH_SECRET='different-synthetic-local-test-' * 3,
                   BANK_ACCOUNT_ENCRYPTION_KEY=base64.b64encode(bytes(range(32))).decode(),
                   AI_SERVICE_URL='http://127.0.0.1:1', FASTAPI_AI_URL='http://127.0.0.1:1',
                   REDIS_URL='redis://127.0.0.1:1', REDIS_HOST='127.0.0.1', REDIS_PORT='1')
        cases = [('symptoms', 'DISPOSABLE_DATABASE_URL', 'fixgo_symptoms_disposable'),
                 ('support', 'SUPPORT_DISPOSABLE_DATABASE_URL', 'fixgo_support_disposable'),
                 ('bank-accounts', 'BANK_DISPOSABLE_DATABASE_URL', 'fixgo_bank_disposable_qa'),
                 ('worker-services', 'SVC_DISPOSABLE_DATABASE_URL', 'fixgo_worker_services_disposable'),
                 ('worker-wallet', 'WALLET_DISPOSABLE_DATABASE_URL', 'fixgo_wallet_disposable'),
                 ('vouchers', None, None), ('admin-notifications', None, None)]
        for label, key, database in cases:
            if selected and label not in selected:
                continue
            localenv = dict(env)
            if database:
                subprocess.run(['docker', 'exec', name, 'psql', '-U', user, '-d', 'fixgo', '-v', 'ON_ERROR_STOP=1', '-c', 'CREATE DATABASE "' + database + '";'], check=True, stdout=subprocess.DEVNULL)
                localenv[key] = base + database
            script = ROOT / 'server/scripts' / ('test-' + label + '-disposable.cjs')
            with (OUT / ('business-' + label + '.log')).open('w') as log:
                try:
                    process = subprocess.run(['node', str(script)], cwd=ROOT / 'server', env=localenv, stdout=log, stderr=subprocess.STDOUT, timeout=180)
                    code = process.returncode
                except subprocess.TimeoutExpired:
                    code = 124
            result['tests'][label] = {'status': 'PASS' if code == 0 else 'FAIL', 'exit_code': code}
    finally:
        subprocess.run(['docker', 'stop', '--time', '5', name], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        subprocess.run(['docker', 'rm', name], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        output = OUT / 'business-qa-results.json'
        if selected and output.exists():
            previous = json.loads(output.read_text());previous['tests'].update(result['tests']);result = previous
        output.write_text(json.dumps(result, indent=2) + '\n')
    print(json.dumps(result, indent=2))
    return any(test['status'] == 'FAIL' for test in result['tests'].values())


if __name__ == '__main__':
    raise SystemExit(1 if main() else 0)
