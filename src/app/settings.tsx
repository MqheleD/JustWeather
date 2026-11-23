import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useSettings, ThemeMode, TempUnit, WindUnit } from '@/context/settings-context';
import { useTheme } from '@/hooks/use-theme';
import { getUpdatesInfo, checkAndFetchUpdate } from '@/utils/updates';

const STORAGE_KEY = '@lazy_weather_coords';

export default function SettingsScreen() {
  const router = useRouter();
  const theme = useTheme();
  const {
    themeMode,
    resolvedTheme,
    setThemeMode,
    tempUnit,
    setTempUnit,
    windUnit,
    setWindUnit,
    formatTemp,
    formatWindSpeed,
    resetSettings,
  } = useSettings();

  const [cachedCity, setCachedCity] = useState<string | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<string | null>(null);

  useEffect(() => {
    async function loadCachedLocation() {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed?.cityLabel) {
            setCachedCity(parsed.cityLabel);
          }
        }
      } catch (err) {
        console.log('Error reading cached city:', err);
      }
    }
    loadCachedLocation();
  }, []);

  const handleReset = () => {
    if (Platform.OS === 'web') {
      if (window.confirm('Reset all settings to default values?')) {
        resetSettings();
      }
    } else {
      Alert.alert(
        'Reset Settings',
        'Restore theme and unit preferences to defaults?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Reset',
            style: 'destructive',
            onPress: () => resetSettings(),
          },
        ]
      );
    }
  };

  const handleCheckUpdate = async () => {
    setCheckingUpdate(true);
    setUpdateStatus('Checking channel "main" for updates...');
    try {
      const res = await checkAndFetchUpdate();
      setUpdateStatus(res.message);
    } catch (err: any) {
      setUpdateStatus(`Update check: ${err?.message || 'failed'}`);
    } finally {
      setCheckingUpdate(false);
    }
  };

  const isMono = Platform.OS === 'ios' ? 'Courier' : 'monospace';
  const isMonoBold = Platform.OS === 'ios' ? 'Courier-Bold' : 'monospace';

  // Sample values for preview
  const sampleCelsius = 22;
  const sampleYesterday = 18;
  const sampleWindKmh = 19;

  const updatesInfo = getUpdatesInfo();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/' as any))}
          style={styles.backButton}
          hitSlop={10}>
          <Ionicons name="arrow-back" size={20} color={theme.textMuted} />
          <Text style={[styles.backText, { color: theme.textMuted, fontFamily: isMono }]}>
            [back]
          </Text>
        </TouchableOpacity>

        <Text style={[styles.headerTitle, { color: theme.textMuted, fontFamily: isMono }]}>
          *SETTINGS*
        </Text>

        <TouchableOpacity onPress={handleReset} hitSlop={10}>
          <Text style={[styles.resetText, { color: theme.textDim, fontFamily: isMono }]}>
            [reset]
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Title headline */}
        <View style={styles.titleSection}>
          <Text style={[styles.pageHeading, { color: theme.text, fontFamily: isMonoBold }]}>
            PREFERENCES
          </Text>
          <Text style={[styles.pageSubheading, { color: theme.textMuted, fontFamily: isMono }]}>
            Configure your terminal weather experience.
          </Text>
        </View>

        {/* SECTION 1: THEME */}
        <View style={styles.sectionContainer}>
          <Text style={[styles.sectionTitle, { color: theme.textMuted, fontFamily: isMono }]}>
            -- THEME / APPEARANCE --
          </Text>
          <Text style={[styles.sectionSubtitle, { color: theme.textDim, fontFamily: isMono }]}>
            Choose color scheme. Currently resolved: {resolvedTheme.toUpperCase()}
          </Text>

          <View style={styles.optionsGrid}>
            {(
              [
                { mode: 'system' as ThemeMode, label: 'SYSTEM', icon: '⚙', desc: 'Device default' },
                { mode: 'dark' as ThemeMode, label: 'DARK', icon: '☾', desc: 'OLED pitch black' },
                { mode: 'light' as ThemeMode, label: 'LIGHT', icon: '☼', desc: 'Monochrome white' },
              ]
            ).map((opt) => {
              const isActive = themeMode === opt.mode;
              return (
                <TouchableOpacity
                  key={opt.mode}
                  onPress={() => setThemeMode(opt.mode)}
                  activeOpacity={0.7}
                  style={[
                    styles.optionCard,
                    {
                      backgroundColor: isActive ? theme.chipActiveBg : theme.chipInactiveBg,
                      borderColor: isActive ? theme.accent : theme.border,
                    },
                  ]}>
                  <View style={styles.optionHeaderRow}>
                    <Text
                      style={[
                        styles.optionIcon,
                        { color: isActive ? theme.chipActiveText : theme.chipInactiveText },
                      ]}>
                      {opt.icon}
                    </Text>
                    <Text
                      style={[
                        styles.optionTag,
                        {
                          color: isActive ? theme.chipActiveText : theme.textDim,
                          fontFamily: isMono,
                        },
                      ]}>
                      {isActive ? '[● ACTIVE]' : '[○ SELECT]'}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.optionLabel,
                      {
                        color: isActive ? theme.chipActiveText : theme.text,
                        fontFamily: isMonoBold,
                      },
                    ]}>
                    {opt.label}
                  </Text>
                  <Text
                    style={[
                      styles.optionDesc,
                      {
                        color: isActive ? theme.chipActiveText : theme.textMuted,
                        fontFamily: isMono,
                      },
                    ]}>
                    {opt.desc}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* SECTION 2: TEMPERATURE UNIT */}
        <View style={styles.sectionContainer}>
          <Text style={[styles.sectionTitle, { color: theme.textMuted, fontFamily: isMono }]}>
            -- TEMPERATURE UNIT --
          </Text>
          <Text style={[styles.sectionSubtitle, { color: theme.textDim, fontFamily: isMono }]}>
            Display measurements in Celsius or Fahrenheit.
          </Text>

          <View style={styles.unitRow}>
            {(
              [
                { unit: 'celsius' as TempUnit, label: 'Celsius', symbol: '°C' },
                { unit: 'fahrenheit' as TempUnit, label: 'Fahrenheit', symbol: '°F' },
              ]
            ).map((item) => {
              const isSelected = tempUnit === item.unit;
              return (
                <TouchableOpacity
                  key={item.unit}
                  onPress={() => setTempUnit(item.unit)}
                  activeOpacity={0.7}
                  style={[
                    styles.unitChip,
                    {
                      backgroundColor: isSelected ? theme.chipActiveBg : theme.chipInactiveBg,
                      borderColor: isSelected ? theme.accent : theme.border,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.unitSymbol,
                      {
                        color: isSelected ? theme.chipActiveText : theme.text,
                        fontFamily: isMonoBold,
                      },
                    ]}>
                    {item.symbol}
                  </Text>
                  <Text
                    style={[
                      styles.unitName,
                      {
                        color: isSelected ? theme.chipActiveText : theme.textMuted,
                        fontFamily: isMono,
                      },
                    ]}>
                    {item.label}
                  </Text>
                  <Text
                    style={[
                      styles.unitIndicator,
                      {
                        color: isSelected ? theme.chipActiveText : theme.textDim,
                        fontFamily: isMono,
                      },
                    ]}>
                    {isSelected ? '[*]' : '[ ]'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* SECTION 3: WIND SPEED UNIT */}
        <View style={styles.sectionContainer}>
          <Text style={[styles.sectionTitle, { color: theme.textMuted, fontFamily: isMono }]}>
            -- WIND SPEED UNIT --
          </Text>
          <Text style={[styles.sectionSubtitle, { color: theme.textDim, fontFamily: isMono }]}>
            Speed notation across the forecast.
          </Text>

          <View style={styles.unitRow}>
            {(
              [
                { unit: 'kmh' as WindUnit, label: 'km/h', desc: 'Metric' },
                { unit: 'mph' as WindUnit, label: 'mph', desc: 'Imperial' },
              ]
            ).map((item) => {
              const isSelected = windUnit === item.unit;
              return (
                <TouchableOpacity
                  key={item.unit}
                  onPress={() => setWindUnit(item.unit)}
                  activeOpacity={0.7}
                  style={[
                    styles.unitChip,
                    {
                      backgroundColor: isSelected ? theme.chipActiveBg : theme.chipInactiveBg,
                      borderColor: isSelected ? theme.accent : theme.border,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.unitSymbol,
                      {
                        color: isSelected ? theme.chipActiveText : theme.text,
                        fontFamily: isMonoBold,
                      },
                    ]}>
                    {item.label}
                  </Text>
                  <Text
                    style={[
                      styles.unitName,
                      {
                        color: isSelected ? theme.chipActiveText : theme.textMuted,
                        fontFamily: isMono,
                      },
                    ]}>
                    {item.desc}
                  </Text>
                  <Text
                    style={[
                      styles.unitIndicator,
                      {
                        color: isSelected ? theme.chipActiveText : theme.textDim,
                        fontFamily: isMono,
                      },
                    ]}>
                    {isSelected ? '[*]' : '[ ]'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* SECTION 4: LIVE PREVIEW */}
        <View style={styles.sectionContainer}>
          <Text style={[styles.sectionTitle, { color: theme.textMuted, fontFamily: isMono }]}>
            -- LIVE PREVIEW --
          </Text>
          <View
            style={[
              styles.previewBox,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
              },
            ]}>
            <Text style={[styles.previewLocation, { color: theme.textMuted, fontFamily: isMono }]}>
              *{cachedCity || 'CURRENT LOCATION'}*
            </Text>
            <Text style={[styles.previewHeadline, { color: theme.text, fontFamily: isMonoBold }]}>
              Today: {formatTemp(sampleCelsius)} (yesterday was {formatTemp(sampleYesterday)})
            </Text>
            <Text style={[styles.previewDetail, { color: theme.textMuted, fontFamily: isMono }]}>
              Wind: {formatWindSpeed(sampleWindKmh)}  |  Conditions: clear skies
            </Text>

            <View style={[styles.previewDivider, { backgroundColor: theme.border }]} />

            <View style={styles.previewTableRow}>
              <Text style={[styles.previewCellLabel, { color: theme.textMuted, fontFamily: isMono }]}>
                Morning
              </Text>
              <Text style={[styles.previewCellVal, { color: theme.text, fontFamily: isMono }]}>
                {formatTemp(sampleCelsius - 2)}
              </Text>
              <Text style={[styles.previewCellIcon, { color: theme.textMuted }]}>☼</Text>
            </View>
            <View style={styles.previewTableRow}>
              <Text style={[styles.previewCellLabel, { color: theme.textMuted, fontFamily: isMono }]}>
                Noon
              </Text>
              <Text style={[styles.previewCellVal, { color: theme.text, fontFamily: isMono }]}>
                {formatTemp(sampleCelsius + 2)}
              </Text>
              <Text style={[styles.previewCellIcon, { color: theme.textMuted }]}>☁</Text>
            </View>
          </View>
        </View>

        {/* SECTION 5: OTA UPDATES */}
        <View style={styles.sectionContainer}>
          <Text style={[styles.sectionTitle, { color: theme.textMuted, fontFamily: isMono }]}>
            -- OTA UPDATES --
          </Text>
          <Text style={[styles.sectionSubtitle, { color: theme.textDim, fontFamily: isMono }]}>
            Over-the-air updates configured on channel: main
          </Text>

          <View
            style={[
              styles.previewBox,
              {
                backgroundColor: theme.card,
                borderColor: theme.border,
              },
            ]}>
            <View style={styles.updateRow}>
              <Text style={[styles.updateLabel, { color: theme.textMuted, fontFamily: isMono }]}>
                Channel:
              </Text>
              <Text style={[styles.updateVal, { color: theme.text, fontFamily: isMonoBold }]}>
                {updatesInfo.channel}
              </Text>
            </View>

            <View style={styles.updateRow}>
              <Text style={[styles.updateLabel, { color: theme.textMuted, fontFamily: isMono }]}>
                Runtime:
              </Text>
              <Text style={[styles.updateVal, { color: theme.text, fontFamily: isMono }]}>
                {updatesInfo.runtimeVersion}
              </Text>
            </View>

            <View style={styles.updateRow}>
              <Text style={[styles.updateLabel, { color: theme.textMuted, fontFamily: isMono }]}>
                Build:
              </Text>
              <Text style={[styles.updateVal, { color: theme.text, fontFamily: isMono }]}>
                Development Build
              </Text>
            </View>

            <View style={styles.updateRow}>
              <Text style={[styles.updateLabel, { color: theme.textMuted, fontFamily: isMono }]}>
                Status:
              </Text>
              <Text style={[styles.updateVal, { color: theme.textDim, fontFamily: isMono }]}>
                {updatesInfo.isAvailable
                  ? (updatesInfo.isEnabled
                      ? (updatesInfo.isEmbeddedLaunch ? 'Embedded Bundle' : `Update: ${updatesInfo.updateId?.slice(0, 8)}`)
                      : 'Dev server mode (channel: main)')
                  : 'Pending native build (channel: main)'}
              </Text>
            </View>

            {updateStatus && (
              <Text style={[styles.updateStatusText, { color: theme.textSecondary, fontFamily: isMono }]}>
                &gt; {updateStatus}
              </Text>
            )}

            <TouchableOpacity
              onPress={handleCheckUpdate}
              disabled={checkingUpdate}
              activeOpacity={0.7}
              style={[
                styles.checkUpdateButton,
                {
                  backgroundColor: theme.chipActiveBg,
                  borderColor: theme.accent,
                },
              ]}>
              <Text
                style={[
                  styles.checkUpdateText,
                  { color: theme.chipActiveText, fontFamily: isMonoBold },
                ]}>
                {checkingUpdate ? '[ CHECKING... ]' : '[ CHECK FOR UPDATES ]'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* SECTION 6: ABOUT */}
        <View style={[styles.sectionContainer, styles.aboutSection]}>
          <Text style={[styles.sectionTitle, { color: theme.textMuted, fontFamily: isMono }]}>
            -- ABOUT JUSTWEATHER --
          </Text>
          <Text style={[styles.aboutText, { color: theme.textDim, fontFamily: isMono }]}>
            Just Weather v1.0.0
          </Text>
          <Text style={[styles.aboutText, { color: theme.textDim, fontFamily: isMono }]}>
            No radar maps. No 500-word articles. Just weather.
          </Text>
          <Text style={[styles.aboutText, { color: theme.textDim, fontFamily: isMono }]}>
            Data provided by Open-Meteo.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  backText: {
    fontSize: 13,
    letterSpacing: 0.5,
  },
  headerTitle: {
    fontSize: 14,
    letterSpacing: 1.5,
  },
  resetText: {
    fontSize: 12,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  titleSection: {
    marginTop: 10,
    marginBottom: 24,
  },
  pageHeading: {
    fontSize: 26,
    letterSpacing: 0.5,
  },
  pageSubheading: {
    fontSize: 13,
    marginTop: 6,
    lineHeight: 18,
  },
  sectionContainer: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 12,
    letterSpacing: 1,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 12,
  },
  optionsGrid: {
    gap: 10,
  },
  optionCard: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 14,
  },
  optionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  optionIcon: {
    fontSize: 16,
  },
  optionTag: {
    fontSize: 11,
    letterSpacing: 0.5,
  },
  optionLabel: {
    fontSize: 17,
    letterSpacing: 0.5,
  },
  optionDesc: {
    fontSize: 12,
    marginTop: 2,
  },
  unitRow: {
    flexDirection: 'row',
    gap: 10,
  },
  unitChip: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 4,
  },
  unitSymbol: {
    fontSize: 20,
    letterSpacing: 0.5,
  },
  unitName: {
    fontSize: 12,
  },
  unitIndicator: {
    fontSize: 11,
    marginTop: 2,
  },
  previewBox: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
  },
  previewLocation: {
    fontSize: 12,
    letterSpacing: 1,
    marginBottom: 6,
  },
  previewHeadline: {
    fontSize: 15,
    marginBottom: 4,
  },
  previewDetail: {
    fontSize: 12,
    marginBottom: 10,
  },
  previewDivider: {
    height: 1,
    marginVertical: 8,
  },
  previewTableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
  },
  previewCellLabel: {
    width: 90,
    fontSize: 13,
  },
  previewCellVal: {
    width: 90,
    fontSize: 13,
  },
  previewCellIcon: {
    fontSize: 13,
  },
  updateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  updateLabel: {
    fontSize: 13,
  },
  updateVal: {
    fontSize: 13,
  },
  updateStatusText: {
    fontSize: 12,
    marginTop: 8,
    lineHeight: 16,
  },
  checkUpdateButton: {
    borderWidth: 1,
    borderRadius: 6,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 12,
  },
  checkUpdateText: {
    fontSize: 12,
    letterSpacing: 1,
  },
  aboutSection: {
    paddingTop: 10,
    gap: 4,
  },
  aboutText: {
    fontSize: 11,
    lineHeight: 16,
  },
});
