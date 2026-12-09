"""Prevent fresh evaluation reuse and keep correction overlays isolated."""
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from training.detection.fresh_holdout_lock import lock_holdout
from training.detection.holdout_disclosure import claim_holdout
from training.detection.correction_draft import build_draft


class FreshDisclosureTests(unittest.TestCase):
    def test_same_image_cannot_be_reopened_with_new_version_or_output(self):
        with tempfile.TemporaryDirectory() as directory:
            holdout = {'version': 'one', 'records': [{'sha256': 'image'}]}
            claim_holdout(holdout, {'modelSha256': 'model'}, Path(directory) / 'first', directory)
            holdout['version'] = 'two'
            with self.assertRaisesRegex(ValueError, 'ALREADY_RESERVED'):
                claim_holdout(holdout, {'modelSha256': 'different'}, Path(directory) / 'second', directory)

    def test_partial_overlap_is_also_disclosed(self):
        with tempfile.TemporaryDirectory() as directory:
            claim_holdout({'version': 'a', 'records': [{'sha256': 'one'}]},
                          {'modelSha256': 'model'}, directory, directory)
            with self.assertRaisesRegex(ValueError, 'ALREADY_RESERVED'):
                claim_holdout({'version': 'b', 'records': [{'sha256': 'one'}, {'sha256': 'two'}]},
                              {'modelSha256': 'model'}, directory, directory)

    def test_existing_holdout_lock_is_never_overwritten(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory) / 'locked.json'
            output.write_text('existing lock')
            with patch('training.detection.fresh_holdout_lock.blockers', return_value=[]):
                with self.assertRaises(FileExistsError):
                    lock_holdout({'records': []}, [], [], output)
            self.assertEqual(output.read_text(), 'existing lock')

    def test_draft_excludes_rights_and_annotation_cases_without_editing_base(self):
        base = {'version': 'base', 'classes': ['sink'], 'records': [
            {'id': str(i), 'boxes': [{'className': 'sink'}]} for i in range(3)]}
        draft = build_draft(base, [{'id': '0', 'status': 'QUARANTINE_RIGHTS'}],
                            {'visualReview': {'cases': [{'id': '1'}]}})
        self.assertEqual([r['id'] for r in draft['records']], ['2'])
        self.assertEqual(len(base['records']), 3)
        self.assertEqual(draft['purpose'], 'CORRECTION_DRAFT_NOT_TRAINING')
        self.assertFalse(draft['independentTestLocked'])


if __name__ == '__main__':
    unittest.main()
