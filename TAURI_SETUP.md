# TAURI_SETUP.md — READYROOM Tauri 2 Integration Guide

READYROOM uses **Tauri 2** to bundle the existing production React + TypeScript + Vite frontend (`dist/`) into native desktop and Android applications without turning the app into a remote-URL wrapper.

## 1. Architecture Overview

- **Frontend Bundle**: Built via `npm run build` into `dist/` and embedded directly inside the Tauri binary (`frontendDist: "../dist"` in `src-tauri/tauri.conf.json`).
- **Rust Shell (`src-tauri/`)**:
  - `src-tauri/Cargo.toml`: Declares `readyroom` (`1.0.0`) and `[lib] name = "readyroom_lib"` with `crate-type = ["staticlib", "cdylib", "rlib"]` for desktop and Android targets.
  - `src-tauri/src/lib.rs`: Annotated with `#[cfg_attr(mobile, tauri::mobile_entry_point)]` and registers least-privilege read-only IPC commands (`get_runtime_info`, `get_media_boundary_info`).
  - `src-tauri/src/main.rs`: Desktop binary entry point delegating to `readyroom_lib::run()`.
- **Vite Integration (`vite.config.ts`)**:
  - `clearScreen: false` preserves Rust compiler diagnostics alongside Vite logs.
  - `envPrefix: ['VITE_', 'TAURI_ENV_']` exposes Tauri build environment variables safely.
  - `server.port: 3000` matches `tauri.conf.json` (`devUrl: "http://localhost:3000"`), with `TAURI_ENV_HOST` support for mobile device testing and preserved `DISABLE_HMR` compatibility.

## 2. Application Metadata & Icons

- **Product Name**: `READYROOM`
- **Bundle Identifier**: `com.readyroom.app`
- **Version**: `1.0.0` (kept synchronized across `package.json`, `src-tauri/tauri.conf.json`, and `src-tauri/Cargo.toml`)
- **Icons**: Generated from `src-tauri/app-icon.svg` via `npx tauri icon src-tauri/app-icon.svg` into `src-tauri/icons/` (`.png`, `.ico`, `.icns`, Microsoft Store tiles, and Android mipmaps).

## 3. Capabilities & Least-Privilege Security

Permissions are isolated under `src-tauri/capabilities/`:

| Capability File | Targets | Granted Permissions |
| --- | --- | --- |
| `default.json` | Desktop & Mobile | `core:default` |
| `desktop.json` | Windows, macOS, Linux | `core:window:allow-is-fullscreen`, `core:window:allow-set-fullscreen`, `core:window:allow-set-title` |
| `mobile.json` | Android, iOS | `core:default` |

No filesystem wildcard (`fs:*`), shell execution (`shell:*`), or unrestricted HTTP plugins are enabled.

## 4. Platform Service Layer (`src/services/platform/`)

UI components must never import `@tauri-apps/api/*` directly. All runtime checks and native adapters live behind `getPlatformService()`:

- `BrowserPlatformAdapter`: Standard web execution (Blob anchor download, DOM Fullscreen API).
- `TauriDesktopPlatformAdapter`: Desktop WebView execution (dynamic `@tauri-apps/api/core` `invoke` & `@tauri-apps/api/window` fullscreen/title controls with safe browser fallbacks).
- `TauriAndroidPlatformAdapter`: Android WebView execution (Android `Web Share API` file export with Blob/clipboard fallback and Rust runtime inspection).

## 5. Local Commands

```bash
# Install JS dependencies
npm install

# Run standard browser dev server
npm run dev

# Run TypeScript check, unit tests, and Tauri config validation
npm run lint
npm run test
npm run validate:tauri

# Run Tauri Desktop in dev mode (requires Rust toolchain installed locally)
npm run tauri:dev

# Build Tauri Desktop release installers (requires Rust + OS prerequisites)
npm run tauri:build
```
