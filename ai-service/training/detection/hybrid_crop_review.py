"""Experimental crop verification preserves detector labels and uses existing CLIP gates."""
from .recovery_baseline import score_image


def verify_crops(result, image, model_names, target_mapping, clip, targets, embeddings, negatives):
    scores = {}
    boxes = list(zip(result.boxes.xyxy.tolist(), result.boxes.cls.tolist(), result.boxes.conf.tolist()))
    for bounds, cid, confidence in sorted(boxes, key=lambda b: -b[2])[:10]:
        expected = target_mapping[model_names[int(cid)]]
        left, top, right, bottom = bounds
        crop = image.crop((max(0, int(left)), max(0, int(top)),
                           min(image.width, int(right + 1)), min(image.height, int(bottom + 1))))
        if min(crop.size) < 8:
            continue
        score = score_image(clip, targets, embeddings, negatives, crop, expected)
        ranked = score['top3Targets']
        if score['recognized'] and ranked and ranked[0] in expected:
            scores[ranked[0]] = max(confidence, scores.get(ranked[0], 0))
    return sorted(scores, key=lambda t: (-scores[t], t))[:3]
