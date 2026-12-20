#!/usr/bin/env python3
"""Run real business integration suites after the new baseline, outside development DB/dependencies."""
import base64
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
iso = json.loads((OUT / 'phase2-isolated-backend.json').read_text())
SERVER, NODE = Path(iso['server']), iso['node']
shutil.copytree(ROOT / 'server/test', SERVER / 'test', dirs_exist_ok=True)
name = 'fixgo-business-baseline-' + secrets.token_hex(4)
password = secrets.token_hex(24)
redisname = name + '-redis'
report = {'scope': 'Node22 patched dependencies + new production baseline; synthetic business fixtures only. Legacy harness failures remain Phase1 evidence.', 'tests': {}}
work = Path(tempfile.mkdtemp(prefix='fixgo-business-baseline-'))
shutil.copyfile(ROOT / 'server/prisma/schema.prisma', work / 'schema.prisma')
shutil.copytree(ROOT / 'server/prisma/production-baseline', work / 'migrations')
try:
    subprocess.run(['docker','run','-d','--pull=never','--name',name,'--memory','1g','--tmpfs','/var/lib/postgresql/data:rw,size=768m',
        '-p','127.0.0.1:55439:5432','-e','POSTGRES_USER=fixgo_disposable','-e','POSTGRES_DB=fixgo','-e','POSTGRES_PASSWORD='+password,'postgis/postgis:16-3.4-alpine'],check=True,stdout=subprocess.DEVNULL)
    for _ in range(60):
        if subprocess.run(['docker','exec',name,'pg_isready','-h','127.0.0.1','-U','fixgo_disposable'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL).returncode == 0:break
        time.sleep(1)
    else:raise RuntimeError('Disposable database startup timeout')
    subprocess.run(['docker','run','-d','--pull=never','--name',redisname,'--memory','128m','--tmpfs','/data:rw,size=64m',
        '-p','127.0.0.1::6379','redis:7-alpine','redis-server','--save','','--appendonly','no','--requirepass',password],check=True,stdout=subprocess.DEVNULL)
    redisport=subprocess.check_output(['docker','port',redisname,'6379/tcp'],text=True).strip().rsplit(':',1)[1]
    env = {**os.environ,'PATH':str(Path(iso['directory'])/'bin')+':'+os.environ['PATH'],'NODE_ENV':'test',
           'JWT_SECRET':secrets.token_hex(32),'JWT_REFRESH_SECRET':secrets.token_hex(32),
           'BANK_ACCOUNT_ENCRYPTION_KEY':base64.b64encode(bytes(range(32))).decode(),
           'SMTP_USER':'','SMTP_PASS':'','AI_SERVICE_URL':'http://127.0.0.1:1','FASTAPI_AI_URL':'http://127.0.0.1:1',
           'REDIS_URL':f'redis://:{password}@127.0.0.1:{redisport}','REDIS_HOST':'127.0.0.1','REDIS_PORT':redisport,'REDIS_PASSWORD':password,'FACE_CORE_ENABLED':'true', 'FACE_PAD_MODE':'evaluated'}
    cases=[('symptoms','DISPOSABLE_DATABASE_URL','fixgo_symptoms_disposable','test/symptoms/jest.config.cjs'),
           ('support','SUPPORT_DISPOSABLE_DATABASE_URL','fixgo_support_disposable','test/support/jest.config.cjs'),
           ('bank-accounts','BANK_DISPOSABLE_DATABASE_URL','fixgo_bank_disposable_phase2','test/bank-accounts/jest.config.cjs'),
           ('worker-services','SVC_DISPOSABLE_DATABASE_URL','fixgo_worker_services_disposable','test/worker-services/jest.config.cjs'),
           ('wallet','WALLET_DISPOSABLE_DATABASE_URL','fixgo_wallet_disposable','test/worker-wallet/jest.config.cjs'),
           ('vouchers','VOUCHER_DISPOSABLE_DATABASE_URL','fixgo_voucher_qa_20261220_abcd','test/vouchers/jest.config.cjs'),
           ('admin-notifications','ADMIN_INBOX_DISPOSABLE_URL','fixgo_admin_inbox_qa_20261220_abcd','test/admin-notifications/jest.config.cjs')]
    for label,key,database,config in cases:
        subprocess.run(['docker','exec',name,'psql','-U','fixgo_disposable','-d','fixgo','-v','ON_ERROR_STOP=1','-c','CREATE DATABASE "'+database+'";'],check=True,stdout=subprocess.DEVNULL)
        local={**env,key:f'postgresql://fixgo_disposable:{password}@127.0.0.1:55439/{database}'}
        local['DATABASE_URL']=local[key]
        with (OUT/f'phase2-business-{label}.log').open('w') as log:
            migration=subprocess.run([NODE,str(SERVER/'node_modules/prisma/build/index.js'),'migrate','deploy','--schema',str(work/'schema.prisma')],cwd=work,env=local,stdout=log,stderr=subprocess.STDOUT)
            code=migration.returncode
            if not code:
                try:code=subprocess.run([NODE,str(SERVER/'node_modules/jest/bin/jest.js'),'--config',config,'--runInBand'],cwd=SERVER,env=local,stdout=log,stderr=subprocess.STDOUT,timeout=120).returncode
                except subprocess.TimeoutExpired:code=124
        report['tests'][label]={'status':'PASS' if code==0 else 'FAIL','exit_code':code}
finally:
    subprocess.run(['docker','stop','--time','5',name,redisname],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    subprocess.run(['docker','rm',name,redisname],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    (OUT/'phase2-business-results.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report,indent=2))
raise SystemExit(1 if any(v['status']=='FAIL' for v in report['tests'].values()) else 0)
