"""Synthetic wiring tests, not a PAD evaluation report."""
import sys
import unittest
from pathlib import Path
from unittest.mock import Mock
import numpy as np
sys.path.insert(0,str(Path(__file__).parents[1]))
from face_pad import ThresholdMn3Pad, configured_pad
from pad_mn3 import Measurement, VERSION
from eval.test_face_research import Detector

class ThresholdTests(unittest.TestCase):
    def provider(self, real=.9):
        model=Mock(error=None)
        model.measure.return_value=Measurement(real,1-real)
        return ThresholdMn3Pad('/unused',.85,model=model)
    def test_real_model_decision_is_not_evaluation_approval(self):
        p=self.provider()
        self.assertTrue(p.capabilities()['padExperimentalReady'])
        self.assertFalse(p.capabilities()['padEvaluated'])
        self.assertIsNone(p.capabilities()['padEvaluationReference'])
        result=p.assess((np.zeros((160,160,3),dtype=np.uint8),Detector()))
        self.assertEqual(result.decision,'PASS')
        self.assertEqual(result.model_version,VERSION)
        self.assertEqual(p.model.measure.call_args.args[0].shape,(128,128,3))
    def test_low_spoof_and_invalid_scores_never_pass(self):
        self.assertEqual(self.provider(.2).decide_measurement(Measurement(.2,.8)).decision,'FAIL')
        self.assertEqual(self.provider().decide_measurement(Measurement(float('nan'),.1)).decision,'INCONCLUSIVE')
    def test_revised_experimental_boundary_keeps_lower_scores_rejected(self):
        # Numeric regression only; this is not a PAD accuracy evaluation.
        p=ThresholdMn3Pad('/unused',.80,model=Mock(error=None))
        self.assertEqual(p.decide_measurement(Measurement(.83206,.16794)).decision,'PASS')
        self.assertEqual(p.decide_measurement(Measurement(.80,.20)).decision,'PASS')
        self.assertEqual(p.decide_measurement(Measurement(.799,.201)).decision,'FAIL')
        self.assertEqual(p.decide_measurement(Measurement(.2,.8)).decision,'FAIL')
        self.assertFalse(p.capabilities()['padEvaluated'])
    def test_experimental_threshold_sixty_accepts_indoor_real_and_rejects_spoof(self):
        p=ThresholdMn3Pad('/unused',.60,model=Mock(error=None))
        self.assertEqual(p.decide_measurement(Measurement(.65,.35)).decision,'PASS')
        self.assertEqual(p.decide_measurement(Measurement(.60,.40)).decision,'PASS')
        self.assertEqual(p.decide_measurement(Measurement(.599,.401)).decision,'FAIL')
        self.assertEqual(p.decide_measurement(Measurement(.2,.8)).decision,'FAIL')
        self.assertEqual(configured_pad({'FACE_PAD_MODEL_PATH':'/unused','FACE_PAD_MODE':'experimental'}).threshold,.60)
    def test_experimental_crop_matches_upstream_expansion_without_mutating_evaluated(self):
        import cv2
        img=np.random.default_rng(3).integers(0,256,(160,160,3),dtype=np.uint8)
        p=self.provider()
        self.assertEqual(p.assess((img,Detector())).decision,'PASS')
        # Detector yields (10.2, 12.7, 100.4, 102.1) -> expanded (1.1, 1.05) + INTER_CUBIC
        expected=cv2.resize(img[10:118,5:116],(128,128),interpolation=cv2.INTER_CUBIC)
        np.testing.assert_array_equal(p.model.measure.call_args.args[0],expected)
    def test_missing_model_and_exceptions_do_not_pass(self):
        p=self.provider();p.model.error='PAD_MODEL_MISSING'
        self.assertFalse(p.capabilities()['padExperimentalReady'])
        self.assertEqual(p.assess((None,None)).decision,'NOT_EVALUATED')
        p.model.error=None;p.model.measure.side_effect=RuntimeError('timeout')
        self.assertEqual(p.assess((np.zeros((160,160,3),dtype=np.uint8),Detector())).decision,'INCONCLUSIVE')
    def test_invalid_thresholds_and_production_rejected(self):
        for t in [0,1,float('nan'),True]:
            with self.assertRaises(ValueError):ThresholdMn3Pad('/unused',t,model=Mock(error=None))
        with self.assertRaisesRegex(ValueError,'PRODUCTION'):
            configured_pad({'FACE_PAD_MODEL_PATH':'/unused','FACE_PAD_MODE':'experimental','APP_ENV':'production'})
if __name__=='__main__':unittest.main()
