"""Owner-approved thesis demo policy; never an evaluated PAD approval."""
import math

DEMO_SCOPE = 'thesis-demo'


def thesis_demo(environ):
    scope = environ.get('FIXGO_DEPLOYMENT_SCOPE', 'commercial')
    if scope not in ('commercial', DEMO_SCOPE):
        raise ValueError('DEPLOYMENT_SCOPE_INVALID')
    if scope != DEMO_SCOPE:
        return False
    if (environ.get('NODE_ENV') != 'production' or
            environ.get('APP_ENV') != 'production' or
            environ.get('FACE_CORE_ENABLED') != 'true' or
            environ.get('FACE_PAD_MODE') != 'experimental'):
        raise ValueError('THESIS_DEMO_POLICY_INVALID')
    for key in ('FACE_PAD_THRESHOLD', 'FACE_IDENTITY_THRESHOLD'):
        try:
            value = float(environ.get(key, ''))
        except (ValueError, TypeError):
            raise ValueError('THESIS_DEMO_THRESHOLD_INVALID') from None
        if not math.isfinite(value) or value != .60:
            raise ValueError('THESIS_DEMO_THRESHOLD_INVALID')
    return True
