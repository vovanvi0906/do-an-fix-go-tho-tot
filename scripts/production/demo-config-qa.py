#!/usr/bin/env python3
"""Focused demo config tests. Uses existing models/images only; never starts services."""
import argparse
import base64
import copy
import importlib.util
import json
import os
from pathlib import Path
import secrets
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('private_inputs', ROOT / 'scripts/production/validate-inputs.py')
inputs = importlib.util.module_from_spec(spec)
spec.loader.exec_module(inputs)
MODEL_BUNDLE = None


class DemoConfigTests(unittest.TestCase):
    def setUp(self):
        # Keep private test inputs out of source; no cleanup of existing laptop data.
        self.work = Path(tempfile.mkdtemp(prefix='fixgo-demo-config-'))
        self.work.chmod(0o700)
        self.backend = inputs.envfile(ROOT / 'deploy/demo/backend.env.example')
        self.ai = inputs.envfile(ROOT / 'deploy/demo/ai.env.example')
        for values in (self.backend, self.ai):
            for key, value in values.items():
                if 'CHANGE_ME' in value:
                    values[key] = 'synthetic-test-only'
        key = base64.b64encode(secrets.token_bytes(32)).decode()
        password = secrets.token_hex(32)
        self.backend.update(DATABASE_URL=f'postgresql://fixgo:{password}@postgres:5432/fixgo',
                            REDIS_URL=f'redis://:{password}@redis:6379', REDIS_PASSWORD=password,
                            JWT_SECRET=secrets.token_hex(32), JWT_REFRESH_SECRET=secrets.token_hex(32),
                            OTP_HASH_SECRET=secrets.token_hex(32), AI_FACE_SERVICE_TOKEN=secrets.token_hex(32),
                            CORS_ORIGINS='https://admin.fixgo.test', BANK_ACCOUNT_ENCRYPTION_KEY=key,
                            FACE_NONCE_KEY_BASE64=key, FACE_TEMPLATE_KEYS_JSON=json.dumps({'v1': key}),
                            FIREBASE_PROJECT_ID='fixgo-isolated-qa')
        self.ai['AI_FACE_SERVICE_TOKEN'] = self.backend['AI_FACE_SERVICE_TOKEN']
        self.config = dict(FIXGO_DEPLOYMENT_SCOPE='thesis-demo', RELEASE_ID='aws-phase2-local-dce7336',
                           BACKEND_ENV_FILE=str(self.work / 'backend.env'), AI_ENV_FILE=str(self.work / 'ai.env'),
                           POSTGRES_PASSWORD_FILE=str(self.work / 'postgres-password'),
                           REDIS_PASSWORD_FILE=str(self.work / 'redis-password'),
                           FIREBASE_CREDENTIAL_FILE=str(self.work / 'firebase.json'),
                           MODEL_WEIGHTS_DIR=str(MODEL_BUNDLE / 'weights'),
                           MODEL_CACHE_DIR=str(MODEL_BUNDLE / 'cache'), API_SITE='https://localhost',
                           DEMO_ALLOWED_CIDRS='127.0.0.1/32 ::1/128', CADDY_BIND_IP='127.0.0.1',
                           HTTP_PORT='18080', HTTPS_PORT='18443')
        for name, value in [('postgres-password', password), ('redis-password', password),
                            ('firebase.json', json.dumps({'type': 'service_account', 'project_id': 'fixgo-isolated-qa'}))]:
            p = self.work / name; p.write_text(value); p.chmod(0o600)
        self.save()

    def save(self):
        for name, values in [('backend.env', self.backend), ('ai.env', self.ai), ('compose.env', self.config)]:
            p = self.work / name
            p.write_text(''.join(f'{key}={value}\n' for key, value in values.items()))
            p.chmod(0o600)

    def render(self, project=None, environment_patch=None):
        self.save()
        env = {key: value for key, value in os.environ.items()
               if key not in self.config and not key.startswith('FIXGO_')}
        env['FIXGO_COMPOSE_ENV'] = str(self.work / 'compose.env')
        if project: env['FIXGO_PROJECT'] = project
        env.update(environment_patch or {})
        return subprocess.run(['bash', '-c', 'source scripts/production/common.sh; compose config --format json'],
                              cwd=ROOT, env=env, capture_output=True, text=True, timeout=20)

    def test_full_demo_private_validation_accepts_empty_evaluated_registry(self):
        inputs.check(self.config)

    def test_commercial_private_validation_still_refuses_unapproved_pad(self):
        self.config['FIXGO_DEPLOYMENT_SCOPE'] = 'commercial'
        for values in (self.backend, self.ai):
            values.update(FIXGO_DEPLOYMENT_SCOPE='commercial', FACE_PAD_MODE='evaluated')
        self.save()
        with self.assertRaisesRegex(ValueError, 'PAD_BLOCKED_DATA'):
            inputs.check(self.config)

    def test_scope_threshold_consent_and_environment_mismatch_rejected(self):
        for target, key, value in [('backend', 'FACE_PAD_THRESHOLD', '.59'), ('ai', 'FACE_IDENTITY_THRESHOLD', '.59'),
                                   ('backend', 'FACE_CORE_ENABLED', 'false'), ('ai', 'FIXGO_DEPLOYMENT_SCOPE', 'commercial'),
                                   ('backend', 'NODE_ENV', 'development'), ('ai', 'APP_ENV', 'development'),
                                   ('backend', 'FACE_BIOMETRIC_CAPTURE_APPROVED', 'false'),
                                   ('backend', 'FACE_CONSENT_VERSION', 'different')]:
            b, a = copy.deepcopy(self.backend), copy.deepcopy(self.ai)
            (b if target == 'backend' else a)[key] = value
            with self.subTest(target=target, key=key), self.assertRaises(ValueError):
                inputs.check_scope(self.config, b, a)

    def test_explicit_narrow_peer_allowlist_required(self):
        for cidrs in ['', '0.0.0.0/0', '::/0', '10.0.0.0/8', 'not-an-ip', '127.0.0.1/24']:
            with self.subTest(cidrs=cidrs), self.assertRaises(ValueError):
                inputs.check_scope({**self.config, 'DEMO_ALLOWED_CIDRS': cidrs}, self.backend, self.ai)
        for site in ['', 'http://demo.fixgo.test', 'https://demo.fixgo.test/api', 'https://*.fixgo.test']:
            with self.subTest(site=site), self.assertRaises(ValueError):
                inputs.check_scope({**self.config, 'API_SITE': site}, self.backend, self.ai)

    def test_secrets_and_keyring_validation_still_applies_to_demo(self):
        for key, value in [('JWT_SECRET', 'short'), ('FACE_NONCE_KEY_BASE64', 'bad'),
                           ('AI_FACE_SERVICE_TOKEN', 'x' * 48), ('FACE_TEMPLATE_KEY_ID', 'missing')]:
            original = self.backend[key]; self.backend[key] = value; self.save()
            with self.subTest(key=key), self.assertRaises((ValueError, KeyError)):
                inputs.check(self.config)
            self.backend[key] = original

    def test_effective_demo_compose_preserves_networks_healthchecks_and_pins(self):
        result = self.render()
        self.assertEqual(result.returncode, 0, 'Compose rendering failed; private values withheld')
        config = json.loads(result.stdout)
        self.assertEqual(config['name'], 'fixgo-demo')
        self.assertEqual({n for n, s in config['services'].items() if s.get('ports')}, {'caddy'})
        self.assertTrue(config['networks']['data']['internal'])
        self.assertTrue(config['networks']['app']['internal'])
        for name in ('backend', 'ai-service'):
            env = config['services'][name]['environment']
            self.assertEqual(env['NODE_ENV'], 'production')
            self.assertEqual(env['APP_ENV'], 'production')
            self.assertEqual(env['FIXGO_DEPLOYMENT_SCOPE'], 'thesis-demo')
            self.assertEqual(env['FACE_PAD_MODE'], 'experimental')
            self.assertEqual(float(env['FACE_PAD_THRESHOLD']), .60)
            self.assertEqual(float(env['FACE_IDENTITY_THRESHOLD']), .60)
        caddy = config['services']['caddy']
        self.assertEqual(caddy['depends_on']['ai-service']['condition'], 'service_healthy')
        self.assertTrue(any(v['source'].endswith('/deploy/demo/Caddyfile') for v in caddy['volumes']))
        self.assertEqual(caddy['environment']['DEMO_ALLOWED_CIDRS'], self.config['DEMO_ALLOWED_CIDRS'])
        for volume in config['services']['ai-service']['volumes']:
            self.assertTrue(volume['read_only'])
        self.assertTrue(all(p['host_ip'] == '127.0.0.1' for p in caddy['ports']))

    def test_commercial_profile_cannot_inherit_demo_override(self):
        self.config['FIXGO_DEPLOYMENT_SCOPE'] = 'commercial'
        result = self.render()
        self.assertEqual(result.returncode, 0)
        config = json.loads(result.stdout)
        self.assertEqual(config['name'], 'fixgo-production')
        self.assertEqual(config['services']['backend']['environment']['FIXGO_DEPLOYMENT_SCOPE'], 'commercial')
        self.assertEqual(config['services']['ai-service']['environment']['FACE_PAD_MODE'], 'evaluated')
        self.assertFalse(any(v['source'].endswith('/deploy/demo/Caddyfile') for v in config['services']['caddy']['volumes']))

    def test_shell_cannot_widen_validated_demo_allowlist(self):
        result = self.render(environment_patch={'DEMO_ALLOWED_CIDRS': '0.0.0.0/0 ::/0',
                                                'FIXGO_DEPLOYMENT_SCOPE': 'commercial'})
        self.assertEqual(result.returncode, 0)
        config = json.loads(result.stdout)
        self.assertEqual(config['name'], 'fixgo-demo')
        self.assertEqual(config['services']['caddy']['environment']['DEMO_ALLOWED_CIDRS'], self.config['DEMO_ALLOWED_CIDRS'])

    def test_wrong_project_and_unknown_scope_refused(self):
        self.assertNotEqual(self.render('fixgo-production').returncode, 0)
        self.config['FIXGO_DEPLOYMENT_SCOPE'] = 'typo'
        self.assertNotEqual(self.render().returncode, 0)
        self.config['FIXGO_DEPLOYMENT_SCOPE'] = 'commercial'
        self.assertNotEqual(self.render('fixgo-demo').returncode, 0)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--model-bundle', type=Path, required=True, help='Existing verified bundle with weights/ and cache/; no downloads')
    args = parser.parse_args()
    MODEL_BUNDLE = args.model_bundle.resolve()
    unittest.main(argv=[__file__], verbosity=2)
