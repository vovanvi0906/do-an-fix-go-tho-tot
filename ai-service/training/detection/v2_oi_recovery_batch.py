"""Acquire bounded unused OI training candidates; publisher boxes require visual QA."""
import json
from collections import Counter
from pathlib import Path
from .audit_snapshot import write_snapshot
from .mc_holdout_candidates import acquire
from .mc_sources_oi import load_oi_data, make_oi_row
from .oi_fresh_expand_v4 import fresh_v3_blocklists
from .fresh_holdout_screen import render_sheets
from .mc_sheets import draw_tile

ROOT = Path('.detector-data/v2-recovery-20261206')
EV = Path('docs/ai-object-detection-implementation/recovery/codex-evidence')


def select_batch(previous, used_ids, excluded_creators, maximum=240):
    creators, absent, boxes, _ = load_oi_data()
    known = used_ids | {r.get('imageId') or r.get('id', '') for r in previous}
    selected, counts, per_creator = {}, Counter(), Counter()
    for cls in ['power_outlet', 'faucet', 'sink', 'refrigerator', 'microwave', 'toilet', 'blender', 'washing_machine']:
        for key, bxs in sorted(boxes.items()):
            if key[0] != 'train' or key not in creators or key[1] in known or key in selected:
                continue
            if creators[key][0] in excluded_creators or per_creator[creators[key][0]] >= 3:
                continue
            matching = [b for b in bxs if b['className'] == cls]
            if not matching or max(b['xywh'][2]*b['xywh'][3] for b in matching) < .008:
                continue
            if any(b['className'] == 'sink' for b in bxs) and not (
                    any(b['className'] == 'faucet' for b in bxs) or 'faucet' in absent.get(key, set())):
                continue
            selected[key] = make_oi_row(*key, creators[key], bxs, False, False)
            per_creator[creators[key][0]] += 1
            counts[cls] += 1
            if counts[cls] >= 50 or len(selected) >= maximum:
                break
        if len(selected) >= maximum:
            break
    return list(selected.values()), counts


def main():
    previous, ids, _, _ = fresh_v3_blocklists()
    additions = json.loads(Path('.detector-data/correction-proposals-v2/v2-additions/v2-recovery-additions.json').read_text())['additions']
    previous.extend(additions)
    # Identity/creator metadata only; never decode or run inference on sealed holdout images.
    sealed = json.loads(Path('.detector-data/fresh-independent-v3-locked.json').read_text())['records']
    previous.extend(sealed)
    creators = {r['authorUrl'] for r in sealed if r.get('authorUrl')}
    rows, counts = select_batch(previous, ids, creators)
    output = ROOT / 'openimages-training'
    output.mkdir(parents=True, exist_ok=True)
    classes = set(json.loads(Path('docs/ai-object-detection-implementation/recovery/multiclass-dataset-manifest.json').read_text())['classes'])
    valid, failed = acquire(rows, output, classes)
    valid = [dict(r, reviewStatus='ALL_CLASS_VISUAL_QA_REQUIRED',
                  rightsStatus='PUBLISHER_PER_IMAGE_CC_BY2_ATTRIBUTION', intendedUse='V2_TRAINING_CANDIDATE') for r in valid]
    report = {'status': 'DOWNLOADED_NOT_APPROVED_FOR_EXPORT', 'requested': len(rows), 'records': valid,
              'failures': failed, 'priorityCounts': dict(counts), 'modelInferencePerformed': False,
              'limitations': ['No all-class approval inferred from publisher labels', 'Global hash/near/creator audit required before split/export']}
    write_snapshot(EV / 'v2-oi-training-recovery.json', report)
    (ROOT / 'oi-review-sheets').mkdir(parents=True, exist_ok=True)
    render_sheets(valid, 'oi-new', lambda r: draw_tile(r, w=540, h=405), 3, 540, 405, ROOT / 'oi-review-sheets')
    print(json.dumps({'requested': len(rows), 'downloaded': len(valid), 'failed': len(failed), 'priorityCounts': dict(counts)}))


if __name__ == '__main__':
    main()
