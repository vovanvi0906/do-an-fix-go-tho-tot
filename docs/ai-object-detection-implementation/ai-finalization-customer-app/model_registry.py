"""Local immutable inventory; no model loading, activation, downloads or training."""
import json,hashlib,os
from pathlib import Path
OUT=Path(__file__).resolve().parent
ROOT=OUT.parents[2]
def read(p):return json.loads(p.read_text())
def sha(p):
    h=hashlib.sha256()
    with p.open('rb') as stream:
        for chunk in iter(lambda:stream.read(1024*1024),b''):h.update(chunk)
    return h.hexdigest()
def record(p):
    m=read(p);relative=m.get('artifactPath') or m.get('weights');expected=m.get('sha256') or m.get('weightsSha256')
    artifact=p.parent/relative if relative else None
    digest=sha(artifact) if artifact and artifact.is_file() else None
    evaluation=m.get('evaluation');evaluationOK=None;passed=False
    if isinstance(evaluation,dict) and evaluation.get('path'):
        ep=p.parent/evaluation['path'];evaluationOK=ep.is_file() and sha(ep)==evaluation.get('sha256')
        if ep.is_file():passed=read(ep).get('acceptancePassed') is True
    name=m.get('modelVersion') or p.parent.parent.name+'/'+p.parent.name
    role='SERVING_EXPERIMENTAL' if name=='fixgo-mc10-v2-experimental' else 'BENCHMARK_EXPERIMENTAL' if 'mc10-stage2' in name else 'NOT_IN_OBJECT_FLOW'
    return {'manifest':str(p.relative_to(ROOT)),'manifestSha256':sha(p),'modelVersion':name,
      'role':role,'releaseStatus':m.get('releaseStatus',m.get('status')),'task':m.get('task'),
      'artifact':str(artifact.relative_to(ROOT)) if artifact else None,'sha256':digest,'expectedSha256':expected,
      'checksumStatus':'PASS' if digest and digest==expected else 'MISSING' if not digest else 'MISMATCH',
      'evaluationIntegrity':evaluationOK,'acceptancePassed':passed,'qualityGateStatus':'PASSED' if passed else 'FAILED' if evaluationOK is True else 'INSUFFICIENT_EVIDENCE','provenance':m.get('artifactProvenance',m.get('note','UNVERIFIED_LEGACY_METADATA')),
      'license':m.get('license'),'classCount':len(m.get('classes',[])),'defaultActivationAllowed':False}
def main():
    manifests=sorted((ROOT/'.detector-data/models').rglob('model-manifest.json'))+sorted((ROOT/'ai-service/weights').rglob('model-manifest.json'))
    entries=[record(p) for p in manifests]
    registered={r['artifact'] for r in entries}
    standalone=[]
    for p in sorted((ROOT/'ai-service/weights').glob('*')):
        if p.is_file() and p.suffix in ['.pt','.onnx','.tflite'] and str(p.relative_to(ROOT)) not in registered:
            protected=any(s in p.name for s in ['face','yunet','sface'])
            standalone.append({'artifact':str(p.relative_to(ROOT)),'sha256':sha(p),
              'role':'PROTECTED_OTHER_FLOW' if protected else 'SERVING_SUPPORT_TELEMETRY' if 'cls-fixgo' in p.name else 'BENCHMARK_BASE_NOT_IN_OBJECT_INFERENCE',
              'provenance':'Existing local artifact; prior evidence only, no new source authenticity claim'})
    archived=[]
    for p in sorted((ROOT/'.detector-data').rglob('*.pt')):
        if str(p.relative_to(ROOT)) not in registered:
            archived.append({'artifact':str(p.relative_to(ROOT)),'sha256':sha(p),'role':'ARCHIVED_TRAINING_CHECKPOINT_OR_BENCHMARK','defaultActivationAllowed':False})
    clip=[]
    cache=Path.home()/'.cache/huggingface/hub/models--openai--clip-vit-base-patch32/snapshots'
    for p in sorted(cache.glob('*/*')):
        if p.is_file():clip.append({'path':str(p),'sha256':sha(p),'revision':p.parent.name,'role':'SERVING_BASELINE_OR_FALLBACK' if p.suffix in ['.bin','.safetensors'] else 'PROCESSOR_CONFIG'})
    config={}
    for proc in Path('/proc').iterdir():
        if not proc.name.isdigit():continue
        try:
            if (proc/'cwd').resolve()!=ROOT/'ai-service':continue
            raw=(proc/'environ').read_bytes().split(b'\0')
            for value in raw:
                key,_,val=value.partition(b'=')
                if key.decode(errors='ignore') in ['NODE_ENV','OBJECT_DETECTOR_ENABLED','OBJECT_DETECTOR_EXPERIMENTAL_PREVIEW','OBJECT_DETECTOR_MANIFEST']:
                    config[key.decode()]=val.decode()
        except (OSError,PermissionError):pass
    health=read(OUT/'evidence/runtime-checks.json')['ai']['response']
    result={'scope':'RESEARCH_ONLY','activeHealth':health['objectDetector'],'detectorManifests':entries,
      'standaloneArtifacts':standalone,'archivedArtifacts':archived,'clipLocalCache':clip,
      'fullCatalog':{'role':'OFFLINE_BENCHMARK_UNAPPROVED','lockSha256':sha(OUT.parent/'full-catalog-validation/evidence/selection-lock.json'),'activationAllowed':False},
      'hybrid':{'role':'BENCHMARK_ONLY','evidence':'../v2-final-evaluation/v4-evaluation-results.json','servingHybrid':False},
      'currentRuntimeConfigAllowlist':config,'defaults':{'objectDetectorEnabled':False,'fullCatalogEnabled':False},
      'runtimePreview':'Existing opt-in V2 remains running; no flag or restart changed in this session',
      'provenanceLimit':'Checksum equality validates integrity, not new independent provenance attestation; legacy missing license/status stays unapproved',
      'deletedOrOverwrittenModels':False}
    (OUT/'evidence/model-registry.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    lines=['# Final model registry','','RESEARCH_ONLY. Snapshot metadata và hash; không kích hoạt, xóa hoặc ghi đè model.','',
      '| Version | Role | Release | Checksum | Eval integrity | Acceptance approval |','|---|---|---|---|---|---|']
    lines += [f"| {r['modelVersion']} | {r['role']} | {r['releaseStatus']} | {r['checksumStatus']} | {r['evaluationIntegrity']} | {r['acceptancePassed']} |" for r in entries]
    lines += ['', 'CLIP local cache và các weights rời được liệt kê đầy đủ trong evidence/model-registry.json. CLIP là baseline/fallback; YOLO category chỉ telemetry, không phải gate target. V2 hiện chạy preview10 class; full66 và hybrid chỉ offline benchmark. Các observer/smoke/legacy artifact không nằm trong object inference flow; thiếu approval được giữ nguyên. Face weights chỉ inventory hash, không sửa hoặc đánh giá FaceID/PAD.','',
      'Defaults code vẫn detector=false; preview V2 đang chạy do opt-in có trước. Production từ chối manifest EXPERIMENTAL. Rollback về CLIP bằng dừng riêng process AI rồi chạy OBJECT_DETECTOR_ENABLED=false; không đổi DB/weights. Full-catalog adapter enabled=false và activationAllowed=false.']
    (OUT/'MODEL-REGISTRY.md').write_text('\n'.join(lines)+'\n')
    print('Inventoried',len(entries),'manifests,',len(standalone),'standalone weights,',len(clip),'CLIP files')
if __name__=='__main__':main()
