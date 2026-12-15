import React from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { requestWidgetUpdate } from 'react-native-android-widget';

import { WIDGET_SYNC_KEY, formatTempValue, formatWindValue } from '@/utils/weather';
import { HelloWidget } from '../../widgets/HelloWidget';
import type { WidgetSyncPayload } from '../../widgets/widget-task-handler';

export async function pushWidgetUpdate(payload: WidgetSyncPayload): Promise<void> {
  try {
    await AsyncStorage.setItem(WIDGET_SYNC_KEY, JSON.stringify(payload));
  } catch (err) {
    console.log('Error persisting widget payload:', err);
  }

  if (Platform.OS !== 'android') return;

  try {
    await requestWidgetUpdate({
      widgetName: 'Hello',
      renderWidget: () => (
        <HelloWidget
          city={payload.city}
          todayTemp={payload.todayTemp}
          yesterdayTemp={payload.yesterdayTemp}
          condition={payload.condition}
          wind={payload.wind}
          morningTemp={payload.morningTemp}
          noonTemp={payload.noonTemp}
          morningIcon={payload.morningIcon}
          noonIcon={payload.noonIcon}
          isDark={payload.isDark}
        />
      ),
    });
  } catch {
    // Safe when widget is not added to the homescreen or in Expo Go/web
  }
}

export async function resyncWidgetWithPrefs(prefs: {
  isFahrenheit: boolean;
  isMph: boolean;
  isDark: boolean;
}): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(WIDGET_SYNC_KEY);
    if (!raw) return;
    const existing: WidgetSyncPayload = JSON.parse(raw);

    const updated: WidgetSyncPayload = {
      ...existing,
      isDark: prefs.isDark,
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
