"""Cross-check export claims against local immutable training/mapping pins."""
import csv
import json
from pathlib import Path
import yaml
from .records import version
from .colab_integrity import digest
from .gpu_validation_contract import verify_validation_policy


def read_json(path):
    return json.loads(Path(path).read_text())


def verify_provenance(root, recovery, inventory):
    expected = read_json(recovery / 'codex-evidence/gpu-kit.json')['provenance']
    provenance = read_json(root / 'provenance.json')
    if provenance != expected or read_json(root / 'run/provenance.json') != expected:
        raise ValueError('TRAINING_PROVENANCE_MISMATCH')
    mapping = read_json(root / 'class-mapping.json')
    dataset = read_json(root / 'dataset-manifest.json')
    for name, value in [('multiclass-class-mapping.json', mapping),
                        ('multiclass-dataset-manifest.json', dataset)]:
        if value != read_json(recovery / name):
            raise ValueError('LOCAL_DATA_MAPPING_PIN_MISMATCH')
    if read_json(root / 'gpu-config.json') != provenance['config']:
        raise ValueError('TRAINING_CONFIG_CHANGED')
    runtime = read_json(root / 'run/runtime.json')
    if (not runtime.get('gpu') or not runtime.get('cuda') or runtime.get('ultralytics') != expected['ultralytics']
            or runtime.get('mode') not in ['TRUE_RESUME', 'WARM_START_FROM_STAGE2; new optimizer and schedule']):
        raise ValueError('GPU_RUNTIME_PROVENANCE_REQUIRED')
    args = yaml.safe_load((root / 'run/args.yaml').read_text())
    for name, value in expected['config'].items():
        if args.get(name) != value:
            raise ValueError('TRAINING_ARGUMENT_CHANGED: ' + name)
    if str(args.get('device')) not in ['0', 'cuda:0']:
        raise ValueError('GPU_DEVICE_ARGUMENT_REQUIRED')
    with (root / 'run/results.csv').open() as stream:
        rows = [{key.strip(): value for key, value in row.items()} for row in csv.DictReader(stream)]
    epochs = [int(row['epoch']) for row in rows]
    if (not rows or epochs != list(range(1, len(rows) + 1)) or len(rows) > expected['config']['epochs']
            or inventory['epochsRecorded'] != len(rows)):
        raise ValueError('EPOCH_PROVENANCE_MISMATCH')
    policy = read_json(root / 'run/validation-policy.json')
    verify_validation_policy(policy, dataset['classes'])
    if policy.get('selectionSplit') != 'val' or policy['modelSha256'] != digest(root / 'run/weights/best.pt'):
        raise ValueError('VALIDATION_MODEL_PIN_MISMATCH')
    if policy.get('finalEvaluationPerformed') is not False or inventory.get('finalTestPerformed') is not False:
        raise ValueError('TUNING_EXPORT_MUST_NOT_OPEN_FINAL_TEST')
    return {'datasetVersion': dataset['version'], 'mappingVersion': mapping['version'],
            'classes': dataset['classes'], 'epochsRecorded': len(rows), 'runtime': runtime,
            'gpuEvidence': 'Export runtime claims verified for consistency; hardware is not remotely attested'}
