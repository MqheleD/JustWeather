// Homescreen
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  Linking,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';

import { useSettings } from '@/context/settings-context';
import { useTheme } from '@/hooks/use-theme';
import {
  STORAGE_KEY,
  WEATHER_CACHE_KEY,
  buildOpenMeteoUrl,
  getConditionDescription,
  getLazyHeadline,
  parseOpenMeteoForecast,
  searchCities,
} from '@/utils/weather';
import { pushWidgetUpdate } from '@/utils/widget-sync';
import { buildWidgetPayload } from '../../widgets/widget-task-handler';

const loadingMessages = [
  'Just look outside.',
  'Consulting the sky...',
  "Gathering weather data so you don't have to walk to a window.",
  "Calculating how lazy you're being...",
  "Checking if it's unpleasant outside.",
];

export default function Homescreen() {
  const router = useRouter();
  const theme = useTheme();
  const { formatTemp, resolvedTheme, themeMode, tempUnit, windUnit } = useSettings();

  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMsg] = useState(
    () => loadingMessages[Math.floor(Math.random() * loadingMessages.length)]
  );
  const [locationName, setLocationName] = useState('GPSing...');
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [statusNote, setStatusNote] = useState(null);
  const [showWeekly, setShowWeekly] = useState(false);

  // Manual city search state
  const [showCitySearch, setShowCitySearch] = useState(false);
  const [cityQuery, setCityQuery] = useState('');
  const [cityResults, setCityResults] = useState([]);
  const [searchingCities, setSearchingCities] = useState(false);
  const [citySearchError, setCitySearchError] = useState(null);

  const prefsRef = useRef({ resolvedTheme, themeMode, tempUnit, windUnit });
  prefsRef.current = { resolvedTheme, themeMode, tempUnit, windUnit };

  const isMono = Platform.OS === 'ios' ? 'Courier' : 'monospace';
  const isMonoBold = Platform.OS === 'ios' ? 'Courier-Bold' : 'monospace';

  const fetchForecastForCoords = useCallback(async (lat, lon, cityLabel) => {
    const response = await fetch(buildOpenMeteoUrl(lat, lon));
    if (!response.ok) {
      throw new Error(`Weather API error (${response.status})`);
    }

    const data = await response.json();
    const parsed = parseOpenMeteoForecast(data);

    setWeatherData(parsed);
    setStatusNote(null);
    await AsyncStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(parsed));

    const {
      resolvedTheme: curTheme,
      themeMode: curMode,
      tempUnit: curTemp,
      windUnit: curWind,
    } = prefsRef.current;
    const widgetPayload = buildWidgetPayload(cityLabel || 'CURRENT LOCATION', parsed, {
      isFahrenheit: curTemp === 'fahrenheit',
      isMph: curWind === 'mph',
      isDark: curTheme === 'dark',
      themeMode: curMode,
    });
    await pushWidgetUpdate(widgetPayload);
  }, []);

  const fetchWeatherAndLocation = useCallback(
    async ({ forceGps = false, useCachedFirst = true } = {}) => {
      let hasCachedWeather = false;

      try {
        setLoading(true);
        setStatusNote(null);

        let lat = null;
        let lon = null;
        let cityLabel = null;
        let isManual = false;

        if (useCachedFirst) {
          const [savedCoordsRaw, savedWeatherRaw] = await Promise.all([
            AsyncStorage.getItem(STORAGE_KEY),
            AsyncStorage.getItem(WEATHER_CACHE_KEY),
          ]);

          if (savedCoordsRaw) {
            const parsedCoords = JSON.parse(savedCoordsRaw);
            if (
              typeof parsedCoords?.latitude === 'number' &&
              typeof parsedCoords?.longitude === 'number'
            ) {
              lat = parsedCoords.latitude;
              lon = parsedCoords.longitude;
              cityLabel = parsedCoords.cityLabel || 'SAVED LOCATION';
              isManual = Boolean(parsedCoords.isManual);
              setLocationName(cityLabel);
            }
          }

          if (savedWeatherRaw) {
            const parsedWeather = JSON.parse(savedWeatherRaw);
            if (parsedWeather?.temp !== undefined) {
              setWeatherData(parsedWeather);
              hasCachedWeather = true;
            }
          }
        }

        if (forceGps || !isManual) {
          const { status } = await Location.requestForegroundPermissionsAsync();

          if (status === 'granted') {
            setPermissionDenied(false);
            const currentLocation = await Location.getCurrentPositionAsync({
              accuracy: Location.Accuracy.Balanced,
            });

            lat = currentLocation.coords.latitude;
            lon = currentLocation.coords.longitude;

            try {
              const [place] = await Location.reverseGeocodeAsync({
                latitude: lat,
                longitude: lon,
              });
              if (place) {
                const city = place.city || place.subregion || place.region || 'UNKNOWN';
                const country = place.isoCountryCode || '';
                cityLabel = `${city.toUpperCase()}${country ? `, ${country}` : ''}`;
              }
            } catch {
              cityLabel = cityLabel || 'CURRENT LOCATION';
            }

            await AsyncStorage.setItem(
              STORAGE_KEY,
              JSON.stringify({
                latitude: lat,
                longitude: lon,
                cityLabel: cityLabel || 'CURRENT LOCATION',
                isManual: false,
              })
            );
          } else if (lat === null || lon === null) {
            setPermissionDenied(true);
            setLocationName('LOCATION UNAVAILABLE');
            return;
          } else {
            setPermissionDenied(true);
          }
        } else {
          setPermissionDenied(false);
        }

        if (lat === null || lon === null) {
          setLocationName('LOCATION UNAVAILABLE');
          return;
        }

        setLocationName(cityLabel || 'UNKNOWN LOCATION');
        await fetchForecastForCoords(lat, lon, cityLabel);
      } catch (err) {
        console.log('Error fetching location/weather:', err);
        if (hasCachedWeather) {
          setStatusNote('offline — showing cached forecast');
        } else {
          setLocationName((prev) => (prev === 'GPSing...' ? 'ERROR LOADING' : prev));
          setStatusNote('unable to reach weather service. pull to retry.');
        }
      } finally {
        setLoading(false);
      }
    },
    [fetchForecastForCoords]
  );

  useEffect(() => {
    fetchWeatherAndLocation({ useCachedFirst: true });
  }, [fetchWeatherAndLocation]);

  const handleCitySearch = async () => {
    const trimmed = cityQuery.trim();
    if (!trimmed) return;

    setSearchingCities(true);
    setCitySearchError(null);
    try {
      const results = await searchCities(trimmed);
      setCityResults(results);
      if (results.length === 0) {
        setCitySearchError('no matching cities found');
      }
    } catch {
      setCitySearchError('search failed — check connection');
    } finally {
      setSearchingCities(false);
    }
  };

  const handleSelectCity = async (city) => {
    setShowCitySearch(false);
    setCityQuery('');
    setCityResults([]);
    setCitySearchError(null);
    setPermissionDenied(false);
    setLocationName(city.label);
    setLoading(true);

    try {
      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          latitude: city.latitude,
          longitude: city.longitude,
          cityLabel: city.label,
          isManual: true,
        })
      );
      await fetchForecastForCoords(city.latitude, city.longitude, city.label);
    } catch {
      setStatusNote('failed to load forecast for selected city');
    } finally {
      setLoading(false);
    }
  };

  const handleUseGps = () => {
    setShowCitySearch(false);
    setCityQuery('');
    setCityResults([]);
    setCitySearchError(null);
    fetchWeatherAndLocation({ forceGps: true, useCachedFirst: false });
  };

  const conditionText = weatherData ? getConditionDescription(weatherData.code) : '';

  const headline = weatherData
    ? getLazyHeadline(weatherData.temp, weatherData.yesterdayTemp)
    : { top: "Today's weather is", bold: 'LOADING...', bottom: 'as yesterday' };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => setShowCitySearch((prev) => !prev)}
          hitSlop={10}
          style={styles.locationButton}>
          <Text style={[styles.locationName, { color: theme.textMuted, fontFamily: isMono }]}>
            *{locationName}*
          </Text>
          <Text style={[styles.changeHint, { color: theme.textDim, fontFamily: isMono }]}>
            {showCitySearch ? '[close]' : '[city]'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity hitSlop={10} onPress={() => router.push('/settings')}>
          <Ionicons name="settings-outline" size={22} color={theme.iconColor} />
        </TouchableOpacity>
      </View>

      {showCitySearch && (
        <View
          style={[
            styles.cityPickerCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}>
          <View style={styles.citySearchRow}>
            <TextInput
              value={cityQuery}
              onChangeText={setCityQuery}
              onSubmitEditing={handleCitySearch}
              placeholder="search city (e.g. Tokyo)"
              placeholderTextColor={theme.textDim}
              returnKeyType="search"
              autoCapitalize="words"
              style={[
                styles.cityInput,
                {
                  color: theme.text,
                  borderColor: theme.border,
                  backgroundColor: theme.background,
                  fontFamily: isMono,
                },
              ]}
            />
            <TouchableOpacity
              onPress={handleCitySearch}
              style={[
                styles.cityActionBtn,
                { borderColor: theme.border, backgroundColor: theme.backgroundElement },
              ]}>
              <Text style={[styles.cityActionText, { color: theme.text, fontFamily: isMono }]}>
                {searchingCities ? '...' : '[go]'}
              </Text>
            </TouchableOpacity>
          </View>

          {citySearchError && (
            <Text style={[styles.cityErrorText, { color: theme.textMuted, fontFamily: isMono }]}>
              {citySearchError}
            </Text>
          )}

          {cityResults.map((city) => (
            <TouchableOpacity
              key={city.id}
              onPress={() => handleSelectCity(city)}
              style={[styles.cityResultRow, { borderTopColor: theme.tableBorder }]}>
              <Text style={[styles.cityResultTitle, { color: theme.text, fontFamily: isMono }]}>
                {city.label}
              </Text>
              {city.admin1 ? (
                <Text
                  style={[styles.cityResultSub, { color: theme.textMuted, fontFamily: isMono }]}
                  numberOfLines={1}>
                  {city.admin1}
                </Text>
              ) : null}
            </TouchableOpacity>
          ))}

          <View style={[styles.cityFooterRow, { borderTopColor: theme.tableBorder }]}>
            <TouchableOpacity onPress={handleUseGps} hitSlop={8}>
              <Text style={[styles.cityFooterLink, { color: theme.textMuted, fontFamily: isMono }]}>
                [use gps]
              </Text>
            </TouchableOpacity>
            {permissionDenied && (
              <TouchableOpacity onPress={() => Linking.openSettings()} hitSlop={8}>
                <Text style={[styles.cityFooterLink, { color: theme.textMuted, fontFamily: isMono }]}>
                  [open os settings]
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.scrollWrapper}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => fetchWeatherAndLocation({ useCachedFirst: false })}
            tintColor={theme.iconColor}
          />
        }>
        {loading && !weatherData ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="small" color={theme.iconColor} />
            <Text style={[styles.loadingText, { color: theme.textMuted, fontFamily: isMono }]}>
              {loadingMsg}
            </Text>
          </View>
        ) : !weatherData ? (
          <View style={styles.centerContainer}>
            <Text style={[styles.boldHeadline, { color: theme.text, fontFamily: isMonoBold }]}>
              NO FORECAST YET.
            </Text>
            <Text style={[styles.loadingText, { color: theme.textMuted, fontFamily: isMono }]}>
              {permissionDenied
                ? 'Location permission is off. Enable it in settings or pick a city manually.'
                : statusNote || 'Pull down to retry or pick a city manually.'}
            </Text>
            <View style={styles.recoveryActions}>
              {permissionDenied && (
                <TouchableOpacity
                  onPress={() => Linking.openSettings()}
                  style={[styles.recoveryBtn, { borderColor: theme.border }]}>
                  <Text style={[styles.recoveryBtnText, { color: theme.text, fontFamily: isMono }]}>
                    [open settings]
                  </Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={() => setShowCitySearch(true)}
                style={[styles.recoveryBtn, { borderColor: theme.border }]}>
                <Text style={[styles.recoveryBtnText, { color: theme.text, fontFamily: isMono }]}>
                  [set city]
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => fetchWeatherAndLocation({ useCachedFirst: false })}
                style={[styles.recoveryBtn, { borderColor: theme.border }]}>
                <Text style={[styles.recoveryBtnText, { color: theme.textMuted, fontFamily: isMono }]}>
                  [retry]
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.mainContent}>
            <View style={styles.headlineContainer}>
              {statusNote && (
                <Text style={[styles.statusNote, { color: theme.textDim, fontFamily: isMono }]}>
                  // {statusNote}
                </Text>
              )}
              <Text style={[styles.introText, { color: theme.textSecondary, fontFamily: isMono }]}>
                {headline.top}
              </Text>
              <Text style={[styles.boldHeadline, { color: theme.text, fontFamily: isMonoBold }]}>
                {headline.bold}
              </Text>
              <Text style={[styles.introText, { color: theme.textSecondary, fontFamily: isMono }]}>
                {headline.bottom}
              </Text>

              <Text style={[styles.subDescription, { color: theme.textMuted, fontFamily: isMono }]}>
                It will be {conditionText}.
              </Text>
            </View>

            <View style={styles.bottomSection}>
              <View style={styles.tableHeaderRow}>
                <Text style={[styles.sectionHeader, { color: theme.textDim, fontFamily: isMono }]}>
                  {showWeekly ? '-- UPCOMING DAYS --' : "-- TODAY'S BREAKDOWN --"}
                </Text>
                <TouchableOpacity onPress={() => setShowWeekly(!showWeekly)}>
                  <Text
                    style={[styles.toggleButtonText, { color: theme.textMuted, fontFamily: isMono }]}>
                    {showWeekly ? '[today]' : '[+ weekly]'}
                  </Text>
                </TouchableOpacity>
              </View>

              {showWeekly ? (
                <View style={styles.tableContainer}>
                  {weatherData?.forecast?.slice(1).map((item, index) => (
                    <View key={item.date || index} style={styles.row}>
                      <Text
                        style={[styles.rowLabel, { color: theme.textSecondary, fontFamily: isMono }]}>
                        {item.dayLabel}
                      </Text>
                      <Text style={[styles.rowVal, { color: theme.text, fontFamily: isMono }]}>
                        {formatTemp(item.maxTemp, false)} / {formatTemp(item.minTemp, false)}
                      </Text>
                      <Text
                        style={[styles.rowSub, { color: theme.textMuted, fontFamily: isMono }]}
                        numberOfLines={1}>
                        {getConditionDescription(item.code)}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : (
                <View style={styles.tableContainer}>
                  {weatherData?.breakdown?.map((slot) => (
                    <View key={slot.key} style={styles.row}>
                      <Text
                        style={[styles.rowLabel, { color: theme.textSecondary, fontFamily: isMono }]}>
                        {slot.label}
                      </Text>
                      <Text style={[styles.rowVal, { color: theme.text, fontFamily: isMono }]}>
                        {formatTemp(slot.tempCelsius)}
                      </Text>
                      <Text style={[styles.rowIcon, { color: theme.textMuted }]}>
                        {slot.symbol}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
  },
  locationButton: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  locationName: { fontSize: 14, letterSpacing: 1, flexShrink: 1 },
  changeHint: { fontSize: 11 },
  cityPickerCard: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    gap: 8,
  },
  citySearchRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  cityInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
  },
  cityActionBtn: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  cityActionText: { fontSize: 12 },
  cityErrorText: { fontSize: 12 },
  cityResultRow: {
    borderTopWidth: 1,
    paddingTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  cityResultTitle: { fontSize: 13 },
  cityResultSub: { fontSize: 11, flexShrink: 1 },
  cityFooterRow: {
    borderTopWidth: 1,
    paddingTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cityFooterLink: { fontSize: 11 },
  scrollWrapper: { flexGrow: 1, justifyContent: 'space-between' },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
    minHeight: 300,
    paddingHorizontal: 12,
  },
  loadingText: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  recoveryActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginTop: 6,
  },
  recoveryBtn: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  recoveryBtnText: { fontSize: 12 },
  mainContent: { flex: 1, justifyContent: 'space-between', paddingBottom: 24 },
  headlineContainer: { marginTop: 20 },
  statusNote: { fontSize: 11, marginBottom: 8 },
  introText: { fontSize: 26, fontWeight: '400' },
  boldHeadline: { fontSize: 28, fontWeight: 'bold', marginVertical: 4, letterSpacing: 0.5 },
  subDescription: { fontSize: 22, marginTop: 24 },
  bottomSection: { marginTop: 40, marginBottom: 10 },
  tableHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionHeader: { fontSize: 11, letterSpacing: 1 },
  toggleButtonText: { fontSize: 11 },
  tableContainer: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 2 },
  rowLabel: { fontSize: 15, width: 90 },
  rowVal: { fontSize: 15, width: 95 },
  rowIcon: { fontSize: 15 },
  rowSub: { fontSize: 13, flex: 1 },
});
