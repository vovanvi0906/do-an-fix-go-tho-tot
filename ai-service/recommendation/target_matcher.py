"""Object-first cosine ranking. Category is supporting telemetry, never a hard filter."""
from typing import Any, Dict, List, Optional
import math
import torch
from recommendation.object_prompts import NON_VISUAL

TARGET_MIN_SIMILARITY = .20
TARGET_MIN_MARGIN = .01
NON_VISUAL_TARGET_SLUGS = NON_VISUAL

def is_visual_target(key, meta):
    return meta.get('visual', True) is not False and key not in NON_VISUAL and meta.get('slug') not in NON_VISUAL

def select_target(candidates, min_margin=TARGET_MIN_MARGIN):
    if not candidates: return None
    first = candidates[0]
    # A single catalog entry or a truncated list is not independent evidence.
    margin = first.get('margin')
    if first.get('comparisons', 0) < 2 or margin is None or not math.isfinite(margin): return None
    return first if first['similarity'] >= TARGET_MIN_SIMILARITY and margin >= min_margin else None

def match_targets(img_feat, category_slug, targets_dict, target_embeddings, top_k=3,
                  min_similarity=TARGET_MIN_SIMILARITY, category_scores=None, prior_weight=0.0, negative_similarity=None):
    if img_feat is None or not isinstance(target_embeddings, tuple): return []
    keys, features = target_embeddings
    indices = [i for i,k in enumerate(keys) if k in targets_dict and is_visual_target(k, targets_dict[k])]
    if not indices: return []
    with torch.no_grad(): sims = (img_feat @ features[indices].T).squeeze(0).tolist()
    ranked = []
    for idx, sim in zip(indices, sims):
        if not math.isfinite(sim): continue
        meta = targets_dict[keys[idx]]
        support = (category_scores or {}).get(meta.get('category','').replace('-','_'),0.0)
        ranked.append((float(sim) + prior_weight * support, float(sim), idx))
    ranked.sort(reverse=True, key=lambda x:x[0])
    if not ranked: return []
    if negative_similarity is not None and math.isfinite(negative_similarity) and negative_similarity >= max(v[1] for v in ranked):
        return []
    # Margin compares the untruncated pool, even when runner-up is below output gate.
    margin = ranked[0][0]-ranked[1][0] if len(ranked)>1 else None
    candidates=[]
    for score,sim,idx in ranked:
        if sim < min_similarity: continue
        meta=targets_dict[keys[idx]]
        candidates.append({'targetId':meta.get('id') or keys[idx], 'targetName':meta.get('name',keys[idx]),
                           'targetCategory':meta.get('category') or '', 'similarity':round(sim,6),
                           'rankingScore':round(score,6), 'margin':margin if not candidates else None,
                           'comparisons':len(ranked), 'provenance':'clip_global_cosine' if prior_weight==0 else 'clip_soft_category'})
        if len(candidates)>=top_k: break
    return candidates
