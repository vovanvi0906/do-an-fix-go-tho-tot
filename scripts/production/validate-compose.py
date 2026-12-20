import tempfile, pathlib,subprocess,json
root=pathlib.Path.cwd();temp=pathlib.Path(tempfile.mkdtemp(prefix='fixgo-config-qa-'))
for name in ['backend.env','ai.env']:(temp/name).write_text('NODE_ENV=production\n')
for name in ['postgres-password','redis-password','firebase.json']:(temp/name).write_text('disposable-placeholder')
values={'RELEASE_ID':'dce73368cdbd95a1a7d51d3dfa3f72227d12b5da','BACKEND_ENV_FILE':str(temp/'backend.env'),'AI_ENV_FILE':str(temp/'ai.env'),'POSTGRES_PASSWORD_FILE':str(temp/'postgres-password'),'REDIS_PASSWORD_FILE':str(temp/'redis-password'),'FIREBASE_CREDENTIAL_FILE':str(temp/'firebase.json'),'MODEL_WEIGHTS_DIR':str(root/'ai-service/weights'),'MODEL_CACHE_DIR':str(temp),'API_SITE':'http://localhost','HTTP_PORT':'18080','HTTPS_PORT':'18443'}
p=temp/'compose.env';p.write_text(''.join(k+'='+v+'\n' for k,v in values.items()))
r=subprocess.run(['docker','compose','--env-file',str(p),'-f','docker-compose.prod.yml','config','--format','json'],text=True,capture_output=True,check=True)
c=json.loads(r.stdout)
assert {name for name,v in c['services'].items() if v.get('ports')} == {'caddy'}
assert not any(v.get('privileged') or v.get('network_mode')=='host' for v in c['services'].values())
out={'status':'PASS','services':list(c['services']),'published_ports':c['services']['caddy']['ports'],'network_internal':{k:v.get('internal',False) for k,v in c['networks'].items()},'note':'Schema and port boundary validation only; no image build/startup.'}
(root/'docs/aws-production-deployment/evidence/compose-validation.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))
