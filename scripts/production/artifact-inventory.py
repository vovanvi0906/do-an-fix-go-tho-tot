#!/usr/bin/env python3
"""Inventory only known model locations, never image datasets or face records."""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
HOME = Path.home()
WEIGHTS = ROOT / 'ai-service/weights'
CLIP = HOME / '.cache/huggingface/hub/models--openai--clip-vit-base-patch32'
PAD = HOME / '.cache/fixgo-pad-mn3'


def digest(path):
    value = hashlib.sha256()
    with path.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b''):
            value.update(chunk)
    return value.hexdigest()


def inventory():
    rows = []
    for path in sorted(WEIGHTS.rglob('*')):
        if not path.is_file():
            continue
        rel = path.relative_to(WEIGHTS)
        required = (len(rel.parts) == 1 and path.name in
                    ('yolov8n-cls-fixgo.pt', 'face_detection_yunet_2023mar.onnx', 'face_recognition_sface_2021dec.onnx')) or rel.parts[0] == 'multiservice-observer-v2-gated'
        rows.append(dict(path='weights/' + str(rel), source=str(path.relative_to(ROOT)),
                         bytes=path.stat().st_size, sha256=digest(path), required=required))
    for name in ['anti-spoof-mn3.onnx', 'mn3-bgr-fp32.xml', 'mn3-bgr-fp32.bin', 'mn3-fp32.xml', 'mn3-fp32.bin',
                 'manifest.json', 'descriptor-license.txt', 'upstream-MIT.txt']:
        path = PAD / name
        if path.is_file():
            rows.append(dict(path='cache/pad/' + name, source='~/.cache/fixgo-pad-mn3/' + name,
                             bytes=path.stat().st_size, sha256=digest(path), required=name == 'anti-spoof-mn3.onnx'))
    if (CLIP / 'refs/main').is_file():
        revision = (CLIP / 'refs/main').read_text().strip()
        paths = [CLIP / 'refs/main'] + sorted((CLIP / 'snapshots' / revision).glob('*'))
        for path in paths:
            if path.is_file():
                rel = str(path.relative_to(CLIP))
                rows.append(dict(path='cache/huggingface/hub/' + CLIP.name + '/' + rel,
                                 source='~/.cache/huggingface/hub/' + CLIP.name + '/' + rel,
                                 bytes=path.stat().st_size, sha256=digest(path), required=True))
    return rows


if __name__ == '__main__':
    print(json.dumps({'schema': 'fixgo.production-artifacts.v1', 'artifacts': inventory()}, indent=2))
