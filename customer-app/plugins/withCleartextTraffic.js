const { withAndroidManifest } = require('@expo/config-plugins');

module.exports = function withCleartextTraffic(config) {
  return withAndroidManifest(config, (config) => {
    const mainApplication = config.modResults.manifest.application[0];
    const httpsBuild = ['preview', 'production', 'production-apk'].includes(process.env.EAS_BUILD_PROFILE);
    mainApplication.$['android:usesCleartextTraffic'] = httpsBuild ? 'false' : 'true';
    return config;
  });
};

