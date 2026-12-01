import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyStreamingError,
  createNativeMediaBridgeBoundary,
  detectStreamProtocol,
  getDrmComplianceNotice,
  probeWebMediaCapabilities,
  resolveMediaWebViewTarget,
  validateStreamSource,
} from './index';

test('getDrmComplianceNotice never claims unimplemented DRM support', () => {
  const drm = getDrmComplianceNotice();
  assert.equal(drm.drmSupported, false);
  assert.equal(drm.widevine, false);
  assert.equal(drm.fairPlay, false);
  assert.equal(drm.playReady, false);
  assert.equal(drm.status, 'unimplemented-requires-licensed-cdm');
});

test('probeWebMediaCapabilities evaluates codec support and target limitations accurately', () => {
  const wkReport = probeWebMediaCapabilities({
    target: 'macos-wkwebview',
    hasMediaSource: true,
    hasFullscreenApi: true,
    hasTextTracks: true,
    hasAudioTracks: true,
    canPlayType: (mime) =>
      mime.includes('mpegurl') || mime.includes('avc1') ? 'probably' : '',
    isTypeSupported: (mime) => mime.includes('avc1') || mime.includes('mp4a'),
  });

  assert.equal(wkReport.target, 'macos-wkwebview');
  assert.equal(wkReport.nativeHlsSupported, true);
  assert.equal(wkReport.drm.drmSupported, false);
  assert.ok(wkReport.codecs.find((c) => c.id === 'h264')?.supported);
  assert.equal(wkReport.codecs.find((c) => c.id === 'av1')?.supported, false);

  const webview2Report = probeWebMediaCapabilities({
    target: 'windows-webview2',
    hasMediaSource: true,
    canPlayType: (mime) => (mime.includes('avc1') ? 'probably' : ''),
    isTypeSupported: (mime) => mime.includes('avc1') || mime.includes('vp9'),
  });
  assert.equal(webview2Report.nativeHlsSupported, false);
  assert.equal(webview2Report.codecs.find((c) => c.id === 'vp9')?.mseSupported, true);
});

test('validateStreamSource and detectStreamProtocol enforce valid stream URLs', () => {
  assert.equal(detectStreamProtocol('https://cdn.example.com/live/master.m3u8?token=abc'), 'hls');
  assert.equal(detectStreamProtocol('https://cdn.example.com/vod/manifest.mpd'), 'dash');
  assert.equal(detectStreamProtocol('https://cdn.example.com/clip.mp4'), 'mp4');

  const ok = validateStreamSource('https://cdn.example.com/stream/playlist.m3u8');
  assert.equal(ok.valid, true);
  assert.equal(ok.protocol, 'hls');

  const badScheme = validateStreamSource('javascript:alert(1)');
  assert.equal(badScheme.valid, false);
});

test('classifyStreamingError categorizes MediaError codes and DRM/CORS errors', () => {
  const hlsUnsupported = classifyStreamingError(4, 'hls');
  assert.equal(hlsUnsupported.category, 'src-not-supported');
  assert.equal(hlsUnsupported.recoverable, false);

  const netErr = classifyStreamingError(2, 'hls');
  assert.equal(netErr.category, 'network');
  assert.equal(netErr.recoverable, true);

  const drmErr = classifyStreamingError('Widevine EME keySystemAccess denied', 'dash');
  assert.equal(drmErr.category, 'drm-unsupported');
});

test('createNativeMediaBridgeBoundary reports honest unimplemented native bridge metadata', () => {
  assert.equal(resolveMediaWebViewTarget('android', true), 'android-webview');
  const boundary = createNativeMediaBridgeBoundary('android-webview');
  assert.equal(boundary.implemented, false);
  assert.match(boundary.recommendedNativePlayer, /ExoPlayer|Media3/);
});
