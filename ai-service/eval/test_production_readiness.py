"""Deployment gates using synthetic state; never claims model accuracy."""
import unittest
from types import SimpleNamespace
from unittest.mock import patch
from unittest.mock import Mock
from production_readiness import readiness
from pad_mn3 import VERSION


class ProductionReadinessTests(unittest.TestCase):
    def demo_env(self):
        return dict(NODE_ENV='production', APP_ENV='production', FIXGO_DEPLOYMENT_SCOPE='thesis-demo',
                    FACE_CORE_ENABLED='true', FACE_PAD_MODE='experimental', FACE_PAD_THRESHOLD='0.60',
                    FACE_IDENTITY_THRESHOLD='0.60', MULTISERVICE_OBSERVER_ENABLED='false')

    def demo_state(self):
        caps = dict(padEvaluated=False, padExperimentalReady=True, padMode='experimental',
                    padThreshold=.60, padModelVersion=VERSION, padErrorCode=None)
        return SimpleNamespace(models_status={key: True for key in
                               ('clip', 'yolo_cls', 'opencv_cv', 'face_detector', 'face_recognizer')},
                               face_pad=Mock(capabilities=Mock(return_value=caps)))

    def test_missing_models_never_ready(self):
        self.assertEqual(readiness(SimpleNamespace(), {})['status'], 'not_ready')

    @patch('recommendation.catalog_manager.get_catalog_state', return_value={'source': 'backend', 'targets': {'real': {}}})
    def test_observer_flag_cannot_claim_serving_model(self, _catalog):
        state = SimpleNamespace(models_status={key: True for key in
                                ('clip', 'yolo_cls', 'opencv_cv', 'face_detector', 'face_recognizer')})
        result = readiness(state, {'MULTISERVICE_OBSERVER_ENABLED': 'true', 'FACE_CORE_ENABLED': 'true'})
        self.assertEqual(result['status'], 'not_ready')
        self.assertFalse(result['checks']['observer_serving_integration'])
        self.assertFalse(result['checks']['pad_approved'])

    @patch('recommendation.catalog_manager.get_catalog_state', return_value={'source': 'backend', 'targets': {'catalog-entry': {}}})
    def test_research_observer_excluded_but_required_pad_stays_blocked(self, _catalog):
        state = SimpleNamespace(models_status={key: True for key in
                                ('clip', 'yolo_cls', 'opencv_cv', 'face_detector', 'face_recognizer')})
        result = readiness(state, {'MULTISERVICE_OBSERVER_ENABLED': 'false', 'FACE_CORE_ENABLED': 'true'})
        self.assertNotIn('observer_serving_integration', result['checks'])
        self.assertFalse(result['checks']['pad_approved'])
        self.assertEqual(result['status'], 'not_ready')

    @patch('recommendation.catalog_manager.get_catalog_state', return_value={'source': 'static_fallback', 'targets': {'synthetic': {}}})
    def test_static_catalog_is_not_production_evidence(self, _catalog):
        result = readiness(SimpleNamespace(), {'MULTISERVICE_OBSERVER_ENABLED': 'false'})
        self.assertFalse(result['checks']['backend_catalog'])

    @patch('recommendation.catalog_manager.get_catalog_state', return_value={'source': 'backend', 'targets': {'entry': {}}})
    def test_demo_ready_is_truthful_and_commercial_still_blocked(self, _catalog):
        state = self.demo_state()
        result = readiness(state, self.demo_env())
        self.assertEqual(result['status'], 'ready')
        self.assertFalse(result['padEvaluated'])
        self.assertEqual(result['padEvaluationStatus'], 'NOT_EVALUATED')
        self.assertEqual(result['deploymentScope'], 'thesis-demo')
        self.assertTrue(result['checks']['pad_experimental_ready'])
        commercial = readiness(state, {**self.demo_env(), 'FIXGO_DEPLOYMENT_SCOPE': 'commercial'})
        self.assertEqual(commercial['status'], 'not_ready')
        self.assertFalse(commercial['checks']['pad_approved'])

    @patch('recommendation.catalog_manager.get_catalog_state', return_value={'source': 'backend', 'targets': {'entry': {}}})
    def test_demo_model_errors_and_contract_mismatches_never_ready(self, _catalog):
        for mutation in [dict(padExperimentalReady=False), dict(padEvaluated=True), dict(padThreshold=.59),
                         dict(padModelVersion='wrong'), dict(padErrorCode='PAD_TIMEOUT'), dict(padMode='evaluated')]:
            state = self.demo_state()
            caps = state.face_pad.capabilities.return_value
            caps.update(mutation)
            self.assertEqual(readiness(state, self.demo_env())['status'], 'not_ready')
        state = self.demo_state(); state.face_pad.capabilities.side_effect = RuntimeError('private detail')
        result = readiness(state, self.demo_env())
        self.assertEqual(result['status'], 'not_ready')
        self.assertEqual(result['padErrorCode'], 'PAD_PROVIDER_ERROR')
        state = self.demo_state(); state.models_status['face_recognizer'] = False
        self.assertEqual(readiness(state, self.demo_env())['status'], 'not_ready')

    @patch('recommendation.catalog_manager.get_catalog_state', return_value={'source': 'backend', 'targets': {'entry': {}}})
    def test_demo_wrong_scope_threshold_and_disabled_face_never_ready(self, _catalog):
        for mutation in [dict(FIXGO_DEPLOYMENT_SCOPE='typo'), dict(FACE_PAD_THRESHOLD='.59'),
                         dict(FACE_CORE_ENABLED='false'), dict(NODE_ENV='development')]:
            result = readiness(self.demo_state(), {**self.demo_env(), **mutation})
            self.assertEqual(result['status'], 'not_ready')
            self.assertFalse(result['checks']['deployment_policy'])


if __name__ == '__main__':
    unittest.main()
