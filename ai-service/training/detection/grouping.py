"""Union all exact/pixel/lineage/near duplicates before splitting."""
from collections import defaultdict
from .records import version


def group_records(records, distance=4):
    parent = list(range(len(records)))
    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i
    def union(a, b):
        parent[find(a)] = find(b)
    seen = {}
    buckets = defaultdict(list)
    for i, row in enumerate(records):
        for field in ['sha256', 'pixelSha256', 'lineage']:
            if row.get(field):
                key = (field, row[field])
                if key in seen:
                    union(i, seen[key])
                seen[key] = i
        # 5 disjoint bands guarantee a collision for Hamming distance<=4.
        candidates = set()
        for band in range(distance+1):
            shift = band * 64 // (distance+1)
            width = (band+1)*64//(distance+1)-shift
            key = (band, row['dhash'] >> shift & ((1 << width)-1))
            candidates.update(buckets[key])
            buckets[key].append(i)
        for j in candidates:
            if (row['dhash'] ^ records[j]['dhash']).bit_count() <= distance:
                union(i, j)
    groups = defaultdict(list)
    for i, row in enumerate(records):
        groups[find(i)].append(row)
    return [dict(row, leakageGroup=version(sorted(r['sha256'] for r in group)))
            for group in groups.values() for row in group]


def deduplicate(records):
    groups = defaultdict(list)
    for row in records:
        groups[row['pixelSha256']].append(row)
    valid, removed, conflicts = [], [], []
    for same in groups.values():
        signatures = {version(sorted(r['boxes'], key=lambda b: (b['className'], b['xywh']))) for r in same}
        if len(signatures) > 1:
            conflicts.extend(dict(r, reason='CONFLICTING_DUPLICATE_LABELS') for r in same)
            continue
        valid.append(same[0])
        removed.extend(dict(r, reason='EXACT_OR_PIXEL_DUPLICATE') for r in same[1:])
    return valid, removed, conflicts
