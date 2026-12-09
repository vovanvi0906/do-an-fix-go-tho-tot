"""Offline MN3 evaluation for authorized local presentations. Never emits proof/PASS.

No downloader, production router, DB or registry mutation. An empty unauthorized
template is intentionally not a dataset and cannot produce biometric metrics.
"""
import argparse
from collections import Counter
import hashlib
import json
import math
from pathlib import Path
import sys
import time

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from face_core import FacePolicy, decode_capture, extract_embedding
from face_models import load_face_models
from face_pad import EvaluatedMn3Pad, ThresholdMn3Pad, CROP_VERSION
from pad_mn3 import ExperimentalMn3Pad, VERSION, PROFILE
from face_reliability import write_json, duplicate_pairs, summary_latency, SEED
from face_evaluation import rate

ATTACKS = ('print', 'screen', 'video_replay')
LABELS = ('bona_fide',) + ATTACKS


def validate_manifest(manifest):
    if manifest.get('authorized_for_offline_research') is not True or not manifest.get('rights_reference') or not manifest.get('source_url'):
        raise ValueError('DATA_USE_AUTHORIZATION_REFERENCE_REQUIRED')
    if manifest.get('synthetic') is not False:
        raise ValueError('REAL_PRESENTATION_DATA_REQUIRED')
    samples = manifest.get('samples')
    if not isinstance(samples, list) or not samples:
        raise ValueError('PRESENTATION_SAMPLES_REQUIRED')
    ids, subjects, groups = set(), {}, {}
    for s in samples:
        if not isinstance(s, dict) or not all(s.get(k) for k in ['sample_id', 'subject_id', 'group_id', 'path', 'attack_type', 'split', 'consent_or_dataset_rights_reference', 'media_sha256']):
            raise ValueError('PAD_SAMPLE_FIELDS_REQUIRED')
        if s['sample_id'] in ids or s['attack_type'] not in LABELS or s['split'] not in ('calibration', 'test'):
            raise ValueError('PAD_SAMPLE_LABEL_OR_ID_INVALID')
        if len(s['media_sha256']) != 64 or any(c not in '0123456789abcdef' for c in s['media_sha256']):
            raise ValueError('MEDIA_SHA256_REQUIRED')
        if Path(s['path']).is_absolute() or '..' in Path(s['path']).parts or '://' in s['path']:
            raise ValueError('RELATIVE_LOCAL_MEDIA_ONLY')
        if 'frame_index' in s and (type(s['frame_index']) is not int or s['frame_index'] < 0):
            raise ValueError('FIXED_NONNEGATIVE_FRAME_INDEX_REQUIRED')
        ids.add(s['sample_id'])
        for mapping, key in [(subjects, s['subject_id']), (groups, s['group_id']), (groups, 'media:' + s['media_sha256'])]:
            if key in mapping and mapping[key] != s['split']:
                raise ValueError('SUBJECT_CLIP_OR_MEDIA_LEAKAGE')
            mapping[key] = s['split']
    return samples


def select_pad_threshold(rows, target=.05):
    negatives = {a: [r['score'] for r in rows if r['attack_type'] == a and r['score'] is not None] for a in ATTACKS}
    if any(len(v) < 100 for v in negatives.values()):
        return None
    candidates = sorted({0.} | {math.nextafter(s, math.inf) for values in negatives.values() for s in values if s < 1})
    return next((t for t in candidates if all(sum(s >= t for s in v) / len(v) <= target for v in negatives.values())), None)


def summarize(rows, threshold):
    out = {'threshold': threshold, 'by_label': {}}
    for label in LABELS:
        group = [r for r in rows if r['attack_type'] == label]
        scored = [r for r in group if r['score'] is not None]
        errors = sum((r['score'] < threshold if label == 'bona_fide' else r['score'] >= threshold) for r in scored)
        out['by_label'][label] = dict(attempts=len(group), scored=len(scored), error=rate(errors, len(scored)),
            acquisition_failure=rate(len(group)-len(scored), len(group)),
            reasons=dict(Counter(r['reason'] or 'SCORED' for r in group)))
    out['bpcer'] = out['by_label']['bona_fide']['error']
    out['apcer_by_attack'] = {a: out['by_label'][a]['error'] for a in ATTACKS}
    rates = [v['rate'] for v in out['apcer_by_attack'].values()]
    out['acer'] = (max(rates) + out['bpcer']['rate']) / 2 if all(v is not None for v in rates) and out['bpcer']['rate'] is not None else None
    out['acer_definition'] = '(worst instrument APCER + BPCER)/2; null if any instrument missing'
    return out


def read_capture(root, sample):
    path = (root / sample['path']).resolve()
    if not path.is_relative_to(root):
        raise ValueError('MEDIA_OUTSIDE_AUTHORIZED_ROOT')
    digest = hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b''):
            digest.update(chunk)
    if digest.hexdigest() != sample['media_sha256']:
        raise ValueError('MEDIA_HASH_MISMATCH')
    if 'frame_index' in sample:
        video = cv2.VideoCapture(str(path))
        try:
            video.set(cv2.CAP_PROP_POS_FRAMES, sample['frame_index'])
            ok, frame = video.read()
            if not ok:
                raise ValueError('VIDEO_FRAME_UNAVAILABLE')
            _, encoded = cv2.imencode('.png', frame)
            return decode_capture(encoded.tobytes())
        finally:
            video.release()
    return decode_capture(path.read_bytes())


