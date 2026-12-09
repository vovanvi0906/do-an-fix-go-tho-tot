"""Offline AT&T identity baseline: real pinned weights, RAM-only embeddings, no authority.

No downloader, production API, database or PAD decision. Original PGM is converted
losslessly to PNG in RAM before the runtime decoder/quality/embedding pipeline.
"""
import argparse
from collections import Counter
import hashlib
import itertools
import json
import math
from pathlib import Path
import re
import sys
import time
import zipfile

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from face_core import FacePolicy, decode_capture, extract_embedding
from face_models import load_face_models
from face_evaluation import rate, percentile

SEED = 20261206
ATT_SHA256 = '509d763bd2276aa054d260d7f1000e8be212738134f2f83d8ff13bc2adf1c8ec'
SOURCE = 'https://www.cl.cam.ac.uk/research/dtg/attarchive/facedatabase.html'


def write_json(path, value):
    Path(path).write_text(json.dumps(value, indent=2, allow_nan=False) + '\n')


def perceptual(image):
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    low = cv2.dct(cv2.resize(gray, (32, 32)).astype(np.float32))[:8, :8].flatten()
    ph = low > np.median(low[1:])
    small = cv2.resize(gray, (9, 8))
    dh = (small[:, 1:] > small[:, :-1]).flatten()
    return ph, dh


def duplicate_pairs(samples, images):
    """Return exact or conservative dual-hash near-duplicate candidates, never labels."""
    hashes = [perceptual(im) for im in images]
    candidates = []
    for i, j in itertools.combinations(range(len(samples)), 2):
        exact = samples[i]['pixel_sha256'] == samples[j]['pixel_sha256']
        pd = int(np.count_nonzero(hashes[i][0] != hashes[j][0]))
        dd = int(np.count_nonzero(hashes[i][1] != hashes[j][1]))
        if exact or (pd <= 4 and dd <= 4):
            candidates.append(dict(a=samples[i]['sample_id'], b=samples[j]['sample_id'],
                                   exact=exact, phash_distance=pd, dhash_distance=dd))
    return candidates


def split_subjects(samples, duplicates, seed=SEED):
    """Duplicate-connected identities stay together, including cross-identity candidates."""
    subjects = sorted({s['subject_id'] for s in samples})
    parent = {s: s for s in subjects}
    def find(s):
        while parent[s] != s:
            parent[s] = parent[parent[s]]
            s = parent[s]
        return s
    by_id = {s['sample_id']: s for s in samples}
    for pair in duplicates:
        a, b = (find(by_id[pair[k]]['subject_id']) for k in ('a', 'b'))
        parent[b] = a
    groups = {}
    for subject in subjects:
        groups.setdefault(find(subject), []).append(subject)
    values = sorted(groups.values())
    np.random.default_rng(seed).shuffle(values)
    result, counts = {}, [0, 0]
    for group in sorted(values, key=lambda g: -len(g)):
        split = 0 if counts[0] <= counts[1] else 1
        for subject in group:
            result[subject] = ('calibration', 'test')[split]
        counts[split] += len(group)
    if min(counts) < 2:
        raise ValueError('INSUFFICIENT_DISJOINT_IDENTITY_GROUPS')
    return result


def pairs_for(samples, excluded):
    for a, b in itertools.combinations(samples, 2):
        if tuple(sorted((a['sample_id'], b['sample_id']))) in excluded:
            continue
        if a['split'] != b['split']:
            continue
        yield dict(pair_id=a['sample_id'] + ':' + b['sample_id'],
                   a=a['sample_id'], b=b['sample_id'], subject_a=a['subject_id'],
                   subject_b=b['subject_id'], split=a['split'],
                   label='genuine' if a['subject_id'] == b['subject_id'] else 'impostor')


def select_threshold(rows, target):
    scores = [r['score'] for r in rows if r['label'] == 'impostor' and r['score'] is not None]
    if len(scores) < math.ceil(1 / target):
        return None
    values = np.sort(scores)
    # Accept iff >= threshold. Candidate strictly above a negative avoids ties.
    for threshold in [-1.] + sorted({math.nextafter(float(s), math.inf) for s in values if s < 1}):
        error = (len(values) - int(np.searchsorted(values, threshold, side='left'))) / len(values)
        if error <= target:
            return threshold
    return None


