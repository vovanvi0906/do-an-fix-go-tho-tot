"""Audit-only synthetic inference. No data collection, service activation or DB access."""
from pathlib import Path
import hashlib
import json
import sys

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / 'ai-service'))


def main():
    import cv2
    import numpy as np
    import openvino
    from face_models import load_face_models, ARTIFACTS
    from face_pad import EvaluatedMn3Pad
    from pad_mn3 import ExperimentalMn3Pad, SHA256
    from pad_policy import APPROVED_EVALUATIONS

    out = {'input': 'synthetic only; no people, DB, proof or experimental decision provider',
           'identity_artifacts': {}}
    weights = ROOT / 'ai-service/weights'
    for name, expected in ARTIFACTS.items():
        p = weights / name
        actual = hashlib.sha256(p.read_bytes()).hexdigest()
        assert actual == expected
        out['identity_artifacts'][name] = dict(sha256=actual, matches_pin=True, bytes=p.stat().st_size)
    models = load_face_models(weights)
    assert models.error_code is None
    out['identity_load_error'] = models.error_code
    models.detector.setInputSize((320, 320))
    _, faces = models.detector.detect(np.zeros((320, 320, 3), np.uint8))
    out['blank_face_count'] = 0 if faces is None else len(faces)
    assert out['blank_face_count'] == 0
    feature = models.recognizer.feature(np.random.default_rng(42).integers(0, 255, (112, 112, 3), dtype=np.uint8))
    out['synthetic_sface_output'] = dict(shape=list(feature.shape), finite=bool(np.isfinite(feature).all()))
    assert feature.shape == (1, 128) and np.isfinite(feature).all()
    path = Path('/home/vanvi/.cache/fixgo-pad-mn3/anti-spoof-mn3.onnx')
    actual = hashlib.sha256(path.read_bytes()).hexdigest()
    assert actual == SHA256
    model = ExperimentalMn3Pad(path)
    assert model.error is None, model.error
    out['pad_artifact'] = dict(sha256=actual, matches_pin=True, load_error=model.error)
    measured = model.measure(np.zeros((128, 128, 3), np.uint8))
    out['pad_measurement'] = dict(finite=bool(np.isfinite([measured.real_score, measured.spoof_score]).all()),
                                  probability_sum_valid=abs(measured.real_score + measured.spoof_score - 1) < 1e-4,
                                  evaluated=measured.evaluated)
    assert out['pad_measurement']['finite'] and out['pad_measurement']['probability_sum_valid']
    out['evaluated_provider_capabilities'] = EvaluatedMn3Pad(path, model=model).capabilities()
    out['approved_evaluation_count'] = len(APPROVED_EVALUATIONS)
    assert not out['evaluated_provider_capabilities']['padEvaluated']
    out['blazeface_artifacts'] = {}
    for name in ['ai-service/weights/blaze_face_short_range.tflite', 'worker-app/public/faceid/blaze_face_short_range.tflite', 'client/public/test-face-assets/blaze_face_short_range.tflite']:
        p = ROOT / name
        out['blazeface_artifacts'][name] = dict(exists=p.is_file())
        if p.is_file():
            out['blazeface_artifacts'][name].update(bytes=p.stat().st_size, sha256=hashlib.sha256(p.read_bytes()).hexdigest())
    out['versions'] = dict(opencv=cv2.__version__, numpy=np.__version__, openvino=openvino.__version__, python=sys.version.split()[0])
    (Path(__file__).parent / 'real-model-smoke.json').write_text(json.dumps(out, indent=2) + '\n')
    print('PASS: real YuNet/SFace/MN3 synthetic smoke; evaluated PAD remains blocked; no biometric data emitted')


if __name__ == '__main__':
    main()
