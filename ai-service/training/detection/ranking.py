"""Rank verified metadata without granting training or source approval."""

def rank_candidates(classes, sources, target_source_links):
    result = []
    for concept in classes:
        target_ids = {t['id'] for t in concept['relatedTargets']}
        eligible_keys = {key for target in target_ids for key in target_source_links.get(target, [])}
        candidates = []
        for source in sources:
            if source['key'] not in eligible_keys:
                continue
            score = (3 if source.get('annotationType') == 'Object Detection' else 0)
            score += 1 if source.get('license') else 0
            score += 1 if '/dataset/' in source.get('url', '') else 0
            candidates.append({'sourceKey': source['key'], 'url': source['url'], 'metadataRank': score,
                               'relevance': 'PARTIAL_REQUIRES_CLASS_REVIEW', 'approvedForTraining': False,
                               'reportedProjectImages': source.get('imageCount'), 'validClassImageCount': None})
        result.append({'className': concept['name'], 'candidates': sorted(candidates, key=lambda c: -c['metadataRank']),
                       'status': 'CANDIDATES_NEED_REVIEW' if candidates else 'NO_VERIFIED_CANDIDATE'})
    return result
