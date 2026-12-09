"""Regression coverage for class-aware fixed-threshold matching."""
import unittest
from types import SimpleNamespace
from training.detection.operating_metrics import summarize
from training.detection.comparison_retrieval import detection_targets, retrieval_row, retrieval_summary
from training.detection.evaluation_inputs import validate_evaluation


class DetectionMetricsTests(unittest.TestCase):
    def row(self, classes, boxes, scores):
        return {'truth': [{'className': 'sink', 'xywh': [.5, .5, .4, .4]}],
                'boxes': boxes, 'classes': classes, 'scores': scores,
                'negative': False, 'latencyMs': 1}

    def test_wrong_class_overlap_is_false_positive_and_false_negative(self):
        row = self.row(['faucet'], [[.3, .3, .7, .7]], [.9])
        result = summarize([row], .35)
        self.assertEqual([result[k] for k in ['truePositives', 'falsePositives', 'falseNegatives']], [0, 1, 1])

    def test_high_confidence_detection_claims_truth_first(self):
        row = self.row(['sink', 'sink'], [[.3, .3, .6, .6], [.3, .3, .7, .7]], [.4, .9])
        result = summarize([row], .35)
        self.assertEqual(result['truePositives'], 1)
        self.assertEqual(result['falsePositives'], 1)

    def test_class_filter_preserves_correct_detection(self):
        row = self.row(['faucet', 'sink'], [[.3, .3, .7, .7]] * 2, [.9, .8])
        self.assertEqual(summarize([row], .35, 'sink')['f1'], 1)

    def test_target_ranking_collapses_duplicate_boxes(self):
        class Values(list):
            def tolist(self):
                return list(self)
        result = SimpleNamespace(boxes=SimpleNamespace(
            cls=Values([0, 0, 1]), conf=Values([.6, .9, .8])))
        ranked = detection_targets(result, {0: 'sink', 1: 'faucet'},
                                   {'sink': {'target-sink'}, 'faucet': {'target-faucet'}})
        self.assertEqual(ranked, ['target-sink', 'target-faucet'])

    def test_shared_topk_and_ood_definitions(self):
        rows = [retrieval_row({'id': 'a', 'negative': False}, ['wrong', 'sink'], {'sink'}, 1),
                retrieval_row({'id': 'b', 'negative': True}, ['wrong'], set(), 1)]
        summary = retrieval_summary(rows)
        self.assertEqual(summary['top1TargetHitRate'], 0)
        self.assertEqual(summary['top3TargetHitRate'], 1)
        self.assertEqual(summary['oodFalseAcceptanceRate'], 1)

    def test_review_policy_cannot_open_historical_test_as_final_holdout(self):
        with self.assertRaisesRegex(ValueError, 'FRESH_HOLDOUT_REQUIRED'):
            validate_evaluation(None, None, {}, {'finalEvaluationAllowed': False})


if __name__ == '__main__':
    unittest.main()
