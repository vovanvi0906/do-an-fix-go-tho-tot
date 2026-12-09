"""Local notebook/artifact verification; fixture export is not GPU training evidence."""
import ast,json,sys,tempfile,zipfile,hashlib,types
from pathlib import Path
src=Path('ai-service/training/detection');sys.path.insert(0,str(src.resolve()))
from colab_integrity import safe_extract,verify_files,digest
from colab_export import export_run
nb=json.loads((src/'multiclass_train_colab.ipynb').read_text());cells=[c for c in nb['cells'] if c['cell_type']=='code']
for i,c in enumerate(cells):ast.parse(''.join(c['source']),filename=f'cell-{i}')
source='\n'.join(''.join(c['source']) for c in cells)
assert "split='test'" not in source and 'images/ood' not in source and 'rmtree' not in source
with tempfile.TemporaryDirectory(dir='.detector-data') as td:
 root=Path(td)
 for bad in ['../escape','/tmp/escape','a/../../escape']:
  p=root/'bad.zip'
  with zipfile.ZipFile(p,'w') as z:z.writestr(bad,'evil')
  try:safe_extract(p,root/'bad',digest(p))
  except ValueError:pass
  else:raise AssertionError(bad)
 kit=Path('.detector-data/multiclass-v1/fixgo-stage2-gpu-kit-v1.zip')
 safe_extract(kit,root/'kit',digest(kit));safe_extract(kit,root/'kit',digest(kit))
 try:safe_extract(kit,root/'kit','0'*64)
 except ValueError:pass
 else:raise AssertionError('corruption accepted')
 data=Path('.detector-data/multiclass-v1/fixgo-multiclass-colab-v1.zip')
 safe_extract(data,root/'data',digest(data));assert verify_files(root/'data/yolo')==7872
 # Execute notebook's actual extraction/mapping/path cell with temporary content root.
 scope={'BASE':root,'KIT_ZIP':kit,'DATA_ZIP':data,'sys':sys,'json':json,
        'safe_extract':safe_extract,'verify_files':verify_files,'yaml':__import__('yaml')}
 exec(''.join(cells[3]['source']),scope)
 yaml=scope['yaml'].safe_load(scope['DATA_YAML'].read_text())
 assert 'test' not in yaml and Path(yaml['path']).is_dir()
 # Export a fixture run to prove required outputs and SHA inventory; fixture is not training evidence.
 run=root/'fixture';(run/'weights').mkdir(parents=True)
 for n in ['weights/best.pt','weights/last.pt','args.yaml','runtime.json','provenance.json','validation-policy.json']:(run/n).write_text('fixture')
 (run/'results.csv').write_text('epoch,fitness\n1,0.1\n')
 archive=export_run(run,root/'kit',root/'export')
 with zipfile.ZipFile(archive) as z:
  manifest=json.loads(z.read('export-manifest.json'));assert manifest['epochsRecorded']==1
  for name,h in manifest['files'].items():assert hashlib.sha256(z.read(name)).hexdigest()==h
print(json.dumps({'codeCellsParsed':len(cells),'datasetFilesVerified':7872,'safeExtraction':'PASS','mappingAndPaths':'PASS','exportFixture':'PASS','testOodNotExecuted':True,'gpuTrainingExecuted':False}))
