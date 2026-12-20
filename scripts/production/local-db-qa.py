#!/usr/bin/env python3
"""Disposable tmpfs PostgreSQL/Redis QA. Never reads .env or connects to development DB."""
import json
import os
import secrets
import sys
import shutil
import subprocess
import tempfile
import time
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
EVIDENCE = ROOT / 'docs/aws-production-deployment/evidence'


def main():
    context = subprocess.check_output(['docker', 'context', 'inspect'], text=True)
    endpoint = json.loads(context)[0]['Endpoints']['docker']['Host']
    if not endpoint.startswith('unix://') or os.environ.get('DOCKER_HOST', '').startswith(('tcp:', 'ssh:')):
        raise RuntimeError('QA requires local Docker unix socket')
    legacy = '--legacy-history' in sys.argv
    prefix = '' if legacy else 'phase2-'
    def evidence(name):
        return EVIDENCE / (prefix + name)
    project = 'fixgo-qa-' + secrets.token_hex(4)
    pgname, redisname = project + '-postgres', project + '-redis'
    password = secrets.token_hex(24)
    temp = Path(tempfile.mkdtemp(prefix='fixgo-production-qa-'))
    report = {'project': project, 'database_storage': 'tmpfs', 'tests': {}}
    def run(args, **kwargs):
        return subprocess.run(args, check=True, text=True, **kwargs)
    def pg(sql, database='fixgo'):
        return subprocess.check_output(['docker', 'exec', pgname, 'psql', '-U', 'fixgo', '-d', database,
                                        '-At', '-v', 'ON_ERROR_STOP=1', '-c', sql], text=True).strip()
    try:
        labels = ['--label', 'com.docker.compose.project=' + project,
                  '--label', 'com.docker.compose.service=postgres',
                  '--label', 'com.docker.compose.oneoff=False',
                  '--label', 'com.docker.compose.container-number=1',
                  '--label', 'com.docker.compose.config-hash=disposable-qa']
        run(['docker', 'run', '-d', '--pull=never', '--name', pgname, *labels, '--memory=768m',
             '--tmpfs', '/var/lib/postgresql/data:rw,size=512m', '-e', 'POSTGRES_USER=fixgo',
             '-e', 'POSTGRES_DB=fixgo', '-e', 'POSTGRES_PASSWORD=' + password,
             '-p', '127.0.0.1::5432', 'postgis/postgis:16-3.4-alpine'], stdout=subprocess.DEVNULL)
        run(['docker', 'run', '-d', '--pull=never', '--name', redisname, '--memory=128m',
             '--tmpfs', '/data:rw,size=64m', 'redis:7-alpine', 'redis-server', '--save', '',
             '--appendonly', 'no', '--requirepass', password], stdout=subprocess.DEVNULL)
        for _ in range(60):
            ready = subprocess.run(['docker', 'exec', pgname, 'pg_isready', '-h', '127.0.0.1', '-U', 'fixgo', '-d', 'fixgo'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            if ready.returncode == 0:
                break
            time.sleep(1)
        else:
            raise RuntimeError('Disposable PostgreSQL startup timeout')
        report['postgres_version'] = pg('SELECT version();')
        report['postgis_version'] = pg('SELECT postgis_full_version();')
        port = subprocess.check_output(['docker', 'port', pgname, '5432/tcp'], text=True).strip().rsplit(':', 1)[1]
        env = {**os.environ, 'DATABASE_URL': f'postgresql://fixgo:{password}@127.0.0.1:{port}/fixgo', 'NODE_ENV': 'test'}
        if legacy:
            command = [str(ROOT / 'server/node_modules/.bin/prisma'), 'migrate', 'deploy', '--schema', str(ROOT / 'server/prisma/schema.prisma')]
            cwd = ROOT / 'server'
        else:
            isolated = json.loads((EVIDENCE / 'phase2-isolated-backend.json').read_text())
            prepared = temp / 'prisma-production'
            prepared.mkdir()
            shutil.copyfile(ROOT / 'server/prisma/schema.prisma', prepared / 'schema.prisma')
            shutil.copytree(ROOT / 'server/prisma/production-baseline', prepared / 'migrations')
            cwd = Path(isolated['server'])
            command = [isolated['node'], str(cwd / 'node_modules/prisma/build/index.js'), 'migrate', 'deploy', '--schema', str(prepared / 'schema.prisma')]
        with (evidence('migration-disposable.log')).open('w') as log:
            result = subprocess.run(command, cwd=cwd, env=env, stdout=log, stderr=subprocess.STDOUT)
        report['tests']['migrate_deploy'] = {'exit_code': result.returncode, 'status': 'PASS' if result.returncode == 0 else 'FAIL'}
        if result.returncode != 0 and legacy:
            migration = ROOT / 'server/prisma/migrations/20261114000000_symptom_catalog_v3/migration.sql'
            with migration.open() as sql, (evidence('migration-first-error.log')).open('w') as log:
                subprocess.run(['docker', 'exec', '-i', pgname, 'psql', '-U', 'fixgo', '-d', 'fixgo', '-v', 'ON_ERROR_STOP=1'], stdin=sql, stdout=log, stderr=subprocess.STDOUT)
        report['migration_history'] = pg('SELECT migration_name || \'|\' || CASE WHEN finished_at IS NOT NULL THEN \'finished\' ELSE \'failed\' END FROM _prisma_migrations ORDER BY started_at;')
        redis_ping = subprocess.check_output(['docker', 'exec', '-e', 'REDISCLI_AUTH=' + password, redisname, 'redis-cli', 'ping'], text=True).strip()
        (evidence('migration-error-detail.log')).write_text(pg("SELECT coalesce(logs,'') FROM _prisma_migrations WHERE finished_at IS NULL;") + '\n')
        report['tests']['redis_auth'] = {'status': 'PASS' if redis_ping == 'PONG' else 'FAIL'}
        denied = subprocess.check_output(['docker', 'exec', redisname, 'redis-cli', 'ping'], text=True).strip()
        report['tests']['redis_rejects_anonymous'] = {'status': 'PASS' if 'NOAUTH' in denied else 'FAIL'}
        pg('CREATE TABLE deployment_restore_probe(id integer PRIMARY KEY, value text NOT NULL); INSERT INTO deployment_restore_probe VALUES(1,\'disposable-only\');')
        # Synthetic test data only. All actual production scripts point to this labelled disposable project.
        for name in ['backend.env', 'ai.env', 'postgres-password', 'redis-password', 'firebase-service-account.json']:
            (temp / name).write_text('{}' if name.endswith('.json') else password if 'password' in name else 'NODE_ENV=test\n')
        cfg = dict(RELEASE_ID='disposable', BACKEND_ENV_FILE=str(temp / 'backend.env'), AI_ENV_FILE=str(temp / 'ai.env'),
                   POSTGRES_PASSWORD_FILE=str(temp / 'postgres-password'), REDIS_PASSWORD_FILE=str(temp / 'redis-password'),
                   FIREBASE_CREDENTIAL_FILE=str(temp / 'firebase-service-account.json'), MODEL_WEIGHTS_DIR=str(ROOT / 'ai-service/weights'),
                   MODEL_CACHE_DIR=str(temp), API_SITE='http://localhost', HTTP_PORT='18080', HTTPS_PORT='18443')
        (temp / 'compose.env').write_text(''.join(k + '=' + v + '\n' for k, v in cfg.items()))
        qaenv = {**os.environ, 'FIXGO_COMPOSE_ENV': str(temp / 'compose.env'), 'FIXGO_PROJECT': project, 'FIXGO_BACKUP_DIR': str(temp / 'backups')}
        with (evidence('backup-restore-disposable.log')).open('w') as log:
            run([str(ROOT / 'scripts/production/backup.sh')], env=qaenv, stdout=log, stderr=subprocess.STDOUT)
            dump = next((temp / 'backups').glob('*.dump'))
            # Recreate only the session-owned database. This container is tmpfs and uniquely named.
            pg('DROP DATABASE fixgo;', database='postgres')
            pg('CREATE DATABASE fixgo;', database='postgres')
            run([str(ROOT / 'scripts/production/restore.sh'), '--restore-reviewed-empty-database', str(dump)], env=qaenv, stdout=log, stderr=subprocess.STDOUT)
        assert pg('SELECT value FROM deployment_restore_probe WHERE id=1;') == 'disposable-only'
        report['tests']['backup_checksum_restore'] = {'status': 'PASS'}
        report['tests']['restore_refuses_nonempty'] = {'status': 'PASS' if subprocess.run([str(ROOT / 'scripts/production/restore.sh'), '--restore-reviewed-empty-database', str(dump)], env=qaenv, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode != 0 else 'FAIL'}
        stats = subprocess.check_output(['docker', 'stats', '--no-stream', '--format', '{{json .}}', pgname, redisname], text=True)
        report['resource_snapshot'] = [json.loads(line) for line in stats.splitlines()]
    finally:
        # Delete only the two containers created by this invocation; no development volumes touched.
        subprocess.run(['docker', 'stop', '--time', '5', pgname, redisname], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        subprocess.run(['docker', 'rm', pgname, redisname], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        (evidence('disposable-db-results.json')).write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps(report, indent=2))
    return report


if __name__ == '__main__':
    result = main()
    raise SystemExit(1 if any(test.get('status') == 'FAIL' for test in result['tests'].values()) else 0)
