jest.mock('@expo/config-plugins', () => ({ withAndroidManifest: (config, action) => action(config) }));
const plugin = require('../plugins/withCleartextTraffic');
const appConfig = require('../app.json').expo;
const previous = process.env.EAS_BUILD_PROFILE;
afterEach(() => { if (previous === undefined) delete process.env.EAS_BUILD_PROFILE; else process.env.EAS_BUILD_PROFILE = previous; });
it.each(['production', 'production-apk', 'preview'])('rejects Android cleartext traffic in %s prebuilds', profile => {
  process.env.EAS_BUILD_PROFILE = profile;
  const cfg = { modResults: { manifest: { application: [{ $: {
    'android:usesCleartextTraffic': String(appConfig.android.usesCleartextTraffic),
    'android:label': appConfig.name,
  } }] } } };
  expect(plugin(cfg).modResults.manifest.application[0].$['android:usesCleartextTraffic']).toBe('false');
  expect(cfg.modResults.manifest.application[0].$['android:label']).toBe(appConfig.name);
});
it('keeps local development networking without generated native files', () => {
  process.env.EAS_BUILD_PROFILE = 'development';
  const cfg = { modResults: { manifest: { application: [{ $: {} }] } } };
  expect(plugin(cfg).modResults.manifest.application[0].$['android:usesCleartextTraffic']).toBe('true');
});
