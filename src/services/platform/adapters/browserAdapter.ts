import type {
  FileExportOptions,
  FileExportResult,
  HostOS,
  PlatformCapabilities,
  PlatformService,
  RuntimeInfo,
  RuntimeTarget,
} from '../types';

export function triggerBlobDownload(filename: string, content: string, mimeType: string): boolean {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof Blob === 'undefined') {
    return false;
  }
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

export class BrowserPlatformAdapter implements PlatformService {
  readonly target: RuntimeTarget = 'web';
  readonly os: HostOS;
  readonly capabilities: PlatformCapabilities;

  constructor(os: HostOS) {
    this.os = os;
    const canFullscreen =
      typeof document !== 'undefined' && Boolean(document.fullscreenEnabled);
    const canShare =
      typeof navigator !== 'undefined' && typeof navigator.share === 'function';

    this.capabilities = {
      isTauri: false,
      isWeb: true,
      isDesktop: os === 'windows' || os === 'macos' || os === 'linux',
      isAndroid: os === 'android',
      canToggleFullscreen: canFullscreen,
      canUseWebShare: canShare,
      prefersBlobDownload: true,
      storageBackend: 'indexeddb-localstorage',
    };
  }

  async getRuntimeInfo(): Promise<RuntimeInfo> {
    return {
      target: 'web',
      os: this.os,
      arch: 'web',
      appName: 'READYROOM',
      appVersion: '1.0.0',
      isTauri: false,
      webviewEngine: 'browser',
    };
  }

  async exportTextFile(options: FileExportOptions): Promise<FileExportResult> {
    const mimeType = options.mimeType ?? 'application/json';
    const ok = triggerBlobDownload(options.filename, options.content, mimeType);
    return ok
      ? { ok: true, method: 'download-anchor' }
      : { ok: false, method: 'failed', message: 'Browser file download is unavailable.' };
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
