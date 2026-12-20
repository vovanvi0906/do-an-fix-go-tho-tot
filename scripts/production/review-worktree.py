#!/usr/bin/env python3
"""Read-only Git review/secret indicators; writes metadata-only evidence, never stages files."""
import argparse,hashlib,json,re,subprocess,shutil
from collections import Counter
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]; OUT=ROOT/'docs/aws-production-deployment/evidence'
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--phase', choices=['phase2','phase3'], default='phase2')
phase=parser.parse_args().phase
def git(*args):return subprocess.check_output(['git',*args],cwd=ROOT)
tracked=git('ls-files','-z').decode().rstrip('\0').split('\0')
changed=git('diff','--name-only','-z').decode().rstrip('\0').split('\0')
new=git('ls-files','--others','--exclude-standard','-z').decode().rstrip('\0').split('\0')
self_outputs=[f'docs/aws-production-deployment/evidence/{phase}-git-review.json',f'docs/aws-production-deployment/evidence/{phase}-secret-scan.json']
for name in self_outputs:
 if name not in new:new.append(name)
paths=sorted(set(tracked+new)); findings=[]; excluded=[];scanned=0
patterns={
 'private_key_block':re.compile(rb'-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED )?PRIVATE KEY-----'),
 'aws_access_key':re.compile(rb'\b(?:AKIA|ASIA)[A-Z0-9]{16}\b'),
 'github_token':re.compile(rb'\b(?:ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{60,})\b'),
 'live_payment_secret':re.compile(rb'\bsk_live_[A-Za-z0-9]{20,}\b'),
 'google_oauth_client_secret':re.compile(rb'GOCSPX-[A-Za-z0-9_-]{20,}')}
for name in paths:
 p=ROOT/name
 if not p.is_file():continue
 if p.stat().st_size>20*1024*1024:
  excluded.append({'path':name,'reason':'large binary/source artifact; manually classify, not text scanned'});continue
 data=p.read_bytes()
 if b'\0' in data[:8192]:
  excluded.append({'path':name,'reason':'binary; path classification only'});continue
 scanned+=1
 for kind,pattern in patterns.items():
  if pattern.search(data):findings.append({'path':name,'indicator':kind,'values_withheld':True})
for name in new:
 if re.search(r'(^|/)(\.env(?:\..+)?|firebase-service-account\.json|serviceAccountKey\.json)$|\.(?:pem|dump|pt|onnx|apk|aab|tar|jks|p12|p8)$',name) and not name.endswith('.example'):
  findings.append({'path':name,'indicator':'new_sensitive_or_binary_artifact_path','values_withheld':True})
 if re.search(r'\.(?:jpe?g|png|webp|mp4|mov|npy|npz|bin|zip|7z|keystore|sqlite|db|jsonl)$|(^|/)(?:id_rsa|id_ed25519|credentials\.json)$',name,re.I):
  findings.append({'path':name,'indicator':'new_media_dataset_binary_or_credential_path_requires_owner_review','values_withheld':True})
legacy={}
for p in sorted((ROOT/'server/prisma/migrations').glob('*/migration.sql')):
 original=git('show','HEAD:'+str(p.relative_to(ROOT)))
 legacy[p.parent.name]=hashlib.sha256(original).hexdigest()==hashlib.sha256(p.read_bytes()).hexdigest()
assert len(legacy)==20 and all(legacy.values()),'Legacy migration source changed'
pinned=json.loads((ROOT/'server/prisma/production-baseline/legacy-checksums.json').read_text())
assert set(legacy)==set(pinned) and all(hashlib.sha256((ROOT/'server/prisma/migrations'/name/'migration.sql').read_bytes()).hexdigest()==pinned[name] for name in legacy),'Pinned legacy migration checksum mismatch'
scan={'status':'PASS' if not findings else 'FAIL','scope':'All existing tracked files and nonignored untracked files; high-confidence secret indicators plus new sensitive paths. No entropy scan/remote history scan/credential validation; cannot prove absence of every secret.','text_files_scanned':scanned,'findings':findings,'binary_or_large_files':excluded,'legacy_migration_files_unchanged':legacy,'public_firebase_configs':'Existing tracked google-services.json API keys are public client identifiers; no service-account private key added. Owner must review restrictions/audiences.','ignored_private_inputs':'Real .env/key/dump/rawlogs ignored; no values exported or staged.'}
(OUT/f'{phase}-secret-scan.json').write_text(json.dumps(scan,indent=2)+'\n')
def category(name):
 if name.startswith('docs/'):
  return 'test evidence (metadata/generated summary)' if '/evidence/' in name else 'documentation'
 if '/production-baseline/' in name:return 'production database DDL/metadata (review required; no business rows)'
 if name.endswith(('package.json','package-lock.json','requirements.production.lock')):return 'dependency/configuration updates'
 if 'Dockerfile' in name or name.endswith('.dockerignore') or (name.startswith('docker-compose.') and name.endswith(('.yml','.yaml'))) or name.startswith('deploy/'):return 'Docker/deployment configuration'
 if name.startswith('scripts/production/') or name.startswith('server/scripts/production/'):return 'deployment/QA scripts'
 if any(x in name for x in ['/test/','/__tests__/','/eval/test_','.spec.','.test.']):return 'test code'
 return 'production source/configuration'
items=[]
for name in sorted(set(changed+new)):
 if not name:continue
 p=ROOT/name
 items.append({'path':name,'change':'new' if name in new else 'deleted' if not p.exists() else 'modified','category':category(name),'bytes':p.stat().st_size if p.is_file() else 0,'sha256':hashlib.sha256(p.read_bytes()).hexdigest() if p.is_file() and name not in self_outputs else None})
report={'branch':git('branch','--show-current').decode().strip(),'head':git('rev-parse','HEAD').decode().strip(),'committed_or_staged_by_this_task':False,'diff_stat':git('diff','--stat').decode(),'planned_commit_files':items,'counts_by_category':dict(Counter(x['category'] for x in items)),'deletions_verified_dead_worker_customer_copies':json.loads((OUT/'phase2-worker-dead-code.json').read_text()),'excluded_from_commit':'Raw .log files, .env/private credentials/dumps, generated native/build/cache outputs, local QA fixtures/workdirs, original weights/datasets/training results; preserved on disk. Existing tracked model is unchanged.','legacy_migration_count':len(legacy),'secret_scan_status':scan['status'],'review_limits':'Heuristic indicators and file classification, not blanket security approval. Owner review/commit authorization remains required.'}
(OUT/f'{phase}-git-review.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({'scan_status':scan['status'],'findings_without_values':findings,'files_in_manifest':len(items),'category_counts':report['counts_by_category'],'legacy_files_unchanged':len(legacy)},indent=2))
raise SystemExit(0 if scan['status']=='PASS' else 1)
