export type RuntimeTarget = 'web' | 'tauri-desktop' | 'tauri-android';

export type HostOS = 'windows' | 'macos' | 'linux' | 'android' | 'ios' | 'unknown';

export interface RuntimeProbeInput {
  hasTauriInternals?: boolean;
  tauriPlatformEnv?: string;
  userAgent?: string;
  platform?: string;
}

export interface PlatformCapabilities {
  isTauri: boolean;
  isWeb: boolean;
  isDesktop: boolean;
  isAndroid: boolean;
  canToggleFullscreen: boolean;
  canUseWebShare: boolean;
  prefersBlobDownload: boolean;
  storageBackend: 'indexeddb-localstorage';
}

export interface RuntimeInfo {
  target: RuntimeTarget;
  os: HostOS;
  arch: string;
  appName: string;
  appVersion: string;
  isTauri: boolean;
  webviewEngine:
    | 'browser'
    | 'webview2-edge-chromium'
    | 'wkwebview-webkit'
    | 'webkitgtk-gstreamer'
    | 'android-system-webview'
    | 'unknown';
}

export interface FileExportOptions {
  filename: string;
  content: string;
  mimeType?: string;
}

export interface FileExportResult {
  ok: boolean;
  method: 'download-anchor' | 'web-share' | 'clipboard' | 'failed';
  message?: string;
}

export interface PlatformService {
  readonly target: RuntimeTarget;
  readonly os: HostOS;
  readonly capabilities: PlatformCapabilities;
  getRuntimeInfo(): Promise<RuntimeInfo>;
  exportTextFile(options: FileExportOptions): Promise<FileExportResult>;
  isFullscreen(): Promise<boolean>;
  setFullscreen(enabled: boolean): Promise<boolean>;
  setWindowTitle(title: string): Promise<void>;
}
