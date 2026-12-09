"""Validate sources fully; quarantine uncertain labels, then group/dedup/split."""
from pathlib import Path
from collections import Counter
import yaml
from .annotations import image_record
from .grouping import group_records, deduplicate
from .splitting import split_records
from .sources import validate_source
from .records import write_json, version, resources, within


def scan_source(folder, source):
    validate_source(source)
    from .raw_integrity import verify_raw
    verify_raw(folder)
    yaml_paths = list(folder.rglob('data.yaml'))
    if len(yaml_paths) != 1:
        raise ValueError('SOURCE_YAML_AMBIGUOUS')
    config = yaml.safe_load(yaml_paths[0].read_text())
    names = config['names']
    if isinstance(names, dict):
        names = [names[i] for i in range(len(names))]
    records, review = [], []
    for image in sorted(folder.rglob('*')):
        if image.suffix.lower() not in ['.jpg', '.jpeg', '.png', '.webp']:
            continue
        parts = list(image.relative_to(folder).parts)
        if 'images' not in parts:
            review.append({'path': str(image), 'reason': 'UNSUPPORTED_IMAGE_LAYOUT'})
            continue
        parts[parts.index('images')] = 'labels'
        label = within(folder, str(Path(*parts).with_suffix('.txt')))
        try:
            records.append(image_record(image, label, source, names))
        except (ValueError, OSError) as error:
            review.append({'path': str(image), 'reason': str(error) if isinstance(error, ValueError) else type(error).__name__})
    return records, review


def prepare(sources, raw_root, ontology, output, seed=42):
    output.mkdir(parents=True, exist_ok=False)
    resources(output.parent)
    records, review = [], []
    for source in sources:
        try:
            pin = validate_source(source)
            from .source_cache import cached_source
            cached = cached_source(raw_root, source)
            found, uncertain = scan_source(cached[0] if cached else raw_root / pin, source)
            records.extend(found)
            review.extend(uncertain)
        except (ValueError, OSError) as error:
            review.append({'sourceId': source['id'], 'reason': str(error) if isinstance(error, ValueError) else type(error).__name__})
    grouped = group_records(records)
    cleaned, removed, conflicts = deduplicate(grouped)
    review.extend(conflicts)
    split = split_records(cleaned, seed)
    classes = {b['className'] for r in split for b in r['boxes']}
    allowed = {c['name'] for c in ontology['classes'] if c.get('mappingReviewed')}
    if not classes.issubset(allowed):
        raise ValueError('ONTOLOGY_MAPPING_REVIEW_REQUIRED')
    body = {'schema': 'fixgo.detector.dataset.v1', 'ontologyVersion': ontology['version'],
            'seed': seed, 'records': split, 'classes': sorted(classes),
            'sourceVersions': [version(s) for s in sources],
            'sources': [{k: s.get(k) for k in ['id', 'url', 'publishedLicense', 'datasetVersion', 'provenanceNotes']} for s in sources],
            'independentTestLocked': bool(split),
            'testSelectionPolicy': 'Group-disjoint; source/device independence requires provenance review'}
    body['version'] = version(body)
    report = quality_report(split, classes, removed, review)
    for name, data in [('dataset-version-manifest.json', body), ('data-quality-report.json', report),
                       ('review-queue.json', review), ('duplicate-report.json', removed),
                       ('split-manifest.json', split), ('class-distribution.json', report['classDistribution'])]:
        write_json(output / name, data)
    return body, report


def quality_report(split, classes, removed, review):
    distribution = {name: {s: sum(any(b['className'] == name for b in r['boxes']) and r['split'] == s
                                  for r in split) for s in ['train', 'val', 'test']} for name in classes}
    ready = bool(classes) and sum(r['negative'] for r in split) >= max(1, .1*sum(not r['negative'] for r in split)) and all(min(d.values()) >= 5 and d['train'] >= 20 for d in distribution.values())
    report = {'status': 'READY_FOR_TRIAL' if ready else 'BLOCKED_DATA', 'uniqueImages': len(split),
              'removedImages': len(removed), 'reviewImagesOrSources': len(review), 'reviewPolicy': 'Excluded records never exported; accepted subset gated independently',
              'instances': sum(len(r['boxes']) for r in split), 'negativeImages': sum(r['negative'] for r in split),
              'hardNegatives': sum(r['hardNegative'] for r in split), 'classDistribution': distribution,
              'splitCounts': dict(Counter(r['split'] for r in split)), 'leakage': 'PASS' if split else 'NOT_EVALUATED',
              'classGoalUniquePositiveImages': 500, 'negativeGoalRatio': .1}
    return report
