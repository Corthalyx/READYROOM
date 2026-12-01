# PLATFORM_COMPATIBILITY.md — Runtime Behavior & OTT / Media Boundaries

## 1. Runtime Architecture & Storage Across Targets

| Target | Engine | Storage Backend | Export Behavior (`SettingsPage`) |
| --- | --- | --- | --- |
| **Web Browser** | Chrome / Edge / Safari / Firefox | IndexedDB + LocalStorage | Standard Blob download anchor |
| **Windows (Tauri 2)** | WebView2 (Chromium Edge) | WebView2 IndexedDB + LocalStorage | Blob download with clipboard fallback |
| **macOS (Tauri 2)** | WKWebView (WebKit) | WKWebView IndexedDB + LocalStorage | Blob download with clipboard fallback |
| **Linux (Tauri 2)** | WebKitGTK 4.1 | WebKitGTK IndexedDB + LocalStorage | Blob download with clipboard fallback |
| **Android (Tauri 2)** | Android System WebView | WebView IndexedDB + LocalStorage | Android `navigator.share({ files })` -> Blob anchor -> clipboard fallback |

All UI components interact solely with `getPlatformService()` (`src/services/platform/`) and never call Tauri IPC APIs directly.

## 2. Media & OTT Playback Compatibility Boundaries (`src/services/media/`)

`src/services/media/` establishes clean media capability probing (`probeWebMediaCapabilities`), stream source validation (`validateStreamSource`), error categorization (`classifyStreamingError`), and a `MediaPlaybackAdapter` / `NativeMediaBridgeBoundary` contract for future OTT streaming extensions.

> **Important Honesty & Scope Notice**: READYROOM's current UI is a personal workspace organizer without an embedded OTT video player view, and **no native Windows/macOS/Linux/Android WebView binaries were executed inside this Linux web container**. Live playback of authorized HLS/DASH streams must be verified on real OS targets via the CI builds.

### Expected WebView Behavior Matrix (Documented Platform Constraints)

| Capability | Windows WebView2 | macOS WKWebView | Linux WebKitGTK | Android WebView |
| --- | --- | --- | --- | --- |
| **HLS (`.m3u8`)** | Requires MSE (`hls.js`); no native `<video>` HLS | Native AVFoundation HLS supported | Depends on host GStreamer (`gst-plugins-bad` / `libav`) | Modern Chromium WebView supports MSE (`hls.js`); native HLS limited |
| **Codecs (H.264 / AAC)** | Supported broadly | Supported hardware-accelerated | Requires system GStreamer codec packs (`gst-libav`) | Hardware `MediaCodec` H.264/AAC supported |
| **HEVC / AV1 / VP9** | VP9/AV1 good; HEVC needs OS extension/GPU | HEVC supported; AV1 depends on Apple Silicon/OS | Highly dependent on distro GStreamer & VA-API drivers | Depends on Android version & SoC `MediaCodec` |
| **Audio Track Selection** | MSE / `hls.js` API (or experimental `audioTracks`) | Native `HTMLMediaElement.audioTracks` on HLS | Limited; depends on WebKitGTK build & GStreamer | Typically handled via `hls.js` or native ExoPlayer |
| **Subtitles (WebVTT)** | `HTMLMediaElement.textTracks` / custom overlay | Native `<track>` & HLS WebVTT captions | Supported via WebKitGTK `<track>` | Supported via Chromium WebView `<track>` |
| **Fullscreen** | Standard Fullscreen API + Tauri Window `setFullscreen` | Standard Fullscreen API + Tauri Window `setFullscreen` | Standard Fullscreen API + Tauri Window `setFullscreen` | Requires `WebChromeClient` custom view for `<video>` fullscreen; document fullscreen supported |
| **DRM (Widevine / FairPlay / PlayReady)** | **Not enabled** (requires licensed CDM & license backend) | **Not enabled** (requires Apple FairPlay entitlement & SDK) | **Not supported** in standard upstream WebKitGTK | **Not enabled** (requires native Jetpack Media3 / ExoPlayer + Widevine CDM) |

## 3. Native Media Integration Boundary

`createNativeMediaBridgeBoundary()` (`src/services/media/adapter.ts`) defines the upgrade seam (`implemented: false`) for attaching future native players without rewriting React UI:
- **Android**: Jetpack Media3 / ExoPlayer Tauri mobile plugin
- **macOS**: Native `AVPlayer` / `AVKit` surface
- **Windows**: MediaFoundation / `hls.js` MSE or `libmpv` bridge
- **Linux**: GStreamer 1.x `playbin3` / `libmpv` bridge (set `bundleMediaFramework: true` in `tauri.conf.json` for self-contained AppImage media libs when shipping native Linux video)

No DRM playback is claimed or implied unless an actual licensed CDM and verified license server integration are implemented.
