export interface DailyForecastItem {
  date: string;
  dayLabel: string;
  maxTemp: number;
  minTemp: number;
  code: string;
}

export interface BreakdownSlot {
  key: 'morning' | 'noon' | 'evening' | 'night';
  label: string;
  tempCelsius: number;
  code: string;
  symbol: string;
}

export interface ParsedWeatherData {
  temp: number;
  yesterdayTemp: number | null;
  code: string;
  condition: string;
  windKmh: number;
  breakdown: BreakdownSlot[];
  forecast: DailyForecastItem[];
  fetchedAt: number;
}

export interface GeocodingCityResult {
  id: number;
  name: string;
  countryCode: string;
  admin1?: string;
  latitude: number;
  longitude: number;
  label: string;
}

export const STORAGE_KEY = '@lazy_weather_coords';
export const WEATHER_CACHE_KEY = '@lazy_weather_cache';
export const WIDGET_SYNC_KEY = '@lazy_weather_sync';

export const LAZY_CONDITIONS_MAP: Record<string, string> = {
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

export function getConditionDescription(code: string | number | null | undefined): string {
  if (code === null || code === undefined) return 'weather is happening';
  return LAZY_CONDITIONS_MAP[String(code)] || 'weather is happening';
}

/**
 * Maps WMO weather codes to widely supported monospace Unicode glyphs.
 */
export function getConditionSymbol(
  code: string | number | null | undefined,
  isNight: boolean = false
): string {
  const num = Number(code);
  if (Number.isNaN(num)) return '☁';
  if (num === 0 || num === 1) return isNight ? '☾' : '☼';
  if (num === 2 || num === 3) return '☁';
  if (num === 45 || num === 48) return '≈';
  if ((num >= 51 && num <= 67) || (num >= 80 && num <= 82)) return '☂';
  if ((num >= 71 && num <= 77) || num === 85 || num === 86) return '❄';
  if (num >= 95) return '⚡';
  return '☁';
}

export function getLazyHeadline(
  todayTemp: number | null | undefined,
  yesterdayTemp: number | null | undefined
): { top: string; bold: string; bottom: string } {
  if (todayTemp === null || todayTemp === undefined || yesterdayTemp === null || yesterdayTemp === undefined) {
    return {
      top: "Today's weather is",
      bold: 'SOMEWHAT MYSTERIOUS',
      bottom: 'as records are missing',
    };
  }

  const diff = todayTemp - yesterdayTemp;
  if (diff > 4) {
    return {
      top: "Today's weather is",
      bold: 'NOTICEABLY HOTTER',
      bottom: 'than yesterday. Regret your life choices.',
    };
  }
  if (diff < -4) {
    return {
      top: "Today's weather is",
      bold: 'SIGNIFICANTLY COLDER',
      bottom: 'than yesterday. Bundle up or freeze.',
    };
  }
  return {
    top: "Today's weather is",
    bold: 'ABOUT THE SAME',
    bottom: 'as yesterday',
  };
}

/**
 * Formats an ISO YYYY-MM-DD date string without UTC midnight timezone shift.
 */
export function formatDayName(dateString: string, index: number): string {
  if (index === 0) return 'Today';
  const parts = dateString.split('-').map(Number);
  if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
    const localDate = new Date(parts[0], parts[1] - 1, parts[2]);
    return localDate.toLocaleDateString('en-US', { weekday: 'short' });
  }
  return dateString;
}

