"""Recover actual permissive LVIS AC photos with captured per-image source attribution."""
import argparse
import json
import time
from pathlib import Path
from threading import Event
from urllib.parse import urlparse
from .audit_snapshot import write_snapshot
from .flickr_attribution import resolve_image
from .mc_holdout_candidates import acquire
from .mc_sources_coco_lvis import LVIS_CLS
from .oi_fresh_expand_v4 import fresh_v3_blocklists
from .fresh_holdout_screen import render_sheets
from .mc_sheets import draw_tile

ROOT = Path('.detector-data/v2-recovery-20261206')
EV = Path('docs/ai-object-detection-implementation/recovery/codex-evidence')


def candidates(previous_ids, research_only=False):
    index = json.loads(Path('.detector-data/lvis/image-license-index.json').read_text())['images']
    subset = json.loads(Path('.detector-data/lvis/lvis_fixgo_subset.json').read_text())
    rows = []
    license_ids = [1, 2] if research_only else [4, 5]
    for source_split, images in subset.items():
        for iid, image in images.items():
            meta = index.get(iid, {})
            if iid in previous_ids or meta.get('license') not in license_ids:
                continue
            if not any(b['cls'] == 'air_conditioner' for b in image['anns']):
                continue
            boxes = []
            for ann in image['anns']:
                if ann['cls'] in LVIS_CLS:
                    x, y, w, h = ann['bbox']
                    boxes.append({'className': LVIS_CLS[ann['cls']],
                                  'xywh': [(x+w/2)/image['w'], (y+h/2)/image['h'], w/image['w'], h/image['h']]})
            rows.append({'id': 'coco-' + iid, 'imageId': iid, 'sourceId': 'coco-lvis-2017',
                         'imageMetadata': meta, 'boxes': boxes, 'negative': False,
                         's3Bucket': 'images.cocodataset.org', 's3Key': urlparse(image['coco_url']).path.lstrip('/'),
                         'license': {1: 'CC BY-NC-SA 2.0', 2: 'CC BY-NC 2.0', 4: 'CC BY 2.0', 5: 'CC BY-SA 2.0'}[meta['license']],
                         'licenseId': meta['license'], 'sourceNotExhaustiveClasses': image.get('not_exh', [])})
    return rows


def attribute(rows, blocked_creators, maximum=70):
    verified, evidence, stop = [], [], Event()
    cache = ROOT / 'lvis-ac-attribution'
    cache.mkdir(parents=True, exist_ok=True)
    for row in rows[:maximum]:
        path = cache / (row['id'] + '.json')
        result = json.loads(path.read_text()) if path.exists() else resolve_image(row, stop)
        if not path.exists():
            write_snapshot(path, result)
            time.sleep(1)
        evidence.append(result)
        if stop.is_set() or result.get('pageHttpStatus') == 429 or result.get('oembedHttpStatus') == 429:
            break
        author = result.get('attribution', {})
        if (result.get('status') != 'PUBLIC_ATTRIBUTION_VERIFIED' or not author.get('author_name')
                or not author.get('author_url') or str(author.get('license_id')) != str(row['licenseId'])
                or author['author_url'] in blocked_creators):
            continue
        verified.append(dict(row, author=author['author_name'], authorUrl=author['author_url'],
                             landingURL=result['canonicalUrl'], lineage='flickr-creator-' + author['author_url'],
                             reviewStatus='ALL_CLASS_VISUAL_QA_REQUIRED', rightsStatus='PER_IMAGE_ATTRIBUTION_LICENSE_MATCH'))
    return verified, evidence


def main(research_only=False):
    _, ids, _, _ = fresh_v3_blocklists()
    old_add = json.loads(Path('.detector-data/correction-proposals-v2/v2-additions/v2-recovery-additions.json').read_text())['additions']
    ids.update(str(r.get('imageId') or r.get('id', '')).removeprefix('coco-') for r in old_add)
    # Exclusion identities only; sealed images and predictions remain unopened.
    sealed = json.loads(Path('.detector-data/fresh-independent-v3-locked.json').read_text())['records']
    ids.update(str(r.get('imageId') or r['id']).removeprefix('coco-') for r in sealed)
    rows = candidates(ids, research_only)
    allowed, evidence = attribute(rows, {r.get('authorUrl') for r in sealed}, 170 if research_only else 70)
    allowed = [dict(r, academicNcEligible=True, commercialEligible=r['licenseId'] in [4, 5],
                    modelUsage='RESEARCH_ONLY' if r['licenseId'] in [1, 2] else 'PERMISSIVE_IMAGE_LICENSE') for r in allowed]
    suffix = '-research' if research_only else ''
    destination = ROOT / ('lvis-ac' + suffix + '-training')
    destination.mkdir(parents=True, exist_ok=True)
    classes = set(json.loads(Path('docs/ai-object-detection-implementation/recovery/multiclass-dataset-manifest.json').read_text())['classes'])
    valid, failed = acquire(allowed, destination, classes)
    report = {'status': 'ACQUIRED_NOT_APPROVED_FOR_EXPORT', 'eligibleUnusedMetadata': len(rows),
              'records': valid, 'attributionEvidence': evidence, 'failures': failed, 'modelInferencePerformed': False}
    write_snapshot(EV / ('v2-lvis-ac' + suffix + '-recovery.json'), report)
    (ROOT / ('lvis-ac' + suffix + '-review')).mkdir(parents=True, exist_ok=True)
    render_sheets(valid, 'lvis-ac', lambda r: draw_tile(r, w=640, h=480), 2, 640, 480, ROOT / ('lvis-ac' + suffix + '-review'))
    print(json.dumps({'metadataCandidates': len(rows), 'attributionMatched': len(allowed), 'downloaded': len(valid), 'failures': len(failed)}))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--research-only', action='store_true')
    main(parser.parse_args().research_only)
