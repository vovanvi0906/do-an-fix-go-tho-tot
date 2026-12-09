"""Keep COCO image grants separate from annotation licenses and current attribution."""
import re
import json
from pathlib import Path


def metadata_and_attribution(evidence):
    index = json.loads(Path('.detector-data/lvis/image-license-index.json').read_text())
    coco = Path('.detector-data/coco/image-license-index.json')
    if coco.exists():
        complete = json.loads(coco.read_text())
        index['images'].update(complete['images'])
        index['licenses'].update(complete['licenses'])
    cache = evidence / 'flickr-image-attribution.jsonl'
    attribution = {r['id']: r for r in map(json.loads, cache.read_text().splitlines())} if cache.exists() else {}
    return index, attribution


def resolve_coco(row, index, attribution):
    metadata = index['images'].get(row['id'].removeprefix('coco-'))
    if not metadata:
        return {'status': 'QUARANTINE_IMAGE_LICENSE_METADATA_MISSING'}
    license_ = index['licenses'][str(metadata['license'])]
    result = {'resolvedLicense': license_, 'imageMetadata': metadata,
              'status': 'QUARANTINE_ATTRIBUTION_OR_LICENSE_REVIEW_REQUIRED'}
    captured = attribution.get(row['id'], {})
    author = captured.get('attribution', {})
    photo = re.search(r'/([0-9]+)_', metadata['flickr_url'])
    if (captured.get('status') == 'PUBLIC_ATTRIBUTION_VERIFIED' and photo
            and captured.get('photoId') == photo[1] and author.get('author_name') and author.get('author_url')):
        result.update(author=author['author_name'], authorUrl=author['author_url'],
                      currentFlickrLicense=author, attributionStatus='PUBLIC_OEMBED_VERIFIED')
        if str(metadata['license']) != str(author.get('license_id')):
            result['status'] = 'QUARANTINE_HISTORICAL_CURRENT_LICENSE_CONFLICT'
        elif int(metadata['license']) in [4, 5]:
            result['status'] = 'PER_IMAGE_LICENSE_AND_ATTRIBUTION_VERIFIED'
        else:
            result['status'] = 'QUARANTINE_LICENSE_RESTRICTION_SCOPE_REVIEW_REQUIRED'
    return result
