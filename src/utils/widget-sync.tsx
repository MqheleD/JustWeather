import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { requestWidgetUpdate } from 'react-native-android-widget';

import { WIDGET_SYNC_KEY, formatTempValue, formatWindValue } from '@/utils/weather';
import {
  createWidgetTree,
  type WidgetSyncPayload,
  type WidgetThemeMode,
} from '../../widgets/widget-task-handler';

export const ANDROID_WIDGET_NAME = 'JustWeather';

export async function pushWidgetUpdate(payload: WidgetSyncPayload): Promise<void> {
  try {
    await AsyncStorage.setItem(WIDGET_SYNC_KEY, JSON.stringify(payload));
  } catch (err) {
    console.log('Error persisting widget payload:', err);
  }

  if (Platform.OS !== 'android') return;

  try {
    await requestWidgetUpdate({
      widgetName: ANDROID_WIDGET_NAME,
      renderWidget: () =>
        createWidgetTree(payload, payload.themeMode ?? 'system', Boolean(payload.isDark)),
    });
  } catch {
    // Safe when widget is not added to the homescreen or in Expo Go/web
  }
}

export async function resyncWidgetWithPrefs(prefs: {
  isFahrenheit: boolean;
  isMph: boolean;
  isDark: boolean;
  themeMode: WidgetThemeMode;
}): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(WIDGET_SYNC_KEY);
    if (!raw) return;
    const existing: WidgetSyncPayload = JSON.parse(raw);

    const updated: WidgetSyncPayload = {
      ...existing,
      isDark: prefs.isDark,
      themeMode: prefs.themeMode,
      ...(typeof existing.rawTodayTemp === 'number'
        ? { todayTemp: formatTempValue(existing.rawTodayTemp, prefs.isFahrenheit) }
        : {}),
      ...(existing.rawYesterdayTemp !== undefined
        ? {
            yesterdayTemp:
              existing.rawYesterdayTemp !== null
                ? formatTempValue(existing.rawYesterdayTemp, prefs.isFahrenheit)
                : '--',
          }
        : {}),
      ...(typeof existing.rawWindKmh === 'number'
        ? { wind: formatWindValue(existing.rawWindKmh, prefs.isMph) }
        : {}),
      ...(typeof existing.rawMorningTemp === 'number'
        ? { morningTemp: formatTempValue(existing.rawMorningTemp, prefs.isFahrenheit) }
        : {}),
      ...(typeof existing.rawNoonTemp === 'number'
        ? { noonTemp: formatTempValue(existing.rawNoonTemp, prefs.isFahrenheit) }
        : {}),
    };

    await pushWidgetUpdate(updated);
  } catch {
    // Ignore sync errors when widget cache isn't initialized yet
  }
}
