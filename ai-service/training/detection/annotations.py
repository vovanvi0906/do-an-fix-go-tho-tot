"""Normalize YOLO boxes; missing labels never silently become negatives."""
import math
from PIL import Image, ImageOps
from .records import digest


def boxes(label, source_names, mapping):
    if not label.is_file():
        raise ValueError('MISSING_LABEL')
    result = []
    for line in label.read_text().splitlines():
        if not line.strip():
            continue
        fields = line.split()
        if len(fields) != 5:
            raise ValueError('INVALID_YOLO_BOX')
        index = int(fields[0])
        coords = list(map(float, fields[1:]))
        x, y, w, h = coords
        if (str(index) != fields[0] or index < 0 or index >= len(source_names)
                or not all(math.isfinite(v) for v in coords) or min(w, h) <= 0
                or x-w/2 < -1e-6 or y-h/2 < -1e-6 or x+w/2 > 1+1e-6 or y+h/2 > 1+1e-6):
            raise ValueError('INVALID_YOLO_BOX')
        original = source_names[index]
        if original not in mapping:
            raise ValueError('UNMAPPED_SOURCE_CLASS_REQUIRES_REVIEW')
        result.append({'className': mapping[original], 'xywh': coords})
    return result


def image_record(image, label, source, source_names):
    with Image.open(image) as raw:
        if raw.width * raw.height > 16_000_000 or min(raw.size) < 32 or raw.getexif().get(274, 1) != 1:
            raise ValueError('IMAGE_DIMENSIONS_OR_ORIENTATION_REQUIRES_REVIEW')
        rgb = raw.convert('RGB')
        rgb.load()
        import hashlib
        pixel = hashlib.sha256(f'{rgb.size}:'.encode() + rgb.tobytes()).hexdigest()
        gray = list(rgb.resize((9, 8)).convert('L').getdata())
        dhash = sum((gray[y*9+x] > gray[y*9+x+1]) << (y*8+x) for y in range(8) for x in range(8))
    labels = boxes(label, source_names, source['classMapping'])
    if not source.get('annotationCompletenessReviewed'):
        raise ValueError('ANNOTATION_COMPLETENESS_REQUIRES_REVIEW')
    if not labels and not source.get('negativesReviewed'):
        raise ValueError('NEGATIVE_COMPLETENESS_REQUIRES_REVIEW')
    return {'path': str(image.resolve()), 'labelPath': str(label.resolve()), 'sha256': digest(image),
            'pixelSha256': pixel, 'dhash': dhash, 'boxes': labels, 'sourceId': source['id'],
            'lineage': source.get('imageLineage', {}).get(image.name) or (source['id']+':'+image.name.split('.rf.')[0] if '.rf.' in image.name else None),
            'negative': not labels, 'hardNegative': bool(not labels and source.get('hardNegative'))}
