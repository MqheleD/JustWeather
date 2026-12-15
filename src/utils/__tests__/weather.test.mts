import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildOpenMeteoUrl,
  extractTodayBreakdown,
  formatDayName,
  formatTempValue,
  formatWindValue,
  getConditionDescription,
  getConditionSymbol,
  getLazyHeadline,
  parseOpenMeteoForecast,
} from '../weather.ts';

test('getLazyHeadline classifies temperature differences accurately', () => {
  assert.deepEqual(getLazyHeadline(25, 20), {
    top: "Today's weather is",
    bold: 'NOTICEABLY HOTTER',
    bottom: 'than yesterday. Regret your life choices.',
  });

  assert.deepEqual(getLazyHeadline(10, 18), {
    top: "Today's weather is",
    bold: 'SIGNIFICANTLY COLDER',
    bottom: 'than yesterday. Bundle up or freeze.',
  });

  assert.deepEqual(getLazyHeadline(21, 20), {
    top: "Today's weather is",
    bold: 'ABOUT THE SAME',
    bottom: 'as yesterday',
  });

  assert.deepEqual(getLazyHeadline(21, null), {
    top: "Today's weather is",
    bold: 'SOMEWHAT MYSTERIOUS',
    bottom: 'as records are missing',
  });
});

test('formatDayName parses YYYY-MM-DD in local calendar without UTC shift', () => {
  assert.equal(formatDayName('2026-12-15', 0), 'Today');
  // 2026-12-16 is a Wednesday regardless of local timezone offset
  assert.equal(formatDayName('2026-12-16', 1), 'Wed');
});

test('getConditionSymbol & getConditionDescription handle WMO codes', () => {
  assert.equal(getConditionSymbol(0, false), '☼');
  assert.equal(getConditionSymbol(0, true), '☾');
  assert.equal(getConditionSymbol(61, false), '☂');
  assert.equal(getConditionSymbol(73, false), '❄');
  assert.equal(getConditionSymbol(95, false), '⚡');
  assert.equal(getConditionDescription(61), 'some light rain');
  assert.equal(getConditionDescription(999), 'weather is happening');
});

test('extractTodayBreakdown reads real Open-Meteo hourly slots', () => {
  const sample = {
    current: { time: '2026-12-15T14:00', temperature_2m: 22.4, weather_code: 1, wind_speed_10m: 12 },
    daily: {
      time: ['2026-12-14', '2026-12-15', '2026-12-16'],
      temperature_2m_max: [17.2, 24.6, 20.1],
      temperature_2m_min: [11.1, 13.4, 12.0],
      weather_code: [3, 1, 61],
    },
    hourly: {
      time: [
        '2026-12-15T08:00',
        '2026-12-15T12:00',
        '2026-12-15T18:00',
        '2026-12-15T22:00',
      ],
      temperature_2m: [15.6, 23.2, 20.8, 14.9],
      weather_code: [0, 2, 61, 0],
    },
  };

  const slots = extractTodayBreakdown(sample, 22, '1');
  assert.equal(slots.length, 4);
  assert.deepEqual(slots[0], {
    key: 'morning',
    label: 'Morning',
    tempCelsius: 16,
    code: '0',
    symbol: '☼',
  });
  assert.deepEqual(slots[1], {
    key: 'noon',
    label: 'Noon',
    tempCelsius: 23,
    code: '2',
    symbol: '☁',
  });
  assert.deepEqual(slots[2], {
    key: 'evening',
    label: 'Evening',
    tempCelsius: 21,
    code: '61',
    symbol: '☂',
  });
  assert.deepEqual(slots[3], {
    key: 'night',
    label: 'Night',
    tempCelsius: 15,
    code: '0',
    symbol: '☾',
  });

  const parsed = parseOpenMeteoForecast(sample);
  assert.equal(parsed.temp, 22);
  assert.equal(parsed.yesterdayTemp, 17);
  assert.equal(parsed.condition, 'mostly clear');
  assert.equal(parsed.forecast.length, 2);
  assert.equal(parsed.forecast[1].dayLabel, 'Wed');
});

test('unit formatters & URL builder behave as expected', () => {
  assert.equal(formatTempValue(20, false), '20°C');
  assert.equal(formatTempValue(20, true), '68°F');
  assert.equal(formatWindValue(10, false), '10 km/h');
  assert.equal(formatWindValue(16, true), '10 mph');

  const url = buildOpenMeteoUrl(-26.2041, 28.0473);
  assert.ok(url.includes('hourly=temperature_2m,weather_code'));
  assert.ok(url.includes('timezone=auto'));
});
