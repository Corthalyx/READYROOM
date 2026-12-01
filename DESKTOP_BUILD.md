# DESKTOP_BUILD.md — Windows, macOS, and Linux Desktop Guide

READYROOM compiles into native desktop applications for Windows, macOS, and Linux from the shared `dist/` frontend and `src-tauri/` Rust core.

## 1. Automated Desktop Targets (`.github/workflows/build-desktop.yml`)

| Matrix Job | Runner | Rust Target | Generated Installers |
| --- | --- | --- | --- |
| `windows-x64` | `windows-latest` | `x86_64-pc-windows-msvc` | NSIS `.exe` (`bundle/nsis/*.exe`) & WiX `.msi` (`bundle/msi/*.msi`) |
| `macos-arm64` | `macos-latest` | `aarch64-apple-darwin` | Apple Silicon `.dmg` & `.app` (`bundle/dmg/*.dmg`, `bundle/macos/*.app`) |
| `macos-x64` | `macos-latest` | `x86_64-apple-darwin` | Intel `.dmg` & `.app` (`bundle/dmg/*.dmg`, `bundle/macos/*.app`) |
| `linux-x64` | `ubuntu-22.04` | `x86_64-unknown-linux-gnu` | `.AppImage`, `.deb`, `.rpm` (`bundle/appimage/`, `bundle/deb/`, `bundle/rpm/`) |

## 2. Linux System Prerequisites (Ubuntu / Debian)

Ubuntu 22.04 requires WebKitGTK 4.1 and packaging tools for AppImage, DEB, and RPM generation:

```bash
sudo apt-get update
sudo apt-get install -y \
  libwebkit2gtk-4.1-dev \
  libappindicator3-dev \
  librsvg2-dev \
  patchelf \
  rpm \
  squashfs-tools \
  xdg-utils \
  curl \
  wget \
  file \
  libssl-dev
```

## 3. Windows Prerequisites

- Microsoft Visual Studio Build Tools (C++ Desktop Development workload)
- Rust (`x86_64-pc-windows-msvc`)
- WebView2 Runtime (pre-installed on Windows 10/11)

## 4. macOS Prerequisites

- Xcode Command Line Tools (`xcode-select --install`)
- Rust targets:
  ```bash
  rustup target add aarch64-apple-darwin x86_64-apple-darwin
  ```

## 5. Local Build Command

On the matching host OS:

```bash
npm install
npm run tauri:build
```

Outputs are written to `src-tauri/target/release/bundle/`. For target-specific cross-builds (such as Intel on Apple Silicon macOS), pass `-- --target x86_64-apple-darwin`.
