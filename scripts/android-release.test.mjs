import test from 'node:test';
import assert from 'node:assert/strict';
import { patchAndroidBuildGradle } from './configure-android-signing.mjs';
import { mapAndroidAssetName, planAndroidStaging } from './stage-android-assets.mjs';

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

test('mapAndroidAssetName recognizes all actual Tauri 2 short ABI directory outputs', () => {
  const actualPaths = [
    [
      'src-tauri/gen/android/app/build/outputs/apk/arm/release/app-arm-release-unsigned.apk',
      'READYROOM-Android-arm-v1.0.0-unsigned.apk',
    ],
    [
      'src-tauri/gen/android/app/build/outputs/apk/arm64/release/app-arm64-release-unsigned.apk',
      'READYROOM-Android-arm64-v1.0.0-unsigned.apk',
    ],
    [
      'src-tauri/gen/android/app/build/outputs/apk/x86/release/app-x86-release-unsigned.apk',
      'READYROOM-Android-x86-v1.0.0-unsigned.apk',
    ],
    [
      'src-tauri/gen/android/app/build/outputs/apk/x86_64/release/app-x86_64-release-unsigned.apk',
      'READYROOM-Android-x86_64-v1.0.0-unsigned.apk',
    ],
  ];

  for (const [inputPath, expectedName] of actualPaths) {
    assert.equal(mapAndroidAssetName(inputPath, '1.0.0', false), expectedName);
  }
});

test('mapAndroidAssetName supports signed APKs, legacy ABI names, and universal AABs', () => {
  assert.equal(
    mapAndroidAssetName(
      'src-tauri/gen/android/app/build/outputs/apk/arm64/release/app-arm64-release.apk',
      '1.0.0',
      true
    ),
    'READYROOM-Android-arm64-v1.0.0.apk'
  );

  assert.equal(
    mapAndroidAssetName(
      'src-tauri/gen/android/app/build/outputs/apk/arm/release/app-arm-release.apk',
      '1.0.0',
      true
    ),
    'READYROOM-Android-arm-v1.0.0.apk'
  );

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
      'src-tauri/gen/android/app/build/outputs/apk/armeabi-v7a/release/app-armeabi-v7a-release-unsigned.apk',
      '1.0.0',
      false
    ),
    'READYROOM-Android-armeabi-v7a-v1.0.0-unsigned.apk'
  );

  assert.equal(
    mapAndroidAssetName(
      'src-tauri/gen/android/app/build/outputs/bundle/release/app-release.aab',
      '1.0.0',
      true
    ),
    'READYROOM-Android-universal-v1.0.0.aab'
  );

  assert.equal(
    mapAndroidAssetName(
      'bundle/release/app-release.aab',
      '1.0.0',
      false
    ),
    'READYROOM-Android-universal-v1.0.0-unsigned.aab'
  );

  assert.equal(
    mapAndroidAssetName(
      'src-tauri/gen/android/app/build/outputs/bundle/release/app-release.aab',
      '1.0.0',
      false
    ),
    'READYROOM-Android-universal-v1.0.0-unsigned.aab'
  );

  assert.equal(
    mapAndroidAssetName(
      'src-tauri/gen/android/app/build/outputs/bundle/universalRelease/app-universal-release.aab',
      '1.0.0',
      true
    ),
    'READYROOM-Android-universal-v1.0.0.aab'
  );
});

test('mapAndroidAssetName never mislabels ABI-specific files as universal and rejects unknown architectures', () => {
  assert.equal(
    mapAndroidAssetName(
      'src-tauri/gen/android/app/build/outputs/apk/arm64/release/app-universal-arm64-unsigned.apk',
      '1.0.0',
      false
    ),
    'READYROOM-Android-arm64-v1.0.0-unsigned.apk'
  );

  assert.equal(
    mapAndroidAssetName(
      'src-tauri/gen/android/app/build/outputs/bundle/x86_64/release/app-x86_64-release.aab',
      '1.0.0',
      true
    ),
    'READYROOM-Android-x86_64-v1.0.0.aab'
  );

  assert.throws(
    () => mapAndroidAssetName('src-tauri/gen/android/app/build/outputs/apk/release/app-release.apk', '1.0.0', false),
    /Unable to determine exact ABI/
  );

  assert.throws(
    () =>
      mapAndroidAssetName(
        'src-tauri/gen/android/app/build/outputs/apk/mips64/release/app-mips64-release-unsigned.apk',
        '1.0.0',
        false
      ),
    /Unable to determine exact ABI/
  );
});

test('planAndroidStaging rejects duplicate output filenames', () => {
  assert.throws(
    () =>
      planAndroidStaging(
        [
          'src-tauri/gen/android/app/build/outputs/apk/arm64/release/app-arm64-release-unsigned.apk',
          'src-tauri/gen/android/app/build/outputs/apk/arm64-v8a/release/app-arm64-v8a-release-unsigned.apk',
        ],
        '1.0.0',
        false
      ),
    /Duplicate Android output filename detected/
  );
});
