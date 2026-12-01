# RELEASE_GUIDE.md — Versioning, Cloudflare Pages, Draft Releases & Publishing Checklist

## 1. Package Manager & Version Synchronization

READYROOM is standardized exclusively on **npm** (`package.json` + `package-lock.json`). Do not reintroduce `bun.lock` or use `--force` / `--legacy-peer-deps`.

Before tagging a release, keep the version number identical across all three manifests:
1. `package.json` (`"version": "1.0.0"`)
2. `src-tauri/tauri.conf.json` (`"version": "1.0.0"`)
3. `src-tauri/Cargo.toml` (`version = "1.0.0"`)

Verify alignment locally at any time:
```bash
npm ci
npm ls
npm run lint
npm run test
npm run validate:tauri
npm run build
```

## 2. Cloudflare Pages Web Deployment (Manual Dashboard Setup)

> **Important:** Cloudflare Pages dashboard configuration is managed manually inside the Cloudflare dashboard and is not changed automatically by repository files.

Apply the exact settings below in **Cloudflare Dashboard -> Workers & Pages -> your READYROOM project -> Settings -> Builds & deployments**:

| Setting | Value |
| --- | --- |
| **Root directory** | `/` (repository root) |
| **Build command** | `npm ci && npm run build` |
| **Build output directory** | `dist` |
| **Node.js version** | `22.x` (set `NODE_VERSION=22` if needed) |
| **Build environment variable** | `SKIP_DEPENDENCY_INSTALL=1` |

### Why `SKIP_DEPENDENCY_INSTALL=1` is required
Setting `SKIP_DEPENDENCY_INSTALL=1` disables Cloudflare's automatic package-manager detection so the explicit `npm ci && npm run build` command executes deterministically from `package-lock.json`.

### Web & SPA Routing Verification (`dist/`)
- `dist/index.html` is emitted with official READYROOM metadata, `/favicon.svg`, `/manifest.webmanifest`, `/apple-touch-icon.png`, `/pwa-192x192.png`, and `/pwa-512x512.png`.
- No `dist/404.html` file is emitted: Cloudflare Pages automatically treats `index.html` without `404.html` as SPA fallback for client routes and browser refreshes.

## 3. Creating a Unified Multi-Platform Draft Release

READYROOM only creates **Draft** GitHub Releases automatically (`releaseDraft: true` / `draft: true`). No installer or mobile binary is ever auto-published without review.

### Option A: Version Tag Trigger (`v1.0.0`)
```bash
git tag v1.0.0
git push origin v1.0.0
```
`.github/workflows/release.yml` validates tag/manifest version alignment, then runs sequentially:
1. `desktop` (`.github/workflows/build-desktop.yml`) — creates Draft Release `READYROOM v1.0.0` and attaches Windows (`.exe`, `.msi`), macOS Apple Silicon + Intel (`.dmg`, `.app`), and Linux (`.AppImage`, `.deb`, `.rpm`) installers.
2. `android` (`.github/workflows/build-android.yml`) — builds split-ABI APKs + universal AAB and attaches them to the **same** Draft Release `READYROOM v1.0.0`.

### Option B: Manual Workflow Dispatch
1. Open GitHub **Actions -> Release Draft (Desktop + Android)** (`.github/workflows/release.yml`).
2. Click **Run workflow** to trigger both Desktop and Android builds and attach all outputs into a single Draft Release.

## 4. Pre-Publish Verification Checklist

Before clicking **Publish release** on a GitHub Draft Release:
- [ ] All Desktop (`windows-x64`, `macos-arm64`, `macos-x64`, `linux-x64`) and Android CI jobs succeeded.
- [ ] Release assets include `.exe`, `.msi`, `.dmg`, `.app` archive, `.AppImage`, `.deb`, `.rpm`, `READYROOM-Android-<abi>-v<version>.apk`, and `READYROOM-Android-universal-v<version>.aab`.
- [ ] Signing status verified: production releases must NOT carry `-unsigned` suffixes, and `apksigner` / `jarsigner` checks must pass.
- [ ] Physical device / VM smoke checks passed on target OSes.
- [ ] Cloudflare Pages production deployment (`dist/`) verified independently in desktop and mobile browsers.