def metrics(rows, threshold):
    g = [r for r in rows if r['label'] == 'genuine']
    i = [r for r in rows if r['label'] == 'impostor']
    gs, im = [r for r in g if r['score'] is not None], [r for r in i if r['score'] is not None]
    fn = sum(r['score'] < threshold for r in gs)
    fm = sum(r['score'] >= threshold for r in im)
    return dict(threshold=threshold, genuine_attempts=len(g), impostor_attempts=len(i),
                genuine_scored=len(gs), impostor_scored=len(im),
                fmr=rate(fm, len(im)), fnmr=rate(fn, len(gs)),
                tar=rate(len(gs) - fn, len(gs)),
                acquisition_failure=rate(len(rows) - len(gs) - len(im), len(rows)),
                operational_genuine_rejection=rate(fn + len(g) - len(gs), len(g)),
                operational_impostor_acceptance=rate(fm, len(i)))


def cluster_ci(rows, threshold, label, seed=SEED, repetitions=1000):
    """Identity-weighted bootstrap; impostor comparison weights use both endpoints.

    Not a certificate of rare-event performance. Errors with no observed events
    can yield a degenerate bootstrap interval; Wilson is reported separately.
    """
    rows = [r for r in rows if r['label'] == label and r['score'] is not None]
    subjects = sorted({r[k] for r in rows for k in ('subject_a', 'subject_b')})
    if len(subjects) < 2 or not rows:
        return None
    index = {s: i for i, s in enumerate(subjects)}
    n = len(subjects)
    counts, errors = np.zeros((n, n)), np.zeros((n, n))
    for r in rows:
        a, b = index[r['subject_a']], index[r['subject_b']]
        counts[a, b] += 1
        errors[a, b] += r['score'] < threshold if label == 'genuine' else r['score'] >= threshold
    rng, rates = np.random.default_rng(seed), []
    for _ in range(repetitions):
        w = rng.multinomial(n, np.full(n, 1 / n))
        weights = np.diag(w) if label == 'genuine' else np.outer(w, w)
        denominator = float((counts * weights).sum())
        if denominator:
            rates.append(float((errors * weights).sum()) / denominator)
    if not rates:
        return None
    return dict(ci95=np.quantile(rates, [.025, .975]).tolist(), repetitions=len(rates),
                method='identity bootstrap; two endpoint product weights for impostor',
                subjects=n, warning='Degenerate zero-error CI is not evidence of zero population risk')


def roc(rows):
    gs = np.sort([r['score'] for r in rows if r['label'] == 'genuine' and r['score'] is not None])
    im = np.sort([r['score'] for r in rows if r['label'] == 'impostor' and r['score'] is not None])
    if not len(gs) or not len(im):
        return dict(status='INSUFFICIENT_SCORED_PAIRS', curve=[], eer=None, tar_at_fmr={})
    thresholds = sorted({-1., math.nextafter(1., math.inf)} | {float(x) for x in np.concatenate([gs, im])})
    curve = [dict(threshold=t, fmr=float((len(im) - np.searchsorted(im, t, side='left')) / len(im)),
                  fnmr=float(np.searchsorted(gs, t, side='left') / len(gs))) for t in thresholds]
    best = min(curve, key=lambda r: abs(r['fmr'] - r['fnmr']))
    tar = {str(target): max((1 - p['fnmr'] for p in curve if p['fmr'] <= target), default=None)
           for target in [.1, .01, .001]}
    return dict(status='DESCRIPTIVE_TEST_CURVE_NOT_THRESHOLD_SELECTION', curve=curve,
                eer=dict(rate=(best['fmr'] + best['fnmr']) / 2,
                         definition='nearest empirical ROC operating point average; no interpolation',
                         fmr=best['fmr'], fnmr=best['fnmr']), tar_at_fmr=tar)


