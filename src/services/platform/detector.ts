import type { HostOS, RuntimeProbeInput, RuntimeTarget } from './types';

export interface DetectedEnvironment {
  target: RuntimeTarget;
  os: HostOS;
  isTauri: boolean;
}

export function detectHostOS(input: RuntimeProbeInput): HostOS {
  const tauriPlatform = (input.tauriPlatformEnv ?? '').toLowerCase();
  const ua = (input.userAgent ?? '').toLowerCase();
  const plat = (input.platform ?? '').toLowerCase();

  if (tauriPlatform === 'android' || ua.includes('android')) {
    return 'android';
  }
  if (tauriPlatform === 'ios' || /iphone|ipad|ipod/.test(ua)) {
    return 'ios';
  }
  if (tauriPlatform === 'windows' || plat.includes('win') || ua.includes('windows')) {
    return 'windows';
  }
  if (
    tauriPlatform === 'macos' ||
    tauriPlatform === 'darwin' ||
    plat.includes('mac') ||
    ua.includes('mac os') ||
    ua.includes('macintosh')
  ) {
    return 'macos';
  }
  if (tauriPlatform === 'linux' || plat.includes('linux') || ua.includes('linux') || ua.includes('x11')) {
    return 'linux';
  }
  return 'unknown';
}

export function detectRuntimeEnvironment(customInput?: RuntimeProbeInput): DetectedEnvironment {
  const hasGlobalWindow = typeof window !== 'undefined';
  const hasGlobalNavigator = typeof navigator !== 'undefined';
  const envMeta =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env as Record<string, unknown>)
      : undefined;

  const hasTauriInternals =
    customInput?.hasTauriInternals ??
    Boolean(
      hasGlobalWindow &&
        ('__TAURI_INTERNALS__' in window || '__TAURI__' in window)
    );

  const tauriPlatformEnv =
    customInput?.tauriPlatformEnv ??
    (typeof envMeta?.TAURI_ENV_PLATFORM === 'string' ? envMeta.TAURI_ENV_PLATFORM : '');

  const userAgent =
    customInput?.userAgent ?? (hasGlobalNavigator ? navigator.userAgent : '');

  const platform =
    customInput?.platform ?? (hasGlobalNavigator ? navigator.platform : '');

  const os = detectHostOS({
    hasTauriInternals,
    tauriPlatformEnv,
    userAgent,
    platform,
  });

  if (!hasTauriInternals) {
    return {
      target: 'web',
      os,
      isTauri: false,
    };
  }

  if (os === 'android') {
    return {
      target: 'tauri-android',
      os: 'android',
      isTauri: true,
    };
  }

  return {
    target: 'tauri-desktop',
    os,
    isTauri: true,
  };
}
