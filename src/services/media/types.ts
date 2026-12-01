export type StreamProtocol = 'hls' | 'dash' | 'mp4' | 'unknown';

export type MediaWebViewTarget =
  | 'windows-webview2'
  | 'macos-wkwebview'
  | 'linux-webkitgtk'
  | 'android-webview'
  | 'browser';

export interface CodecSupportStatus {
  id: 'h264' | 'h265' | 'vp9' | 'av1' | 'aac' | 'opus' | 'hls-native';
  label: string;
  mimeType: string;
  canPlayTypeResult: 'probably' | 'maybe' | '';
  mseSupported: boolean;
  supported: boolean;
}

export interface MediaCapabilitiesReport {
  target: MediaWebViewTarget;
  mediaSourceAvailable: boolean;
  nativeHlsSupported: boolean;
  fullscreenSupported: boolean;
  textTracksSupported: boolean;
  audioTracksPropertySupported: boolean;
  codecs: CodecSupportStatus[];
  drm: DrmStatusReport;
  limitations: string[];
}

export interface DrmStatusReport {
  drmSupported: false;
  status: 'unimplemented-requires-licensed-cdm';
  widevine: false;
  fairPlay: false;
  playReady: false;
  notice: string;
}

export interface AudioTrackOption {
  id: string;
  label: string;
  language: string;
  kind: string;
  enabled: boolean;
}

export interface SubtitleTrackOption {
  id: string;
  label: string;
  language: string;
  kind: 'subtitles' | 'captions' | 'descriptions' | 'chapters' | 'metadata';
  mode: 'disabled' | 'hidden' | 'showing';
}

export interface PlaybackQualityLevel {
  id: string;
  label: string;
  width?: number;
  height?: number;
  bitrateBps?: number;
}

export type StreamErrorCategory =
  | 'aborted'
  | 'network'
  | 'decode'
  | 'src-not-supported'
  | 'cors-or-auth'
  | 'drm-unsupported'
  | 'invalid-source'
  | 'unknown';

export interface StreamErrorInfo {
  category: StreamErrorCategory;
  code: number | null;
  protocol: StreamProtocol;
  recoverable: boolean;
  message: string;
}

export interface MediaProbeEnvironment {
  target?: MediaWebViewTarget;
  canPlayType?: (mimeType: string) => '' | 'maybe' | 'probably';
  isTypeSupported?: (mimeType: string) => boolean;
  hasMediaSource?: boolean;
  hasFullscreenApi?: boolean;
  hasTextTracks?: boolean;
  hasAudioTracks?: boolean;
}

export interface NativeMediaBridgeBoundary {
  implemented: false;
  target: MediaWebViewTarget;
  recommendedNativePlayer: string;
  capabilities: string[];
  drmNotice: string;
}

export interface MediaPlaybackAdapter {
  attach(element: HTMLMediaElement, sourceUrl: string): Promise<void>;
  detach(): Promise<void>;
  getAudioTracks(): AudioTrackOption[];
  selectAudioTrack(trackId: string): boolean;
  getSubtitleTracks(): SubtitleTrackOption[];
  selectSubtitleTrack(trackId: string | null): boolean;
  getQualityLevels(): PlaybackQualityLevel[];
  setQualityLevel(levelId: string): boolean;
  getLastError(): StreamErrorInfo | null;
}
