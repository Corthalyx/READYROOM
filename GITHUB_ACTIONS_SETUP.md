# GITHUB_ACTIONS_SETUP.md — Cloud Multi-Platform Build Setup

READYROOM includes three GitHub Actions workflows under `.github/workflows/` to build native packages across Windows, macOS, Linux, and Android cleanly using `npm ci`.

## 1. Workflow Files

| Workflow | Triggers | Runners | Outputs |
| --- | --- | --- | --- |
| `.github/workflows/release.yml` | `push` tags (`v*`), `workflow_dispatch` | Orchestrates Desktop -> Android sequentially | Single Draft GitHub Release containing Desktop + Android assets |
| `.github/workflows/build-desktop.yml` | `workflow_dispatch`, `workflow_call` | `windows-latest`, `macos-latest`, `ubuntu-22.04` | `.exe` (NSIS), `.msi`, `.dmg`, `.app`, `.AppImage`, `.deb`, `.rpm` |
| `.github/workflows/build-android.yml` | `workflow_dispatch`, `workflow_call` | `ubuntu-latest` | `READYROOM-Android-<abi>-v<version>.apk`, `READYROOM-Android-universal-v<version>.aab` |

## 2. Repository Permissions & Draft Safety

1. In GitHub Repository Settings -> **Actions** -> **General** -> **Workflow permissions**, enable **Read and write permissions** (`permissions: contents: write` is also declared on release jobs).
2. `release.yml` triggers on `v*` tag pushes and manual dispatch, verifying `package.json` and `tauri.conf.json` versions before creating a **Draft** release (`releaseDraft: true` / `draft: true`). Desktop runs first to initialize the Draft Release, and Android attaches `.apk` and `.aab` outputs afterwards so there are never duplicate-release race conditions.

## 3. Optional Signing Secrets (Never Hardcode in Code)

Builds succeed as clearly marked `-unsigned` testing artifacts when signing secrets are absent. To enable production signing, configure secrets under **Settings -> Secrets and variables -> Actions**:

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
Configure Windows Authenticode certificate environment variables (`WINDOWS_CERTIFICATE`, `WINDOWS_CERTIFICATE_PASSWORD`, or Azure Trusted Signing) in `build-desktop.yml` when distributing signed `.exe`/`.msi` binaries.
