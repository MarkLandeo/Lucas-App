// Bumps Gradle JVM memory and skips release lint so CI runners with limited
// RAM (e.g. GitHub Actions free tier) can finish the Android build.
// react-native-reanimated's `lintVitalAnalyzeRelease` blows past the default
// 512 MiB Metaspace cap; lint is not useful for preview APKs anyway.
const { withGradleProperties, withAppBuildGradle } = require('@expo/config-plugins');

const JVM_KEY = 'org.gradle.jvmargs';
const JVM_VALUE = '-Xmx3072m -XX:MaxMetaspaceSize=1536m -XX:+HeapDumpOnOutOfMemoryError -Dfile.encoding=UTF-8';

function withMemory(config) {
  return withGradleProperties(config, (c) => {
    c.modResults = c.modResults.filter(
      (p) => !(p.type === 'property' && p.key === JVM_KEY),
    );
    c.modResults.push({ type: 'property', key: JVM_KEY, value: JVM_VALUE });
    return c;
  });
}

function withSkipLint(config) {
  return withAppBuildGradle(config, (c) => {
    if (c.modResults.language !== 'groovy') return c;
    if (c.modResults.contents.includes('checkReleaseBuilds false')) return c;
    c.modResults.contents = c.modResults.contents.replace(
      /android\s*\{/,
      `android {
    lint {
        checkReleaseBuilds false
        abortOnError false
    }`,
    );
    return c;
  });
}

module.exports = function withGradleCi(config) {
  config = withMemory(config);
  config = withSkipLint(config);
  return config;
};
