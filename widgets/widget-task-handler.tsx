import React from 'react';
import { Appearance } from 'react-native';
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  STORAGE_KEY,
  WIDGET_SYNC_KEY,
  buildOpenMeteoUrl,
  formatTempValue,
  formatWindValue,
  parseOpenMeteoForecast,
  type ParsedWeatherData,
} from '../src/utils/weather';
import { HelloWidget } from './HelloWidget';

const THEME_MODE_KEY = '@justweather_theme_mode';
const TEMP_UNIT_KEY = '@justweather_temp_unit';
const WIND_UNIT_KEY = '@justweather_wind_unit';

export type WidgetThemeMode = 'system' | 'light' | 'dark';

export interface WidgetSyncPayload {
  city: string;
  todayTemp: string;
  yesterdayTemp: string;
  condition: string;
  wind: string;
  morningTemp: string;
  noonTemp: string;
  morningIcon: string;
  noonIcon: string;
  isDark?: boolean;
  themeMode?: WidgetThemeMode;
  // Raw metric values so settings changes can reformat the widget offline
  rawTodayTemp?: number;
  rawYesterdayTemp?: number | null;
  rawWindKmh?: number;
  rawMorningTemp?: number;
  rawNoonTemp?: number;
}

export function buildWidgetPayload(
  city: string,
  weather: ParsedWeatherData,
  options: {
    isFahrenheit: boolean;
    isMph: boolean;
    isDark: boolean;
    themeMode?: WidgetThemeMode;
  }
): WidgetSyncPayload {
  const morningSlot = weather.breakdown.find((s) => s.key === 'morning');
  const noonSlot = weather.breakdown.find((s) => s.key === 'noon');
  const rawMorning = morningSlot ? morningSlot.tempCelsius : weather.temp - 2;
  const rawNoon = noonSlot ? noonSlot.tempCelsius : weather.temp;

  return {
    city,
    todayTemp: formatTempValue(weather.temp, options.isFahrenheit),
    yesterdayTemp:
      weather.yesterdayTemp !== null
        ? formatTempValue(weather.yesterdayTemp, options.isFahrenheit)
        : '--',
    condition: weather.condition,
    wind: formatWindValue(weather.windKmh, options.isMph),
    morningTemp: formatTempValue(rawMorning, options.isFahrenheit),
    noonTemp: formatTempValue(rawNoon, options.isFahrenheit),
    morningIcon: morningSlot?.symbol || '☼',
    noonIcon: noonSlot?.symbol || '☁',
    isDark: options.isDark,
    themeMode: options.themeMode,
    rawTodayTemp: weather.temp,
    rawYesterdayTemp: weather.yesterdayTemp,
    rawWindKmh: weather.windKmh,
    rawMorningTemp: rawMorning,
    rawNoonTemp: rawNoon,
  };
}

export function createWidgetTree(
  weatherData: WidgetSyncPayload | null,
  fallbackThemeMode: WidgetThemeMode,
  fallbackIsDark: boolean
) {
  const mode = weatherData?.themeMode ?? fallbackThemeMode;
  const commonProps = {
    city: weatherData?.city,
    todayTemp: weatherData?.todayTemp,
    yesterdayTemp: weatherData?.yesterdayTemp,
    condition: weatherData?.condition,
    wind: weatherData?.wind,
    morningTemp: weatherData?.morningTemp,
    noonTemp: weatherData?.noonTemp,
    morningIcon: weatherData?.morningIcon,
    noonIcon: weatherData?.noonIcon,
  };

  if (mode === 'system') {
    return {
      light: <HelloWidget {...commonProps} isDark={false} />,
      dark: <HelloWidget {...commonProps} isDark={true} />,
    };
  }

  return <HelloWidget {...commonProps} isDark={mode === 'dark' ? true : fallbackIsDark} />;
}

async function resolveWidgetPrefs(): Promise<{
  isFahrenheit: boolean;
  isMph: boolean;
  isDark: boolean;
  themeMode: WidgetThemeMode;
}> {
  const [themeModeRaw, tempUnitRaw, windUnitRaw] = await Promise.all([
    AsyncStorage.getItem(THEME_MODE_KEY),
    AsyncStorage.getItem(TEMP_UNIT_KEY),
    AsyncStorage.getItem(WIND_UNIT_KEY),
  ]);

  const themeMode: WidgetThemeMode =
    themeModeRaw === 'dark' || themeModeRaw === 'light' || themeModeRaw === 'system'
      ? themeModeRaw
      : 'system';
  const systemDark = Appearance.getColorScheme() === 'dark';
  const isDark =
    themeMode === 'dark' ? true : themeMode === 'light' ? false : systemDark;

  return {
    isFahrenheit: tempUnitRaw === 'fahrenheit',
    isMph: windUnitRaw === 'mph',
    isDark,
    themeMode,
  };
}

export async function fetchAndSyncWeatherData(): Promise<WidgetSyncPayload | null> {
  const prefs = await resolveWidgetPrefs();

  try {
    const coordsRaw = await AsyncStorage.getItem(STORAGE_KEY);
    let lat: number | null = null;
    let lon: number | null = null;
    let cityLabel = 'CURRENT LOCATION';

    if (coordsRaw) {
      const parsed = JSON.parse(coordsRaw);
      if (typeof parsed?.latitude === 'number' && typeof parsed?.longitude === 'number') {
        lat = parsed.latitude;
        lon = parsed.longitude;
      }
      if (parsed?.cityLabel) cityLabel = parsed.cityLabel;
    }

    if (lat !== null && lon !== null) {
      const res = await fetch(buildOpenMeteoUrl(lat, lon));
      if (!res.ok) {
        throw new Error(`Open-Meteo HTTP ${res.status}`);
      }
      const data = await res.json();
      const parsedWeather = parseOpenMeteoForecast(data);
      const updated = buildWidgetPayload(cityLabel, parsedWeather, prefs);

      await AsyncStorage.setItem(WIDGET_SYNC_KEY, JSON.stringify(updated));
      return updated;
    }
  } catch (err) {
    console.log('Error refreshing widget weather data:', err);
  }

  try {
    const existing = await AsyncStorage.getItem(WIDGET_SYNC_KEY);
    if (existing) {
      const parsed: WidgetSyncPayload = JSON.parse(existing);
      return { ...parsed, isDark: prefs.isDark, themeMode: prefs.themeMode };
    }
  } catch {}
  return null;
}

export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  let weatherData: WidgetSyncPayload | null = null;
  const prefs = await resolveWidgetPrefs();

  const shouldFetchFresh =
    props.widgetAction === 'WIDGET_UPDATE' ||
    (props.widgetAction === 'WIDGET_CLICK' && props.clickAction === 'REFRESH');

  if (shouldFetchFresh) {
    weatherData = await fetchAndSyncWeatherData();
  } else {
    try {
      const raw = await AsyncStorage.getItem(WIDGET_SYNC_KEY);
      if (raw) {
        weatherData = JSON.parse(raw);
      }
    } catch (err) {
      console.log('Error reading widget sync data:', err);
    }
  }

  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED':
    case 'WIDGET_CLICK':
      props.renderWidget(createWidgetTree(weatherData, prefs.themeMode, prefs.isDark));
      break;

    default:
      break;
  }
}