export function buildOpenMeteoUrl(latitude: number, longitude: number): string {
  return (
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${encodeURIComponent(String(latitude))}` +
    `&longitude=${encodeURIComponent(String(longitude))}` +
    `&current=temperature_2m,weather_code,wind_speed_10m` +
    `&hourly=temperature_2m,weather_code` +
    `&daily=temperature_2m_max,temperature_2m_min,weather_code` +
    `&past_days=1&forecast_days=5&timezone=auto`
  );
}

const BREAKDOWN_SLOTS: {
  key: BreakdownSlot['key'];
  label: string;
  hour: string;
  isNight: boolean;
  fallbackOffset: number;
}[] = [
  { key: 'morning', label: 'Morning', hour: '08:00', isNight: false, fallbackOffset: -2 },
  { key: 'noon', label: 'Noon', hour: '12:00', isNight: false, fallbackOffset: 0 },
  { key: 'evening', label: 'Evening', hour: '18:00', isNight: false, fallbackOffset: -1 },
  { key: 'night', label: 'Night', hour: '22:00', isNight: true, fallbackOffset: -3 },
];

export function extractTodayBreakdown(
  data: any,
  fallbackTemp: number,
  fallbackCode: string
): BreakdownSlot[] {
  const todayDate: string | undefined =
    data?.daily?.time?.[1] ||
    (typeof data?.current?.time === 'string' ? data.current.time.slice(0, 10) : undefined);

  const hourlyTimes: string[] = Array.isArray(data?.hourly?.time) ? data.hourly.time : [];
  const hourlyTemps: number[] = Array.isArray(data?.hourly?.temperature_2m)
    ? data.hourly.temperature_2m
    : [];
  const hourlyCodes: (number | string)[] = Array.isArray(data?.hourly?.weather_code)
    ? data.hourly.weather_code
    : [];

  const indexByTime = new Map<string, number>();
  hourlyTimes.forEach((timeStr, idx) => {
    indexByTime.set(timeStr, idx);
  });

  return BREAKDOWN_SLOTS.map((slot) => {
    const targetKey = todayDate ? `${todayDate}T${slot.hour}` : '';
    const idx = targetKey ? indexByTime.get(targetKey) : undefined;

    if (idx !== undefined && typeof hourlyTemps[idx] === 'number') {
      const code = String(hourlyCodes[idx] ?? fallbackCode);
      return {
        key: slot.key,
        label: slot.label,
        tempCelsius: Math.round(hourlyTemps[idx]),
        code,
        symbol: getConditionSymbol(code, slot.isNight),
      };
    }

    return {
      key: slot.key,
      label: slot.label,
      tempCelsius: fallbackTemp + slot.fallbackOffset,
      code: fallbackCode,
      symbol: getConditionSymbol(fallbackCode, slot.isNight),
    };
  });
}

export function parseOpenMeteoForecast(data: any): ParsedWeatherData {
  if (!data?.current || typeof data.current.temperature_2m !== 'number') {
    throw new Error('Invalid weather response from Open-Meteo');
  }

  const todayTemp = Math.round(data.current.temperature_2m);
  const yesterdayTemp =
    typeof data.daily?.temperature_2m_max?.[0] === 'number'
      ? Math.round(data.daily.temperature_2m_max[0])
      : null;

  const conditionCode = String(data.current.weather_code ?? '0');
  const condition = getConditionDescription(conditionCode);
  const windKmh = typeof data.current.wind_speed_10m === 'number' ? data.current.wind_speed_10m : 0;

  const dailyTimes: string[] = Array.isArray(data.daily?.time) ? data.daily.time : [];
  const forecast: DailyForecastItem[] = dailyTimes
    .map((timeStr, idx) => {
      if (idx === 0) return null;
      const maxRaw = data.daily?.temperature_2m_max?.[idx];
      const minRaw = data.daily?.temperature_2m_min?.[idx];
      return {
        date: timeStr,
        dayLabel: formatDayName(timeStr, idx - 1),
        maxTemp: typeof maxRaw === 'number' ? Math.round(maxRaw) : todayTemp,
        minTemp: typeof minRaw === 'number' ? Math.round(minRaw) : todayTemp,
        code: String(data.daily?.weather_code?.[idx] ?? conditionCode),
      };
    })
    .filter((item): item is DailyForecastItem => item !== null);

  return {
    temp: todayTemp,
    yesterdayTemp,
    code: conditionCode,
    condition,
    windKmh,
    breakdown: extractTodayBreakdown(data, todayTemp, conditionCode),
    forecast,
    fetchedAt: Date.now(),
  };
}

export function formatTempValue(celsius: number, isFahrenheit: boolean): string {
  const val = isFahrenheit ? Math.round((celsius * 9) / 5 + 32) : Math.round(celsius);
  return `${val}°${isFahrenheit ? 'F' : 'C'}`;
}

export function formatWindValue(speedKmh: number, isMph: boolean): string {
  if (isMph) {
    return `${Math.round(speedKmh * 0.621371)} mph`;
  }
  return `${Math.round(speedKmh)} km/h`;
}

export async function searchCities(query: string): Promise<GeocodingCityResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const url =
    `https://geocoding-api.open-meteo.com/v1/search` +
    `?name=${encodeURIComponent(trimmed)}&count=5&language=en&format=json`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`City search failed (${response.status})`);
  }

  const json = await response.json();
  const results = Array.isArray(json?.results) ? json.results : [];

  return results.map((item: any) => {
    const cityName = String(item.name || 'UNKNOWN').toUpperCase();
    const countryCode = String(item.country_code || '').toUpperCase();
    const label = `${cityName}${countryCode ? `, ${countryCode}` : ''}`;
    return {
      id: Number(item.id),
      name: String(item.name || ''),
      countryCode,
      admin1: item.admin1 ? String(item.admin1) : undefined,
      latitude: Number(item.latitude),
      longitude: Number(item.longitude),
      label,
    };
  });
}
