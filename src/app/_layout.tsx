import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { registerWidgetTaskHandler } from 'react-native-android-widget';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { SettingsProvider, useSettings } from '@/context/settings-context';
import { widgetTaskHandler } from '../../widgets/widget-task-handler';

// Register the widget task handler at the top-level scope
registerWidgetTaskHandler(widgetTaskHandler);

SplashScreen.preventAutoHideAsync();

function LayoutContent() {
  const { resolvedTheme } = useSettings();

  return (
    <ThemeProvider value={resolvedTheme === 'dark' ? DarkTheme : DefaultTheme}>
      <StatusBar style={resolvedTheme === 'dark' ? 'light' : 'dark'} />
      <AnimatedSplashOverlay />
      <AppTabs />
    </ThemeProvider>
  );
}

export default function TabLayout() {
  return (
    <SettingsProvider>
      <LayoutContent />
    </SettingsProvider>
  );
}
