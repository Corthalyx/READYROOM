# RELEASE_GUIDE.md — Versioning, Draft Releases & Publishing Checklist

## 1. Version Synchronization

Before tagging a release, keep the version number identical across all three manifests:
1. `package.json` (`"version": "1.0.0"`)
2. `src-tauri/tauri.conf.json` (`"version": "1.0.0"`)
3. `src-tauri/Cargo.toml` (`version = "1.0.0"`)

Verify alignment locally at any time:
```bash
npm run lint
npm run test
npm run validate:tauri
npm run build
```

## 2. Creating a Draft Multi-Platform Release

READYROOM only creates **Draft** GitHub Releases automatically (`releaseDraft: true`). No installer is ever auto-published without review.

### Option A: Version Tag Trigger (`v1.0.0`)
```bash
git tag v1.0.0
git push origin v1.0.0
```
This automatically triggers:
- `.github/workflows/build-desktop.yml` (creates draft release `READYROOM v1.0.0` and attaches Windows, macOS ARM64/Intel, and Linux installers)
- `.github/workflows/build-android.yml` (attaches Android APK and AAB files to the same draft release)

### Option B: Manual Workflow Dispatch
1. Go to GitHub **Actions** -> **Release Draft (Desktop + Android)** (`.github/workflows/release.yml`).
2. Click **Run workflow** to trigger both Desktop and Android pipelines on demand.

## 3. Pre-Publish Verification Checklist

Before clicking **Publish release** on a GitHub Draft Release:
- [ ] All Desktop (`windows-x64`, `macos-arm64`, `macos-x64`, `linux-x64`) and Android CI jobs succeeded.
- [ ] Release assets include `.exe`, `.msi`, `.dmg`, `.app` archive, `.AppImage`, `.deb`, `.rpm`, `.apk`, and `.aab`.
- [ ] Signing status verified (signed with production certificates/keystore if distributing publicly outside internal testing).
- [ ] Physical device / VM smoke checks passed on target OSes.
- [ ] Web deployment (`dist/`) verified independently in browser.
