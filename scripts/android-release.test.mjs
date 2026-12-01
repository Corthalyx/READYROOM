import test from 'node:test';
import assert from 'node:assert/strict';
import { patchAndroidBuildGradle } from './configure-android-signing.mjs';
import { mapAndroidAssetName } from './stage-android-assets.mjs';

test('patchAndroidBuildGradle injects idempotent release signing config using keystore.properties', () => {
  const sampleGradle = `android {
    compileSdk = 34
    buildTypes {
        getByName("release") {
            isMinifyEnabled = true
        }
    }
}
`;
  const patchedOnce = patchAndroidBuildGradle(sampleGradle);
  assert.match(patchedOnce, /signingConfigs\s*\{/);
  assert.match(patchedOnce, /create\("release"\)/);
  assert.match(patchedOnce, /signingConfig = signingConfigs\.getByName\("release"\)/);
  assert.match(patchedOnce, /rootProject\.file\("keystore\.properties"\)/);

  const patchedTwice = patchAndroidBuildGradle(patchedOnce);
  assert.equal(patchedTwice, patchedOnce, 'Gradle patching should be idempotent');
});

test('mapAndroidAssetName accurately labels ABI-specific APKs vs universal AABs and signed vs unsigned builds', () => {
  assert.equal(
    mapAndroidAssetName(
      'src-tauri/gen/android/app/build/outputs/apk/arm64-v8a/release/app-arm64-v8a-release.apk',
      '1.0.0',
      true
    ),
    'READYROOM-Android-arm64-v1.0.0.apk'
  );

  assert.equal(
    mapAndroidAssetName(
      'src-tauri/gen/android/app/build/outputs/apk/arm64-v8a/release/app-arm64-v8a-release-unsigned.apk',
      '1.0.0',
      false
    ),
    'READYROOM-Android-arm64-v1.0.0-unsigned.apk'
  );

  assert.equal(
    mapAndroidAssetName(
      'src-tauri/gen/android/app/build/outputs/bundle/universalRelease/app-universal-release.aab',
      '1.0.0',
      true
    ),
    'READYROOM-Android-universal-v1.0.0.aab'
  );

  assert.equal(
    mapAndroidAssetName(
      'src-tauri/gen/android/app/build/outputs/bundle/universalRelease/app-universal-release.aab',
      '1.0.0',
      false
    ),
    'READYROOM-Android-universal-v1.0.0-unsigned.aab'
  );

  assert.throws(
    () => mapAndroidAssetName('src-tauri/gen/android/app/build/outputs/apk/release/app-release.apk', '1.0.0', false),
    /Unable to determine exact ABI/
  );
});
