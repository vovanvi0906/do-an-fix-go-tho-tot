"""One locked test evaluation; acceptance is explicit, per-class, never auto-promoted."""
import json
import time
from .records import digest, write_json


def evaluate(weights, dataset, manifest, policy, output):
    if manifest.get('purpose') == 'SMOKE_ONLY_NOT_ACCEPTANCE':
        raise ValueError('SMOKE_DATASET_NOT_INDEPENDENT_ACCEPTANCE')
    if not manifest.get('independentTestLocked'):
        raise ValueError('LOCKED_TEST_REQUIRED')
    if output.exists():
        raise ValueError('TEST_ALREADY_EVALUATED_USE_NEW_HOLDOUT_FOR_TUNING')
    from .evaluation_inputs import validate_evaluation
    validate_evaluation(weights, dataset, manifest, policy)
    from ultralytics import YOLO
    model = YOLO(str(weights))
    if model.task != 'detect':
        raise ValueError('DETECTION_TASK_REQUIRED')
    started = time.monotonic()
    metrics = model.val(data=str(dataset/'data.yaml'), split='test', device='cpu',
                        conf=.001, imgsz=policy['imageSize'], batch=2, workers=0,
                        project=str(output.parent.resolve()), name=output.name, exist_ok=False, plots=True)
    rows = []
    for index in range(len(manifest['classes'])):
        present = list(metrics.box.ap_class_index)
        p, r, ap50, ap = metrics.box.class_result(present.index(index)) if index in present else (0, 0, 0, 0)
        rows.append({'className': manifest['classes'][index], 'precision': float(p), 'recall': float(r),
                     'f1': float(2*p*r/(p+r)) if p+r else 0, 'mAP50': float(ap50), 'mAP50_95': float(ap)})
    from .operating_metrics import predictions, summarize
    fixed_predictions = predictions(model, [r for r in manifest['records'] if r['split']=='test'], policy['imageSize'])
    fixed_metrics = {}
    for row in rows:
        fixed = summarize(fixed_predictions, policy['validationSelectedThreshold'], row['className'])
        fixed_metrics[row['className']] = fixed
        row.update({k:fixed[k] for k in ['precision','recall','f1']})
    passed = all(all(row[key] >= value for key,value in policy['perClassMinimum'].items()) for row in rows)
    from .ood_evaluation import evaluate_negatives
    ood = evaluate_negatives(model, manifest, policy['validationSelectedThreshold'], policy['imageSize'])
    passed = passed and ood['images'] >= policy.get('minimumTestNegatives', 20) and ood['falsePositiveImageRate'] <= policy.get('maximumFalsePositiveImageRate', .05)
    report = evaluation_report(manifest, weights, rows, passed, policy, ood, started, metrics)
    report['operatingMetrics'] = fixed_metrics
    write_json(output / 'test-predictions.json', fixed_predictions)
    write_json(output / 'evaluation-report.json', report)
    return report


def evaluation_report(manifest, weights, rows, passed, policy, ood, started, metrics):
    blockers = ([] if passed else ['METRIC_TARGETS_FAILED'])
    if not policy.get('businessMappingAcceptanceVerified'): blockers.append('BUSINESS_MAPPING_NOT_ACCEPTED')
    if not policy.get('approved'): blockers.append('CRITERIA_NOT_APPROVED')
    report = {'independentTest': True, 'datasetVersion': policy.get('trainingDatasetVersion', manifest['version']),
              'evaluationDatasetVersion': manifest['version'],
              'modelSha256': digest(weights), 'perClass': rows, 'acceptancePassed': bool(passed and policy.get('businessMappingAcceptanceVerified') and policy.get('approved')), 'metricTargetsPassed': passed,
              'durationSeconds': time.monotonic()-started, 'metrics': metrics.results_dict,
              'oodEvaluation': ood,
              'releaseBlocker': '; '.join(blockers) or None,
              'criteriaApproved':bool(policy.get('approved')), 'operatingThreshold':policy['validationSelectedThreshold'],
              'latency': metrics.speed, 'baselineComparison': 'NOT_EVALUATED'}
    return report
