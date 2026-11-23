import { useSettings } from '@/context/settings-context';
import { useColorScheme as useRNColorScheme } from 'react-native';

export function useColorScheme(): 'light' | 'dark' {
  try {
    const { resolvedTheme } = useSettings();
    return resolvedTheme;
  } catch {
    return useRNColorScheme() === 'dark' ? 'dark' : 'light';
  }
}
