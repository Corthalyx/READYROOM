import {
  classifyStreamingError,
  detectStreamProtocol,
  getDrmComplianceNotice,
  validateStreamSource,
} from './capabilities';
import type {
  AudioTrackOption,
  MediaPlaybackAdapter,
  MediaWebViewTarget,
  NativeMediaBridgeBoundary,
  PlaybackQualityLevel,
  StreamErrorInfo,
  SubtitleTrackOption,
} from './types';

interface LegacyAudioTrack {
  id?: string;
  label?: string;
  language?: string;
  kind?: string;
  enabled?: boolean;
}

interface MediaWithAudioTracks extends HTMLMediaElement {
  audioTracks?: ArrayLike<LegacyAudioTrack>;
}

export class BrowserMediaPlaybackAdapter implements MediaPlaybackAdapter {
  private element: HTMLMediaElement | null = null;
  private sourceUrl = '';
  private lastError: StreamErrorInfo | null = null;

  async attach(element: HTMLMediaElement, sourceUrl: string): Promise<void> {
    const check = validateStreamSource(sourceUrl);
    if (!check.valid) {
      this.lastError = {
        category: 'invalid-source',
        code: null,
        protocol: check.protocol,
        recoverable: false,
        message: check.reason ?? 'Invalid stream URL.',
      };
      throw new Error(this.lastError.message);
    }
    this.element = element;
    this.sourceUrl = sourceUrl;
    this.lastError = null;
    element.src = sourceUrl;
  }

  async detach(): Promise<void> {
    if (this.element) {
      this.element.pause();
      this.element.removeAttribute('src');
      this.element.load();
    }
    this.element = null;
    this.sourceUrl = '';
  }

  getAudioTracks(): AudioTrackOption[] {
    const el = this.element as MediaWithAudioTracks | null;
    if (!el?.audioTracks) return [];
    const list: AudioTrackOption[] = [];
    for (let i = 0; i < el.audioTracks.length; i++) {
      const tr = el.audioTracks[i];
      list.push({
        id: tr.id || String(i),
        label: tr.label || `Audio ${i + 1}`,
        language: tr.language || 'und',
        kind: tr.kind || 'main',
        enabled: Boolean(tr.enabled),
      });
    }
    return list;
  }

  selectAudioTrack(trackId: string): boolean {
    const el = this.element as MediaWithAudioTracks | null;
    if (!el?.audioTracks) return false;
    let found = false;
    for (let i = 0; i < el.audioTracks.length; i++) {
      const tr = el.audioTracks[i];
      const matches = (tr.id || String(i)) === trackId;
      tr.enabled = matches;
      if (matches) found = true;
    }
    return found;
  }

  getSubtitleTracks(): SubtitleTrackOption[] {
    if (!this.element?.textTracks) return [];
    const list: SubtitleTrackOption[] = [];
    for (let i = 0; i < this.element.textTracks.length; i++) {
      const tr = this.element.textTracks[i];
      list.push({
        id: tr.id || String(i),
        label: tr.label || `Track ${i + 1}`,
        language: tr.language || 'und',
        kind: (tr.kind as SubtitleTrackOption['kind']) || 'subtitles',
        mode: tr.mode,
      });
    }
    return list;
  }

  selectSubtitleTrack(trackId: string | null): boolean {
    if (!this.element?.textTracks) return false;
    let matched = trackId === null;
    for (let i = 0; i < this.element.textTracks.length; i++) {
      const tr = this.element.textTracks[i];
      const id = tr.id || String(i);
      if (trackId !== null && id === trackId) {
        tr.mode = 'showing';
        matched = true;
      } else {
        tr.mode = 'disabled';
      }
    }
    return matched;
  }

  getQualityLevels(): PlaybackQualityLevel[] {
    return [{ id: 'auto', label: 'Auto (WebView adaptive)' }];
  }

  setQualityLevel(levelId: string): boolean {
    return levelId === 'auto';
  }

  getLastError(): StreamErrorInfo | null {
    if (this.element?.error) {
      return classifyStreamingError(
        this.element.error.code,
        detectStreamProtocol(this.sourceUrl)
      );
    }
    return this.lastError;
  }
}

export function createNativeMediaBridgeBoundary(
  target: MediaWebViewTarget
): NativeMediaBridgeBoundary {
  const recommendedNativePlayer =
    target === 'android-webview'
      ? 'Android Jetpack Media3 / ExoPlayer plugin via Tauri mobile IPC'
      : target === 'macos-wkwebview'
        ? 'AVPlayer / AVKit native view bridge'
        : target === 'windows-webview2'
          ? 'MediaFoundation / WebView2 + MSE or libmpv native bridge'
          : target === 'linux-webkitgtk'
            ? 'GStreamer 1.x playbin3 / libmpv native bridge'
            : 'HTML5 Video + MediaSource Extensions (hls.js)';

  return {
    implemented: false,
    target,
    recommendedNativePlayer,
    capabilities: [
      'hls-adaptive-streaming',
      'multi-audio-track-selection',
      'webvtt-cea608-subtitles',
      'native-fullscreen-surface',
    ],
    drmNotice: getDrmComplianceNotice().notice,
  };
}
