"""Use CVDF's documented public S3 bucket/key layout with unsigned official SDK."""
import hashlib
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import boto3
from botocore import UNSIGNED
from botocore.config import Config
from PIL import Image
from .records import resources, digest


def fetch(row, root, client):
    image = root/(row['id']+'.jpg')
    try:
        if not image.exists():
            response = client.get_object(Bucket='open-images-dataset',Key=f"{row['sourceSplit']}/{row['id']}.jpg")
            if response['ContentLength'] > 5*1024**2:
                raise ValueError('IMAGE_DOWNLOAD_LIMIT')
            partial=image.with_suffix('.partial')
            resources(root, response['ContentLength'])
            with partial.open('wb') as stream:
                total=0
                while chunk:=response['Body'].read(65536):
                    total+=len(chunk)
                    if total>5*1024**2:raise ValueError('IMAGE_DOWNLOAD_LIMIT')
                    stream.write(chunk)
            if total!=response['ContentLength']:raise ValueError('TRUNCATED_DOWNLOAD')
            partial.rename(image)
        with Image.open(image) as raw:
            if raw.width*raw.height>16_000_000 or min(raw.size)<32:raise ValueError('IMAGE_DIMENSIONS')
            raw.verify()
        return {**row,'path':str(image.resolve()),'sha256':digest(image),'status':'DOWNLOADED'}
    except Exception as error:
        return {**row,'status':'QUARANTINED','reason':type(error).__name__}


def download_pool(pool, root, output):
    root.mkdir(parents=True,exist_ok=True)
    client=boto3.client('s3',region_name='us-east-1',config=Config(signature_version=UNSIGNED,
                         connect_timeout=10,read_timeout=20,retries={'max_attempts':2,'mode':'standard'},max_pool_connections=4))
    previous={r['id']:r for r in json.loads(output.read_text())} if output.exists() else {}
    def retrieve(row):
        cached=previous.get(row['id'])
        if cached and cached['status']=='DOWNLOADED' and Path(cached['path']).is_file():
            if digest(cached['path'])==cached['sha256']:return cached
            return {**row,'status':'QUARANTINED','reason':'CACHED_CHECKSUM_CHANGED'}
        return fetch(row,root,client)
    with ThreadPoolExecutor(max_workers=4) as executor:
        results=list(executor.map(retrieve,pool['records']))
    output.write_text(json.dumps(results,ensure_ascii=False,indent=2))
    print(json.dumps({'downloaded':sum(r['status']=='DOWNLOADED' for r in results),'quarantined':sum(r['status']!='DOWNLOADED' for r in results)}))
    return results


if __name__=='__main__':
    base=Path('.detector-data/recovery')
    download_pool(json.loads((base/'oi-sink-candidate-pool.json').read_text()),base/'oi-sink-images',base/'oi-sink-downloads.json')