def summary_latency(values):
    return dict(n=len(values), p50_ms=percentile(values, .5), p95_ms=percentile(values, .95))


def run_att(archive, model_dir, output, fei_provenance=None):
    output = Path(output)
    output.mkdir(parents=True, exist_ok=False)
    raw = Path(archive).read_bytes()
    archive_hash = hashlib.sha256(raw).hexdigest()
    provenance = json.loads(Path(fei_provenance).read_text()) if fei_provenance else None
    if provenance:
        if provenance.get('research_use_permitted') is not True or provenance.get('redistribution_permitted') is not False or provenance.get('rights_source_url') != 'https://fei.edu.br/~cet/facedatabase.html':
            raise ValueError('FEI_RESEARCH_RIGHTS_PROVENANCE_REQUIRED')
        if archive_hash != provenance.get('archive_sha256'):
            raise ValueError('FEI_ARCHIVE_HASH_MISMATCH')
    elif archive_hash != ATT_SHA256:
        raise ValueError('ATT_ARCHIVE_HASH_MISMATCH')
    samples, images = [], []
    with zipfile.ZipFile(archive) as z:
        pattern = r'(?:.*/)?(\d+)-(\d+)\.jpg' if provenance else r's(\d+)/(\d+)\.pgm'
        names = sorted(n for n in z.namelist() if re.fullmatch(pattern, n, re.IGNORECASE))
        expected = 700 if provenance else 400
        if len(names) != expected:
            raise ValueError(f'BENCHMARK_IMAGE_COUNT_EXPECTED_{expected}_GOT_{len(names)}')
        for name in names:
            content = z.read(name)
            image = cv2.imdecode(np.frombuffer(content, np.uint8), cv2.IMREAD_COLOR)
            expected_shape = (480, 640, 3) if provenance else (112, 92, 3)
            if image is None or image.shape != expected_shape:
                raise ValueError('BENCHMARK_IMAGE_CONTRACT_INVALID')
            subject, number = map(int, re.fullmatch(pattern, name, re.IGNORECASE).groups())
            sample_id = f'S{subject:03d}-I{number:02d}'
            samples.append(dict(sample_id=sample_id, subject_id=f'S{subject:03d}', source_path=name,
                                media_sha256=hashlib.sha256(content).hexdigest(),
                                pixel_sha256=hashlib.sha256(image.tobytes()).hexdigest()))
            images.append(image)
    duplicate = duplicate_pairs(samples, images)
    split = split_subjects(samples, duplicate)
    for s in samples:
        s['split'] = split[s['subject_id']]
    excluded = {tuple(sorted((p['a'], p['b']))) for p in duplicate}
    manifest = dict(dataset='FEI original part1, public laboratory benchmark, not FixGo' if provenance else 'AT&T/ORL original, public laboratory benchmark, not FixGo',
                    source=provenance['rights_source_url'] if provenance else SOURCE,
                    usage='offline academic research only; no media redistribution' if provenance else 'offline academic research; credit AT&T Laboratories Cambridge',
                    rights_basis='FEI publisher explicitly permits research use and forbids distribution/reproduction' if provenance else 'publisher provides download and states attribution when using; no commercial/deployment clearance inferred',
                    archive_sha256=archive_hash, seed=SEED, samples=samples,
                    impostor_pair_limit_per_split=5000 if provenance else None)
    write_json(output / 'dataset-manifest.json', manifest)
    write_json(output / 'duplicate-check.json', dict(method='exact pixels or pHash<=4 AND dHash<=4',
               candidates=duplicate, excluded_direct_pairs=len(excluded),
               cross_split_candidates=sum(split[next(s['subject_id'] for s in samples if s['sample_id'] == p['a'])] != split[next(s['subject_id'] for s in samples if s['sample_id'] == p['b'])] for p in duplicate)))
    pairs = list(pairs_for(samples, excluded))
    if provenance:
        # Fixed sampling before model inference; independent of all biometric scores.
        rng = np.random.default_rng(SEED)
        chosen = []
        for which in ['calibration', 'test']:
            chosen.extend(p for p in pairs if p['split'] == which and p['label'] == 'genuine')
            negatives = [p for p in pairs if p['split'] == which and p['label'] == 'impostor']
            indices = sorted(rng.choice(len(negatives), min(5000, len(negatives)), replace=False).tolist())
            chosen.extend(negatives[i] for i in indices)
        pairs = chosen
    with (output / 'pair-manifest.jsonl').open('w') as f:
        for pair in pairs:
            f.write(json.dumps(pair) + '\n')
    models = load_face_models(model_dir)
    if models.error_code:
        raise ValueError(models.error_code)
    policy = FacePolicy()
    features, acquisition, timing, detection = {}, {}, [], []
    for s, image in zip(samples, images):
        # PGM is a public benchmark storage format; preserve pixel values via PNG.
        ok, encoded = cv2.imencode('.png', image)
        if not ok:
            raise ValueError('PNG_TRANSCODE_FAILED')
        capture = decode_capture(encoded.tobytes())
        started = time.perf_counter()
        feature, reason = extract_embedding(capture, models.detector, models.recognizer, policy)
        elapsed = (time.perf_counter() - started) * 1000
        # Diagnostic detection count is separate; it does not replace runtime quality.
        h, w = capture.shape[:2]
        models.detector.setInputSize((w, h))
        _, faces = models.detector.detect(capture)
        detected = faces is not None and len(faces) == 1
        detection.append(detected)
        features[s['sample_id']] = feature
        acquisition[s['sample_id']] = dict(sample_id=s['sample_id'], split=s['split'],
            subject_id=s['subject_id'], quality='PASS' if feature is not None else 'FAIL',
            reason=reason, single_face_detected=detected, detection_feature_ms=elapsed)
        timing.append(elapsed)
    write_json(output / 'acquisition.json', list(acquisition.values()))
    scores, match_ms = [], []
    def score_split(which):
        result = []
        for pair in pairs:
            if pair['split'] != which:
                continue
            a, b = features[pair['a']], features[pair['b']]
            value = None
            if a is not None and b is not None:
                started = time.perf_counter()
                value = float(models.recognizer.match(a, b, cv2.FaceRecognizerSF_FR_COSINE))
                match_ms.append((time.perf_counter() - started) * 1000)
                if not math.isfinite(value) or not -1 <= value <= 1:
                    raise ValueError('INVALID_REAL_MATCH_SCORE')
            result.append(dict(**pair, score=value, outcome='SCORED' if value is not None else 'ACQUISITION_FAILURE'))
        return result
    calibration = score_split('calibration')
    thresholds = {str(target): select_threshold(calibration, target) for target in [.01, .001]}
    frozen = dict(model_version=models.model_version, policy=policy.__dict__, selected_on='calibration only',
                  thresholds=thresholds, deployment_changed=False,
                  evaluator_sha256=hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
                  calibration_score_sha256=hashlib.sha256(json.dumps(calibration, sort_keys=True).encode()).hexdigest(),
                  source_sha256={name: hashlib.sha256((Path(__file__).parents[1] / name).read_bytes()).hexdigest()
                                 for name in ['face_core.py', 'face_models.py']})
    # Persist and hash the lock BEFORE computing any test pair score.
    write_json(output / 'frozen-policy.json', frozen)
    frozen_hash = hashlib.sha256((output / 'frozen-policy.json').read_bytes()).hexdigest()
    test = score_split('test')
    scores = calibration + test
    with (output / 'pair-scores.jsonl').open('w') as f:
        for row in scores:
            f.write(json.dumps(row, allow_nan=False) + '\n')
    curves = roc(test)
    write_json(output / 'roc.json', curves)
    histogram = {}
    for label in ['genuine', 'impostor']:
        values = [r['score'] for r in test if r['label'] == label and r['score'] is not None]
        hist, edges = np.histogram(values, bins=np.linspace(-1, 1, 41))
        histogram[label] = dict(n=len(values), counts=hist.tolist(), edges=edges.tolist(),
                                quantiles=np.quantile(values, [0, .05, .5, .95, 1]).tolist() if values else None)
    report = dict(status='MEASURED_PUBLIC_BENCHMARK_NOT_FIXGO_READY', dataset=manifest['dataset'],
        subjects=len(split), images=len(samples), subjects_per_split=dict(Counter(split.values())),
        pair_counts={which:dict(Counter(r['label'] for r in scores if r['split'] == which)) for which in ['calibration', 'test']},
        detection_success=rate(sum(detection), len(detection)),
        acquisition_failure=rate(sum(v is None for v in features.values()), len(features)),
        acquisition_reasons=dict(Counter(r['reason'] or 'PASS' for r in acquisition.values())),
        baseline_test=metrics(test, .60),
        calibrated_test={target: metrics(test, threshold) if threshold is not None else {'status':'INSUFFICIENT_CALIBRATION_SCORES'} for target, threshold in thresholds.items()},
        baseline_identity_bootstrap={label:cluster_ci(test, .6, label) for label in ['genuine', 'impostor']},
        score_distribution=histogram, eer=curves['eer'], descriptive_tar_at_fmr=curves['tar_at_fmr'],
        latency=dict(detection_feature=summary_latency(timing), cosine_match=summary_latency(match_ms)),
        frozen_policy_sha256=frozen_hash, pad_evaluated=False, paper_fnmr_comparison='NOT_COMPARABLE',
        limitations=['Public laboratory benchmark, not mobile FixGo cohort; capture domain and quality differ',
                     'No PAD presentations; no identity-to-document assurance',
                     'SFace/YuNet training exposure to this public benchmark not established',
                     'Wilson assumes independent trials; subject bootstrap limited by number of sampled identities',
                     'Dual perceptual hashes are leakage screening, not complete semantic duplicate adjudication'])
    report['runtime_changed'] = False
    report['runtime_min_sharpness'] = policy.min_sharpness
    report['test_adequacy'] = dict(
        scored_genuine_minimum_300=report['baseline_test']['genuine_scored'] >= 300,
        scored_impostor_minimum_3000=report['baseline_test']['impostor_scored'] >= 3000,
        note='Descriptive EER/FMR/FNMR can be computed below these minima but cannot support release claims')
    report['calibrated_identity_bootstrap'] = {
        target: {label:cluster_ci(test, threshold, label) for label in ['genuine','impostor']}
        if threshold is not None else None for target,threshold in thresholds.items()}
    write_json(output / 'report.json', report)
    plot(output, test, curves, manifest['dataset'])
    print(json.dumps({k:report[k] for k in ['status','images','subjects','detection_success','acquisition_failure','acquisition_reasons','baseline_test','eer']}))


