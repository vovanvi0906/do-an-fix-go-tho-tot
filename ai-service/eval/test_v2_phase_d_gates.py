"""Verification suite for V2 Phase D license policy, merge gates, and isolated V2 Colab bundle."""
import ast, json, sys, tempfile, unittest, zipfile
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path('ai-service/training/detection').resolve()))
from colab_export import export_run
from colab_integrity import digest, safe_extract, verify_files
from training.detection.v2_acceptance import apply_reviews
from training.detection.v2_phase_d_merge import clamp_box


class V2PhaseDGatesTests(unittest.TestCase):
    def _row(self, lic, status='PER_IMAGE_ATTRIBUTION_LICENSE_MATCH', captured=True):
        return {
            'id': 'ov-1', 'sha256': 's1', 'split': 'train', 'leakageGroup': 'lg-1', 'splitConflict': False,
            'protectedV3Overlap': False, 'intendedUse': 'V2_REVIEW_CANDIDATE', 'reviewStatus': 'APPROVED_ALL_CLASSES',
            'knownAnnotationIssueUnresolved': False,
            'imageRights': {'attributionCaptured': captured, 'evidenceStatus': status, 'imageLicense': lic},
        }

    def test_research_cc_licenses_and_nd_rejection(self):
        dec = {'id': 'ov-1', 'sha256': 's1', 'decision': 'APPROVED', 'allTargetClassesReviewed': True,
               'boxes': [{'className': 'blender', 'xywh': [0.5, 0.5, 0.4, 0.4]}], 'negative': False}
        for ok in ('CC0 1.0', 'CC BY 4.0', 'CC BY-SA 3.0', 'CC BY-NC 4.0', 'CC BY-NC-SA 4.0'):
            out = apply_reviews([self._row(ok)], {'ov-1': dec}, {}, {})[0]
            self.assertEqual(out['acceptanceStatus'], 'APPROVED', ok)
        for bad in ('CC BY-ND 4.0', 'CC BY-NC-ND 2.0', 'All Rights Reserved'):
            out = apply_reviews([self._row(bad)], {'ov-1': dec}, {}, {})[0]
            self.assertEqual(out['acceptanceStatus'], 'QUARANTINED', bad)

    def test_clamp_box_float_rounding_and_oob_rejection(self):
        fixed = clamp_box({'className': 'microwave', 'xywh': [0.472187, 0.480189, 0.944375, 0.905661]})
        x, y, w, h = fixed['xywh']
        self.assertGreaterEqual(x - w / 2, 0.0)
        self.assertLessEqual(x + w / 2, 1.0)
        with self.assertRaises(AssertionError):
            clamp_box({'className': 'microwave', 'xywh': [0.5, 0.5, 1.1, 0.5]})

    def test_v2_final_manifests_and_v4_isolation(self):
        rec = Path('docs/ai-object-detection-implementation/recovery')
        ev = rec / 'codex-evidence'
        s = json.loads((ev / 'v2-final-acceptance-summary.json').read_text())
        self.assertEqual(s['statusCounts'].get('REVIEW_REQUIRED', 0), 0)
        self.assertEqual(s['eligibleCrossSplitConflicts'], {})
        self.assertTrue(s['exportAndTrainingReady'])
        acc = json.loads(Path(s['acceptedManifest']).read_text())
        self.assertEqual(acc['purpose'], 'RESEARCH_ONLY')
        v3 = json.loads(Path('.detector-data/fresh-independent-v3-locked.json').read_text())['records']
        v4 = json.loads(Path('.detector-data/v2-recovery-20261206/fresh-v4-reserved-candidates.json').read_text())['records']
        acc_ids = {r['id'] for r in acc['records']}
        self.assertFalse(acc_ids & {r['id'] for r in v3 + v4})

    def test_v2_colab_bundle_extraction_and_notebook_cells(self):
        bm = json.loads(Path('docs/ai-object-detection-implementation/recovery/v2-colab-bundle-manifest.json').read_text())
        nb = json.loads(Path(bm['notebook']).read_text())
        cells = [c for c in nb['cells'] if c['cell_type'] == 'code']
        for i, c in enumerate(cells):
            ast.parse(''.join(c['source']), filename=f'v2-cell-{i}')
        joined = '\n'.join(''.join(c['source']) for c in cells)
        self.assertNotIn("split='test'", joined)
        self.assertIn(bm['dataZipSha256'], joined)
        self.assertIn(bm['kitZipSha256'], joined)
        with tempfile.TemporaryDirectory(dir='.detector-data') as td:
            root = Path(td)
            kit, data = Path(bm['kitZip']), Path(bm['dataZip'])
            safe_extract(kit, root / 'kit', digest(kit))
            safe_extract(data, root / 'data', digest(data))
            self.assertGreater(verify_files(root / 'data/yolo'), 3200)
            with patch('builtins.input', return_value=''):
                scope = {'BASE': root, 'KIT_ZIP': kit, 'DATA_ZIP': data, 'sys': sys, 'json': json,
                         'safe_extract': safe_extract, 'verify_files': verify_files, 'yaml': __import__('yaml')}
                exec(''.join(cells[3]['source']), scope)
                dy = scope['yaml'].safe_load(scope['DATA_YAML'].read_text())
                self.assertNotIn('test', dy)
                self.assertTrue(Path(dy['path']).is_dir())
            run = root / 'fixture'
            (run / 'weights').mkdir(parents=True)
            for n in ('weights/best.pt', 'weights/last.pt', 'args.yaml', 'runtime.json', 'provenance.json', 'validation-policy.json'):
                (run / n).write_text('fixture')
            (run / 'results.csv').write_text('epoch,fitness\n1,0.1\n')
            arc = export_run(run, root / 'kit', root / 'export')
            with zipfile.ZipFile(arc) as z:
                self.assertEqual(json.loads(z.read('export-manifest.json'))['epochsRecorded'], 1)


if __name__ == '__main__':
    unittest.main()
