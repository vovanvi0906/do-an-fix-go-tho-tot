"""Materialize reviewed one-class trial and separate creator-disjoint OOD holdout."""
import json
from pathlib import Path
from collections import defaultdict, Counter
from .records import version, write_json, digest
from .oi_review import review_records
from .splitting import split_records, assert_disjoint
from .export_dataset import export_dataset


def partition(rows):
    groups = defaultdict(list)
    for row in rows:
        groups[row['leakageGroup']].append(row)
    positive, negatives = [], []
    for key, group in sorted(groups.items()):
        (positive if any(not r['negative'] for r in group) else negatives).append(group)
    ood, main, unused = [], [r for group in positive for r in group], []
    for group in negatives:
        if len(ood)<40:
            ood.extend(dict(r, split='ood') for r in group)
        elif sum(r['negative'] for r in main)<round(sum(not r['negative'] for r in main)*.1):
            main.extend(group)
        else:
            unused.extend(group)
    return split_records(main)+ood, unused


def prepare(root, docs):
    downloads = json.loads((root/'oi-sink-downloads.json').read_text())
    rows, excluded, duplicates, conflicts = review_records(downloads)
    records, unused = partition(rows)
    assert_disjoint(records)
    ontology = json.loads((docs.parent/'detector-ontology.json').read_text())
    selected = next(c for c in ontology['classes'] if c['name']=='sink')
    selected['mappingReviewed'] = True
    selected['mappingReviewEvidence'] = 'OI Sink fixture; existing catalog basin/lavabo target, no fault inference'
    ontology['version'] = version({k:v for k,v in ontology.items() if k!='version'})
    write_json(docs/'sink-ontology.json', ontology)
    manifest = {'schema':'fixgo.detector.dataset.v1','purpose':'TRAINING','classes':['sink'],
                'ontologyVersion':ontology['version'],'independentTestLocked':True,'records':records,
                'sources':[{'id':'openimages-v7-sink','license':'Images CC BY 2.0; annotations CC BY 4.0',
                'url':'https://storage.googleapis.com/openimages/web/download_v7.html',
                'metadataPins':{p.name:digest(p) for p in Path('.detector-data/openimages').glob('*.csv')},
                'attribution':'Per-image author, license and landingURL in records'}]}
    manifest['version'] = version(manifest)
    counts = {s:{'images':sum(r['split']==s for r in records),
                 'positive':sum(r['split']==s and not r['negative'] for r in records),
                 'negative':sum(r['split']==s and r['negative'] for r in records),
                 'instances':sum(len(r['boxes']) for r in records if r['split']==s)} for s in ['train','val','test','ood']}
    main_positive = sum(not r['negative'] for r in records if r['split']!='ood')
    main_negative = sum(r['negative'] for r in records if r['split']!='ood')
    ready = not conflicts and main_negative>=round(.1*main_positive) and counts['ood']['negative']>=20 and all(counts[s]['positive']>=n for s,n in [('train',20),('val',5),('test',5)])
    quality = {'status':'READY_FOR_TRIAL' if ready else 'BLOCKED','counts':counts,'leakageAudit':'PASS',
               'excluded':len(excluded),'duplicates':len(duplicates),'conflicts':len(conflicts),
               'limitations':['Publisher labels plus thumbnail review, not professional reannotation',
                              'Creator and dHash grouping cannot prove absolute content or pretraining independence']}
    write_json(docs/'sink-dataset-manifest.json',manifest)
    write_json(docs/'sink-quality.json',quality)
    write_json(docs/'sink-review-exclusions.json',excluded+duplicates+conflicts)
    write_json(root/'unused-negatives.json',unused)
    export_dataset(manifest,root/'sink-yolo-v1')
    return quality


if __name__=='__main__':
    print(json.dumps(prepare(Path('.detector-data/recovery'),Path('docs/ai-object-detection-implementation/recovery'))))
