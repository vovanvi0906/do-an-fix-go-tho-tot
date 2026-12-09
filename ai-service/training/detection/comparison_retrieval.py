"""Shared target retrieval semantics for CLIP and detector comparisons."""


def detection_targets(result, model_names, target_mapping):
    scores = {}
    for cid, confidence in zip(result.boxes.cls.tolist(), result.boxes.conf.tolist()):
        for target in target_mapping[model_names[int(cid)]]:
            scores[target] = max(scores.get(target, 0), confidence)
    return sorted(scores, key=lambda target: (-scores[target], target))[:3]


def retrieval_row(row, candidates, expected, latency):
    return {'id': row['id'], 'negative': row['negative'], 'expectedTargetIds': sorted(expected),
            'candidateTargetIds': candidates[:3], 'accepted': bool(candidates),
            'top1Hit': bool(candidates and candidates[0] in expected),
            'top3Hit': bool(set(candidates[:3]) & expected), 'latencyMs': latency}


def retrieval_summary(rows):
    positive = [r for r in rows if not r['negative']]
    negative = [r for r in rows if r['negative']]
    return {'positiveImages': len(positive), 'oodImages': len(negative),
            'top1TargetHitRate': sum(r['top1Hit'] for r in positive) / max(1, len(positive)),
            'top3TargetHitRate': sum(r['top3Hit'] for r in positive) / max(1, len(positive)),
            'oodFalseAcceptanceRate': sum(r['accepted'] for r in negative) / max(1, len(negative)),
            'meanWallLatencyMs': sum(r['latencyMs'] for r in rows) / max(1, len(rows))}
