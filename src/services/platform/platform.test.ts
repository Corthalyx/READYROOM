import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BrowserPlatformAdapter,
  TauriAndroidPlatformAdapter,
  TauriDesktopPlatformAdapter,
  createPlatformService,
  detectHostOS,
  detectRuntimeEnvironment,
} from './index';

test('detectRuntimeEnvironment identifies plain browser environments safely', () => {
  const winBrowser = detectRuntimeEnvironment({
    hasTauriInternals: false,
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0',
    platform: 'Win32',
  });
  assert.equal(winBrowser.target, 'web');
  assert.equal(winBrowser.os, 'windows');
  assert.equal(winBrowser.isTauri, false);

  const androidBrowser = detectRuntimeEnvironment({
    hasTauriInternals: false,
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile',
    platform: 'Linux armv8l',
  });
  assert.equal(androidBrowser.target, 'web');
  assert.equal(androidBrowser.os, 'android');
  assert.equal(androidBrowser.isTauri, false);
});

test('detectRuntimeEnvironment distinguishes Tauri Desktop from Tauri Android', () => {
  const tauriMac = detectRuntimeEnvironment({
    hasTauriInternals: true,
    tauriPlatformEnv: 'macos',
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
  });
  assert.equal(tauriMac.target, 'tauri-desktop');
  assert.equal(tauriMac.os, 'macos');
  assert.equal(tauriMac.isTauri, true);

  const tauriLinux = detectRuntimeEnvironment({
    hasTauriInternals: true,
    tauriPlatformEnv: 'linux',
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/605.1.15',
  });
  assert.equal(tauriLinux.target, 'tauri-desktop');
  assert.equal(tauriLinux.os, 'linux');

  const tauriAndroid = detectRuntimeEnvironment({
    hasTauriInternals: true,
    tauriPlatformEnv: 'android',
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36',
  });
  assert.equal(tauriAndroid.target, 'tauri-android');
  assert.equal(tauriAndroid.os, 'android');
  assert.equal(tauriAndroid.isTauri, true);
});

test('detectHostOS handles fallback values cleanly', () => {
  assert.equal(detectHostOS({}), 'unknown');
  assert.equal(detectHostOS({ tauriPlatformEnv: 'darwin' }), 'macos');
  assert.equal(detectHostOS({ tauriPlatformEnv: 'windows' }), 'windows');
});

test('createPlatformService selects the matching adapter instance', async () => {
  const webSvc = createPlatformService({
    hasTauriInternals: false,
    userAgent: 'Mozilla/5.0 (Windows NT 10.0)',
  });
  assert.ok(webSvc instanceof BrowserPlatformAdapter);
  assert.equal(webSvc.capabilities.isWeb, true);
  assert.equal(webSvc.capabilities.isTauri, false);
  const webInfo = await webSvc.getRuntimeInfo();
  assert.equal(webInfo.webviewEngine, 'browser');

  const desktopSvc = createPlatformService({
    hasTauriInternals: true,
    tauriPlatformEnv: 'linux',
  });
  assert.ok(desktopSvc instanceof TauriDesktopPlatformAdapter);
  assert.equal(desktopSvc.capabilities.isDesktop, true);
  const desktopInfo = await desktopSvc.getRuntimeInfo();
  assert.equal(desktopInfo.webviewEngine, 'webkitgtk-gstreamer');

  const androidSvc = createPlatformService({
    hasTauriInternals: true,
    tauriPlatformEnv: 'android',
  });
  assert.ok(androidSvc instanceof TauriAndroidPlatformAdapter);
  assert.equal(androidSvc.capabilities.isAndroid, true);
  const androidInfo = await androidSvc.getRuntimeInfo();
  assert.equal(androidInfo.webviewEngine, 'android-system-webview');
});
