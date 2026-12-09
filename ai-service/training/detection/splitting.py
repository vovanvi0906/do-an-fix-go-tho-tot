"""Deterministic group-disjoint 70/15/15 allocation, with class coverage audit."""
from collections import defaultdict, Counter
from .records import version


def split_records(records, seed=42):
    groups = defaultdict(list)
    for row in records:
        groups[row['leakageGroup']].append(row)
    ratios = {'train': .7, 'val': .15, 'test': .15}
    totals = Counter(b['className'] for r in records for b in r['boxes'])
    totals['__negative__'] = sum(r['negative'] for r in records)
    allocations = {s: Counter() for s in ratios}
    sizes = Counter()
    output = []
    order = sorted(groups.items(), key=lambda item: (-len(item[1]), version([seed, item[0]])))
    for group, rows in order:
        labels = Counter(b['className'] for r in rows for b in r['boxes'])
        labels['__negative__'] = sum(r['negative'] for r in rows)
        def cost(split):
            size_cost = ((sizes[split]+len(rows)) / max(1, len(records)*ratios[split])) ** 2
            class_cost = sum(((allocations[split][k]+v) / max(1, totals[k]*ratios[split]))**2
                             for k, v in labels.items() if v)
            return size_cost + class_cost
        chosen = min(ratios, key=cost)
        sizes[chosen] += len(rows)
        allocations[chosen].update(labels)
        output.extend(dict(r, split=chosen) for r in rows)
    assert_disjoint(output)
    return output


def assert_disjoint(records):
    for field in ['leakageGroup', 'sha256', 'pixelSha256', 'lineage']:
        seen = defaultdict(set)
        for row in records:
            if row.get(field):
                seen[row[field]].add(row['split'])
        if any(len(s) > 1 for s in seen.values()):
            raise ValueError('CROSS_SPLIT_LEAKAGE:' + field)
