"""Read official image/license records without downloading the full annotation ZIP."""
import json
import zipfile
from pathlib import Path
import ijson
from .s3_range_reader import S3RangeReader
from .records import write_json


def extract_metadata(source, wanted):
    images, licenses = {}, {}
    with zipfile.ZipFile(source) as archive:
        for split, count in [('val', 5000), ('train', 118287)]:
            name = f'annotations/instances_{split}2017.json'
            with archive.open(name) as stream:
                for index, image in enumerate(ijson.items(stream, 'images.item'), 1):
                    if str(image['id']) in wanted:
                        images[str(image['id'])] = image
                    if index >= count:
                        break
            with archive.open(name) as stream:
                for license_ in ijson.items(stream, 'licenses.item'):
                    licenses[str(license_['id'])] = license_
                    if len(licenses) == 8:
                        break
    if wanted - set(images):
        raise ValueError('COCO_IMAGE_METADATA_MISSING')
    return {'images': images, 'licenses': licenses}


def main():
    recovery = Path('docs/ai-object-detection-implementation/recovery')
    manifest = json.loads((recovery / 'multiclass-dataset-manifest.json').read_text())
    wanted = {r['id'].removeprefix('coco-') for r in manifest['records'] if r['sourceId'] == 'coco-lvis-2017'}
    output = Path('.detector-data/coco/image-license-index.json')
    if output.exists():
        print(json.dumps({'status': 'CACHED_METADATA_REUSED', 'path': str(output)}))
        return
    source = S3RangeReader('images.cocodataset.org', 'annotations/annotations_trainval2017.zip')
    result = extract_metadata(source, wanted)
    result['sourceArchive'] = {'bucket': source.bucket, 'key': source.key,
                               'etag': source.metadata['ETag'], 'totalBytes': source.size,
                               'fetchedBytes': source.transferred, 'wholeArchiveCrcVerified': False}
    write_json(output, result)
    print(json.dumps({'images': len(result['images']), 'fetchedBytes': source.transferred}))


if __name__ == '__main__':
    main()
