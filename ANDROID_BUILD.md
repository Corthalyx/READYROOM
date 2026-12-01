# ANDROID_BUILD.md — Android APK & AAB Guide (Tauri 2)

READYROOM packages the bundled Vite frontend (`dist/`) inside a Tauri 2 Android shell using Kotlin/Gradle + Rust JNI targets.

## 1. Required Toolchain (Automated in CI, Optional Locally)

| Component | Version / Value |
| --- | --- |
| Java JDK | Temurin JDK 17 |
| Android SDK Platform | `android-34` |
| Android Build Tools | `34.0.0` |
| Android NDK | `27.2.12479018` |
| Rust Targets | `aarch64-linux-android`, `armv7-linux-androideabi`, `i686-linux-android`, `x86_64-linux-android` |

## 2. Cloud Build via GitHub Actions (Recommended)

Workflow: `.github/workflows/build-android.yml`

Steps executed automatically on `ubuntu-latest`:
1. Installs JDK 17, Android SDK (`platform-tools`, `platforms;android-34`, `build-tools;34.0.0`), and NDK `27.2.12479018`.
2. Installs Rust stable with all four Android ABI targets.
3. Installs npm packages and runs `npm run lint`, `npm run test`, and `npm run validate:tauri`.
4. Runs `npx tauri android init --ci --skip-targets-install` to generate `src-tauri/gen/android`.
5. Optionally writes `src-tauri/gen/android/keystore.properties` if `ANDROID_KEY_BASE64`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD` secrets are configured.
6. Runs `npx tauri android build --apk --aab --ci` (or adds `--split-per-abi` when selected).
7. Uploads `.apk` and `.aab` files to the workflow artifact `readyroom-android-apk-aab`.

## 3. Local Android Build Commands

Assuming `JAVA_HOME`, `ANDROID_HOME`, and `NDK_HOME` are configured locally:

```bash
# 1. Add Rust Android targets once
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android

# 2. Initialize Android Gradle wrapper once
npm run tauri:android:init -- --ci --skip-targets-install

# 3. Build APK (direct sideload/testing) and AAB (Google Play upload)
npm run tauri:android:build -- --apk --aab
```

## 4. Expected Build Outputs

After a successful Gradle + Cargo build:
- **APK (sideload testing)**: `src-tauri/gen/android/app/build/outputs/apk/universal/release/*.apk` (or per-ABI folders when `--split-per-abi` is passed)
- **AAB (Google Play Console)**: `src-tauri/gen/android/app/build/outputs/bundle/universalRelease/*.aab`

> Note: No APK or AAB is generated until `.github/workflows/build-android.yml` or `npm run tauri:android:build` executes in an environment with the Android SDK, NDK, and Rust Android targets installed. Play Store distribution requires configuring a release upload keystore.
