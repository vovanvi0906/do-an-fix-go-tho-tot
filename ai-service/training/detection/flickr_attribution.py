"""Public per-image attribution with resumable cache and stop-on-quota behavior."""
from concurrent.futures import ThreadPoolExecutor
import json
import re
from pathlib import Path
from threading import Event
import requests


def resolve_image(row, stop):
    if stop.is_set():
        return {'id': row['id'], 'status': 'DEFERRED_RATE_LIMIT'}
    url = row['imageMetadata']['flickr_url']
    match = re.search(r'/([0-9]+)_', url)
    if not match:
        return {'id': row['id'], 'status': 'UNRESOLVED_PHOTO_ID'}
    result = {'id': row['id'], 'photoId': match[1]}
    try:
        with requests.get('https://www.flickr.com/photo.gne', params={'id': match[1]},
                          stream=True, timeout=20) as response:
            result.update(pageHttpStatus=response.status_code, canonicalUrl=response.url)
            if response.status_code == 429:
                stop.set()
            response.raise_for_status()
            canonical = response.url
        if stop.is_set():
            return dict(result, status='DEFERRED_RATE_LIMIT')
        response = requests.get('https://www.flickr.com/services/oembed/',
                                params={'format': 'json', 'url': canonical}, timeout=20)
        result['oembedHttpStatus'] = response.status_code
        if response.status_code == 429:
            stop.set()
        response.raise_for_status()
        metadata = response.json()
        result.update(status='PUBLIC_ATTRIBUTION_VERIFIED',
                      attribution={k: metadata.get(k) for k in ['author_name', 'author_url', 'license',
                                   'license_url', 'license_id', 'web_page', 'title']})
    except (requests.RequestException, ValueError) as exc:
        result.update(status='UNRESOLVED', errorType=type(exc).__name__)
    return result


def acquire_attribution(rows, cache):
    cache = Path(cache)
    existing = {}
    if cache.exists():
        existing = {row['id']: row for row in map(json.loads, cache.read_text().splitlines())}
    pending = [row for row in rows if row['id'] not in existing]
    stop = Event()
    with cache.open('a') as stream, ThreadPoolExecutor(max_workers=3) as executor:
        for i, result in enumerate(executor.map(lambda row: resolve_image(row, stop), pending), 1):
            if result['status'] != 'DEFERRED_RATE_LIMIT':
                stream.write(json.dumps(result) + '\n')
                stream.flush()
                existing[result['id']] = result
            if result['status'] != 'DEFERRED_RATE_LIMIT' and i % 100 == 0:
                print('Attribution items completed:', i, 'quotaStopped:', stop.is_set(), flush=True)
    return {'records': list(existing.values()), 'quotaStopped': stop.is_set(),
            'requested': len(pending), 'credentialsUsed': False}
