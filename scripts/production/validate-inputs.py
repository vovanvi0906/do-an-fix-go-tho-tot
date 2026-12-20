#!/usr/bin/env python3
"""Validate private inputs without printing values or contacting external services."""
import base64
import argparse
import ipaddress
import json
import re
import stat
import sys
from pathlib import Path
from urllib.parse import urlparse, unquote
from importlib.util import spec_from_file_location, module_from_spec

ROOT = Path(__file__).resolve().parents[2]


def deployment_scope(config):
    scope = config.get('FIXGO_DEPLOYMENT_SCOPE', 'commercial')
    if scope not in ('commercial', 'thesis-demo'):
        raise ValueError('Unknown deployment scope')
    return scope


def check_scope(config, backend, ai):
    scope = deployment_scope(config)
    if any(deployment_scope(values) != scope for values in (backend, ai)):
        raise ValueError('Deployment scope mismatch')
    if any(values.get('FACE_CORE_ENABLED') != 'true' for values in (backend, ai)):
        raise ValueError('Do not disable required Face Core to pass deployment')
    if any(values.get('NODE_ENV') != 'production' for values in (backend, ai)) or ai.get('APP_ENV') != 'production':
        raise ValueError('Deployment must preserve production hardening')
    if scope == 'commercial':
        if any(values.get('FACE_PAD_MODE') != 'evaluated' for values in (backend, ai)):
            raise ValueError('Only evaluated PAD is permitted commercially')
        return scope
    spec = spec_from_file_location('demo_scope', ROOT / 'ai-service/demo_scope.py')
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    for values in (backend, ai):
        module.thesis_demo(values)
    if backend.get('FACE_BIOMETRIC_CAPTURE_APPROVED') != 'true' or backend.get('FACE_CONSENT_VERSION') != 'experimental-v1':
        raise ValueError('Existing consent policy and approved demo capture required')
    site = config.get('API_SITE', '')
    address = urlparse(site if '://' in site else 'https://' + site)
    if (address.scheme != 'https' or not address.hostname or address.username or address.password or
            address.path or address.query or address.fragment or
            not re.fullmatch(r'[A-Za-z0-9.-]+', address.hostname)):
        raise ValueError('Demo requires an HTTPS hostname, never explicit HTTP or a path')
    cidrs = config.get('DEMO_ALLOWED_CIDRS', '').split()
    if not cidrs:
        raise ValueError('Explicit demo access allowlist required')
    for value in cidrs:
        network = ipaddress.ip_network(value, strict=True)
        if network.prefixlen < (24 if network.version == 4 else 64):
            raise ValueError('Use specific demo client/VPN CIDRs (IPv4 /24+, IPv6 /64+)')
    return scope


def envfile(path):
    result = {}
    for line in Path(path).read_text().splitlines():
        line = line.strip()
        if not line or line.startswith('#'):
            continue
        key, sep, value = line.partition('=')
        if not sep or not re.fullmatch(r'[A-Z][A-Z0-9_]*', key):
            raise ValueError('Only literal KEY=value env files supported; no shell expansion')
        if value[:1] in ('"', "'") and value[-1:] == value[:1]:
            value = value[1:-1]
        if '$' in value or '`' in value:
            raise ValueError('Use literal values without interpolation in private env files')
        result[key] = value
    return result


