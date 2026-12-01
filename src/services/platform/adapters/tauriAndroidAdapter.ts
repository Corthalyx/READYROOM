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

export class TauriAndroidPlatformAdapter implements PlatformService {
  readonly target: RuntimeTarget = 'tauri-android';
  readonly os: HostOS = 'android';
  readonly capabilities: PlatformCapabilities;

  constructor() {
    const canShare =
      typeof navigator !== 'undefined' && typeof navigator.share === 'function';
    const canFullscreen =
      typeof document !== 'undefined' && Boolean(document.fullscreenEnabled);

    this.capabilities = {
      isTauri: true,
      isWeb: false,
      isDesktop: false,
      isAndroid: true,
      canToggleFullscreen: canFullscreen,
      canUseWebShare: canShare,
      prefersBlobDownload: !canShare,
      storageBackend: 'indexeddb-localstorage',
    };
  }

  async getRuntimeInfo(): Promise<RuntimeInfo> {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const meta = await invoke<RustRuntimeMetadata>('get_runtime_info');
      return {
        target: 'tauri-android',
        os: 'android',
        arch: meta.arch || 'aarch64',
        appName: meta.appName || 'READYROOM',
        appVersion: meta.appVersion || '1.0.0',
        isTauri: true,
        webviewEngine: 'android-system-webview',
      };
    } catch {
      return {
        target: 'tauri-android',
        os: 'android',
        arch: 'unknown',
        appName: 'READYROOM',
        appVersion: '1.0.0',
        isTauri: true,
        webviewEngine: 'android-system-webview',
      };
    }
  }

  async exportTextFile(options: FileExportOptions): Promise<FileExportResult> {
    const mimeType = options.mimeType ?? 'application/json';

    // Android WebView often suppresses <a download> blob links; prefer Web Share when supported.
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof File !== 'undefined') {
      try {
        const file = new File([options.content], options.filename, { type: mimeType });
        const canShareFiles =
          typeof navigator.canShare !== 'function' || navigator.canShare({ files: [file] });
        if (canShareFiles) {
          await navigator.share({
            files: [file],
            title: options.filename,
          });
          return { ok: true, method: 'web-share' };
        }
      } catch (err) {
        // User cancellation or unsupported file share; fall back cleanly below
        if (err instanceof Error && err.name === 'AbortError') {
          return { ok: false, method: 'web-share', message: 'Share cancelled.' };
        }
      }
    }

    if (triggerBlobDownload(options.filename, options.content, mimeType)) {
      return { ok: true, method: 'download-anchor' };
    }

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(options.content);
        return {
          ok: true,
          method: 'clipboard',
          message: 'Copied JSON backup to clipboard.',
        };
      }
    } catch {
      // Clipboard denied
    }

    return { ok: false, method: 'failed', message: 'Android export unavailable in this WebView.' };
  }

  async isFullscreen(): Promise<boolean> {
    if (typeof document === 'undefined') return false;
    return Boolean(document.fullscreenElement);
  }

  async setFullscreen(enabled: boolean): Promise<boolean> {
    if (typeof document === 'undefined') return false;
    try {
      if (enabled && !document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
        return true;
      }
      if (!enabled && document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
        return true;
      }
      return Boolean(document.fullscreenElement) === enabled;
    } catch {
      return false;
    }
  }

  async setWindowTitle(title: string): Promise<void> {
    if (typeof document !== 'undefined') {
      document.title = title;
    }
  }
}