def plot(output, test, curves, title):
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    fig, axes = plt.subplots(1, 2, figsize=(10, 4))
    for label in ['genuine', 'impostor']:
        values = [r['score'] for r in test if r['label'] == label and r['score'] is not None]
        if values:
            axes[0].hist(values, bins=np.linspace(-1, 1, 41), alpha=.55, label=f'{label} n={len(values)}')
    axes[0].set(title=title.split(',')[0] + ': scored test pairs only', xlabel='SFace cosine', ylabel='Pairs')
    if any(r['score'] is not None for r in test):
        axes[0].legend()
    if curves['curve']:
        axes[1].plot([p['fmr'] for p in curves['curve']], [1-p['fnmr'] for p in curves['curve']])
    else:
        axes[1].text(.1, .5, 'Insufficient scored pairs: ROC unavailable')
    axes[1].set(title='Descriptive ROC; no test threshold tuning', xlabel='FMR', ylabel='TAR', xlim=(0,1), ylim=(0,1))
    fig.tight_layout()
    fig.savefig(output / 'identity-evaluation.png', dpi=180)
    plt.close(fig)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--att-archive', required=True, help='AT&T archive or FEI original part1 with --fei-provenance')
    parser.add_argument('--fei-provenance')
    parser.add_argument('--model-dir', required=True)
    parser.add_argument('--out', required=True)
    args = parser.parse_args()
    run_att(args.att_archive, args.model_dir, args.out, args.fei_provenance)