def check(config):
    backend = envfile(config['BACKEND_ENV_FILE'])
    ai = envfile(config['AI_ENV_FILE'])
    scope = check_scope(config, backend, ai)
    for values in [config, backend, ai]:
        for key, value in values.items():
            if re.search(r'CHANGE_ME|REPLACE_ME|example\.(com|invalid)', value, re.I):
                raise ValueError('Unconfigured placeholder: ' + key)
    for name in ['BACKEND_ENV_FILE', 'AI_ENV_FILE', 'POSTGRES_PASSWORD_FILE', 'REDIS_PASSWORD_FILE', 'FIREBASE_CREDENTIAL_FILE']:
        path = Path(config[name])
        if not path.is_file():
            raise ValueError('Missing private file: ' + name)
        maxmode = 0o644 if name == 'FIREBASE_CREDENTIAL_FILE' else 0o600
        if stat.S_IMODE(path.stat().st_mode) & ~maxmode:
            raise ValueError('Unsafe private file permissions: ' + name)
    for key in ['JWT_SECRET', 'JWT_REFRESH_SECRET', 'OTP_HASH_SECRET', 'AI_FACE_SERVICE_TOKEN']:
        if len(backend.get(key, '')) < 32:
            raise ValueError('Missing/short secret: ' + key)
    if backend['JWT_SECRET'] == backend['JWT_REFRESH_SECRET']:
        raise ValueError('JWT secrets must differ')
    for key in ['BANK_ACCOUNT_ENCRYPTION_KEY', 'FACE_NONCE_KEY_BASE64']:
        if len(base64.b64decode(backend[key], validate=True)) != 32:
            raise ValueError('Expected base64 32-byte key: ' + key)
    keys = json.loads(backend['FACE_TEMPLATE_KEYS_JSON'])
    if backend['FACE_TEMPLATE_KEY_ID'] not in keys or any(len(base64.b64decode(v, validate=True)) != 32 for v in keys.values()):
        raise ValueError('Invalid face template keyring')
    postgres = Path(config['POSTGRES_PASSWORD_FILE']).read_text().strip()
    redis = Path(config['REDIS_PASSWORD_FILE']).read_text().strip()
    if any(not re.fullmatch(r'[a-fA-F0-9]{48,}', value) for value in [postgres, redis]):
        raise ValueError('Use >=24 random bytes encoded as hex for database/Redis passwords')
    dburl, redisurl = urlparse(backend['DATABASE_URL']), urlparse(backend['REDIS_URL'])
    if (dburl.hostname, dburl.path, unquote(dburl.password or '')) != ('postgres', '/fixgo', postgres):
        raise ValueError('DATABASE_URL must match dedicated production database and password file')
    if redisurl.hostname != 'redis' or unquote(redisurl.password or '') != redis or backend.get('REDIS_PASSWORD') != redis:
        raise ValueError('Both Redis connection styles must match password file')
    if backend['AI_FACE_SERVICE_TOKEN'] != ai.get('AI_FACE_SERVICE_TOKEN'):
        raise ValueError('Internal AI token mismatch')
    firebase = json.loads(Path(config['FIREBASE_CREDENTIAL_FILE']).read_text())
    if firebase.get('project_id') != backend.get('FIREBASE_PROJECT_ID') or firebase.get('type') != 'service_account':
        raise ValueError('Firebase service account project mismatch')
    root = ROOT
    inventory = json.loads((root / 'docs/aws-production-deployment/evidence/model-artifacts.json').read_text())
    import hashlib
    for row in inventory['artifacts']:
        if not row['required'] or row['path'].startswith('weights/multiservice-observer-'):
            continue
        kind, relative = row['path'].split('/', 1)
        target = Path(config['MODEL_WEIGHTS_DIR'] if kind == 'weights' else config['MODEL_CACHE_DIR']) / relative
        if not target.is_file():
            raise ValueError('Missing required model artifact: ' + row['path'])
        value = hashlib.sha256()
        with target.open('rb') as stream:
            for chunk in iter(lambda: stream.read(1024 * 1024), b''):
                value.update(chunk)
        if value.hexdigest() != row['sha256']:
            raise ValueError('Model artifact checksum mismatch: ' + row['path'])
    # Policy comes from source, never a mutable environment approval flag.
    spec = spec_from_file_location('pad_policy', root / 'ai-service/pad_policy.py')
    policy = module_from_spec(spec)
    sys.modules[spec.name] = policy
    spec.loader.exec_module(policy)
    if ai.get('MULTISERVICE_OBSERVER_ENABLED') != 'false':
        raise ValueError('OBSERVER_RESEARCH_ONLY: production object flow excludes unapproved observer')
    if scope == 'commercial' and not policy.APPROVED_EVALUATIONS:
        raise ValueError('PAD_BLOCKED_DATA: evaluated PAD approval registry is empty')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--print-scope', action='store_true', help='Print only the validated scope name; no private values')
    parser.add_argument('config')
    args = parser.parse_args()
    try:
        config = envfile(args.config)
        scope = deployment_scope(config)
        if args.print_scope:
            print(scope)
            sys.exit(0)
        if stat.S_IMODE(Path(args.config).stat().st_mode) & 0o077:
            raise ValueError('Private compose.env must have mode 0600')
        check(config)
    except (ValueError, KeyError, OSError, IndexError):
        # No raw exceptions: malformed JSON/URLs can include secret values.
        print('STOP: private input, artifact or AI policy validation failed. Review runbook blockers; values withheld.', file=sys.stderr)
        sys.exit(1)
