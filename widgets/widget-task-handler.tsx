import React from 'react';
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { HelloWidget } from './HelloWidget';

const STORAGE_KEY = '@lazy_weather_coords';
const WIDGET_SYNC_KEY = '@lazy_weather_sync';
const TEMP_UNIT_KEY = '@justweather_temp_unit';
const WIND_UNIT_KEY = '@justweather_wind_unit';

const lazyConditionsMap: Record<string, string> = {
  '0': 'clear skies',
  '1': 'mostly clear',
  '2': 'partly cloudy',
  '3': 'overcast',
  '45': 'foggy',
  '48': 'foggy with rime',
  '51': 'a light drizzle',
  '53': 'some moderate drizzle',
  '55': 'dense drizzle',
  '56': 'a light freezing drizzle',
  '57': 'dense freezing drizzle',
  '61': 'some light rain',
  '63': 'moderate rain',
  '65': 'heavy rain',
  '66': 'light freezing rain',
  '67': 'heavy freezing rain',
  '71': 'light snowfall',
  '73': 'moderate snowfall',
  '75': 'heavy snowfall',
  '77': 'snow grains',
  '80': 'some light rain showers',
  '81': 'moderate rain showers',
  '82': 'violent rain showers',
  '85': 'light snow showers',
  '86': 'heavy snow showers',
  '95': 'a thunderstorm',
  '96': 'a thunderstorm with light hail',
  '97': 'a heavy thunderstorm',
  '99': 'a severe thunderstorm with heavy hail',
};

function formatTemp(celsius: number, isFahrenheit: boolean) {
  const val = isFahrenheit ? Math.round((celsius * 9) / 5 + 32) : Math.round(celsius);
  return `${val}°${isFahrenheit ? 'F' : 'C'}`;
}

function formatWind(speedKmh: number, isMph: boolean) {
  if (isMph) {
    return `${Math.round(speedKmh * 0.621371)} mph`;
  }
  return `${Math.round(speedKmh)} km/h`;
}

export async function fetchAndSyncWeatherData() {
  try {
    const [coordsRaw, tempUnitRaw, windUnitRaw] = await Promise.all([
      AsyncStorage.getItem(STORAGE_KEY),
      AsyncStorage.getItem(TEMP_UNIT_KEY),
      AsyncStorage.getItem(WIND_UNIT_KEY),
    ]);

    const isFahrenheit = tempUnitRaw === 'fahrenheit';
    const isMph = windUnitRaw === 'mph';

    let lat = null;
    let lon = null;
    let cityLabel = 'CURRENT LOCATION';

    if (coordsRaw) {
      const parsed = JSON.parse(coordsRaw);
      lat = parsed.latitude;
      lon = parsed.longitude;
      if (parsed.cityLabel) cityLabel = parsed.cityLabel;
    }

    if (lat !== null && lon !== null) {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,weather_code&past_days=1&forecast_days=5`;
      const res = await fetch(url);
      const data = await res.json();

      const todayTemp = Math.round(data.current?.temperature_2m ?? 20);
      const yesterdayTemp =
        data.daily?.temperature_2m_max?.[0] !== undefined
          ? Math.round(data.daily.temperature_2m_max[0])
          : null;
      const conditionCode = String(data.current?.weather_code ?? 0);
      const conditionStr = lazyConditionsMap[conditionCode] || 'weather is happening';
      const windSpeed = data.current?.wind_speed_10m ?? 15;

      const updated = {
        city: cityLabel,
        todayTemp: formatTemp(todayTemp, isFahrenheit),
        yesterdayTemp: yesterdayTemp !== null ? formatTemp(yesterdayTemp, isFahrenheit) : '--',
        condition: conditionStr,
        wind: formatWind(windSpeed, isMph),
        morningTemp: formatTemp(todayTemp - 2, isFahrenheit),
        noonTemp: formatTemp(todayTemp, isFahrenheit),
      };

      await AsyncStorage.setItem(WIDGET_SYNC_KEY, JSON.stringify(updated));
      return updated;
    }
  } catch (err) {
    console.log('Error refreshing widget weather data:', err);
  }

  try {
    const existing = await AsyncStorage.getItem(WIDGET_SYNC_KEY);
    if (existing) return JSON.parse(existing);
  } catch {}
  return null;
}

export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  let weatherData: any = null;

  if (props.widgetAction === 'WIDGET_CLICK' && props.clickAction === 'REFRESH') {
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

  const renderWidget = () => (
    <HelloWidget
      city={weatherData?.city}
      todayTemp={weatherData?.todayTemp || weatherData?.temp}
      yesterdayTemp={weatherData?.yesterdayTemp}
      condition={weatherData?.condition}
      wind={weatherData?.wind}
      morningTemp={weatherData?.morningTemp}
      noonTemp={weatherData?.noonTemp}
    />
  );

  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED':
    case 'WIDGET_CLICK':
      props.renderWidget(renderWidget());
      break;

    default:
      break;
  }
}
