"""Fixture-only GPU intake tests; no fixture is evidence of GPU training."""
import copy
import json
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path
import yaml
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'training/detection'))
from colab_export import export_run
from training.detection.gpu_import import import_export, verify_inventory
from training.detection.gpu_checkpoint import inspect_checkpoint
from training.detection.gpu_model_selection import select_and_lock
from training.detection.gpu_final_evaluation import verify_locks
from training.detection.fresh_holdout_lock import lock_holdout
from training.detection.gpu_receive import discover_exports
from training.detection.records import digest, version
from training.detection.release_data_review import data_review_blockers

RECOVERY = Path(__file__).resolve().parents[2] / 'docs/ai-object-detection-implementation/recovery'


class GPUIntakeTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(dir=RECOVERY.parents[2] / '.detector-data')
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.package, self.run = self.root / 'package', self.root / 'run'
        self.package.mkdir()
        (self.run / 'weights').mkdir(parents=True)
        self.provenance = json.loads((RECOVERY / 'codex-evidence/gpu-kit.json').read_text())['provenance']
        for old, new in [('multiclass-class-mapping.json', 'class-mapping.json'),
                         ('multiclass-dataset-manifest.json', 'dataset-manifest.json')]:
            (self.package / new).write_bytes((RECOVERY / old).read_bytes())
        for folder in [self.package, self.run]:
            (folder / 'provenance.json').write_text(json.dumps(self.provenance))
        (self.package / 'gpu-config.json').write_text(json.dumps(self.provenance['config']))
        for name in ['best.pt', 'last.pt']:
            (self.run / 'weights' / name).write_bytes(b'FIXTURE_NOT_A_MODEL_OR_GPU_TRAINING')
        (self.run / 'args.yaml').write_text(yaml.safe_dump(dict(self.provenance['config'], device=0)))
        (self.run / 'runtime.json').write_text(json.dumps({'gpu': 'FIXTURE', 'cuda': 'FIXTURE',
            'ultralytics': self.provenance['ultralytics'], 'mode': 'TRUE_RESUME'}))
        (self.run / 'results.csv').write_text('epoch,fitness\n1,0.1\n2,0.2\n')
        self.policy()

    def policy(self):
        classes = json.loads((self.package / 'dataset-manifest.json').read_text())['classes']
        metrics = {c: dict(precision=.5, recall=.4, f1=.4444) for c in classes}
        policy = dict(selectionSplit='val', modelSha256=digest(self.run / 'weights/best.pt'),
                      finalEvaluationPerformed=False, approved=False, imageSize=640,
                      nmsIou=.6, matchingIou=.5, macroAP50=.5, macroAP5095=.4,
                      selected=dict(threshold=.3, perClass=metrics))
        (self.run / 'validation-policy.json').write_text(json.dumps(policy))

    def archive(self):
        return Path(export_run(self.run, self.package, self.root / 'export'))

    def test_metadata_only_import_never_claims_model_verified(self):
        result = import_export(self.archive(), RECOVERY, self.root / 'imports', load_model=False)
        self.assertEqual(result['status'], 'VERIFIED_METADATA_ONLY')
        self.assertNotIn('models', result)
        self.assertFalse(result['activated'])

    def test_wrong_archive_checksum_rejected(self):
        with self.assertRaisesRegex(ValueError, 'EXPORT_SHA_MISMATCH'):
            import_export(self.archive(), RECOVERY, self.root / 'imports', '0' * 64, False)

    def test_modified_file_rejected_before_extraction(self):
        archive = self.archive()
        with zipfile.ZipFile(archive, 'a') as bundle:
            bundle.writestr('unexpected.py', 'malicious fixture')
        with self.assertRaisesRegex(ValueError, 'INVENTORY_INCOMPLETE'):
            verify_inventory(archive)
        self.assertFalse((self.root / 'imports').exists())

    def test_changed_config_rejected(self):
        (self.package / 'gpu-config.json').write_text('{}')
        with self.assertRaisesRegex(ValueError, 'TRAINING_CONFIG_CHANGED'):
            import_export(self.archive(), RECOVERY, self.root / 'imports', load_model=False)

    def test_recomputed_inventory_cannot_hide_path_traversal(self):
        archive = self.archive()
        with zipfile.ZipFile(archive) as original:
            contents = {name: original.read(name) for name in original.namelist()}
        contents['../escape.txt'] = b'fixture'
        manifest = json.loads(contents['export-manifest.json'])
        import hashlib
        manifest['files']['../escape.txt'] = hashlib.sha256(b'fixture').hexdigest()
        contents['export-manifest.json'] = json.dumps(manifest).encode()
        with zipfile.ZipFile(archive, 'w') as modified:
            for name, value in contents.items():
                modified.writestr(name, value)
        with self.assertRaisesRegex(ValueError, 'UNSAFE_ARCHIVE_MEMBER'):
            import_export(archive, RECOVERY, self.root / 'imports', load_model=False)
        self.assertFalse((self.root / 'imports/escape.txt').exists())

    def test_csv_epoch_gap_rejected(self):
        (self.run / 'results.csv').write_text('epoch,fitness\n1,0.1\n3,0.2\n')
        with self.assertRaisesRegex(ValueError, 'EPOCH_PROVENANCE_MISMATCH'):
            import_export(self.archive(), RECOVERY, self.root / 'imports', load_model=False)

    def test_false_mapping_rejected(self):
        (self.package / 'class-mapping.json').write_text('{}')
        with self.assertRaisesRegex(ValueError, 'DATA_MAPPING_PIN_MISMATCH'):
            import_export(self.archive(), RECOVERY, self.root / 'imports', load_model=False)

    def test_nan_validation_metric_rejected(self):
        path = self.run / 'validation-policy.json'
        policy = json.loads(path.read_text())
        policy['macroAP50'] = float('nan')
        path.write_text(json.dumps(policy))
        with self.assertRaisesRegex(ValueError, 'INVALID_VALIDATION_METRIC'):
            import_export(self.archive(), RECOVERY, self.root / 'imports', load_model=False)

    def test_actual_stage2_task_and_names_load_with_weights_only(self):
        checkpoint = json.loads((RECOVERY / 'checkpoint.json').read_text())['verifiedCheckpoints']
        baseline = Path(checkpoint['stage2BestPt'])
        classes = json.loads((self.package / 'dataset-manifest.json').read_text())['classes']
        result = inspect_checkpoint(baseline, baseline, classes)
        self.assertEqual(result['task'], 'detect')
        with self.assertRaisesRegex(ValueError, 'CLASS_MAPPING_MISMATCH'):
            inspect_checkpoint(baseline, baseline, list(reversed(classes)))

    def test_stage2_cannot_masquerade_as_completed_gpu_training(self):
        checkpoint = json.loads((RECOVERY / 'checkpoint.json').read_text())['verifiedCheckpoints']
        baseline = Path(checkpoint['stage2BestPt'])
        for name in ['best.pt', 'last.pt']:
            (self.run / 'weights' / name).write_bytes(baseline.read_bytes())
        self.policy()
        with self.assertRaisesRegex(ValueError, 'CHECKPOINT_TRAINING_ARGUMENTS_MISMATCH'):
            import_export(self.archive(), RECOVERY, self.root / 'imports', load_model=True)

    def test_validation_selection_can_prefer_older_model(self):
        weights = self.run / 'weights/best.pt'
        common = dict(selectionSplit='val', datasetVersion='data', imageSize=640,
                      nmsIou=.6, matchingIou=.5, weights=str(weights), modelSha256=digest(weights),
                      selected=dict(macroF1=.6, threshold=.3), macroAP50=.7)
        reports = [dict(common, run='stage2', macroAP5095=.5), dict(common, run='new-gpu', macroAP5095=.4)]
        lock = select_and_lock(reports, {'version': 'map', 'classes': []}, self.root / 'selection.json')
        self.assertEqual(lock['selectedRun'], 'stage2')
        self.assertFalse(lock['approved'])

    def test_unreviewed_holdout_cannot_lock(self):
        result = lock_holdout({'records': [], 'modelInferencePerformed': False}, [], ['sink'], self.root / 'locked.json')
        self.assertEqual(result['status'], 'BLOCKED_NOT_LOCKED')
        self.assertFalse((self.root / 'locked.json').exists())

    def test_changed_lock_rejected_before_inference(self):
        with self.assertRaisesRegex(ValueError, 'LOCK_CHANGED'):
            verify_locks({'version': 'wrong'}, {'version': 'wrong'})

    def test_discovery_only_considers_expected_zip_names(self):
        (self.root / 'other.zip').touch()
        path = self.root / 'fixgo-mc10-gpu-export-fixture.zip'
        path.touch()
        self.assertEqual(discover_exports([self.root]), [path.resolve()])

    def test_missing_source_review_blocks_release(self):
        self.assertEqual(data_review_blockers(self.root), ['TRAINING_DATA_REVIEW_EVIDENCE_REQUIRED'])


if __name__ == '__main__':
    unittest.main()
