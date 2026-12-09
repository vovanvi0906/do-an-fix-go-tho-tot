"""Measure false positives on explicitly reviewed locked-test negatives."""
import time


def evaluate_negatives(model, manifest, threshold, image_size):
    negatives = [r for r in manifest['records'] if r['negative'] and r['split'] in ['test', 'ood']]
    if not negatives:
        return {'status': 'NOT_EVALUATED', 'images': 0, 'falsePositiveImageRate': None}
    false_positive_images = 0
    latencies = []
    for row in negatives:
        start = time.monotonic()
        predictions = model.predict(row['path'], conf=threshold, iou=.6, imgsz=image_size, device='cpu', verbose=False)
        latencies.append((time.monotonic()-start)*1000)
        false_positive_images += any(p.boxes is not None and len(p.boxes) for p in predictions)
    return {'status': 'MEASURED', 'images': len(negatives),
            'falsePositiveImageRate': false_positive_images/len(negatives),
            'unknownRejectionRate': 1-false_positive_images/len(negatives),
            'meanLatencyMs': sum(latencies)/len(latencies)}
