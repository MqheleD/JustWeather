export interface SafeUpdatesInfo {
  isAvailable: boolean;
  isEnabled: boolean;
  channel: string;
  runtimeVersion: string;
  updateId: string | null;
  isEmbeddedLaunch: boolean;
}

let UpdatesModule: typeof import('expo-updates') | null = null;
let hasAttemptedLoad = false;

function loadUpdatesModule() {
  if (!hasAttemptedLoad) {
    hasAttemptedLoad = true;
    try {
      // Conditionally require so it won't crash when running on a dev binary
      // that was built before expo-updates was added.
      UpdatesModule = require('expo-updates');
    } catch {
      UpdatesModule = null;
    }
  }
  return UpdatesModule;
}

export function getUpdatesInfo(): SafeUpdatesInfo {
  const mod = loadUpdatesModule();
  if (!mod) {
    return {
      isAvailable: false,
      isEnabled: false,
      channel: 'main',
      runtimeVersion: 'appVersion (1.0.0)',
      updateId: null,
      isEmbeddedLaunch: true,
    };
  }

  return {
    isAvailable: true,
    isEnabled: Boolean(mod.isEnabled),
    channel: mod.channel || 'main',
    runtimeVersion: String(mod.runtimeVersion || '1.0.0'),
    updateId: mod.updateId || null,
    isEmbeddedLaunch: Boolean(mod.isEmbeddedLaunch),
  };
}

export async function checkAndFetchUpdate(): Promise<{
  success: boolean;
  message: string;
  reloaded?: boolean;
}> {
  const mod = loadUpdatesModule();
  if (!mod) {
    return {
      success: false,
      message:
        'Native ExpoUpdates module not present in current binary yet. Rebuild with "npx expo run:android" or EAS build to enable native OTA updates.',
    };
  }

  if (!mod.isEnabled) {
    return {
      success: true,
      message:
        'OTA channel "main" configured. Updates download automatically in installed standalone or EAS development builds.',
    };
  }

  try {
    const update = await mod.checkForUpdateAsync();
    if (update.isAvailable) {
      await mod.fetchUpdateAsync();
      await mod.reloadAsync();
      return { success: true, message: 'Update downloaded! Reloading app...', reloaded: true };
    }
    return { success: true, message: 'App is already up to date.' };
  } catch (err: any) {
    return {
      success: false,
      message: `Check failed: ${err?.message || 'unknown error'}`,
    };
  }
}
