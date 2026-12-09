"""Acceptance isolation and creator-group split regressions."""
import unittest
from training.detection.v2_acceptance import apply_reviews, disposition
from training.detection.annotation_assist import eligible


def row(id='a', split='val'):
    return {'id': id, 'sha256': id, 'leakageGroup': 'creator', 'split': split,
            'protectedV3Overlap': False, 'intendedUse': 'V2_REVIEW_CANDIDATE',
            'knownAnnotationIssueUnresolved': False, 'reviewStatus': 'ALL_CLASS_REVIEW_REQUIRED',
            'imageRights': {'attributionCaptured': True, 'evidenceStatus': 'PUBLISHER_PER_IMAGE_CC_BY2_ATTRIBUTION',
                            'imageLicense': 'CC BY 2.0'}}


def review(id='a', **fields):
    return dict({'id': id, 'sha256': id, 'decision': 'APPROVED', 'allTargetClassesReviewed': True,
                 'boxes': [], 'negative': True}, **fields)


class V2AcceptanceTests(unittest.TestCase):
    def test_protected_and_reserved_cannot_be_approved(self):
        for fields, status in [({'protectedV3Overlap': True}, 'QUARANTINED'),
                               ({'intendedUse': 'V4_RESERVED_CANDIDATE_NOT_LOCKED'}, 'RESERVED_HOLDOUT')]:
            r = dict(row(), **fields)
            self.assertEqual(disposition(r, review())[0], status)
            self.assertFalse(eligible(r, set(), set()))

    def test_same_group_inherits_validation_for_unassigned_new_rows(self):
        a, b = row(), row('b')
        del b['split']
        rows = apply_reviews([a, b], {}, {}, {})
        self.assertEqual([r['split'] for r in rows], ['val', 'val'])
        self.assertEqual(a['split'], 'val')
        self.assertNotIn('split', b)

    def test_conflict_moves_entire_group_only_in_derived_copy(self):
        a, b = row(), row('b', 'train')
        rows = apply_reviews([a, b], {}, {}, {'creator': ['train', 'val']})
        self.assertEqual([r['split'] for r in rows], ['train', 'train'])
        self.assertEqual(a['split'], 'val')

    def test_pseudo_labels_never_clear_review_or_known_errors(self):
        r = row()
        self.assertEqual(disposition(r, None)[0], 'REVIEW_REQUIRED')
        r['knownAnnotationIssueUnresolved'] = True
        self.assertEqual(disposition(r, None)[0], 'EXCLUDED')
        self.assertEqual(disposition(r, review())[0], 'APPROVED')

    def test_wrong_hash_and_incomplete_approvals_rejected(self):
        for invalid in [review(sha256='other'), review(allTargetClassesReviewed=False)]:
            with self.assertRaises(ValueError):
                apply_reviews([row()], {'a': invalid}, {}, {})

    def test_missing_attribution_and_unknown_grants_are_quarantined(self):
        for key, value in [('attributionCaptured', False), ('evidenceStatus', 'UNKNOWN'),
                           ('imageLicense', 'CC BY-NC-ND 2.0')]:
            r = row()
            r['imageRights'][key] = value
            self.assertEqual(disposition(r, review())[0], 'QUARANTINED')

    def test_scope_exclusion_never_treated_as_approval(self):
        r = row()
        decision = review(decision='EXCLUDED', allTargetClassesReviewed=False)
        accepted = apply_reviews([r], {'a': decision}, {}, {})[0]
        self.assertEqual(accepted['acceptanceStatus'], 'EXCLUDED')
        self.assertNotIn('boxes', accepted)

    def test_pilot_excludes_sha_and_group_aliases_and_validation(self):
        r = row(split='train')
        self.assertTrue(eligible(r, set(), set()))
        self.assertFalse(eligible(r, {'a'}, set()))
        self.assertFalse(eligible(r, set(), {'creator'}))
        self.assertFalse(eligible(row(), set(), set()))


if __name__ == '__main__':
    unittest.main()
