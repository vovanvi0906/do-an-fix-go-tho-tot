#!/usr/bin/env python3
"""Candidate baseline qualification on session-owned tmpfs databases. Never modifies local DB."""
import json
import os
import secrets
import shutil
import subprocess
import tempfile
import time
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'docs/aws-production-deployment/evidence'
BASELINE = '20261220000000_verified_baseline'


def main():
    context = json.loads(subprocess.check_output(['docker', 'context', 'inspect'], text=True))[0]
    assert context['Endpoints']['docker']['Host'].startswith('unix://')
    assert not os.environ.get('DOCKER_HOST', '').startswith(('ssh:', 'tcp:'))
    name = 'fixgo-baseline-qa-' + secrets.token_hex(4)
    pgname, redisname, backend = [name + '-' + s for s in ('postgres', 'redis', 'backend')]
    password = secrets.token_hex(24)
    work = Path(tempfile.mkdtemp(prefix='fixgo-baseline-qa-'))
    schema = work / 'schema.prisma'
    shutil.copyfile(ROOT / 'server/prisma/schema.prisma', schema)
    shutil.copytree(ROOT / 'server/prisma/production-baseline', work / 'migrations')
    report = {'scope': 'CANDIDATE only. Schema-only local snapshot; synthetic catalog rows; no real database writes or business data export.', 'tests': {}}
    def run(args, **kw):
        return subprocess.run(args, check=True, text=True, **kw)
    def sql(query, db='fixgo'):
        return subprocess.check_output(['docker', 'exec', pgname, 'psql', '-U', 'fixgo', '-d', db, '-At', '-v', 'ON_ERROR_STOP=1', '-c', query], text=True).strip()
    def prisma(args, db, logfile):
        env = {**os.environ, 'DATABASE_URL': f'postgresql://fixgo:{password}@127.0.0.1:{port}/{db}'}
        with (OUT / logfile).open('w') as log:
            result = subprocess.run([str(ROOT / 'server/node_modules/.bin/prisma'), *args, '--schema', str(schema)], cwd=work, env=env, stdout=log, stderr=subprocess.STDOUT)
        return result.returncode
    def fixture(db):
        return sql("SELECT json_build_object('services',(SELECT json_agg(s ORDER BY s.id) FROM (SELECT id,\"categoryId\",\"targetId\",name,\"basePrice\" FROM services) s),'targets',(SELECT json_agg(t ORDER BY t.id) FROM (SELECT id,\"categoryId\",name FROM service_targets) t));", db)
    try:
        run(['docker', 'network', 'create', name], stdout=subprocess.DEVNULL)
        run(['docker', 'run', '-d', '--pull=never', '--name', pgname, '--network', name, '--network-alias', 'postgres',
             '--tmpfs', '/var/lib/postgresql/data:rw,size=768m', '--memory=1g', '-p', '127.0.0.1::5432',
             '-e', 'POSTGRES_USER=fixgo', '-e', 'POSTGRES_DB=fixgo', '-e', 'POSTGRES_PASSWORD=' + password,
             'postgis/postgis:16-3.4-alpine'], stdout=subprocess.DEVNULL)
        for _ in range(60):
            if subprocess.run(['docker', 'exec', pgname, 'pg_isready', '-h', '127.0.0.1', '-U', 'fixgo'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode == 0:
                break
            time.sleep(1)
        else:
            raise RuntimeError('Temporary PostgreSQL startup timeout')
        port = subprocess.check_output(['docker', 'port', pgname, '5432/tcp'], text=True).strip().rsplit(':', 1)[1]
        code = prisma(['migrate', 'deploy'], 'fixgo', 'phase2-baseline-fresh.log')
        report['tests']['fresh_migrate_deploy'] = {'status': 'PASS' if code == 0 else 'FAIL', 'exit_code': code}
        if code:
            raise RuntimeError('Candidate fresh migration failed')
        # No drop is applied: diff is a read-only check against the tracked Prisma schema.
        with (OUT / 'phase2-baseline-drift.sql').open('w') as log:
            drift = subprocess.run([str(ROOT / 'server/node_modules/.bin/prisma'), 'migrate', 'diff', '--from-url', f'postgresql://fixgo:{password}@127.0.0.1:{port}/fixgo', '--to-schema-datamodel', str(schema), '--script', '--exit-code'], cwd=work, stdout=log, stderr=subprocess.STDOUT)
        report['tests']['schema_drift'] = {'status': 'PASS' if drift.returncode == 0 else 'FAIL', 'exit_code': drift.returncode}
        report['extensions'] = sql('SELECT extname FROM pg_extension ORDER BY extname;').splitlines()
        report['foreign_keys_unvalidated'] = int(sql("SELECT count(*) FROM pg_constraint WHERE contype='f' AND NOT convalidated;"))
        if os.environ.get('FIXGO_CAPTURE_BASELINE_METADATA') == 'true':
            fresh_objects = json.loads(sql((work / 'migrations/custom-objects.sql').read_text()))
            source_objects = json.loads((work / 'migrations/custom-objects.json').read_text())
            for key in fresh_objects:
                if key != 'constraints':
                    assert fresh_objects[key] == source_objects[key], key
            changed = set(fresh_objects['constraints']) ^ set(source_objects['constraints'])
            names = {value.split(':',2)[0] + ':' + value.split(':',2)[1] for value in changed}
            assert names == {'admin_notifications:admin_notifications_section','order_travel_locations:order_travel_location_coords',
                             'worker_notifications:worker_notifications_category','worker_notifications:worker_notifications_target'}, names
            target = ROOT / 'server/prisma/production-baseline/custom-objects-roundtrip.json'
            assert not target.exists(), 'Never overwrite qualified baseline metadata silently'
            target.write_text(json.dumps(fresh_objects, indent=2) + '\n')
            shutil.copyfile(target, work / 'migrations/custom-objects-roundtrip.json')
        report['tests']['foreign_keys_validated'] = {'status': 'PASS' if report['foreign_keys_unvalidated'] == 0 else 'FAIL'}
        report['custom_objects'] = {'triggers': int(sql("SELECT count(*) FROM pg_trigger WHERE NOT tgisinternal;")),
                                    'checks': int(sql("SELECT count(*) FROM pg_constraint WHERE contype='c' AND connamespace='public'::regnamespace;"))}
        sql("INSERT INTO service_categories(id,name,\"updatedAt\") VALUES('qa-category','Synthetic category',now()); INSERT INTO service_targets(id,\"categoryId\",name,\"updatedAt\") VALUES('qa-target','qa-category','Synthetic object',now()); INSERT INTO services(id,\"categoryId\",\"targetId\",name,\"basePrice\",\"updatedAt\") VALUES('qa-service','qa-category','qa-target','Synthetic service',100000,now()),('qa-legacy','qa-category',NULL,'Synthetic legacy service',200000,now());")
        before = fixture('fixgo')
        # Represent the verified pre-adoption history without exporting any business rows.
        history_schema = subprocess.check_output(['docker', 'exec', 'ondemand_postgres', 'pg_dump', '-U', 'postgres', '-d', 'ondemand_db', '--schema-only', '--no-owner', '--no-acl', '--table=public._prisma_migrations'], text=True)
        history = subprocess.check_output(['docker', 'exec', 'ondemand_postgres', 'psql', '-U', 'postgres', '-d', 'ondemand_db', '-X', '-At', '-c', 'COPY (SELECT id,checksum,finished_at,migration_name,rolled_back_at,started_at,applied_steps_count FROM _prisma_migrations ORDER BY migration_name) TO STDOUT WITH CSV;'], text=True)
        sql('DROP TABLE public._prisma_migrations;')  # uniquely owned QA container only
        history_schema = '\n'.join(l for l in history_schema.splitlines() if not l.startswith('\\'))
        run(['docker', 'exec', '-i', pgname, 'psql', '-U', 'fixgo', '-d', 'fixgo', '-v', 'ON_ERROR_STOP=1'], input=history_schema, stdout=subprocess.DEVNULL)
        run(['docker', 'exec', '-i', pgname, 'psql', '-U', 'fixgo', '-d', 'fixgo', '-v', 'ON_ERROR_STOP=1', '-c', 'COPY public._prisma_migrations(id,checksum,finished_at,migration_name,rolled_back_at,started_at,applied_steps_count) FROM STDIN WITH CSV;'], input=history, stdout=subprocess.DEVNULL)
        old_count = int(sql('SELECT count(*) FROM public._prisma_migrations;'))
        dump = work / 'synthetic-legacy.dump'
        with dump.open('wb') as f:
            subprocess.run(['docker', 'exec', pgname, 'pg_dump', '-U', 'fixgo', '-d', 'fixgo', '-Fc', '--no-owner', '--no-acl'], stdout=f, check=True)
        sql('CREATE DATABASE fixgo_restored;', db='postgres')
        with dump.open('rb') as f:
            subprocess.run(['docker', 'exec', '-i', pgname, 'pg_restore', '-U', 'fixgo', '-d', 'fixgo_restored', '--no-owner', '--no-acl', '--single-transaction', '--exit-on-error'], stdin=f, stdout=subprocess.DEVNULL, check=True)
        assert fixture('fixgo_restored') == before
        # Approved workflow qualification remains limited to these disposable databases.
        isolated = json.loads((OUT / 'phase2-isolated-backend.json').read_text())
        script = Path(isolated['server']) / 'scripts/production/adopt-baseline.cjs'
        script.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / 'server/scripts/production/adopt-baseline.cjs', script)
        node = isolated['node']
        adopted_env = {**os.environ, 'NODE_ENV': 'test', 'DATABASE_URL': f'postgresql://fixgo:{password}@127.0.0.1:{port}/fixgo_restored'}
        def adopt(label, rollback=False, interrupt=False):
            env = dict(adopted_env)
            if interrupt:
                env['FIXGO_BASELINE_QA_FAIL_AFTER_ARCHIVE'] = 'true'
            args = [node, str(script), '--restore-legacy-history-reviewed' if rollback else '--approve-history-archive', '--schema', str(schema)]
            with (OUT / ('phase2-baseline-' + label + '.log')).open('w') as log:
                return subprocess.run(args, env=env, cwd=work, stdout=log, stderr=subprocess.STDOUT).returncode
        initial_objects = json.loads(sql((work / 'migrations/custom-objects.sql').read_text(), db='fixgo_restored'))
        expected_objects = json.loads((work / 'migrations/custom-objects.json').read_text())
        diffs = {key: {'missing': sorted(set(expected_objects[key]) - set(value)), 'extra': sorted(set(value) - set(expected_objects[key]))} for key,value in initial_objects.items() if value != expected_objects[key]}
        (OUT / 'phase2-baseline-custom-diff.json').write_text(json.dumps(diffs, indent=2) + '\n')
        interrupted = adopt('interrupted', interrupt=True)
        assert interrupted != 0
        assert sql("SELECT to_regclass('public._prisma_migrations') IS NULL;", db='fixgo_restored') == 't'
        assert int(sql('SELECT count(*) FROM fixgo_migration_archive._prisma_migrations;', db='fixgo_restored')) == old_count
        report['tests']['interrupted_archive_keeps_legacy_history'] = {'status': 'PASS'}
        code = adopt('resume')
        if code:
            raise RuntimeError('History resume failed; inspect sanitized baseline log')
        assert adopt('idempotent') == 0
        code = prisma(['migrate', 'deploy'], 'fixgo_restored', 'phase2-baseline-restored-migrate.log')
        assert fixture('fixgo_restored') == before
        after_objects = json.loads(sql((work / 'migrations/custom-objects.sql').read_text(), db='fixgo_restored'))
        assert initial_objects == after_objects
        archived = int(sql('SELECT count(*) FROM fixgo_migration_archive._prisma_migrations;', db='fixgo_restored'))
        report['tests']['backup_restore_adopt_migrate'] = {'status': 'PASS' if code == 0 and archived == old_count else 'FAIL', 'exit_code': code, 'archived_history_records': archived}
        report['tests']['idempotent_resume'] = {'status': 'PASS'}
        report['tests']['custom_objects_indexes_constraints_extensions_preserved'] = {'status': 'PASS', 'counts': {k: len(v) for k,v in after_objects.items()}}
        report['tests']['catalog_target_data_preserved'] = {'status': 'PASS', 'categories': 1, 'targets': 1, 'services': 2, 'nullable_legacy_target_preserved': True}
        assert adopt('restore-legacy', rollback=True) == 0
        assert int(sql('SELECT count(*) FROM public._prisma_migrations;', db='fixgo_restored')) == old_count
        assert fixture('fixgo_restored') == before
        assert adopt('restore-legacy-idempotent', rollback=True) == 0
        assert adopt('readopt') == 0
        report['tests']['reviewed_metadata_recovery'] = {'status': 'PASS', 'business_data_changed': False}
        future = work / 'migrations/20261220010000_qa_forward_only'
        future.mkdir()
        (future / 'migration.sql').write_text('CREATE TABLE public.fixgo_forward_qa(id text PRIMARY KEY, note text); INSERT INTO public.fixgo_forward_qa VALUES(\'qa\',\'forward-only-fixture\');')
        code = prisma(['migrate', 'deploy'], 'fixgo_restored', 'phase2-baseline-future-migration.log')
        assert code == 0 and sql('SELECT note FROM fixgo_forward_qa;', db='fixgo_restored') == 'forward-only-fixture'
        assert fixture('fixgo_restored') == before
        assert adopt('idempotent-after-forward') == 0
        assert adopt('refuse-rollback-after-forward', rollback=True) != 0
        report['tests']['future_migration_and_safe_rollback_refusal'] = {'status': 'PASS'}
        report['tests']['baseline_approval'] = {'status': 'PASS', 'scope': 'User approved source workflow and disposable testing only; no real database operation.'}

    finally:
        subprocess.run(['docker', 'stop', '--time', '5', pgname, redisname, backend], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        subprocess.run(['docker', 'rm', pgname, redisname, backend], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        subprocess.run(['docker', 'network', 'rm', name], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        (OUT / 'phase2-baseline-results.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps(report, indent=2))
    return any(v['status'] == 'FAIL' for v in report['tests'].values())


if __name__ == '__main__':
    raise SystemExit(1 if main() else 0)
