"""Export bounded portable reviewed data/code bundle for an optional free GPU notebook."""
import json
import zipfile
from pathlib import Path
from .records import write_json,digest,resources


def main():
    docs=Path('docs/ai-object-detection-implementation/recovery')
    root=Path('.detector-data/recovery')
    manifest=json.loads((docs/'sink-dataset-manifest.json').read_text())
    bundle=root/'sink-reviewed-colab-v1.zip'
    resources(root,128*1024**2)
    with zipfile.ZipFile(bundle,'x',zipfile.ZIP_DEFLATED) as archive:
        for row in manifest['records']:
            archive.write(row['path'],'images/'+row['sha256']+Path(row['path']).suffix)
        for name in ['sink-dataset-manifest.json','sink-ontology.json','sink-quality.json','sink-training-config.json']:
            archive.write(docs/name,'reports/'+name)
        for path in Path('ai-service/training').rglob('*.py'):
            archive.write(path,str(path.relative_to(Path('ai-service'))))
        archive.write('ai-service/weights/yolov8n.pt','pretrained/yolov8n.pt')
    write_json(docs/'colab-bundle.json',{'path':str(bundle),'sha256':digest(bundle),'bytes':bundle.stat().st_size,
               'status':'PREPARED_NOT_CLOUD_EXECUTED','containsApiKey':False})


if __name__=='__main__':main()
