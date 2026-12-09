"""Keep detector confidence separate from CLIP cosine and business service choice."""
from recommendation.schemas import DiagnosisV2Response


def detection_response(runtime, image, catalog):
    if runtime is None:
        return None
    result = runtime.predict(image)
    if result['status'] != 'READY' or not result['detections']:
        return None  # CLIP/manual fallback; no unsupported COCO result manufactured.
    by_id = {v.get('id'): v for v in catalog['targets'].values() if v.get('id')}
    detections, candidates = [], []
    for detection in result['detections']:
        targets = []
        for target_id in detection['targetIds']:
            meta = by_id.get(target_id)
            if not meta:
                continue
            target = {'targetId': target_id, 'targetName': meta['name'], 'targetCategory': meta['category'],
                      'detectionConfidence': detection['detectionConfidence'], 'similarity': None,
                      'rankingScore': detection['detectionConfidence'], 'provenance': 'yolo_detection',
                      'detectionId': detection['id']}
            targets.append(target)
            candidates.append(target)
        if targets:
            detections.append({**detection, 'targets': targets})
    if not detections:
        return None
    single = len(detections) == 1 and len(detections[0]['targets']) == 1
    best = candidates[0] if single else None
    experimental = (getattr(runtime, 'manifest', None) or {}).get('releaseStatus') == 'EXPERIMENTAL'
    return DiagnosisV2Response(
        recognitionStatus='RECOGNIZED' if single else 'AMBIGUOUS',
        suggestedTargetId=best['targetId'] if best else None, suggestedTargetName=best['targetName'] if best else None,
        suggestedCategoryId=best['targetCategory'] if best else None, targetCandidates=candidates[:40],
        detections=detections, similarity=None, confidence=None, engine='model',
        decision_source='yolo_detection', recognitionSource='yolo_detection',
        modelInfo={'objectRecognition': 'YOLO object detection', 'categoryClassification': None,
                   'modelsLoaded': {'objectDetector': True}, 'experimentalPreview': experimental},
        model_version=result['modelVersion'],
        detectorSupportStatus='EXPERIMENTAL_PREVIEW' if experimental else 'READY',
        notes='Thử nghiệm nội bộ (RESEARCH_ONLY, 10 thiết bị): xác nhận đúng đối tượng hoặc chọn thủ công.' if experimental
        else 'Chọn đối tượng trong ảnh rồi xác nhận để xem dịch vụ.')
