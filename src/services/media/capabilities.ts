import type { HostOS } from '../platform/types';
import type {
  CodecSupportStatus,
  DrmStatusReport,
  MediaCapabilitiesReport,
  MediaProbeEnvironment,
  MediaWebViewTarget,
  StreamErrorInfo,
  StreamProtocol,
} from './types';

const PROBE_CODECS: Array<{
  id: CodecSupportStatus['id'];
  label: string;
  mimeType: string;
}> = [
  {
    id: 'hls-native',
    label: 'Native HLS (.m3u8)',
    mimeType: 'application/vnd.apple.mpegurl',
  },
  {
    id: 'h264',
    label: 'H.264 / AVC (High Profile)',
    mimeType: 'video/mp4; codecs="avc1.640028, mp4a.40.2"',
  },
  {
    id: 'h265',
    label: 'H.265 / HEVC',
    mimeType: 'video/mp4; codecs="hvc1.1.6.L120.90"',
  },
  {
    id: 'vp9',
    label: 'VP9',
    mimeType: 'video/webm; codecs="vp9, opus"',
  },
  {
    id: 'av1',
    label: 'AV1',
    mimeType: 'video/mp4; codecs="av01.0.08M.08"',
  },
  {
    id: 'aac',
    label: 'AAC-LC Audio',
    mimeType: 'audio/mp4; codecs="mp4a.40.2"',
  },
  {
    id: 'opus',
    label: 'Opus Audio',
    mimeType: 'audio/webm; codecs="opus"',
  },
];

export function resolveMediaWebViewTarget(os: HostOS, isTauri: boolean): MediaWebViewTarget {
  if (!isTauri) return 'browser';
  if (os === 'windows') return 'windows-webview2';
  if (os === 'macos') return 'macos-wkwebview';
  if (os === 'linux') return 'linux-webkitgtk';
  if (os === 'android') return 'android-webview';
  return 'browser';
}

export function getDrmComplianceNotice(): DrmStatusReport {
  return {
    drmSupported: false,
    status: 'unimplemented-requires-licensed-cdm',
    widevine: false,
    fairPlay: false,
    playReady: false,
    notice:
      'DRM playback is NOT enabled. Protected Widevine, FairPlay, or PlayReady streams require a licensed Content Decryption Module (CDM), platform entitlements, and native player integration.',
  };
}

export function getOsPlaybackLimitations(target: MediaWebViewTarget): string[] {
  switch (target) {
    case 'windows-webview2':
      return [
        'Requires MSE (e.g., hls.js) for HLS playback because Edge/WebView2 does not play .m3u8 natively in <video>.',
        'HEVC playback depends on OS/GPU hardware decoder and Windows HEVC Video Extensions.',
        'Protected DRM streams require licensed PlayReady/Widevine configuration and verified license server integration.',
      ];
    case 'macos-wkwebview':
      return [
        'Supports native HLS (.m3u8) directly via AVFoundation inside WKWebView.',
        'AV1 and VP9 support varies by macOS version and Apple Silicon / Intel hardware decoding.',
        'HTML5 AudioTrackList and FairPlay DRM require Safari/AVPlayer-compatible HLS manifests and Apple FairPlay credentials.',
      ];
    case 'linux-webkitgtk':
      return [
        'Audio, video, and HLS demuxing depend on host GStreamer plugins (gst-plugins-base, good, bad, ugly, libav).',
        'MSE, multi-audio track switching, and hardware VA-API acceleration vary across distributions and graphics drivers.',
        'Widevine/PlayReady DRM is not available in standard upstream WebKitGTK builds.',
      ];
    case 'android-webview':
      return [
        'Capabilities depend on the device Android System WebView version and MediaCodec hardware decoders.',
        'MSE HLS via hls.js works in modern Chromium WebView; complex adaptive streaming and Widevine L1 typically require a native ExoPlayer/Media3 Kotlin plugin.',
        'Inline/fullscreen video behavior requires WebChromeClient custom view handling for native fullscreen transitions.',
      ];
    default:
      return [
        'Codec and HLS playback depend on browser engine (Chromium, WebKit, or Gecko).',
        'Non-Safari browsers generally require MediaSource Extensions (hls.js) for .m3u8 streams.',
      ];
  }
}

