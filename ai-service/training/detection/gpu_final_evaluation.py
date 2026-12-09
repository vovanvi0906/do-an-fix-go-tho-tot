"""One final fresh evaluation after both locks; registry remains approval-gated."""
import argparse
from datetime import datetime
import json
import shutil
from pathlib import Path
from .records import digest, version, write_json
from .export_dataset import export_dataset
from .evaluate import evaluate
from .registry import register
from .promotion import candidate
from .fresh_holdout_lock import blockers
from .release_data_review import data_review_blockers
from .holdout_disclosure import claim_holdout
from .fresh_inventory import load_references


def verify_locks(selection, holdout):
    for value in [selection, holdout]:
        if version({k: v for k, v in value.items() if k != 'version'}) != value['version']:
            raise ValueError('EVALUATION_LOCK_CHANGED')
    if (holdout.get('status') != 'LOCKED' or holdout.get('purpose') != 'FINAL_INDEPENDENT_EVALUATION'
            or not holdout.get('independentTestLocked') or holdout.get('modelInferencePerformed')
            or selection['classes'] != holdout['classes']):
        raise ValueError('FRESH_LOCKED_HOLDOUT_REQUIRED')
    if datetime.fromisoformat(holdout['lockedAt']) > datetime.fromisoformat(selection['lockedAt']):
        raise ValueError('HOLDOUT_MUST_BE_LOCKED_BEFORE_MODEL_SELECTION')
    if digest(selection['weights']) != selection['modelSha256']:
        raise ValueError('LOCKED_MODEL_CHANGED')
    if (selection['selectionSplit'] != 'val' or selection['nmsIou'] != .6
            or selection['matchingIou'] != .5 or selection['imageSize'] != 640):
        raise ValueError('UNSUPPORTED_EVALUATION_CONTRACT')


def final_evaluation(selection, holdout, approval, ontology, training, mapping, output):
    verify_locks(selection, holdout)
    if mapping['version'] != selection['mappingVersion'] or training['version'] != selection['trainingDatasetVersion']:
        raise ValueError('TRAINING_OR_MAPPING_CHANGED')
    recovery = Path('docs/ai-object-detection-implementation/recovery')
    previous, _ = load_references(recovery)
    if blockers(holdout, previous, selection['classes']):
        raise ValueError('FRESH_HOLDOUT_QUALITY_RECHECK_FAILED')
    output.mkdir(parents=True, exist_ok=False)
    claim_holdout(holdout, selection, output, Path('.detector-data/fresh-disclosure-ledger'))
    run = output / 'selected-run'
    (run / 'weights').mkdir(parents=True)
    shutil.copy2(selection['weights'], run / 'weights/best.pt')
    write_json(run / 'training-record.json', {'purpose': 'VERIFIED_GPU_SELECTION_OR_BASELINE',
               'datasetVersion': training['version'], 'bestSha256': selection['modelSha256'],
               'configuration': dict(selection.get('selectedTrainingProvenance', {}).get('configuration', {}),
                                     imageSize=selection['imageSize']), 'selectionLock': selection})
    export_dataset(holdout, output / 'holdout-yolo', evaluation_only=True)
    policy = dict(approval, trainingDatasetVersion=training['version'], finalEvaluationAllowed=True,
                  validationSelectedModelSha256=selection['modelSha256'], imageSize=selection['imageSize'],
                  validationSelectedThreshold=selection['confidence'])
    report = evaluate(run / 'weights/best.pt', output / 'holdout-yolo', holdout, policy, output / 'evaluation')
    unresolved = data_review_blockers(recovery)
    if unresolved:
        report['acceptancePassed'] = False
        report['releaseBlocker'] = '; '.join(filter(None, [report.get('releaseBlocker'), *unresolved]))
        (output / 'evaluation/evaluation-report.json').write_text(json.dumps(report, indent=2) + '\n')
    experimental = output / 'registry-experimental'
    register(run, training, ontology, experimental, 'fixgo-verified-selection-' + selection['modelSha256'][:12])
    thresholds = {'selectionSplit': 'val', 'modelSha256': selection['modelSha256'],
                  'byClass': {name: selection['confidence'] for name in selection['classes']}}
    status = {'metrics': report, 'activated': False, 'candidatePrepared': False}
    if report.get('acceptancePassed'):
        candidate(experimental, output / 'evaluation/evaluation-report.json', thresholds, output / 'registry-candidate')
        status['candidatePrepared'] = True
    write_json(output / 'final-workflow-result.json', status)
    return status


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--selection', type=Path, required=True)
    parser.add_argument('--holdout', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    recovery = Path('docs/ai-object-detection-implementation/recovery')
    read = lambda path: json.loads(path.read_text())
    result = final_evaluation(read(args.selection), read(args.holdout),
                              read(recovery.parent / 'acceptance-policy.json'),
                              read(recovery / 'multiclass-ontology.json'),
                              read(recovery / 'multiclass-dataset-manifest.json'),
                              read(recovery / 'multiclass-class-mapping.json'), args.output)
    print(json.dumps({'candidatePrepared': result['candidatePrepared'], 'activated': False}))


if __name__ == '__main__':
    main()
