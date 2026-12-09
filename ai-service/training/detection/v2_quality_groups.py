"""Recompute groups on complete candidate pool; never trust stale stored split groups."""
import html
import hashlib
from urllib.parse import urlparse
from collections import Counter, defaultdict
from .grouping import group_records


def creator_key(row):
    url = row.get('authorUrl', '').strip()
    if url:
        parsed = urlparse(url)
        path = parsed.path.rstrip('/').replace('/photos/', '/people/').lower()
        return parsed.netloc.lower().removeprefix('www.') + path
    return row.get('lineage', '')


def recompute_groups(records, protected, references=()):
    expanded = []
    for cohort, rows in [('candidate', records), ('protected_v3', protected), ('reference', references)]:
        for index, row in enumerate(rows):
            primary = dict(row, lineage=creator_key(row), qualityCohort=cohort,
                           qualityIndex=index, qualityPrimary=True)
            expanded.append(primary)
            author = html.unescape(row.get('author', '')).strip().casefold()
            if len(author) >= 4 and author not in ['unknown', 'anonymous']:
                expanded.append(dict(primary, lineage='author-alias:' + author, qualityPrimary=False))
    grouped = group_records(expanded)
    protected_groups = {r['leakageGroup'] for r in grouped if r['qualityCohort'] == 'protected_v3'}
    reference_groups = {r['leakageGroup'] for r in grouped if r['qualityCohort'] == 'reference'}
    result = [r for r in grouped if r['qualityCohort'] == 'candidate' and r['qualityPrimary']]
    for r in result:
        r['protectedV3Overlap'] = r['leakageGroup'] in protected_groups
        r['priorReferenceOverlap'] = r['leakageGroup'] in reference_groups
    return result


def split_conflicts(records):
    splits = defaultdict(set)
    for r in records:
        if r.get('split'):
            splits[r['leakageGroup']].add(r['split'])
    return {g: sorted(s) for g, s in splits.items() if len(s) > 1}


def duplicate_images(records):
    counts = Counter(r['pixelSha256'] for r in records)
    return {key: n for key, n in counts.items() if n > 1}


def annotate_groups(rows, cases):
    base_groups = {r['leakageGroup'] for r in rows if r.get('split')}
    for row in rows:
        group = row['leakageGroup']
        reserve = (group not in base_groups and not row['protectedV3Overlap'] and not row['priorReferenceOverlap'] and
                   int(hashlib.sha256(group.encode()).hexdigest()[:8], 16) % 5 == 0)
        row['intendedUse'] = 'V4_RESERVED_CANDIDATE_NOT_LOCKED' if reserve else 'V2_REVIEW_CANDIDATE'
        unresolved = row['id'] in cases and row['reviewStatus'] != 'APPROVED_ALL_CLASSES'
        row['knownAnnotationIssueUnresolved'] = unresolved
    return rows

