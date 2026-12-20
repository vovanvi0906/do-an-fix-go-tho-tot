jest.mock('firebase-admin/app', () => ({
  cert: jest.fn(),
  getApps: jest.fn(),
  initializeApp: jest.fn(),
}));
jest.mock('firebase-admin/auth', () => ({ getAuth: jest.fn() }));
jest.mock('fs', () => ({ existsSync: jest.fn(), readFileSync: jest.fn() }));

const originalEnv = { ...process.env };
let sdk, fs, load, log, warn, error;
beforeEach(() => {
  jest.resetModules();
  process.env = { ...originalEnv, FIREBASE_PROJECT_ID: 'synthetic-project' };
  delete process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  delete process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  sdk = require('firebase-admin/app');
  fs = require('fs');
  sdk.getApps.mockReturnValue([]);
  sdk.cert.mockReturnValue({ kind: 'certificate' });
  sdk.initializeApp.mockImplementation((options) => ({ options }));
  fs.existsSync.mockReturnValue(false);
  load = () => require('./firebase.config');
  log = jest.spyOn(console, 'log').mockImplementation(() => {});
  warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  error = jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  process.env = { ...originalEnv };
  jest.restoreAllMocks();
});

it('uses the modular certificate API for inline credentials without ADC fallback', () => {
  const value = {
    project_id: 'synthetic-project',
    private_key: 'SYNTHETIC-NOT-A-KEY',
  };
  process.env.FIREBASE_SERVICE_ACCOUNT_KEY = JSON.stringify(value);
  const app = load().getFirebaseAdmin();
  expect(sdk.cert).toHaveBeenCalledWith(value);
  expect(app.options).toEqual({
    credential: { kind: 'certificate' },
    projectId: 'synthetic-project',
  });
  expect(sdk.initializeApp).toHaveBeenCalledTimes(1);
});

it('loads the configured service-account file through cert', () => {
  process.env.FIREBASE_SERVICE_ACCOUNT_PATH = '/synthetic/credential.json';
  fs.existsSync.mockImplementation((p) => p === '/synthetic/credential.json');
  fs.readFileSync.mockReturnValue('{"project_id":"synthetic-project"}');
  const app = load().getFirebaseAdmin();
  expect(sdk.cert).toHaveBeenCalledWith({ project_id: 'synthetic-project' });
  expect(app.options.credential).toEqual({ kind: 'certificate' });
});

it('reuses an existing app through getApps', () => {
  const existing = { name: 'synthetic-existing-app' };
  sdk.getApps.mockReturnValue([existing]);
  expect(load().getFirebaseAdmin()).toBe(existing);
  expect(sdk.cert).not.toHaveBeenCalled();
  expect(sdk.initializeApp).not.toHaveBeenCalled();
});

it('caches the initialized app', () => {
  const config = load();
  expect(config.getFirebaseAdmin()).toBe(config.getFirebaseAdmin());
  expect(sdk.initializeApp).toHaveBeenCalledTimes(1);
});

it('preserves the existing project-only fallback when no credential exists', () => {
  expect(load().getFirebaseAdmin().options).toEqual({
    projectId: 'synthetic-project',
  });
  expect(sdk.cert).not.toHaveBeenCalled();
});

it('does not log an invalid inline secret value', () => {
  process.env.FIREBASE_SERVICE_ACCOUNT_KEY = 'SYNTHETIC-SENSITIVE-INVALID-JSON';
  load().getFirebaseAdmin();
  expect(error).toHaveBeenCalled();
  expect(
    JSON.stringify([log.mock.calls, warn.mock.calls, error.mock.calls]),
  ).not.toContain('SYNTHETIC-SENSITIVE');
});

it('does not log certificate parser error details', () => {
  process.env.FIREBASE_SERVICE_ACCOUNT_KEY = '{}';
  sdk.cert.mockImplementation(() => {
    throw new Error('SYNTHETIC-SENSITIVE-CERTIFICATE');
  });
  load().getFirebaseAdmin();
  expect(
    JSON.stringify([log.mock.calls, warn.mock.calls, error.mock.calls]),
  ).not.toContain('SYNTHETIC-SENSITIVE');
});

it('preserves getAuth binding to the selected app', () => {
  const auth = require('firebase-admin/auth');
  const marker = { kind: 'synthetic-auth' };
  auth.getAuth.mockReturnValue(marker);
  const config = load();
  expect(config.getFirebaseAuth()).toBe(marker);
  expect(auth.getAuth).toHaveBeenCalledWith(config.getFirebaseAdmin());
});
