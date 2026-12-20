"""Synthetic wiring tests, not a PAD evaluation report."""
import sys
import os
import unittest
from pathlib import Path
from unittest.mock import Mock, patch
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

    def test_authorized_demo_reuses_exact_existing_adapter_without_evaluation_claim(self):
        env = dict(NODE_ENV='production', APP_ENV='production', FIXGO_DEPLOYMENT_SCOPE='thesis-demo',
                   FACE_CORE_ENABLED='true', FACE_PAD_MODE='experimental', FACE_PAD_THRESHOLD='0.60',
                   FACE_IDENTITY_THRESHOLD='0.60', FACE_PAD_MODEL_PATH='/missing-test-model')
        p = configured_pad(env)
        self.assertIs(type(p), ThresholdMn3Pad)
        self.assertEqual(p.threshold, .60)
        self.assertFalse(p.capabilities()['padEvaluated'])
        self.assertFalse(p.capabilities()['padExperimentalReady'])
        for patch_values in [dict(FIXGO_DEPLOYMENT_SCOPE='commercial'), dict(FIXGO_DEPLOYMENT_SCOPE='typo'),
                             dict(NODE_ENV='development'), dict(APP_ENV='development'), dict(FACE_CORE_ENABLED='false'),
                             dict(FACE_PAD_MODE='evaluated'), dict(FACE_PAD_THRESHOLD='.59'),
                             dict(FACE_IDENTITY_THRESHOLD='.59'), dict(FACE_PAD_THRESHOLD='nan')]:
            with self.subTest(patch_values=patch_values), self.assertRaises(ValueError):
                configured_pad({**env, **patch_values})

@unittest.skipUnless(os.environ.get('FACE_TEST_MODEL_DIR') and os.environ.get('FIXGO_PAD_TEST_MODEL_PATH'),
                     'explicit existing local artifacts required; no downloads')
class DemoActualModelsTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        from face_models import load_face_models
        cls.models = load_face_models(os.environ['FACE_TEST_MODEL_DIR'])
        if cls.models.error_code:
            raise AssertionError(cls.models.error_code)
        cls.demo_env = dict(NODE_ENV='production', APP_ENV='production', FIXGO_DEPLOYMENT_SCOPE='thesis-demo',
                            FACE_CORE_ENABLED='true', FACE_PAD_MODE='experimental', FACE_PAD_THRESHOLD='0.60',
                            FACE_IDENTITY_THRESHOLD='0.60', FACE_PAD_MODEL_PATH=os.environ['FIXGO_PAD_TEST_MODEL_PATH'])
        cls.demo_pad = configured_pad(cls.demo_env)
        if cls.demo_pad.model.error:
            raise AssertionError(cls.demo_pad.model.error)

    def test_actual_mn3_inference_and_crop_equal_local_not_an_accuracy_claim(self):
        local = configured_pad(dict(FACE_PAD_MODE='experimental', FACE_PAD_THRESHOLD='0.60',
                                    FACE_PAD_MODEL_PATH=os.environ['FIXGO_PAD_TEST_MODEL_PATH']))
        image = np.random.default_rng(7).integers(0, 256, (160, 160, 3), dtype=np.uint8)
        crop = self.demo_pad._crop_face(image, 10.2, 12.7, 100.4, 102.1)
        np.testing.assert_array_equal(crop, local._crop_face(image, 10.2, 12.7, 100.4, 102.1))
        measured_demo, measured_local = self.demo_pad.model.measure(crop), local.model.measure(crop)
        self.assertAlmostEqual(measured_demo.real_score, measured_local.real_score, places=6)
        self.assertAlmostEqual(measured_demo.spoof_score, measured_local.spoof_score, places=6)
        self.assertEqual(self.demo_pad.decide_measurement(measured_demo), local.decide_measurement(measured_local))
        self.assertFalse(self.demo_pad.capabilities()['padEvaluated'])

    def test_actual_sface_inference_and_real_router_reject_nonface_and_unauthorized(self):
        import base64
        import cv2
        from fastapi import FastAPI
        from fastapi.testclient import TestClient
        from face_router import router
        feature = self.models.recognizer.feature(np.random.default_rng(7).integers(0, 255, (112, 112, 3), dtype=np.uint8))
        self.assertEqual(feature.shape, (1, 128))
        self.assertTrue(np.isfinite(feature).all())
        app = FastAPI(); app.include_router(router)
        app.state.face_detector = self.models.detector
        app.state.face_recognizer = self.models.recognizer
        app.state.face_model_version = self.models.model_version
        app.state.face_pad = self.demo_pad
        _, encoded = cv2.imencode('.png', np.zeros((320, 320, 3), dtype=np.uint8))
        photo = 'data:image/png;base64,' + base64.b64encode(encoded).decode()
        with patch.dict(os.environ, {**self.demo_env, 'AI_FACE_SERVICE_TOKEN': 'synthetic-demo-test-token'}), TestClient(app) as client:
            self.assertEqual(client.get('/ai/face-capabilities').status_code, 401)
            headers = {'x-face-service-token': 'synthetic-demo-test-token'}
            caps = client.get('/ai/face-capabilities', headers=headers).json()
            self.assertTrue(caps['identityModelReady'])
            self.assertTrue(caps['padExperimentalReady'])
            self.assertFalse(caps['padEvaluated'])
            for path in ['/ai/face-enroll', '/ai/face-verify']:
                result = client.post(path, headers=headers, json=dict(workerId='synthetic', sessionId='synthetic',
                    templateVersion=1, modelVersion=self.models.model_version, templateEmbedding=[.125] * 128, photo=photo)).json()
                self.assertFalse(result['verified'])
                self.assertNotIn('embedding', result)
                self.assertEqual(result['errorCode'], 'NO_FACE')


if __name__=='__main__':unittest.main()
