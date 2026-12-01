import { BrowserPlatformAdapter } from './adapters/browserAdapter';
import { TauriAndroidPlatformAdapter } from './adapters/tauriAndroidAdapter';
import { TauriDesktopPlatformAdapter } from './adapters/tauriDesktopAdapter';
import { detectRuntimeEnvironment } from './detector';
import type { PlatformService, RuntimeProbeInput } from './types';

export * from './types';
export { detectHostOS, detectRuntimeEnvironment } from './detector';
export { BrowserPlatformAdapter } from './adapters/browserAdapter';
export { TauriDesktopPlatformAdapter } from './adapters/tauriDesktopAdapter';
export { TauriAndroidPlatformAdapter } from './adapters/tauriAndroidAdapter';

export function createPlatformService(probe?: RuntimeProbeInput): PlatformService {
  const detected = detectRuntimeEnvironment(probe);
  if (detected.target === 'tauri-android') {
    return new TauriAndroidPlatformAdapter();
  }
  if (detected.target === 'tauri-desktop') {
    return new TauriDesktopPlatformAdapter(detected.os);
  }
  return new BrowserPlatformAdapter(detected.os);
}

let cachedService: PlatformService | null = null;

export function getPlatformService(): PlatformService {
  if (!cachedService) {
    cachedService = createPlatformService();
  }
  return cachedService;
}
