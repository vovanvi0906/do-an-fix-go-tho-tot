"""Download actual new AC candidates without changing v1 or any sealed holdout."""
import json
import time
from pathlib import Path
import requests
from .audit_snapshot import write_snapshot
from .commons_download import download_image
from .holdout_overlap_audit import fingerprint
from .records import resources
from .v2_commons_discovery import discover
from .fresh_holdout_screen import render_sheets
from .mc_sheets import draw_tile

ROOT = Path('.detector-data/v2-recovery-20261206')
EVIDENCE = Path('docs/ai-object-detection-implementation/recovery/codex-evidence')


def known_commons_ids():
    ids = set()
    for folder in [Path('.detector-data/fresh-holdout-v2-candidates'),
                   Path('.detector-data/fresh-holdout-v3-candidates')]:
        ids.update(p.stem for p in folder.rglob('commons-*.jpg'))
    return ids


def acquire(discovery, output, limit=180):
    output.mkdir(parents=True, exist_ok=True)
    resources(output, planned_bytes=limit * 5 * 1024**2)
    report = {'status': 'CANDIDATES_NOT_TRAINING_READY', 'records': [],
              'failures': discovery['failures'], 'modelInferencePerformed': False}
    creators = {}
    if any(r.get('httpStatus') == 429 for r in discovery['failures']):
        return dict(report, status='SOURCE_429_STOPPED_NO_IMAGE_REQUESTS')
    for row in discovery['records']:
        if len(report['records']) >= limit:
            break
        if creators.get(row['lineage'], 0) >= 4:
            continue
        try:
            path = output / (row['id'] + '.jpg')
            checksum = download_image(row, path, 'FixGoDatasetRecovery/1.0')
            record = fingerprint(dict(row, path=str(path.resolve()), sha256=checksum))
            record.update(reviewStatus='ALL_CLASS_ANNOTATION_REQUIRED', rightsStatus='PUBLISHER_PER_FILE_METADATA',
                          independenceStatus='OVERLAP_AND_CREATOR_REVIEW_REQUIRED', intendedUse='V2_TRAINING_CANDIDATE')
            report['records'].append(record)
            creators[row['lineage']] = creators.get(row['lineage'], 0) + 1
        except (requests.RequestException, ValueError, OSError) as exc:
            status = getattr(getattr(exc, 'response', None), 'status_code', None)
            report['failures'].append({'id': row['id'], 'error': type(exc).__name__, 'httpStatus': status})
            if status == 429:
                report['status'] = 'SOURCE_429_STOPPED'
                break
        write_snapshot(EVIDENCE / 'v2-commons-recovery-progress.json', report)
        time.sleep(.6)
    return report


def main():
    ROOT.mkdir(exist_ok=True)
    previous = EVIDENCE / 'v2-commons-recovery.json'
    if previous.exists() and '429_STOPPED' in json.loads(previous.read_text()).get('status', ''):
        print('Recorded Commons 429 stop remains in force; no network requests.')
        return
    metadata = discover(ROOT / 'commons-metadata', known_commons_ids())
    write_snapshot(EVIDENCE / 'v2-commons-discovery.json', metadata)
    report = acquire(metadata, ROOT / 'commons-ac-images')
    write_snapshot(EVIDENCE / 'v2-commons-recovery.json', report)
    (ROOT / 'sheets').mkdir(parents=True, exist_ok=True)
    render_sheets(report['records'], 'ac-new', lambda r: draw_tile(r, w=540, h=405), 3, 540, 405, ROOT / 'sheets')
    print(json.dumps({'downloaded': len(report['records']), 'status': report['status'], 'failures': report['failures']}))


if __name__ == '__main__':
    main()
