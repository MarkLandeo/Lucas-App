const path = require('path');
const fs = require('fs');
const {
  withAndroidManifest,
  withStringsXml,
  withDangerousMod,
  AndroidConfig,
} = require('@expo/config-plugins');

function buildShortcutsXml(pkg) {
  return `<?xml version="1.0" encoding="utf-8"?>
<shortcuts xmlns:android="http://schemas.android.com/apk/res/android">

  <shortcut
    android:shortcutId="fincoach_register_gasto"
    android:enabled="true"
    android:icon="@mipmap/ic_launcher"
    android:shortcutShortLabel="@string/fincoach_shortcut_gasto_short"
    android:shortcutLongLabel="@string/fincoach_shortcut_gasto_long">
    <intent
      android:action="android.intent.action.VIEW"
      android:targetPackage="${pkg}"
      android:targetClass="${pkg}.MainActivity"
      android:data="fincoach://register/gasto" />
    <categories android:name="android.shortcut.conversation" />
  </shortcut>

  <shortcut
    android:shortcutId="fincoach_register_venta"
    android:enabled="true"
    android:icon="@mipmap/ic_launcher"
    android:shortcutShortLabel="@string/fincoach_shortcut_venta_short"
    android:shortcutLongLabel="@string/fincoach_shortcut_venta_long">
    <intent
      android:action="android.intent.action.VIEW"
      android:targetPackage="${pkg}"
      android:targetClass="${pkg}.MainActivity"
      android:data="fincoach://register/venta" />
    <categories android:name="android.shortcut.conversation" />
  </shortcut>

  <capability android:name="actions.intent.OPEN_APP_FEATURE">
    <intent
      android:action="android.intent.action.VIEW"
      android:targetPackage="${pkg}"
      android:targetClass="${pkg}.MainActivity"
      android:data="fincoach://register/gasto">
      <parameter
        android:name="feature"
        android:key="feature"
        android:required="true">
        <data android:pathPattern="gasto" />
        <data android:pathPattern="gastos" />
        <data android:pathPattern="un gasto" />
        <data android:pathPattern="el gasto" />
      </parameter>
    </intent>
  </capability>

  <capability android:name="actions.intent.OPEN_APP_FEATURE">
    <intent
      android:action="android.intent.action.VIEW"
      android:targetPackage="${pkg}"
      android:targetClass="${pkg}.MainActivity"
      android:data="fincoach://register/venta">
      <parameter
        android:name="feature"
        android:key="feature"
        android:required="true">
        <data android:pathPattern="venta" />
        <data android:pathPattern="ventas" />
        <data android:pathPattern="ingreso" />
        <data android:pathPattern="una venta" />
        <data android:pathPattern="un ingreso" />
      </parameter>
    </intent>
  </capability>

</shortcuts>
`;
}

const STRINGS = {
  fincoach_shortcut_gasto_short: 'Gasto',
  fincoach_shortcut_gasto_long: 'Registrar gasto',
  fincoach_shortcut_venta_short: 'Venta',
  fincoach_shortcut_venta_long: 'Registrar venta',
};

function withShortcutsXml(config) {
  return withDangerousMod(config, [
    'android',
    async (cfg) => {
      const pkg = cfg.android?.package;
      if (!pkg) {
        throw new Error(
          '[with-android-app-actions] android.package is not set in app.json',
        );
      }
      const xmlDir = path.join(
        cfg.modRequest.platformProjectRoot,
        'app/src/main/res/xml',
      );
      fs.mkdirSync(xmlDir, { recursive: true });
      fs.writeFileSync(path.join(xmlDir, 'shortcuts.xml'), buildShortcutsXml(pkg));
      return cfg;
    },
  ]);
}

function withShortcutsStrings(config) {
  return withStringsXml(config, (cfg) => {
    for (const [name, value] of Object.entries(STRINGS)) {
      cfg.modResults = AndroidConfig.Strings.setStringItem(
        [{ $: { name, translatable: 'false' }, _: value }],
        cfg.modResults,
      );
    }
    return cfg;
  });
}

function withShortcutsMetaData(config) {
  return withAndroidManifest(config, (cfg) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(cfg.modResults);
    const activity = (app.activity || []).find(
      (a) => a.$['android:name'] === '.MainActivity',
    );
    if (!activity) return cfg;

    activity['meta-data'] = (activity['meta-data'] || []).filter(
      (m) => m.$['android:name'] !== 'android.app.shortcuts',
    );
    activity['meta-data'].push({
      $: {
        'android:name': 'android.app.shortcuts',
        'android:resource': '@xml/shortcuts',
      },
    });
    return cfg;
  });
}

module.exports = function withAndroidAppActions(config) {
  config = withShortcutsXml(config);
  config = withShortcutsStrings(config);
  config = withShortcutsMetaData(config);
  return config;
};
