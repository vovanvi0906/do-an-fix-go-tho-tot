"""Report deployment readiness independently of the legacy /health liveness route."""
import os
from demo_scope import thesis_demo
from pad_mn3 import VERSION


def readiness(state, environ=None):
    env = os.environ if environ is None else environ
    loaded = getattr(state, 'models_status', {})
    checks = {key: loaded.get(key) is True for key in
              ('clip', 'yolo_cls', 'opencv_cv', 'face_detector', 'face_recognizer')}
    try:
        demo = thesis_demo(env)
        checks['deployment_policy'] = True
    except ValueError:
        demo = False
        checks['deployment_policy'] = False
    from recommendation.catalog_manager import get_catalog_state
    catalog = get_catalog_state()
    checks['backend_catalog'] = catalog.get('source') == 'backend' and bool(catalog.get('targets'))
    if env.get('OBJECT_DETECTOR_ENABLED') == 'true':
        checks['object_detector'] = getattr(state, 'object_detector_status', '') == 'READY'
    if env.get('MULTISERVICE_OBSERVER_ENABLED', 'true') == 'true':
        # Baseline defines the loader but never calls it from the serving pipeline.
        # Do not silently load an unused model and advertise it as serving traffic.
        checks['observer_serving_integration'] = False
    caps = {}
    if env.get('FACE_CORE_ENABLED') == 'true':
        pad = getattr(state, 'face_pad', None)
        try:
            caps = pad.capabilities() if pad is not None else {}
        except Exception:
            caps = {'padErrorCode': 'PAD_PROVIDER_ERROR'}
        if demo:
            checks['pad_experimental_ready'] = (
                caps.get('padExperimentalReady') is True and
                caps.get('padEvaluated') is False and caps.get('padMode') == 'experimental' and
                caps.get('padThreshold') == .60 and caps.get('padModelVersion') == VERSION and
                caps.get('padErrorCode') is None)
        else:
            checks['pad_approved'] = caps.get('padEvaluated') is True
    return {'status': 'ready' if all(checks.values()) else 'not_ready', 'checks': checks,
            'deploymentScope': env.get('FIXGO_DEPLOYMENT_SCOPE', 'commercial'),
            'padEvaluated': caps.get('padEvaluated') is True,
            'padMode': caps.get('padMode', 'evaluated'),
            'padThreshold': caps.get('padThreshold'),
            'padErrorCode': caps.get('padErrorCode'),
            'padEvaluationStatus': 'EVALUATED' if caps.get('padEvaluated') is True else 'NOT_EVALUATED'}
