// Notifee declares `app.notifee.core.ForegroundService` in its own library
// manifest, but WITHOUT a foregroundServiceType. On Android 14+ (targetSdk 34)
// a foreground service that records audio MUST declare
// `foregroundServiceType="microphone"` or the system throws
// MissingForegroundServiceTypeException when we call startForeground.
//
// There is no committed AndroidManifest.xml in this repo (prebuild generates it),
// so we override Notifee's service entry during manifest merge with tools:replace.
// Pairs with the FOREGROUND_SERVICE_MICROPHONE permission declared in app.json.
const { withAndroidManifest, AndroidConfig } = require('@expo/config-plugins');

const NOTIFEE_SERVICE = 'app.notifee.core.ForegroundService';
const TOOLS_NS = 'http://schemas.android.com/tools';

function withToolsNamespace(config) {
  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    manifest.$ = manifest.$ || {};
    if (!manifest.$['xmlns:tools']) {
      manifest.$['xmlns:tools'] = TOOLS_NS;
    }
    return cfg;
  });
}

function withMicForegroundService(config) {
  return withAndroidManifest(config, (cfg) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(cfg.modResults);
    app.service = (app.service || []).filter(
      (s) => s.$['android:name'] !== NOTIFEE_SERVICE,
    );
    app.service.push({
      $: {
        'android:name': NOTIFEE_SERVICE,
        'android:foregroundServiceType': 'microphone',
        'tools:replace': 'android:foregroundServiceType',
        'android:exported': 'false',
        'android:stopWithTask': 'true',
      },
    });
    return cfg;
  });
}

module.exports = function withForegroundMicService(config) {
  config = withToolsNamespace(config);
  config = withMicForegroundService(config);
  return config;
};
