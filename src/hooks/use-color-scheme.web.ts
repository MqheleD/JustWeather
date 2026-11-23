import { useEffect, useState } from 'react';
import { useColorScheme as useRNColorScheme } from 'react-native';
import { useSettings } from '@/context/settings-context';

/**
 * To support static rendering, this value needs to be re-calculated on the client side for web
 */
export function useColorScheme(): 'light' | 'dark' {
  const [hasHydrated, setHasHydrated] = useState(false);

  useEffect(() => {
    setHasHydrated(true);
  }, []);

  let settingsTheme: 'light' | 'dark' | null = null;
  try {
    const { resolvedTheme } = useSettings();
    settingsTheme = resolvedTheme;
  } catch {
    // outside SettingsProvider fallback
  }

  const deviceScheme = useRNColorScheme() === 'dark' ? 'dark' : 'light';

  if (hasHydrated) {
    return settingsTheme ?? deviceScheme;
  }

  return 'light';
}
