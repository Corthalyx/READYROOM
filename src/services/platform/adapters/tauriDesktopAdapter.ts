import type {
  FileExportOptions,
  FileExportResult,
  HostOS,
  PlatformCapabilities,
  PlatformService,
  RuntimeInfo,
  RuntimeTarget,
} from '../types';
import { triggerBlobDownload } from './browserAdapter';

interface RustRuntimeMetadata {
  appName: string;
  appVersion: string;
  os: string;
  arch: string;
  isMobile: boolean;
  isDesktop: boolean;
}

function resolveDesktopWebViewEngine(os: HostOS): RuntimeInfo['webviewEngine'] {
  if (os === 'windows') return 'webview2-edge-chromium';
  if (os === 'macos') return 'wkwebview-webkit';
  if (os === 'linux') return 'webkitgtk-gstreamer';
  return 'unknown';
}

export class TauriDesktopPlatformAdapter implements PlatformService {
  readonly target: RuntimeTarget = 'tauri-desktop';
  readonly os: HostOS;
  readonly capabilities: PlatformCapabilities;

  constructor(os: HostOS) {
    this.os = os;
    this.capabilities = {
      isTauri: true,
      isWeb: false,
      isDesktop: true,
      isAndroid: false,
      canToggleFullscreen: true,
      canUseWebShare:
        typeof navigator !== 'undefined' && typeof navigator.share === 'function',
      prefersBlobDownload: true,
      storageBackend: 'indexeddb-localstorage',
    };
  }

  async getRuntimeInfo(): Promise<RuntimeInfo> {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const meta = await invoke<RustRuntimeMetadata>('get_runtime_info');
      const detectedOs =
        meta.os === 'windows' || meta.os === 'macos' || meta.os === 'linux'
          ? meta.os
          : this.os;

      return {
        target: 'tauri-desktop',
        os: detectedOs,
        arch: meta.arch || 'unknown',
        appName: meta.appName || 'READYROOM',
        appVersion: meta.appVersion || '1.0.0',
        isTauri: true,
        webviewEngine: resolveDesktopWebViewEngine(detectedOs),
      };
    } catch {
      return {
        target: 'tauri-desktop',
        os: this.os,
        arch: 'unknown',
        appName: 'READYROOM',
        appVersion: '1.0.0',
        isTauri: true,
        webviewEngine: resolveDesktopWebViewEngine(this.os),
      };
    }
  }

  async exportTextFile(options: FileExportOptions): Promise<FileExportResult> {
    const mimeType = options.mimeType ?? 'application/json';
    const downloaded = triggerBlobDownload(options.filename, options.content, mimeType);
    if (downloaded) {
      return { ok: true, method: 'download-anchor' };
    }
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(options.content);
        return {
          ok: true,
          method: 'clipboard',
          message: 'Copied backup JSON to clipboard.',
        };
      }
    } catch {
      // Clipboard fallback unavailable
    }
    return { ok: false, method: 'failed', message: 'Unable to export file in desktop WebView.' };
  }

  async isFullscreen(): Promise<boolean> {
    try {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      return await getCurrentWindow().isFullscreen();
    } catch {
      if (typeof document !== 'undefined') {
        return Boolean(document.fullscreenElement);
      }
      return false;
    }
  }

  async setFullscreen(enabled: boolean): Promise<boolean> {
    try {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      await getCurrentWindow().setFullscreen(enabled);
      return true;
    } catch {
      if (typeof document !== 'undefined') {
        try {
          if (enabled && !document.fullscreenElement && document.documentElement.requestFullscreen) {
            await document.documentElement.requestFullscreen();
            return true;
          }
          if (!enabled && document.fullscreenElement && document.exitFullscreen) {
            await document.exitFullscreen();
            return true;
          }
        } catch {
          return false;
        }
      }
      return false;
    }
  }

  async setWindowTitle(title: string): Promise<void> {
    try {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      await getCurrentWindow().setTitle(title);
    } catch {
      if (typeof document !== 'undefined') {
        document.title = title;
      }
    }
  }
}
