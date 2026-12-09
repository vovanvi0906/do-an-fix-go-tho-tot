"""One load per lifespan, bounded one-worker inference, no request backlog."""
import os
import math
import threading
from concurrent.futures import ThreadPoolExecutor, TimeoutError
from .manifest import validate_manifest


class DetectorRuntime:
    def __init__(self, model, manifest, timeout=4):
        self.model, self.manifest, self.timeout = model, manifest, timeout
        self.pool = ThreadPoolExecutor(max_workers=1, thread_name_prefix='object-detector')
        self.lock = threading.Lock()
        self.future = None

    def predict(self, image):
        with self.lock:
            if self.future is not None and not self.future.done():
                return {'status': 'BUSY', 'detections': []}
            self.future = self.pool.submit(self._predict, image)
            future = self.future
        try:
            return {'status': 'READY', 'modelVersion': self.manifest['modelVersion'],
                    'detections': future.result(timeout=self.timeout)}
        except TimeoutError:
            return {'status': 'TIMEOUT', 'detections': []}
        except Exception:
            return {'status': 'UNAVAILABLE', 'detections': []}

    def _predict(self, image):
        classes = self.manifest['classes']
        results = self.model.predict(source=image, device='cpu', verbose=False,
                                     imgsz=self.manifest['imageSize'], max_det=20,
                                     conf=min(c['threshold'] for c in classes), iou=.5)
        detections = []
        for prediction in results[:1]:
            if prediction.boxes is None:
                continue
            triples = zip(prediction.boxes.cls.tolist(), prediction.boxes.conf.tolist(), prediction.boxes.xyxyn.tolist())
            for class_id, confidence, coords in triples:
                if not math.isfinite(class_id) or int(class_id) != class_id or not 0 <= class_id < len(classes):
                    continue
                meta = classes[int(class_id)]
                if not valid_output(coords, confidence, meta['threshold']):
                    continue
                detections.append({'id': f'object-{len(detections)}', 'className': meta['name'],
                                   'detectionConfidence': confidence, 'xyxy': coords,
                                   'targetIds': [t['id'] for t in meta['targets']]})
        return detections

    def close(self):
        self.pool.shutdown(wait=False, cancel_futures=True)


def valid_output(box, confidence, threshold):
    return (len(box) == 4 and all(math.isfinite(v) and 0 <= v <= 1 for v in box)
            and box[0] < box[2] and box[1] < box[3]
            and math.isfinite(confidence) and threshold <= confidence <= 1)


def load_runtime(factory=None):
    if os.environ.get('OBJECT_DETECTOR_ENABLED') != 'true':
        return None, 'DISABLED'
    try:
        preview = os.environ.get('OBJECT_DETECTOR_EXPERIMENTAL_PREVIEW') == 'true'
        manifest, weights = validate_manifest(
            os.environ['OBJECT_DETECTOR_MANIFEST'], os.environ.get('NODE_ENV', 'production'), preview=preview)
        if factory is None:
            from ultralytics import YOLO
            factory = YOLO
        model = factory(str(weights))
        if model.task != 'detect' or model.names != {i: c['name'] for i, c in enumerate(manifest['classes'])}:
            raise ValueError('DETECTOR_MODEL_CLASS_MISMATCH')
        timeout = float(os.environ.get('OBJECT_DETECTOR_TIMEOUT_SECONDS', '4'))
        if not 0.1 <= timeout <= 10 or not 128 <= manifest['imageSize'] <= 640:
            raise ValueError('DETECTOR_RESOURCE_CONFIG')
        status = 'EXPERIMENTAL_PREVIEW' if manifest.get('releaseStatus') == 'EXPERIMENTAL' else 'READY'
        return DetectorRuntime(model, manifest, timeout), status
    except Exception:
        return None, 'UNAVAILABLE'