export function probeWebMediaCapabilities(
  env?: MediaProbeEnvironment
): MediaCapabilitiesReport {
  const target = env?.target ?? 'browser';
  const hasDom = typeof document !== 'undefined';
  const videoEl = hasDom ? document.createElement('video') : null;

  const canPlayFn =
    env?.canPlayType ??
    (videoEl
      ? (mime: string) => videoEl.canPlayType(mime) as '' | 'maybe' | 'probably'
      : () => '' as const);

  const mediaSourceAvailable =
    env?.hasMediaSource ??
    (typeof window !== 'undefined' && typeof window.MediaSource !== 'undefined');

  const isTypeSupportedFn =
    env?.isTypeSupported ??
    (mediaSourceAvailable && typeof window.MediaSource?.isTypeSupported === 'function'
      ? (mime: string) => window.MediaSource.isTypeSupported(mime)
      : () => false);

  const codecs: CodecSupportStatus[] = PROBE_CODECS.map((item) => {
    const canPlayTypeResult = canPlayFn(item.mimeType);
    const mseSupported =
      item.id === 'hls-native' ? false : Boolean(mediaSourceAvailable && isTypeSupportedFn(item.mimeType));
    const supported = canPlayTypeResult !== '' || mseSupported;
    return {
      id: item.id,
      label: item.label,
      mimeType: item.mimeType,
      canPlayTypeResult,
      mseSupported,
      supported,
    };
  });

  const hlsEntry = codecs.find((c) => c.id === 'hls-native');

  return {
    target,
    mediaSourceAvailable,
    nativeHlsSupported: Boolean(hlsEntry?.supported),
    fullscreenSupported:
      env?.hasFullscreenApi ??
      Boolean(hasDom && document.fullscreenEnabled),
    textTracksSupported:
      env?.hasTextTracks ?? Boolean(videoEl && 'textTracks' in videoEl),
    audioTracksPropertySupported:
      env?.hasAudioTracks ?? Boolean(videoEl && 'audioTracks' in videoEl),
    codecs,
    drm: getDrmComplianceNotice(),
    limitations: getOsPlaybackLimitations(target),
  };
}

export function detectStreamProtocol(url: string): StreamProtocol {
  const trimmed = url.trim().toLowerCase();
  if (!trimmed) return 'unknown';
  const withoutQuery = trimmed.split('#')[0].split('?')[0];
  if (withoutQuery.endsWith('.m3u8')) return 'hls';
  if (withoutQuery.endsWith('.mpd')) return 'dash';
  if (withoutQuery.endsWith('.mp4') || withoutQuery.endsWith('.m4v') || withoutQuery.endsWith('.webm')) {
    return 'mp4';
  }
  return 'unknown';
}

export function validateStreamSource(url: string): {
  valid: boolean;
  protocol: StreamProtocol;
  reason?: string;
} {
  const trimmed = url.trim();
  if (!trimmed) {
    return { valid: false, protocol: 'unknown', reason: 'Stream URL is empty.' };
  }
  try {
    const parsed = new URL(trimmed);
    const allowedProtocols = ['https:', 'http:', 'blob:', 'asset:'];
    if (!allowedProtocols.includes(parsed.protocol)) {
      return {
        valid: false,
        protocol: 'unknown',
        reason: `Unsupported URI scheme "${parsed.protocol}".`,
      };
    }
    return {
      valid: true,
      protocol: detectStreamProtocol(trimmed),
    };
  } catch {
    return {
      valid: false,
      protocol: 'unknown',
      reason: 'Stream URL is malformed.',
    };
  }
}

export function classifyStreamingError(
  codeOrMessage: number | string,
  protocol: StreamProtocol = 'unknown'
): StreamErrorInfo {
  if (typeof codeOrMessage === 'number') {
    switch (codeOrMessage) {
      case 1:
        return {
          category: 'aborted',
          code: 1,
          protocol,
          recoverable: true,
          message: 'Playback was aborted by the user or element reset.',
        };
      case 2:
        return {
          category: 'network',
          code: 2,
          protocol,
          recoverable: true,
          message: 'Network error interrupted stream fetching.',
        };
      case 3:
        return {
          category: 'decode',
          code: 3,
          protocol,
          recoverable: false,
          message: 'Media decoding failed due to corrupted segments or unsupported codec profile.',
        };
      case 4:
        return {
          category: 'src-not-supported',
          code: 4,
          protocol,
          recoverable: false,
          message:
            protocol === 'hls'
              ? 'HLS manifest is not natively supported in this WebView without MSE/hls.js or a native player.'
              : 'Media source format or container is not supported in this runtime.',
        };
      default:
        return {
          category: 'unknown',
          code: codeOrMessage,
          protocol,
          recoverable: false,
          message: `Unhandled media error code ${codeOrMessage}.`,
        };
    }
  }

  const lower = codeOrMessage.toLowerCase();
  if (lower.includes('drm') || lower.includes('widevine') || lower.includes('fairplay') || lower.includes('playready') || lower.includes('eme')) {
    return {
      category: 'drm-unsupported',
      code: null,
      protocol,
      recoverable: false,
      message: 'Encrypted/DRM playback requires a licensed CDM and native player integration.',
    };
  }
  if (lower.includes('cors') || lower.includes('401') || lower.includes('403') || lower.includes('unauthorized')) {
    return {
      category: 'cors-or-auth',
      code: null,
      protocol,
      recoverable: false,
      message: 'Stream server rejected request due to missing authorization or CORS headers.',
    };
  }
  if (lower.includes('network') || lower.includes('fetch') || lower.includes('timeout')) {
    return {
      category: 'network',
      code: null,
      protocol,
      recoverable: true,
      message: 'Stream request failed due to a network timeout or offline state.',
    };
  }
  return {
    category: 'unknown',
    code: null,
    protocol,
    recoverable: false,
    message: codeOrMessage || 'Unknown streaming error.',
  };
}
