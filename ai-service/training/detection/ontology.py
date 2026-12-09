"""Derive versioned class candidates from a live read-only catalog snapshot."""
import csv
import re
import unicodedata
from .concepts import CONCEPTS, NON_OBJECT_WORDS
from .records import version, write_json


def normalized(value):
    value = unicodedata.normalize('NFD', value.lower().replace('đ', 'd'))
    return re.sub(r'[^a-z0-9]+', '-', ''.join(c for c in value if not unicodedata.combining(c))).strip('-')


def related(alias, target):
    return f'-{normalized(alias)}-' in f'-{normalized(target["name"])}-'


def concept(name, aliases, targets, index):
    matches = [t for t in targets if any(related(a, t) for a in aliases.split('|'))]
    return {'classId': index, 'name': name, 'englishName': name.replace('_', ' '),
            'vietnameseName': aliases.split('|')[0], 'aliases': aliases.split('|'),
            'searchKeywords': [name.replace('_', ' ') + ' object detection dataset'],
            'inclusionCriteria': 'Visible complete object with identifiable physical extent',
            'exclusionCriteria': 'Do not label hidden internals, tasks, faults or inferred function',
            'annotationGuidelines': 'Tight xyxy extent; include every visible instance; review occlusion',
            'relatedTargets': [{'id': t['id'], 'slug': t['slug'], 'categoryId': t['categoryId']} for t in matches],
            'detectionEligibility': 'PROPOSED_REQUIRES_REVIEW', 'datasetReadiness': 'BLOCKED_NO_VERIFIED_DATA',
            'mappingReviewed': False, 'unsupportedReason': 'Ontology candidate; no independent evaluation'}


def build(snapshot, output):
    data = snapshot['payload']
    categories = {c['id']: c for c in data['categories']}
    eligible = [t for t in data['targets'] if t['slug'] not in NON_OBJECT_WORDS
                and categories[t['categoryId']]['slug'] != 'giup-viec']
    classes = [concept(n, a, eligible, 0) for n, a in sorted(CONCEPTS.items())]
    classes = [c for c in classes if c['relatedTargets']]
    for index, row in enumerate(classes):
        row['classId'] = index
    body = {'schema': 'fixgo.detector.ontology.v1', 'catalogVersion': snapshot['version'], 'classes': classes}
    body['version'] = version(body)
    write_json(output / 'detector-ontology.json', body)
    write_json(output / 'class-mapping.json', {'ontologyVersion': body['version'], 'classes': classes})
    with (output / 'target-coverage.csv').open('x') as stream:
        writer = csv.writer(stream)
        writer.writerow(['targetId', 'name', 'visualClasses', 'status', 'reason'])
        for target in data['targets']:
            names = [c['name'] for c in classes if any(t['id'] == target['id'] for t in c['relatedTargets'])]
            writer.writerow([target['id'], target['name'], ';'.join(names), 'PROPOSED' if names else 'CLIP_MANUAL',
                             'All mappings require review; no detector support claimed'])
    return body
