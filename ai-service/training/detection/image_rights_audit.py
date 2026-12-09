"""Per-image rights/attribution overlay; never rewrite historical dataset declarations."""
import csv
import json
from collections import Counter
from pathlib import Path
from .records import digest
from .coco_image_rights import resolve_coco, metadata_and_attribution


def openimages_index(root):
    result = {}
    for split, filename in [('train', 'train-fixgo-images.csv'),
                            ('validation', 'validation-images-with-rotation.csv'),
                            ('test', 'test-images-with-rotation.csv')]:
        with (root / filename).open() as stream:
            for meta in csv.DictReader(stream):
                result[(split, meta['ImageID'])] = meta
    return result


def resolve_rights(row, lvis, oi, attribution=None):
    result = {'id': row['id'], 'imageSha256': row['sha256'], 'declaredLicense': row.get('license'),
              'sourceId': row['sourceId'], 'status': 'QUARANTINE_INSUFFICIENT_IMAGE_RIGHTS_EVIDENCE'}
    if row['sourceId'] == 'coco-lvis-2017':
        result.update(resolve_coco(row, lvis, attribution or {}))
    elif row['sourceId'].startswith('openimages-v7'):
        split = row['sourceId'].removeprefix('openimages-v7-').removesuffix('-neg')
        meta = oi.get((split, row.get('imageId')))
        if meta:
            result.update(resolvedLicense={'url': meta['License']}, author=meta['Author'],
                          authorUrl=meta['AuthorProfileURL'], landingURL=meta['OriginalLandingURL'],
                          status='PUBLISHER_PER_IMAGE_CC_BY2_ATTRIBUTION_VERIFIED')
            if meta['License'] != 'https://creativecommons.org/licenses/by/2.0/' or not meta['AuthorProfileURL']:
                result['status'] = 'QUARANTINE_LICENSE_OR_ATTRIBUTION_MISSING'
    elif row['sourceId'] == 'wikimedia-commons':
        result.update(resolvedLicense={'name': row['license'], 'url': row['licenseUrl']},
                      author=row['author'], landingURL=row['landingURL'], sourceCredit=row['sourceCredit'],
                      status='COMMONS_PER_FILE_METADATA_VERIFIED_REVIEW_PENDING')
    return result


def main():
    recovery = Path('docs/ai-object-detection-implementation/recovery')
    evidence = recovery / 'codex-evidence'
    training = json.loads((recovery / 'multiclass-dataset-manifest.json').read_text())['records']
    fresh = json.loads((evidence / 'fresh-holdout-candidates.json').read_text())['records']
    commons_path = evidence / 'commons-holdout-candidates.json'
    commons = json.loads(commons_path.read_text())['records'] if commons_path.exists() else []
    expansion = evidence / 'commons-holdout-expansion.json'
    if expansion.exists():
        commons.extend(json.loads(expansion.read_text())['records'])
    lvis, attribution = metadata_and_attribution(evidence)
    oi = openimages_index(Path('.detector-data/openimages'))
    results = {name: [resolve_rights(row, lvis, oi, attribution) for row in records]
               for name, records in [('multiclass-v1', training), ('fresh-oi', fresh), ('fresh-commons', commons)]}
    for name in ['openimages-holdout-expansion', 'ood-lookalike-candidates']:
        rows = json.loads((evidence / (name + '.json')).read_text())['records']
        results[name] = [resolve_rights(row, lvis, oi, attribution) for row in rows]
    counts = {name: dict(Counter(row['status'] for row in rows)) for name, rows in results.items()}
    report = {'status': 'NON_MUTATING_RIGHTS_OVERLAY', 'counts': counts, 'records': results,
              'lvisMetadataIndexSha256': digest('.detector-data/lvis/image-license-index.json'),
              'sources': ['https://www.lvisdataset.org/dataset',
                          'https://storage.googleapis.com/openimages/web/download_v7.html',
                          'https://commons.wikimedia.org/w/api.php'],
              'limitations': ['Publisher metadata verified, not a live legal rights clearance',
                             'CC BY 4.0 annotation license does not establish every COCO image license',
                             'COCO author attribution and NC/ND/SA conditions need per-image review',
                             'Roboflow project license does not establish every upstream image creator/license'],
              'datasetModified': False}
    (evidence / 'per-image-rights-audit.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps(counts, indent=2))


if __name__ == '__main__':
    main()
