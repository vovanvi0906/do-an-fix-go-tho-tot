"""Reject incomplete/nonfinite validation policies before trusting their provenance."""
import math


def verify_validation_policy(policy, classes):
    if (policy.get('imageSize') != 640 or policy.get('nmsIou') != .6
            or policy.get('matchingIou') != .5 or policy.get('approved') is not False):
        raise ValueError('VALIDATION_CONTRACT_CHANGED')
    for name in ['macroAP50', 'macroAP5095']:
        value = policy.get(name)
        if type(value) not in [int, float] or not math.isfinite(value) or not 0 <= value <= 1:
            raise ValueError('INVALID_VALIDATION_METRIC')
    selected = policy['selected']
    if set(selected['perClass']) != set(classes) or not .05 <= selected['threshold'] <= 1:
        raise ValueError('VALIDATION_CLASSES_OR_THRESHOLD_MISMATCH')
    for metrics in selected['perClass'].values():
        for name in ['precision', 'recall', 'f1']:
            if not math.isfinite(metrics[name]) or not 0 <= metrics[name] <= 1:
                raise ValueError('INVALID_PER_CLASS_VALIDATION_METRIC')
