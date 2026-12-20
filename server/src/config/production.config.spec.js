import { validateProduction, socketOptions, thesisDemoScope } from './production.config';
import { faceCoreConfig } from '../modules/workers/face/face-core.config';

const production = () => ({ NODE_ENV: 'production', DATABASE_URL: 'postgresql://private',
  REDIS_URL: 'redis://private', REDIS_HOST: 'redis', REDIS_PASSWORD: 'private',
  JWT_SECRET: 'a'.repeat(48), JWT_REFRESH_SECRET: 'b'.repeat(48),
  AI_SERVICE_URL: 'http://ai-service:8000', CORS_ORIGINS: 'https://admin.fixgo.test' });

test('production refuses default or missing secrets before startup', () => {
  for (const patch of [{ JWT_SECRET: '' }, { JWT_SECRET: 'super-secret' },
    { JWT_REFRESH_SECRET: 'a'.repeat(48) }, { REDIS_PASSWORD: 'CHANGE_ME' }]) {
    expect(() => validateProduction({ ...production(), ...patch })).toThrow();
  }
  expect(() => validateProduction(production())).not.toThrow();
});

test('production refuses experimental PAD and broad/non-HTTPS browser origins', () => {
  for (const patch of [{ FACE_PAD_MODE: 'experimental' }, { CORS_ORIGINS: '*' },
    { CORS_ORIGINS: 'http://admin.fixgo.test' }, { CORS_ORIGINS: 'https://admin.fixgo.test/path' }]) {
    expect(() => validateProduction({ ...production(), ...patch })).toThrow();
  }
});

test('Socket.IO origin policy covers WebSocket handshakes and native apps', () => {
  const options = socketOptions(production());
  for (const [origin, allowed] of [[undefined, true], ['https://admin.fixgo.test', true], ['https://evil.test', false]]) {
    const callback = jest.fn();
    options.allowRequest({ headers: { origin } }, callback);
    expect(callback).toHaveBeenCalledWith(null, allowed);
  }
});

test('development still permits local configuration', () => {
  expect(() => validateProduction({ NODE_ENV: 'development' })).not.toThrow();
  expect(socketOptions({ NODE_ENV: 'development' }).cors.origin).toBe(true);
});

const demo = () => ({ ...production(), APP_ENV: 'production', FIXGO_DEPLOYMENT_SCOPE: 'thesis-demo',
  FACE_CORE_ENABLED: 'true', FACE_PAD_MODE: 'experimental', FACE_PAD_THRESHOLD: '0.60',
  FACE_IDENTITY_THRESHOLD: '0.60', FACE_BIOMETRIC_CAPTURE_APPROVED: 'true', FACE_CONSENT_VERSION: 'experimental-v1' });

test('explicit restricted demo retains production protections and exact local Face policy', () => {
  expect(thesisDemoScope(demo())).toBe(true);
  expect(() => validateProduction(demo())).not.toThrow();
  expect(socketOptions(demo()).cors.origin).toEqual(['https://admin.fixgo.test']);
  const saved = process.env;
  try {
    process.env = { ...saved, ...demo() };
    expect(faceCoreConfig()).toMatchObject({ experimentalPad: true, enabled: true, padThreshold: .60,
      threshold: .60, captureApproved: true, consentVersion: 'experimental-v1' });
    process.env.FIXGO_DEPLOYMENT_SCOPE = 'commercial';
    expect(faceCoreConfig().experimentalPad).toBe(false);
    expect(() => validateProduction(process.env)).toThrow('forbidden');
  } finally { process.env = saved; }
});

test.each([
  { FIXGO_DEPLOYMENT_SCOPE: 'staging' }, { NODE_ENV: 'development' }, { APP_ENV: 'development' },
  { FACE_PAD_MODE: 'evaluated' }, { FACE_CORE_ENABLED: 'false' }, { FACE_PAD_THRESHOLD: '0.59' },
  { FACE_PAD_THRESHOLD: 'NaN' }, { FACE_IDENTITY_THRESHOLD: '0.59' },
  { FACE_BIOMETRIC_CAPTURE_APPROVED: 'false' }, { FACE_CONSENT_VERSION: 'different' },
  { JWT_SECRET: 'short' }, { CORS_ORIGINS: '*' },
])('demo refuses policy/security mismatch %j', patch => {
  expect(() => validateProduction({ ...demo(), ...patch })).toThrow();
});
