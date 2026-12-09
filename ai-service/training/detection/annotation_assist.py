"""Bounded offline proposals from a local pretrained detector; never accepted as labels."""
import json
import time
from pathlib import Path
from PIL import Image, ImageDraw
from .records import digest

ROOT = Path('.detector-data/v2-recovery-20261206')
EV = Path('docs/ai-object-detection-implementation/recovery/codex-evidence')


def eligible(row, protected_shas, reserved_groups):
    return (not row['protectedV3Overlap'] and row['sha256'] not in protected_shas
            and row['leakageGroup'] not in reserved_groups
            and row['intendedUse'] == 'V2_REVIEW_CANDIDATE'
            and row.get('split', 'train') == 'train')


def main():
    import torch
    from ultralytics import YOLO
    torch.set_num_threads(4)
    preview = json.loads((ROOT / 'v2-research-review-preview.json').read_text())
    protected = json.loads(Path('.detector-data/fresh-independent-v3-locked.json').read_text())['records']
    shas = {r['sha256'] for r in protected}
    reserved = {r['leakageGroup'] for r in preview['records'] if r['intendedUse'].startswith('V4')}
    rows = [r for r in preview['records'] if r['knownAnnotationIssueUnresolved'] and eligible(r, shas, reserved)][:8]
    weights = Path('.detector-data/pretrained/yolov8n-official-v8.3.0.pt')
    model = YOLO(str(weights))
    names = {'sink', 'microwave', 'refrigerator', 'toilet'}
    output = ROOT / 'annotation-assist-pilot'
    output.mkdir(exist_ok=True)
    results = []
    for row in rows:
        assert digest(row['path']) == row['sha256']
        start = time.perf_counter()
        result = model.predict(row['path'], device='cpu', imgsz=640, conf=.25, verbose=False)[0]
        latency = (time.perf_counter() - start) * 1000
        image = Image.open(row['path']).convert('RGB')
        draw, proposals = ImageDraw.Draw(image), []
        for box, cls, conf in zip(result.boxes.xyxy.tolist(), result.boxes.cls.tolist(), result.boxes.conf.tolist()):
            name = result.names[int(cls)]
            if name not in names:
                continue
            proposals.append({'className': name, 'xyxyPixels': box, 'confidence': conf})
            draw.rectangle(box, outline='red', width=2)
            draw.text((box[0], box[1]), name, fill='red')
        path = output / (row['id'] + '.jpg')
        image.save(path)
        results.append({'id': row['id'], 'sha256': row['sha256'], 'proposals': proposals,
                        'latencyMs': latency, 'overlay': str(path), 'decision': 'HUMAN_REVIEW_REQUIRED'})
    report = {'inputReviewVersion': preview['version'], 'modelPath': str(weights), 'modelSha256': digest(weights),
              'license': 'AGPL-3.0; existing Ultralytics offline research tool only', 'device': 'cpu',
              'coveredTargetClasses': sorted(names), 'uncoveredClassesRequireManualReview': True,
              'automaticApprovals': 0, 'holdoutInferencePerformed': False, 'records': results}
    (EV / 'v2-annotation-assist-pilot.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps({'images': len(results), 'proposals': sum(len(r['proposals']) for r in results)}))


if __name__ == '__main__':
    main()
