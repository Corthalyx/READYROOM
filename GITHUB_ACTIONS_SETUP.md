# GITHUB_ACTIONS_SETUP.md — Cloud Multi-Platform Build Setup

READYROOM includes three GitHub Actions workflows under `.github/workflows/` to build native packages across Windows, macOS, Linux, and Android without requiring local cross-compilation hardware.

## 1. Workflow Files

| Workflow | Triggers | Runners | Outputs |
| --- | --- | --- | --- |
| `.github/workflows/build-desktop.yml` | `push` tags (`v*`), `workflow_dispatch`, `workflow_call` | `windows-latest`, `macos-latest`, `ubuntu-22.04` | `.exe` (NSIS), `.msi`, `.dmg`, `.app`, `.AppImage`, `.deb`, `.rpm` |
| `.github/workflows/build-android.yml` | `push` tags (`v*`), `workflow_dispatch`, `workflow_call` | `ubuntu-latest` | `.apk`, `.aab` |
| `.github/workflows/release.yml` | `workflow_dispatch` | Calls Desktop + Android workflows | Unified workflow artifact + draft GitHub Release |

## 2. Repository Permissions & Draft Safety

1. In GitHub Repository Settings -> **Actions** -> **General** -> **Workflow permissions**, ensure workflows have **Read and write permissions** (each workflow also declares `permissions: contents: write` on release jobs).
2. All automated releases are created with `releaseDraft: true` (Desktop via `tauri-apps/tauri-action@v0`) and `draft: true` (Android via `softprops/action-gh-release@v2`). Unfinished releases are **never** published automatically.

## 3. Optional Signing Secrets (Never Hardcode in Code)

Builds succeed as unsigned/testing artifacts when signing secrets are absent. To enable production code signing, add the relevant secrets under **Settings -> Secrets and variables -> Actions**:

### Android Play Store / Release Signing (Optional)
- `ANDROID_KEY_BASE64`: Base64-encoded `.jks` / `.keystore` upload key (`base64 -w 0 release.jks`)
- `ANDROID_KEY_ALIAS`: Keystore key alias
- `ANDROID_KEY_PASSWORD`: Keystore & key password

### Apple macOS Signing & Notarization (Optional)
Uncomment the `APPLE_*` environment mappings in `.github/workflows/build-desktop.yml` and configure:
- `APPLE_CERTIFICATE` (Base64 `.p12`)
- `APPLE_CERTIFICATE_PASSWORD`
- `APPLE_SIGNING_IDENTITY`
- `APPLE_ID`, `APPLE_PASSWORD` (app-specific password), `APPLE_TEAM_ID`

### Windows Code Signing (Optional)
Configure Windows Authenticode certificate environment variables (`WINDOWS_CERTIFICATE`, `WINDOWS_CERTIFICATE_PASSWORD`, or Azure Trusted Signing) in `build-desktop.yml` when ready to distribute signed `.exe`/`.msi` binaries.

## 4. Running a Manual Test Build

1. Push the repository to GitHub.
2. Open the **Actions** tab.
3. Select **Build Desktop (Tauri 2)** or **Build Android (Tauri 2)** -> **Run workflow**.
4. Wait for all matrix jobs to turn green and download the platform installers from the **Artifacts** section at the bottom of the workflow summary.
