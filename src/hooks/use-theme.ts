/**
 * Learn more about light and dark modes:
 * https://docs.expo.dev/guides/color-schemes/
 */

import { Colors } from '@/constants/theme';
import { useSettings } from '@/context/settings-context';
import { useColorScheme } from '@/hooks/use-color-scheme';

export function useTheme() {
  try {
    const { resolvedTheme } = useSettings();
    return Colors[resolvedTheme];
  } catch {
    const scheme = useColorScheme();
    const theme = scheme === 'dark' ? 'dark' : 'light';
    return Colors[theme];
  }
}
