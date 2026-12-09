"""Business semantics, protected lineage and rate-limit/rights failure guards."""
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from training.detection.business_metrics import business_summary
from training.detection.v2_quality_groups import creator_key, recompute_groups, split_conflicts, annotate_groups
from training.detection.v2_commons_recovery import acquire
from training.detection.v2_lvis_ac_recovery import attribute


class V2BusinessQualityTests(unittest.TestCase):
    def row(self, id_, expected, candidates):
        return dict(id=id_, expectedTargetIds=expected, candidateTargetIds=candidates, latencyMs=10)

    def test_multi_target_availability_is_not_complete_target_recall(self):
        summary = business_summary([self.row('x', ['sink', 'faucet'], ['sink', 'wrong'])], {'sink': ['service']})
        self.assertEqual(summary['correctTargetAvailability'], 1)
        self.assertEqual(summary['allExpectedTargetsAvailable'], 0)
        self.assertEqual(summary['falseTargetSuggestionRate'], .5)
        self.assertEqual(summary['targetToDatabaseMappingAccuracy'], .5)
        self.assertIsNone(summary['manualConfirmationRate'])
        self.assertIsNone(summary['unknownRejection'])
        self.assertIsNone(summary['liveEndToEndInferenceLatencyMs'])

    def test_unknown_rejection_uses_only_true_negative_images(self):
        rows = [self.row('positive', ['sink'], []), self.row('negative', [], []),
                self.row('false', [], ['sink'])]
        summary = business_summary(rows, {'sink': ['service']})
        self.assertEqual(summary['unknownRejection'], .5)
        self.assertEqual(summary['targetTop1Accuracy'], 0)
        self.assertEqual(summary['falseTargetSuggestionImageRate'], 1/3)

    def record(self, id_, split, hash_, author='', url='', pixels=None):
        return dict(id=id_, split=split, sha256=hash_, pixelSha256=pixels or hash_,
                    dhash=0 if id_ == 'a' else 2**64-1, lineage='stale-' + id_,
                    author=author, authorUrl=url, leakageGroup='stale-' + id_)

    def test_stale_stored_groups_cannot_hide_cross_split_duplicate(self):
        rows = [self.record('a', 'train', 'a', pixels='same'),
                self.record('b', 'val', 'b', pixels='same')]
        regrouped = recompute_groups(rows, [])
        self.assertEqual(len(split_conflicts(regrouped)), 1)
        self.assertEqual(split_conflicts(regrouped).popitem()[1], ['train', 'val'])

    def test_creator_alias_connects_candidate_to_protected_images(self):
        candidate = self.record('a', '', 'a', 'A Named Creator', 'https://flickr.com/people/alias/')
        protected = self.record('b', '', 'b', 'A Named Creator', 'https://flickr.com/people/123@N01/')
        self.assertTrue(recompute_groups([candidate], [protected])[0]['protectedV3Overlap'])

    def test_flickr_http_www_and_photos_people_paths_are_same_creator(self):
        self.assertEqual(creator_key({'authorUrl': 'http://www.flickr.com/photos/Creator/'}),
                         creator_key({'authorUrl': 'https://flickr.com/people/Creator'}))

    def test_v4_reservation_keeps_groups_together_and_excludes_prior_references(self):
        rows = [dict(id='a', leakageGroup='new-group', protectedV3Overlap=False, priorReferenceOverlap=False,
                     reviewStatus='ALL_CLASS_REVIEW_REQUIRED'),
                dict(id='b', leakageGroup='new-group', protectedV3Overlap=False, priorReferenceOverlap=False,
                     reviewStatus='APPROVED_ALL_CLASSES'),
                dict(id='c', leakageGroup='old-group', protectedV3Overlap=False, priorReferenceOverlap=True,
                     reviewStatus='ALL_CLASS_REVIEW_REQUIRED')]
        result = annotate_groups(rows, {'a', 'b'})
        self.assertEqual(result[0]['intendedUse'], result[1]['intendedUse'])
        self.assertEqual(result[2]['intendedUse'], 'V2_REVIEW_CANDIDATE')
        self.assertTrue(result[0]['knownAnnotationIssueUnresolved'])
        self.assertFalse(result[1]['knownAnnotationIssueUnresolved'])

    def test_metadata_429_prevents_any_image_requests(self):
        with tempfile.TemporaryDirectory() as directory, patch(
                'training.detection.v2_commons_recovery.download_image') as download:
            report = acquire({'records': [{'id': 'unfetched'}], 'failures': [{'httpStatus': 429}]}, Path(directory))
        self.assertEqual(report['status'], 'SOURCE_429_STOPPED_NO_IMAGE_REQUESTS')
        download.assert_not_called()

    def test_current_flickr_license_conflict_cannot_clear_historical_by(self):
        result = {'status': 'PUBLIC_ATTRIBUTION_VERIFIED', 'canonicalUrl': 'https://flickr.com/photos/x/1',
                  'attribution': {'author_name': 'Creator', 'author_url': 'https://flickr.com/people/x', 'license_id': 2}}
        with tempfile.TemporaryDirectory() as directory, patch(
                'training.detection.v2_lvis_ac_recovery.ROOT', Path(directory)), patch(
                'training.detection.v2_lvis_ac_recovery.resolve_image', return_value=result), patch(
                'training.detection.v2_lvis_ac_recovery.time.sleep'):
            verified, evidence = attribute([{'id': 'coco-1', 'licenseId': 4}], set())
        self.assertEqual(verified, [])
        self.assertEqual(len(evidence), 1)

    def test_flickr_429_does_not_continue_attribution_batch(self):
        with tempfile.TemporaryDirectory() as directory, patch(
                'training.detection.v2_lvis_ac_recovery.ROOT', Path(directory)), patch(
                'training.detection.v2_lvis_ac_recovery.resolve_image', return_value={'pageHttpStatus': 429}) as call, patch(
                'training.detection.v2_lvis_ac_recovery.time.sleep'):
            verified, _ = attribute([{'id': '1'}, {'id': '2'}], set())
        self.assertFalse(verified)
        self.assertEqual(call.call_count, 1)


if __name__ == '__main__':
    unittest.main()