def subject_ci(rows, threshold):
    out = {}
    rng = np.random.default_rng(SEED)
    for label in LABELS:
        group = [r for r in rows if r['attack_type'] == label and r['score'] is not None]
        subjects = sorted({r['subject_id'] for r in group})
        if len(subjects) < 2:
            out[label] = None
            continue
        counts = np.array([sum(r['subject_id'] == s for r in group) for s in subjects])
        errors = np.array([sum(r['subject_id'] == s and (r['score'] < threshold if label == 'bona_fide' else r['score'] >= threshold) for r in group) for s in subjects])
        rates = []
        for _ in range(1000):
            w = rng.multinomial(len(subjects), np.full(len(subjects), 1/len(subjects)))
            rates.append(float(w @ errors / (w @ counts)))
        out[label] = dict(ci95=np.quantile(rates, [.025, .975]).tolist(), subjects=len(subjects),
                          method='subject cluster bootstrap, all sampled clip/frame outcomes retained',
                          warning='Degenerate zero-error interval does not prove zero risk')
    return out


def run(manifest_path, media_root, model_dir, pad_path, output, crop_mode):
    manifest = json.loads(Path(manifest_path).read_text())
    samples = validate_manifest(manifest)
    root = Path(media_root).resolve()
    images = [read_capture(root, s) for s in samples]
    duplicate_samples = [dict(s, pixel_sha256=hashlib.sha256(im.tobytes()).hexdigest()) for s, im in zip(samples, images)]
    candidates = duplicate_pairs(duplicate_samples, images)
    by_id = {s['sample_id']: s for s in samples}
    if any(by_id[p['a']]['split'] != by_id[p['b']]['split'] for p in candidates):
        raise ValueError('CROSS_SPLIT_NEAR_DUPLICATE_REQUIRES_ADJUDICATION')
    output = Path(output)
    output.mkdir(parents=True, exist_ok=False)
    models = load_face_models(model_dir)
    if models.error_code:
        raise ValueError(models.error_code)
    pad = ExperimentalMn3Pad(pad_path)
    if pad.error:
        raise ValueError(pad.error)
    cropper = ThresholdMn3Pad(pad_path, .60, model=pad) if crop_mode == 'experimental' else EvaluatedMn3Pad(pad_path, model=pad)
    # Only shared crop implementation and measurement are used. No assess/decide/PASS.
    rows = []
    def measure_split(split):
        measured = []
        for s, image in zip(samples, images):
            if s['split'] != split:
                continue
            started = time.perf_counter()
            feature, reason = extract_embedding(image, models.detector, models.recognizer, FacePolicy())
            value, pad_ms = None, None
            if feature is not None:
                h, w = image.shape[:2]
                models.detector.setInputSize((w, h))
                _, faces = models.detector.detect(image)
                x, y, fw, fh = map(float, faces[0][:4])
                crop = cropper._crop_face(image, x, y, fw, fh)
                inference_start = time.perf_counter()
                try:
                    value = pad.measure(crop).real_score
                except Exception:
                    reason = 'PAD_MEASUREMENT_ERROR'
                pad_ms = (time.perf_counter()-inference_start)*1000
            measured.append(dict(sample_id=s['sample_id'], subject_id=s['subject_id'], group_id=s['group_id'],
                split=split, attack_type=s['attack_type'], score=value, reason=reason,
                pad_ms=pad_ms, total_ms=(time.perf_counter()-started)*1000))
        return measured
    cal = measure_split('calibration')
    selected = select_pad_threshold(cal)
    frozen = dict(identity_model=models.model_version, pad_model=VERSION, preprocessing=PROFILE,
        evaluator_sha256=hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
        crop='expanded-1.10x1.05-cubic-128' if crop_mode == 'experimental' else CROP_VERSION,
        baseline_threshold=.60, calibrated_threshold=selected, selected_on='calibration only',
        manifest_sha256=hashlib.sha256(Path(manifest_path).read_bytes()).hexdigest(),
        runtime_source_sha256={name:hashlib.sha256((Path(__file__).parents[1]/name).read_bytes()).hexdigest()
                              for name in ['face_core.py','face_pad.py','pad_mn3.py']})
    write_json(output/'frozen-policy.json', frozen)
    test = measure_split('test')
    rows = cal+test
    write_json(output/'measurements.json', rows)
    write_json(output/'duplicate-check.json', dict(candidates=candidates, cross_split=0))
    distributions = {}
    for label in LABELS:
        values = [r['score'] for r in test if r['attack_type'] == label and r['score'] is not None]
        hist, edges = np.histogram(values, bins=np.linspace(0,1,41))
        distributions[label] = dict(n=len(values), counts=hist.tolist(), edges=edges.tolist())
    report = dict(status='EVALUATED_NOT_APPROVED', pad_evaluated_approval=False, baseline_test=summarize(test,.60),
        calibrated_test=summarize(test,selected) if selected is not None else {'status':'INSUFFICIENT_CALIBRATION'},
        subject_bootstrap_baseline=subject_ci(test,.60), score_distributions=distributions,
        latency=dict(pad=summary_latency([r['pad_ms'] for r in rows if r['pad_ms'] is not None]),
                     total=summary_latency([r['total_ms'] for r in rows])),
        missing_test_instruments=[label for label in LABELS if not any(r['attack_type']==label for r in test)],
        registry_modified=False, proof_issued=False)
    if report['missing_test_instruments']:
        report['status']='BLOCKED_MISSING_ATTACK_COVERAGE'
    write_json(output/'report.json',report)
    print(json.dumps({'status':report['status'],'trials':len(rows),'pad_approved':False}))


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--manifest',required=True)
    parser.add_argument('--media-root',required=True)
    parser.add_argument('--model-dir',required=True)
    parser.add_argument('--pad-model',required=True)
    parser.add_argument('--out',required=True)
    parser.add_argument('--crop-mode',choices=['experimental','evaluated'],required=True)
    args=parser.parse_args()
    run(args.manifest,args.media_root,args.model_dir,args.pad_model,args.out,args.crop_mode)
