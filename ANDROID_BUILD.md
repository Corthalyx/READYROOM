# ANDROID_BUILD.md — Android APK & AAB Guide (Tauri 2)

READYROOM packages the bundled Vite frontend (`dist/`) inside a Tauri 2 Android shell using Kotlin/Gradle + Rust JNI targets.

## 1. Required Toolchain (Automated in CI, Optional Locally)

| Component | Version / Value |
| --- | --- |
| Node.js | `22.x` (`npm ci`) |
| Java JDK | Temurin JDK 17 |
| Android SDK Platform | `android-34` |
| Android Build Tools | `34.0.0` |
| Android NDK | `27.2.12479018` |
| Rust Targets | `aarch64-linux-android`, `armv7-linux-androideabi`, `i686-linux-android`, `x86_64-linux-android` |

## 2. Cloud Build via GitHub Actions (Recommended)

Workflow: `.github/workflows/build-android.yml` (called directly or via `.github/workflows/release.yml`).

Steps executed automatically on `ubuntu-latest`:
1. Installs JDK 17, Android SDK (`platform-tools`, `platforms;android-34`, `build-tools;34.0.0`), and NDK `27.2.12479018`.
2. Installs Rust stable with all four Android ABI targets.
3. Installs npm packages cleanly with `npm ci` and runs `npm run lint`, `npm run test`, and `npm run validate:tauri`.
4. Runs `npx tauri android init --ci --skip-targets-install` to generate `src-tauri/gen/android`.
5. Re-generates `src-tauri/icons/` from `src-tauri/app-icon.svg` and copies `mipmap-*` launcher resources into `src-tauri/gen/android/app/src/main/res/`.
6. When `ANDROID_KEY_BASE64`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD` secrets are configured:
   - Decodes the upload/release keystore into runner temporary storage.
   - Writes `src-tauri/gen/android/keystore.properties` (never printed in logs).
   - Runs `node scripts/configure-android-signing.mjs` to wire `signingConfigs.create("release")` in `src-tauri/gen/android/app/build.gradle.kts`.
7. Builds split-ABI release APKs (`npx tauri android build --apk --split-per-abi --ci`) and universal AAB (`npx tauri android build --aab --ci`), or unified outputs when `split_per_abi=false`.
8. Runs `node scripts/stage-android-assets.mjs` to validate ZIP structure and produce accurately labeled files in `dist-android/`.
9. Verifies APK signatures via `apksigner verify --verbose` and AAB signatures via `jarsigner -verify -strict` when signed (or runs `unzip -tq` and asserts `-unsigned` filenames when secrets are absent).

## 3. Standardized Release Asset Naming

| Format | Signed Filename Example | Unsigned / Testing Filename Example |
| --- | --- | --- |
| ARM64 APK (`arm64-v8a`) | `READYROOM-Android-arm64-v1.0.0.apk` | `READYROOM-Android-arm64-v1.0.0-unsigned.apk` |
| ARMv7 APK (`armeabi-v7a`) | `READYROOM-Android-armeabi-v7a-v1.0.0.apk` | `READYROOM-Android-armeabi-v7a-v1.0.0-unsigned.apk` |
| x86_64 APK (`x86_64`) | `READYROOM-Android-x86_64-v1.0.0.apk` | `READYROOM-Android-x86_64-v1.0.0-unsigned.apk` |
| Universal AAB (Play Store) | `READYROOM-Android-universal-v1.0.0.aab` | `READYROOM-Android-universal-v1.0.0-unsigned.aab` |

- ABI-specific APKs are never labeled `universal`.
- Unsigned artifacts always carry the `-unsigned` suffix and are strictly for local testing—never distribute them as production builds.

## 4. Local Android Build Commands

Assuming `JAVA_HOME`, `ANDROID_HOME`, and `NDK_HOME` are configured locally:

```bash
# 1. Add Rust Android targets once
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android

# 2. Initialize Android Gradle wrapper once
npm run tauri:android:init -- --ci --skip-targets-install

# 3. Sync official READYROOM launcher icons into generated Android resources
npx tauri icon src-tauri/app-icon.svg

# 4. Build split APKs + universal AAB
npx tauri android build --apk --split-per-abi --ci
npx tauri android build --aab --ci
```
