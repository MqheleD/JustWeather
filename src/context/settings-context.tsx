import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { useColorScheme as useDeviceColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { resyncWidgetWithPrefs } from '@/utils/widget-sync';

export type ThemeMode = 'system' | 'light' | 'dark';
export type TempUnit = 'celsius' | 'fahrenheit';
export type WindUnit = 'kmh' | 'mph';
export type ResolvedTheme = 'light' | 'dark';

export interface SettingsContextType {
  isLoaded: boolean;
  themeMode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  tempUnit: TempUnit;
  setTempUnit: (unit: TempUnit) => Promise<void>;
  windUnit: WindUnit;
  setWindUnit: (unit: WindUnit) => Promise<void>;
  convertTemp: (celsius: number) => number;
  formatTemp: (celsius: number | null | undefined, showUnitLabel?: boolean) => string;
  formatWindSpeed: (speedKmh: number | null | undefined) => string;
  resetSettings: () => Promise<void>;
}

const THEME_STORAGE_KEY = '@justweather_theme_mode';
const TEMP_UNIT_STORAGE_KEY = '@justweather_temp_unit';
const WIND_UNIT_STORAGE_KEY = '@justweather_wind_unit';

const SettingsContext = createContext<SettingsContextType | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const deviceColorScheme = useDeviceColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
  const [tempUnit, setTempUnitState] = useState<TempUnit>('celsius');
  const [windUnit, setWindUnitState] = useState<WindUnit>('kmh');
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    async function loadSettings() {
      try {
        const [savedTheme, savedTempUnit, savedWindUnit] = await Promise.all([
          AsyncStorage.getItem(THEME_STORAGE_KEY),
          AsyncStorage.getItem(TEMP_UNIT_STORAGE_KEY),
          AsyncStorage.getItem(WIND_UNIT_STORAGE_KEY),
        ]);

        if (savedTheme === 'system' || savedTheme === 'light' || savedTheme === 'dark') {
          setThemeModeState(savedTheme);
        }
        if (savedTempUnit === 'celsius' || savedTempUnit === 'fahrenheit') {
          setTempUnitState(savedTempUnit);
        }
        if (savedWindUnit === 'kmh' || savedWindUnit === 'mph') {
          setWindUnitState(savedWindUnit);
        }
      } catch (err) {
        console.error('Error loading settings from storage:', err);
      } finally {
        setIsLoaded(true);
      }
    }

    loadSettings();
  }, []);

  const setThemeMode = async (mode: ThemeMode) => {
    setThemeModeState(mode);
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch (err) {
      console.error('Failed to save theme mode:', err);
    }
  };

  const setTempUnit = async (unit: TempUnit) => {
    setTempUnitState(unit);
    try {
      await AsyncStorage.setItem(TEMP_UNIT_STORAGE_KEY, unit);
    } catch (err) {
      console.error('Failed to save temp unit:', err);
    }
  };

  const setWindUnit = async (unit: WindUnit) => {
    setWindUnitState(unit);
    try {
      await AsyncStorage.setItem(WIND_UNIT_STORAGE_KEY, unit);
    } catch (err) {
      console.error('Failed to save wind unit:', err);
    }
  };

  const resetSettings = async () => {
    setThemeModeState('system');
    setTempUnitState('celsius');
    setWindUnitState('kmh');
    try {
      await Promise.all([
        AsyncStorage.removeItem(THEME_STORAGE_KEY),
        AsyncStorage.removeItem(TEMP_UNIT_STORAGE_KEY),
        AsyncStorage.removeItem(WIND_UNIT_STORAGE_KEY),
      ]);
    } catch (err) {
      console.error('Failed to reset settings:', err);
    }
  };

  const resolvedTheme: ResolvedTheme = useMemo(() => {
    if (themeMode === 'light') return 'light';
    if (themeMode === 'dark') return 'dark';
    return deviceColorScheme === 'dark' ? 'dark' : 'light';
  }, [themeMode, deviceColorScheme]);

  useEffect(() => {
    if (!isLoaded) return;
    resyncWidgetWithPrefs({
      isFahrenheit: tempUnit === 'fahrenheit',
      isMph: windUnit === 'mph',
      isDark: resolvedTheme === 'dark',
      themeMode,
    });
  }, [isLoaded, resolvedTheme, themeMode, tempUnit, windUnit]);

  const convertTemp = useMemo(() => {
    return (celsius: number): number => {
      if (tempUnit === 'fahrenheit') {
        return Math.round((celsius * 9) / 5 + 32);
      }
      return Math.round(celsius);
    };
  }, [tempUnit]);

  const formatTemp = useMemo(() => {
    return (celsius: number | null | undefined, showUnitLabel: boolean = true): string => {
      if (celsius === null || celsius === undefined || isNaN(celsius)) {
        return '--';
      }
      const val = convertTemp(celsius);
      if (showUnitLabel) {
        return `${val}°${tempUnit === 'fahrenheit' ? 'F' : 'C'}`;
      }
      return `${val}°`;
    };
  }, [convertTemp, tempUnit]);

  const formatWindSpeed = useMemo(() => {
    return (speedKmh: number | null | undefined): string => {
      if (speedKmh === null || speedKmh === undefined || isNaN(speedKmh)) {
        return '--';
      }
      if (windUnit === 'mph') {
        return `${Math.round(speedKmh * 0.621371)} mph`;
      }
      return `${Math.round(speedKmh)} km/h`;
    };
  }, [windUnit]);

  const value = useMemo(
    () => ({
      isLoaded,
      themeMode,
      resolvedTheme,
      setThemeMode,
      tempUnit,
      setTempUnit,
      windUnit,
      setWindUnit,
      convertTemp,
      formatTemp,
      formatWindSpeed,
      resetSettings,
    }),
    [isLoaded, themeMode, resolvedTheme, tempUnit, windUnit, convertTemp, formatTemp, formatWindSpeed]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextType {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}
