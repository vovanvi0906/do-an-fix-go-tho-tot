"""Select by comparable validation only, then freeze the exact evaluation contract."""
import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
from .records import digest, write_json, version
from .gpu_validation import validate_checkpoint


def select_and_lock(reports, mapping, output):
    if not reports or any(r['selectionSplit'] != 'val' for r in reports):
        raise ValueError('COMPARABLE_VALIDATION_REPORTS_REQUIRED')
    contract = {(r['datasetVersion'], r['imageSize'], r['nmsIou'], r['matchingIou']) for r in reports}
    if len(contract) != 1:
        raise ValueError('VALIDATION_CONTRACT_MISMATCH')
    selected = max(reports, key=lambda r: (r['macroAP5095'], r['macroAP50'], r['selected']['macroF1']))
    if digest(selected['weights']) != selected['modelSha256']:
        raise ValueError('SELECTED_CHECKPOINT_CHANGED')
    lock = {'schema': 'fixgo.detector.selection-lock.v1', 'lockedAt': datetime.now(timezone.utc).isoformat(),
            'selectionSplit': 'val', 'trainingDatasetVersion': selected['datasetVersion'],
            'mappingVersion': mapping['version'], 'classes': [r['canonicalName'] for r in mapping['classes']],
            'weights': selected['weights'], 'modelSha256': selected['modelSha256'],
            'imageSize': selected['imageSize'], 'nmsIou': selected['nmsIou'], 'matchingIou': selected['matchingIou'],
            'confidence': selected['selected']['threshold'], 'selectionRule': 'macroAP5095, macroAP50, macroF1',
            'selectedTrainingProvenance': selected.get('trainingProvenance', {}),
            'selectedRun': selected['run'], 'validationReports': reports, 'approved': False, 'activated': False}
    lock['version'] = version(lock)
    write_json(output, lock)
    return lock


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('import_directory', type=Path)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    recovery = Path('docs/ai-object-detection-implementation/recovery')
    verified = json.loads((args.import_directory / 'import-verification.json').read_text())
    if verified['status'] != 'VERIFIED_EXPERIMENTAL_IMPORT' or 'models' not in verified:
        raise ValueError('MODEL_VERIFIED_IMPORT_REQUIRED')
    manifest = json.loads((recovery / 'multiclass-dataset-manifest.json').read_text())
    mapping = json.loads((recovery / 'multiclass-class-mapping.json').read_text())
    checkpoints = {name: Path('.detector-data/experiments') / name / 'weights/best.pt'
                   for name in ['fixgo-mc10-stage1-v1', 'fixgo-mc10-stage2-v1']}
    checkpoints.update({name: args.import_directory / 'run/weights' / name for name in ['best.pt', 'last.pt']})
    reports = []
    pins = json.loads((recovery / 'checkpoint.json').read_text())['verifiedCheckpoints']
    expected = {'fixgo-mc10-stage1-v1': pins['stage1BestSha256'],
                'fixgo-mc10-stage2-v1': pins['stage2BestSha256']}
    expected.update({name: verified['models'][name]['sha256'] for name in ['best.pt', 'last.pt']})
    for name, weights in checkpoints.items():
        if digest(weights) != expected[name]:
            raise ValueError('VALIDATION_CHECKPOINT_CHANGED')
        report = validate_checkpoint(weights, manifest, Path('.detector-data/multiclass-v1/yolo'),
                                     args.output.parent / 'validation-comparison' / name)
        record = weights.parent.parent / 'training-record.json'
        report['trainingProvenance'] = (json.loads(record.read_text()) if record.exists() else
            {'archiveSha256': verified['archiveSha256'], 'configuration': verified['models'][name]['trainingArguments'],
             'gpuRuntime': verified['provenance']['runtime']})
        reports.append(dict(report, run=name))
    print(json.dumps(select_and_lock(reports, mapping, args.output), indent=2))


if __name__ == '__main__':
    main()
