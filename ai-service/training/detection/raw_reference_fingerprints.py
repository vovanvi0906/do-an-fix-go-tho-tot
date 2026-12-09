"""Fingerprint remaining local AIR/Household/raw variants without modifying source data."""
import json
from pathlib import Path
from .records import digest


def remaining_raw_references(previous):
    from .holdout_overlap_audit import fingerprint
    cache = Path('.detector-data/raw-reference-fingerprints-v2.json')
    if cache.exists():
        return json.loads(cache.read_text())
    seen = {str(Path(r['path']).resolve()) for r in previous}
    source_prefixes = {'4fd4908e4bae119bfdaa99c218476e742ae4ef01aed95b47e2a35e89b4f073d4': 'rf-air-',
                       '22c498272131e8d690b06dde99782c389d1a4f8628a0a39bf1beb101f9f98666': 'rf-hh-',
                       'eafa53d347abd39d34024b049ad1ce7c1d4658a04b1e65a3e64192720daf4e29': 'rf-outlet-'}
    rows, failed = [], []
    for path in sorted(Path('.detector-data/raw').glob('*/**/images/*')):
        if path.suffix.lower() not in ['.jpg', '.jpeg', '.png', '.webp'] or str(path.resolve()) in seen:
            continue
        source = path.relative_to('.detector-data/raw').parts[0]
        row = {'id': 'raw-' + digest(path)[:20], 'path': str(path.resolve()), 'sha256': digest(path),
               'sourceId': 'raw-' + source, 'lineage': source_prefixes.get(source, source + ':')
               + path.name.split('.rf.')[0], 'boxes': [], 'negative': False}
        try:
            rows.append(fingerprint(row))
        except (ValueError, OSError) as exc:
            failed.append({'path': str(path), 'reason': str(exc)})
    result = {'records': rows, 'failures': failed, 'rawFilesModified': False, 'modelInferencePerformed': False}
    cache.write_text(json.dumps(result, indent=2) + '\n')
    return result
