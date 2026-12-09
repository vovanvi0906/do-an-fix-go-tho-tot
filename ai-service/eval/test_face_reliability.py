"""Protocol regression fixtures: synthetic scores, not biometric quality evidence."""
import sys
from pathlib import Path
import unittest
sys.path.insert(0, str(Path(__file__).parent))
from face_reliability import split_subjects, pairs_for, metrics, select_threshold, roc, cluster_ci


class ReliabilityProtocolTests(unittest.TestCase):
    def sample(self, sample, subject, split='calibration'):
        return dict(sample_id=sample, subject_id=subject, split=split)

    def row(self, label, score, a='S1', b='S2'):
        return dict(label=label, score=score, subject_a=a, subject_b=b)

    def test_cross_identity_near_duplicates_cannot_leak_between_splits(self):
        samples = [self.sample(f'i{k}', f'S{k}') for k in range(8)]
        splits = split_subjects(samples, [dict(a='i0', b='i1')])
        self.assertEqual(splits['S0'], splits['S1'])
        self.assertEqual(set(splits.values()), {'calibration', 'test'})
        self.assertEqual(splits, split_subjects(samples, [dict(a='i0', b='i1')]))

    def test_unusable_connected_dataset_is_blocked(self):
        with self.assertRaisesRegex(ValueError, 'INSUFFICIENT'):
            split_subjects([self.sample('a', 'S1'), self.sample('b', 'S2')], [dict(a='a', b='b')])

    def test_pairs_exclude_self_reversal_cross_split_and_duplicate(self):
        samples = [self.sample('a', 'S1'), self.sample('b', 'S1'), self.sample('c', 'S2'), self.sample('d', 'S3', 'test')]
        pairs = list(pairs_for(samples, {('a', 'b')}))
        self.assertEqual({(r['a'], r['b']) for r in pairs}, {('a', 'c'), ('b', 'c')})
        self.assertTrue(all(r['label'] == 'impostor' for r in pairs))

    def test_acquisition_separate_from_matcher_fnmr(self):
        rows = [self.row('genuine', .8), self.row('genuine', .2), self.row('genuine', None), self.row('impostor', .8)]
        m = metrics(rows, .6)
        self.assertEqual(m['fnmr']['rate'], .5)
        self.assertEqual(m['operational_genuine_rejection']['rate'], 2/3)
        self.assertEqual(m['acquisition_failure']['rate'], .25)
        self.assertEqual(m['fmr']['rate'], 1.)

    def test_empty_scores_never_become_zero_error(self):
        m = metrics([self.row('genuine', None)], .6)
        self.assertIsNone(m['fnmr']['rate'])
        self.assertIsNone(m['fmr']['rate'])
        self.assertEqual(m['operational_genuine_rejection']['rate'], 1.)

    def test_calibration_threshold_respects_ties_and_sample_size(self):
        rows = [self.row('impostor', .4)] * 100
        threshold = select_threshold(rows, .01)
        self.assertGreater(threshold, .4)
        self.assertIsNone(select_threshold(rows, .001))
        self.assertIsNone(select_threshold([], .01))

    def test_roc_boundary_ties_and_insufficient_data(self):
        rows = [self.row('genuine', .5), self.row('impostor', .5)]
        result = roc(rows)
        self.assertEqual(result['eer']['rate'], .5)
        self.assertEqual(result['curve'][0]['fmr'], 1.)
        self.assertEqual(result['curve'][-1]['fmr'], 0.)
        self.assertEqual(roc([])['status'], 'INSUFFICIENT_SCORED_PAIRS')

    def test_subject_bootstrap_is_deterministic_not_pair_independent(self):
        rows = [self.row('genuine', .8, 'S1', 'S1'), self.row('genuine', .2, 'S2', 'S2')]
        a = cluster_ci(rows, .6, 'genuine', repetitions=100)
        self.assertEqual(a, cluster_ci(rows, .6, 'genuine', repetitions=100))
        self.assertEqual(a['subjects'], 2)
        self.assertEqual(a['ci95'], [0., 1.])
        self.assertIsNone(cluster_ci([], .6, 'impostor'))


if __name__ == '__main__':
    unittest.main()
