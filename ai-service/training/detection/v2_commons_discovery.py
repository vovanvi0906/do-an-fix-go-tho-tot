"""Cache bounded AC metadata discovery, stopping all requests at a source rate limit."""
import hashlib
import json
import time
from collections import deque
import requests
from .commons_candidates import API, file_record
from .audit_snapshot import write_snapshot

ROOTS = ['Split type air conditioners', 'Hotel air-conditioners', 'Air conditioned rooms',
         'Window air conditioners', 'Air conditioners by brand', 'Air conditioners by type',
         'Air conditioners by country']
EXCLUDE = ['remote', 'control panel', 'fan blade', 'compressor', 'air purif', 'air ionis',
           'data center', 'aircraft', 'solar cooling', 'spec tag', 'specification', 'diagram']


def cached_query(cache, parameters):
    key = hashlib.sha256(json.dumps(parameters, sort_keys=True).encode()).hexdigest()
    path = cache / (key + '.json')
    if path.exists():
        return json.loads(path.read_text())
    response = requests.get(API, params=dict(action='query', format='json', **parameters),
                            headers={'User-Agent': 'FixGoDatasetRecovery/1.0'}, timeout=30)
    response.raise_for_status()
    data = response.json()
    if 'error' in data:
        raise ValueError('COMMONS_API_ERROR')
    write_snapshot(path, data)
    time.sleep(1)
    return data


def discover(cache, known_ids, maximum=240):
    queue, seen, rows, failures = deque((n, 0) for n in ROOTS), set(), {}, []
    cache.mkdir(parents=True, exist_ok=True)
    while queue and len(seen) < 32 and len(rows) < maximum:
        category, depth = queue.popleft()
        if category in seen or any(t in category.lower() for t in EXCLUDE):
            continue
        seen.add(category)
        try:
            data = cached_query(cache, {'generator': 'categorymembers', 'gcmtitle': 'Category:' + category,
                'gcmtype': 'file', 'gcmlimit': 50, 'prop': 'imageinfo',
                'iiprop': 'url|size|sha1|extmetadata', 'iiurlwidth': 1280})
            for page in data.get('query', {}).get('pages', {}).values():
                row = file_record(page, 'air_conditioner')
                if row and row['id'] not in known_ids and not any(t in row['title'].lower() for t in EXCLUDE):
                    rows[row['id']] = dict(row, discoveryCategory=category)
            if depth < 2:
                children = cached_query(cache, {'list': 'categorymembers', 'cmtitle': 'Category:' + category,
                                               'cmtype': 'subcat', 'cmlimit': 50})
                queue.extend((r['title'].removeprefix('Category:'), depth + 1)
                             for r in children.get('query', {}).get('categorymembers', []))
        except (requests.RequestException, ValueError) as exc:
            status = getattr(getattr(exc, 'response', None), 'status_code', None)
            failures.append({'category': category, 'error': type(exc).__name__, 'httpStatus': status})
            if status == 429:
                break
    return {'records': list(rows.values())[:maximum], 'failures': failures,
            'categoriesVisited': sorted(seen), 'status': 'METADATA_ONLY_REVIEW_REQUIRED'}
