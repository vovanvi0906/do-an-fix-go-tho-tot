"""Bounded Wikimedia Commons acquisition with per-file rights and attribution."""
import hashlib
import html
import json
import re
from pathlib import Path
from urllib.parse import urlparse
import requests
from .records import resources, digest
from .commons_download import download_image

API = 'https://commons.wikimedia.org/w/api.php'
CATEGORIES = {'air_conditioner': ['Hotel air-conditioners', 'Building air conditioners'],
              'blender': ['Food in blenders', 'Osterizer', 'WMF Kult X Standmixer'],
              'ceiling_fan': ['Ceiling fans with light', 'Ceiling fans by number of blades'],
              'washing_machine': ['Coin-operated washing machines', 'Washing machines by manufacturer'],
              'power_outlet': ['Mains sockets'], 'negative': ['Teapots', 'Domestic cats']}
USER_AGENT = 'FixGoDatasetAudit/1.0 (noncommercial research, metadata and image QA)'


def query(parameters):
    response = requests.get(API, params=dict(action='query', format='json', **parameters),
                            headers={'User-Agent': USER_AGENT}, timeout=30)
    response.raise_for_status()
    if 'error' in response.json():
        raise ValueError('COMMONS_API_ERROR')
    return response.json()


def category_files(category, limit=50):
    response = query({'generator': 'categorymembers', 'gcmtitle': 'Category:' + category,
                      'gcmtype': 'file', 'gcmlimit': limit, 'prop': 'imageinfo',
                      'iiprop': 'url|size|sha1|extmetadata', 'iiurlwidth': 1024})
    return list(response.get('query', {}).get('pages', {}).values())


def categories_for(names):
    result = list(names)
    for name in names:
        children = query({'list': 'categorymembers', 'cmtitle': 'Category:' + name,
                          'cmtype': 'subcat', 'cmlimit': 20})
        result.extend(p['title'].removeprefix('Category:')
                      for p in children.get('query', {}).get('categorymembers', []))
    return list(dict.fromkeys(result))[:10]


def file_record(page, focus):
    info = page.get('imageinfo', [{}])[0]
    metadata = info.get('extmetadata', {})
    field = lambda name: metadata.get(name, {}).get('value', '')
    license_name, license_url = field('LicenseShortName'), field('LicenseUrl')
    author = html.unescape(re.sub('<[^>]+>', '', field('Artist'))).strip()
    if (not urlparse(info.get('url', '')).path.lower().endswith(('.jpg', '.jpeg', '.png'))
            or not author or not license_url or not license_name.startswith(('CC BY', 'CC0'))):
        return None
    return {'id': 'commons-' + str(page['pageid']), 'sourceId': 'wikimedia-commons',
            'focusClass': focus, 'title': page['title'], 'landingURL': info['descriptionurl'],
            'originalUrl': info['url'], 'downloadUrl': info.get('thumburl', info['url']),
            'license': license_name, 'licenseUrl': license_url, 'author': author,
            'authorHtml': field('Artist'), 'attribution': field('Attribution'),
            'sourceCredit': field('Credit'), 'sourceDescription': field('ImageDescription'),
            'commonsSha1': info['sha1'], 'lineage': 'commons-author-' + hashlib.sha256(author.encode()).hexdigest()[:16],
            'boxes': [], 'negative': focus == 'negative', 'annotationStatus': 'REVIEW_REQUIRED_NO_BOXES'}


def acquire(output, per_class=50, skip_ids=()):
    output = Path(output)
    output.mkdir(parents=True, exist_ok=True)
    resources(output, planned_bytes=per_class * len(CATEGORIES) * 3 * 1024**2)
    accepted, failures = {}, []
    for focus, categories in CATEGORIES.items():
        creators = {}
        for category in categories_for(categories):
            if sum(r['focusClass'] == focus for r in accepted.values()) >= per_class:
                break
            try:
                pages = category_files(category)
            except requests.RequestException as exc:
                failures.append({'category': category, 'error': type(exc).__name__})
                continue
            for page in pages:
                row = file_record(page, focus)
                if not row or row['id'] in skip_ids or row['id'] in accepted or creators.get(row['lineage'], 0) >= 3:
                    continue
                if sum(r['focusClass'] == focus for r in accepted.values()) >= per_class:
                    break
                destination = output / (row['id'] + '.jpg')
                try:
                    checksum = download_image(row, destination, USER_AGENT)
                    row.update(path=str(destination.resolve()), sha256=checksum)
                    accepted[row['id']] = row
                    creators[row['lineage']] = creators.get(row['lineage'], 0) + 1
                except (requests.RequestException, ValueError) as exc:
                    status = getattr(getattr(exc, 'response', None), 'status_code', None)
                    failures.append({'id': row['id'], 'error': type(exc).__name__, 'httpStatus': status})
                    if status == 429:
                        return {'status': 'RATE_LIMIT_STOPPED', 'records': list(accepted.values()), 'failures': failures}
    return {'status': 'UNANNOTATED_CANDIDATES_NOT_FINAL_HOLDOUT', 'records': list(accepted.values()),
            'failures': failures, 'modelInferencePerformed': False}
