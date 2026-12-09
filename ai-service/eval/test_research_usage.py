"""Research approval expands NC eligibility without changing image or annotation grants."""
import json
import os
import tempfile
import unittest
from pathlib import Path
from training.detection.v2_quality_audit import candidate_records


class ResearchUsageTests(unittest.TestCase):
    def save(self, path, value):
        path = Path(path)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(value))

    def fixtures(self):
        ev = 'docs/ai-object-detection-implementation/recovery/codex-evidence/'
        self.save('.detector-data/correction-proposals-v2/multiclass-v2-reviewed-overlay.json', {'records': [
            {'id': 'coco-1', 'sourceId': 'coco-lvis-2017', 'sha256': 'image',
             'license': 'CC BY 4.0', 'commercialEligible': False, 'academicNcEligible': True}]})
        self.save('.detector-data/correction-proposals-v2/v2-additions/v2-recovery-additions.json', {'additions': []})
        for name in ['v2-oi-training-recovery', 'v2-lvis-ac-recovery', 'v2-lvis-ac-research-recovery', 'v2-manual-corrections', 'v2-research-manual-corrections']:
            self.save(ev + name + '.json', {'records': []})
        self.save(ev + 'v2-existing-negative-review.json', {'verifiedNegativeRecords': []})
        self.save(ev + 'rights-adjudication-v2.json', {'v1Records': [
            {'id': 'coco-1', 'rightsClass': 'ACADEMIC_NONCOMMERCIAL_ATTRIBUTION_VERIFIED'}]})
        self.save(ev + 'per-image-rights-audit.json', {'records': {'multiclass-v1': [
            {'id': 'coco-1', 'author': 'Creator', 'authorUrl': 'https://flickr.com/people/x', 'declaredLicense': 'CC BY 4.0'}]}})
        self.save('.detector-data/lvis/image-license-index.json', {'images': {
            '1': {'license': 1, 'flickr_url': 'https://flickr.com/photos/x/1'}}})
        self.save(ev + 'research-usage-policy.json', {'approved': True, 'commercialUseApproved': False})

    def test_nc_photo_is_research_eligible_but_never_commercial(self):
        original = Path.cwd()
        with tempfile.TemporaryDirectory() as directory:
            try:
                os.chdir(directory)
                self.fixtures()
                self.assertEqual(candidate_records(False), [])
                rows = candidate_records(True)
                self.assertEqual(len(rows), 1)
                rights = rows[0]['imageRights']
                self.assertEqual(rights['imageLicense'], 'CC BY-NC-SA 2.0')
                self.assertEqual(rights['annotationLicenseClaim'], 'CC BY 4.0')
                self.assertTrue(rights['researchOnlyRestriction'])
                self.assertFalse(rights['commercialImageLicensePotentiallyEligible'])
                self.assertTrue(rights['attributionCaptured'])
                self.assertFalse(rows[0]['commercialEligible'])
            finally:
                os.chdir(original)


if __name__ == '__main__':
    unittest.main()
